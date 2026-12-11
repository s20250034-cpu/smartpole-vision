"""用 t100@mail.mkpc.edu.hk 授權一次，之後平台就能把紅框和黃框寫進試算表。

先到 Google Cloud 建立 OAuth 桌面應用程式，下載 JSON，存成：
realtime_yolo_camera_platform/secrets/sheets_client.json

然後執行：
python authorize_sheet.py

瀏覽器會打開 Google 登入。請自行登入 t100@mail.mkpc.edu.hk。
不要把密碼寫進這個檔案。授權完成後，憑證只留在 secrets/sheets_token.json。
"""

from sheets_log import ACCOUNT, OAUTH_CLIENT_FILE, OAUTH_TOKEN_FILE, SCOPES, SECRET_DIR


def main() -> None:
    if not OAUTH_CLIENT_FILE.is_file():
        raise SystemExit(
            f"找不到 {OAUTH_CLIENT_FILE}。請用 {ACCOUNT} 的 Google Cloud 專案下載 OAuth 用戶端 JSON。"
        )
    from google_auth_oauthlib.flow import InstalledAppFlow

    SECRET_DIR.mkdir(exist_ok=True)
    flow = InstalledAppFlow.from_client_secrets_file(str(OAUTH_CLIENT_FILE), SCOPES)
    creds = flow.run_local_server(port=0, open_browser=True)
    OAUTH_TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
    print(f"已授權 {ACCOUNT}。可以重新開啟智桿視界。")


if __name__ == "__main__":
    main()
