"""換樣本要再記一列；鏡頭停在同一畫面就不再記。不會真的寫進試算表。"""

import sheets_log as sheet

RED = "critical vegetation"
YELLOW = "non-critical vegetation"
POLE = "utility poles"


def box(name, xy=(200, 180, 280, 320), confidence=0.8):
    return {"name": name, "box": list(xy), "confidence": confidence, "keep": True, "caption": name}


def scene(value: int) -> bytes:
    return bytes([value]) * (24 * 24)


def run() -> None:
    sheet._start_worker = lambda: None
    sheet._queue.clear()
    sheet._last_scene = None
    sheet._last_boxes = []
    sheet._logged_counts[RED] = 0
    sheet._logged_counts[YELLOW] = 0

    same = [200, 180, 280, 320]
    states = []
    for index, pixel in enumerate((10, 80, 150, 220)):
        for _ in range(8):
            sheet.record_issue_boxes(
                [box(POLE), box(RED, same), box(YELLOW, (210, 190, 270, 300), 0.6)],
                "電腦鏡頭",
                22.3,
                114.1,
                scene(pixel),
            )
        states.append([row[3] for row in sheet._queue])
        print(f"sample {index + 1} pixel {pixel}: {len(sheet._queue)} rows {states[-1]}")

    noisy = bytes([min(255, b + 6) for b in scene(220)])
    before = len(sheet._queue)
    sheet.record_issue_boxes(
        [box(RED, (204, 184, 284, 324)), box(YELLOW, (214, 194, 274, 304), 0.6)],
        "電腦鏡頭",
        22.3,
        114.1,
        noisy,
    )
    print(f"same view with camera noise: {len(sheet._queue)} rows (was {before})")

    assert states == [
        ["有問題", "需要留意"],
        ["有問題", "需要留意", "有問題", "需要留意"],
        ["有問題", "需要留意", "有問題", "需要留意", "有問題", "需要留意"],
        ["有問題", "需要留意"] * 4,
    ]
    assert len(sheet._queue) == before
    sheet.record_issue_boxes(
        [box(RED, same), box(YELLOW, (210, 190, 270, 300), 0.6)],
        "電腦鏡頭",
        22.3,
        114.1,
        scene(40),
    )
    print(f"different sample, same box position: {len(sheet._queue)} rows")
    assert len(sheet._queue) == before + 2
    assert all(row[1] == "t100@mail.mkpc.edu.hk" for row in sheet._queue)
    assert not sheet._scene_changed(scene(220), noisy)
    assert sheet._scene_changed(scene(10), scene(80))
    print("ok")


if __name__ == "__main__":
    run()
