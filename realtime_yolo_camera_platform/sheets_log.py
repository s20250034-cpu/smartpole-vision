"""把紅色框和黃色框寫進智桿視界的 Google 試算表。

鏡頭一認出紅框或黃框就寫一列。畫面沒換、框還在，就不再寫。換樣本會再記。
綠色電線桿不記錄。寫入身份用試算表擁有者授權過的憑證，不把帳號密碼放進程式。
"""

from __future__ import annotations

import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
SECRET_DIR = BASE_DIR / "secrets"
SERVICE_ACCOUNT_FILE = SECRET_DIR / "sheets_service.json"
OAUTH_CLIENT_FILE = SECRET_DIR / "sheets_client.json"
OAUTH_TOKEN_FILE = SECRET_DIR / "sheets_token.json"
WEBHOOK_FILE = SECRET_DIR / "sheet_webhook.txt"

SHEET_ID = "19nJbHd7_83wkwHikV3I-bgdsb_-sdGZIhr2WdKDBPP8"
ACCOUNT = "t100@mail.mkpc.edu.hk"
SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]
HEADER = ["時間", "帳號", "鏡頭", "狀態", "類別", "信心", "說明", "緯度", "經度"]
HONG_KONG = timezone(timedelta(hours=8))
# 24x24 畫面平均亮度差超過這個值，就當成換了一張樣本。鏡頭晃動和曝光變化通常低於 12。
SCENE_DIFF = 18

CRITICAL = "critical vegetation"
NONCRITICAL = "non-critical vegetation"
ISSUE = {
    CRITICAL: ("有問題", "危急植被"),
    NONCRITICAL: ("需要留意", "非危急植被"),
}

_lock = threading.Lock()
_last_scene: bytes | None = None
_last_boxes: list[tuple[list[float], str]] = []
_logged_counts = {CRITICAL: 0, NONCRITICAL: 0}
_queue: list[list[str]] = []
_wake = threading.Event()
_worker_started = False
_header_ready = False
_status = {
    "ok": False,
    "account": ACCOUNT,
    "message": "試算表尚未授權。",
}


def sheet_status() -> dict:
    with _lock:
        return dict(_status)


def _count_text() -> str:
    red = _logged_counts[CRITICAL]
    yellow = _logged_counts[NONCRITICAL]
    return f"有問題 {red} 列 · 需要留意 {yellow} 列"


def _set_status(ok: bool, message: str) -> None:
    with _lock:
        _status["ok"] = ok
        _status["message"] = message


def _credentials():
    if SERVICE_ACCOUNT_FILE.is_file():
        from google.oauth2.service_account import Credentials

        return Credentials.from_service_account_file(str(SERVICE_ACCOUNT_FILE), scopes=SCOPES)
    if OAUTH_TOKEN_FILE.is_file():
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials

        creds = Credentials.from_authorized_user_file(str(OAUTH_TOKEN_FILE), SCOPES)
        if creds.expired and creds.refresh_token:
            creds.refresh(Request())
            OAUTH_TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
        if creds.valid:
            return creds
    return None


def _service():
    creds = _credentials()
    if creds is None:
        raise RuntimeError("尚未授權")
    from googleapiclient.discovery import build

    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def _ensure_header(service) -> None:
    global _header_ready
    if _header_ready:
        return
    current = service.spreadsheets().values().get(
        spreadsheetId=SHEET_ID,
        range="A1:I1",
    ).execute()
    rows = current.get("values") or []
    if not rows or not any(cell.strip() for cell in rows[0] if isinstance(cell, str)):
        service.spreadsheets().values().update(
            spreadsheetId=SHEET_ID,
            range="A1:I1",
            valueInputOption="USER_ENTERED",
            body={"values": [HEADER]},
        ).execute()
    _header_ready = True


def _webhook_url() -> str:
    if not WEBHOOK_FILE.is_file():
        return ""
    return WEBHOOK_FILE.read_text(encoding="utf-8").strip()


def _post_json(url: str, payload: bytes) -> None:
    import urllib.error
    import urllib.request

    class StopRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None

    opener = urllib.request.build_opener(StopRedirect)
    request = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with opener.open(request, timeout=20) as response:
            response.read()
    except urllib.error.HTTPError as exc:
        if exc.code not in (301, 302, 303, 307, 308):
            raise


def _flush(rows: list[list[str]]) -> None:
    webhook = _webhook_url()
    if webhook:
        import json

        _post_json(webhook, json.dumps({"values": rows}).encode("utf-8"))
        _set_status(True, f"已寫入試算表 · {ACCOUNT} · {_count_text()}")
        return
    service = _service()
    _ensure_header(service)
    service.spreadsheets().values().append(
        spreadsheetId=SHEET_ID,
        range="A:I",
        valueInputOption="USER_ENTERED",
        insertDataOption="INSERT_ROWS",
        body={"values": rows},
    ).execute()
    _set_status(True, f"已寫入試算表 · {ACCOUNT} · {_count_text()}")


def _worker() -> None:
    while True:
        _wake.wait()
        _wake.clear()
        with _lock:
            if not _queue:
                continue
            batch = _queue[:40]
            del _queue[:len(batch)]
        try:
            _flush(batch)
        except Exception as exc:
            _set_status(False, f"試算表寫入失敗：{exc}")
            print(f"試算表寫入失敗：{exc}")
        if _queue:
            _wake.set()


def _start_worker() -> None:
    global _worker_started
    with _lock:
        if _worker_started:
            return
        _worker_started = True
    threading.Thread(target=_worker, name="sheet-log", daemon=True).start()


def _same_view(a: list[float], b: list[float]) -> bool:
    ax = (a[0] + a[2]) * 0.5
    ay = (a[1] + a[3]) * 0.5
    bx = (b[0] + b[2]) * 0.5
    by = (b[1] + b[3]) * 0.5
    span = min(
        max(a[2] - a[0], a[3] - a[1], 1.0),
        max(b[2] - b[0], b[3] - b[1], 1.0),
    )
    return ((ax - bx) ** 2 + (ay - by) ** 2) ** 0.5 < span * 0.85


def _box_of(item: dict) -> list[float]:
    return [float(value) for value in (item.get("box") or [0, 0, 0, 0])]


def _scene_changed(previous: bytes | None, current: bytes) -> bool:
    if not previous or len(previous) != len(current) or not current:
        return True
    total = 0
    for left, right in zip(previous, current):
        total += abs(left - right)
    return (total / len(current)) >= SCENE_DIFF


def record_issue_boxes(
    items: list[dict],
    camera_label: str,
    lat: float,
    lng: float,
    scene: bytes = b"",
) -> None:
    """紅框或黃框一出現就寫一列。鏡頭畫面沒換、框還在，就不再寫。"""
    global _last_scene, _last_boxes
    visible = [
        item for item in items
        if ISSUE.get(item.get("name")) is not None and item.get("keep", True)
    ]
    chosen: list[dict] = []
    for item in sorted(visible, key=lambda det: float(det.get("confidence") or 0), reverse=True):
        box = _box_of(item)
        if any(
            item.get("name") == other.get("name") and _same_view(box, _box_of(other))
            for other in chosen
        ):
            continue
        chosen.append(item)
    stamp = datetime.now(HONG_KONG).strftime("%Y-%m-%d %H:%M:%S")
    fresh: list[list[str]] = []
    current_boxes: list[tuple[list[float], str]] = []
    with _lock:
        changed = _scene_changed(_last_scene, scene)
        for item in chosen:
            kind_name = str(item.get("name"))
            box = _box_of(item)
            current_boxes.append((box, kind_name))
            stayed = (not changed) and any(
                kind_name == remembered_kind and _same_view(box, remembered)
                for remembered, remembered_kind in _last_boxes
            )
            if stayed:
                continue
            state, label = ISSUE[kind_name]
            fresh.append([
                stamp,
                ACCOUNT,
                camera_label,
                state,
                label,
                f"{float(item.get('confidence') or 0):.2f}",
                item.get("caption") or label,
                f"{lat:.6f}",
                f"{lng:.6f}",
            ])
            _logged_counts[kind_name] += 1
        _last_scene = scene
        _last_boxes = current_boxes
        if not fresh:
            return
        _queue.extend(fresh)
    _start_worker()
    _wake.set()


def refresh_sheet_status() -> dict:
    try:
        creds = _credentials()
    except Exception as exc:
        _set_status(False, f"試算表憑證無法讀取：{exc}")
        return sheet_status()
    if creds is None and not _webhook_url():
        _set_status(False, f"試算表尚未授權。請用 {ACCOUNT} 完成一次 Google 授權。")
        return sheet_status()
    if creds is None:
        _set_status(True, f"試算表已連線 · {ACCOUNT} · {_count_text()}")
        return sheet_status()
    _set_status(True, f"試算表已連線 · {ACCOUNT} · {_count_text()}")
    return sheet_status()
