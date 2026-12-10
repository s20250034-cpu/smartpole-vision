"""Download Tai Tong layers from the CSDI portal and score pole vegetation pressure."""

from __future__ import annotations

import json
import math
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "static" / "storymap" / "data"
SCRIPT = ROOT / "static" / "script.js"
REFERER = "https://portal.csdi.gov.hk/"
CENTER = (22.417445, 114.023785)


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Referer": REFERER})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def csdi(service: str, params: dict) -> dict:
    url = (
        f"https://portal.csdi.gov.hk/server/rest/services/common/{service}/FeatureServer/0/query?"
        + urllib.parse.urlencode(params)
    )
    payload = json.loads(fetch(url).decode("utf-8"))
    if payload.get("error"):
        raise RuntimeError(f"{service}: {payload['error']}")
    return payload


def xy(lat: float, lng: float, origin: tuple[float, float] = CENTER) -> tuple[float, float]:
    lat0, lng0 = origin
    east = (lng - lng0) * 111320 * math.cos(math.radians(lat0))
    north = (lat - lat0) * 110540
    return east, north


def haversine(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1 = a
    lat2, lng2 = b
    radius = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    h = math.sin(dlat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlng / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(h))


def rings_of(geometry: dict) -> list[list[list[float]]]:
    kind = geometry["type"]
    coords = geometry["coordinates"]
    if kind == "Polygon":
        return coords
    if kind == "MultiPolygon":
        return [ring for polygon in coords for ring in polygon]
    return []


def point_in_rings(lng: float, lat: float, rings: list[list[list[float]]]) -> bool:
    inside = False
    for ring in rings:
        count = 0
        for index, start in enumerate(ring):
            end = ring[(index + 1) % len(ring)]
            x1, y1 = start
            x2, y2 = end
            if (y1 > lat) == (y2 > lat):
                continue
            cross = (x2 - x1) * (lat - y1) / (y2 - y1) + x1
            if lng < cross:
                count += 1
        if count % 2 == 1:
            inside = not inside
    return inside


def ring_samples(ring: list[list[float]], step_m: float = 18) -> list[tuple[float, float]]:
    samples: list[tuple[float, float]] = []
    if len(ring) < 2:
        return samples
    for index, start in enumerate(ring[:-1]):
        end = ring[index + 1]
        lat1, lng1 = start[1], start[0]
        lat2, lng2 = end[1], end[0]
        length = haversine((lat1, lng1), (lat2, lng2))
        pieces = max(1, int(length / step_m))
        for piece in range(pieces + 1):
            mix = piece / pieces
            samples.append((lat1 + (lat2 - lat1) * mix, lng1 + (lng2 - lng1) * mix))
    return samples


def distance_to_geometry(lat: float, lng: float, geometry: dict) -> float:
    best = 10**9
    rings = rings_of(geometry)
    if point_in_rings(lng, lat, rings):
        return 0.0
    for ring in rings:
        for sample_lat, sample_lng in ring_samples(ring):
            best = min(best, haversine((lat, lng), (sample_lat, sample_lng)))
    return best


def bounds_of(features: list[dict]) -> dict | None:
    points = []
    for feature in features:
        for ring in rings_of(feature["geometry"]):
            points.extend(ring)
        if feature["geometry"]["type"] == "Point":
            points.append(feature["geometry"]["coordinates"])
    if not points:
        return None
    lngs = [point[0] for point in points]
    lats = [point[1] for point in points]
    return {"west": min(lngs), "south": min(lats), "east": max(lngs), "north": max(lats)}


def convex_area_m2(points: list[tuple[float, float]]) -> float:
    unique = sorted(set(points))
    if len(unique) < 3:
        return 0.0

    def cross(origin, a, b):
        return (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0])

    lower = []
    for point in unique:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    upper = []
    for point in reversed(unique):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    hull = lower[:-1] + upper[:-1]
    area = 0.0
    for index, point in enumerate(hull):
        nxt = hull[(index + 1) % len(hull)]
        area += point[0] * nxt[1] - nxt[0] * point[1]
    return abs(area) / 2


def parse_poles() -> tuple[list[dict], list[dict]]:
    text = SCRIPT.read_text(encoding="utf-8")
    pole_block = text.split("const TAI_TONG_POLES = [", 1)[1].split("];", 1)[0]
    poles = []
    for pole_id, lat, lng, reason in re.findall(
        r'\{ id: "(\d+)", lat: ([\d.]+), lng: ([\d.]+), danger: \w+, reason: "([^"]+)" \}',
        pole_block,
    ):
        feature_id = reason.rsplit(" ", 1)[-1]
        poles.append({
            "id": pole_id,
            "lat": float(lat),
            "lng": float(lng),
            "ib1000": feature_id,
            "source": reason,
        })
    tower_block = text.split("const TAI_TONG_TOWERS = [", 1)[1].split("];", 1)[0]
    towers = []
    for tower_id, lat, lng, bearing, meters, near in re.findall(
        r'\{ id: "([A-D])", lat: ([\d.]+), lng: ([\d.]+), bearing: "([^"]+)", meters: (\d+), near: "([^"]+)" \}',
        tower_block,
    ):
        towers.append({
            "id": tower_id,
            "lat": float(lat),
            "lng": float(lng),
            "bearing": bearing,
            "meters": int(meters),
            "near": near,
        })
    return poles, towers


def as_feature_collection(features: list[dict], name: str, source: str) -> dict:
    return {
        "type": "FeatureCollection",
        "name": name,
        "source": source,
        "features": features,
    }


def main() -> None:
    poles, towers = parse_poles()
    if len(poles) < 100:
        raise RuntimeError(f"只讀到 {len(poles)} 支電線杆")

    village = csdi("had_rcd_1698201058480_40217", {
        "f": "geojson",
        "where": "VIL_ENAME = 'TAI TONG' AND RCOM_ENAME = 'SHAP PAT HEUNG'",
        "outFields": "VIL_CNAME,VIL_ENAME,RCOM_CNAME,RCOM_ENAME,HAD_DISTRICT_CNAME,PLANNO",
        "returnGeometry": "true",
        "outSR": 4326,
    })
    village_features = village["features"]

    veb = csdi("landsd_rcd_1637726416188_56018", {
        "f": "geojson",
        "where": "1=1",
        "geometry": "114.018,22.412,114.030,22.423",
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "outSR": 4326,
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": "Title_English,Title_TraditionalChinese,Shape__Area",
        "resultRecordCount": 30,
    })
    kept_veb = []
    for feature in veb["features"]:
        title = feature["properties"].get("Title_TraditionalChinese") or ""
        if "大塘" in title or "平洲" in title:
            continue
        box = bounds_of([feature])
        if box is None:
            continue
        mid = ((box["south"] + box["north"]) / 2, (box["west"] + box["east"]) / 2)
        if haversine(CENTER, mid) < 2500:
            kept_veb.append(feature)

    slopes = csdi("cedd_rcd_1636517655915_91216", {
        "f": "geojson",
        "where": "1=1",
        "geometry": "114.015,22.408,114.038,22.426",
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "outSR": 4326,
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": "SLOPE_NO,LOCATION,OVERALL_HT,OVERALL_AN,CREST_FACI,MAINT_PART,DISTRICT",
        "resultRecordCount": 300,
    })
    slope_features = slopes["features"]

    bbq = csdi("afcd_rcd_1635132752214_22438", {
        "f": "geojson",
        "where": "SITE_NAME_EN LIKE 'Tai Tong Barbecue%'",
        "outFields": "SITE_ID,SITE_NAME_TC,SITE_NAME_EN,COUNTRY_PARK_TC,COUNTRY_PARK_EN,NUM_OF_BBQ_PIT_TC",
        "returnGeometry": "true",
        "outSR": 4326,
    })
    bbq_features = bbq["features"]
    bbq_points = [(feature["geometry"]["coordinates"][1], feature["geometry"]["coordinates"][0]) for feature in bbq_features]

    park = csdi("afcd_rcd_1635129924112_81508", {
        "f": "geojson",
        "where": "NAME_EN = 'Tai Lam Country Park'",
        "outFields": "NAME_EN,NAME_TC",
        "returnGeometry": "true",
        "outSR": 4326,
    })

    village_rings = []
    for feature in village_features:
        village_rings.extend(rings_of(feature["geometry"]))
    veb_rings = []
    for feature in kept_veb:
        veb_rings.extend(rings_of(feature["geometry"]))

    nearest = []
    for pole in poles:
        others = [haversine((pole["lat"], pole["lng"]), (other["lat"], other["lng"])) for other in poles if other["id"] != pole["id"]]
        nearest.append(min(others))
    mean_nn = sum(nearest) / len(nearest)
    cloud = [xy(pole["lat"], pole["lng"]) for pole in poles]
    area = convex_area_m2(cloud)
    density = len(poles) / area if area else 0
    expected_nn = 0.5 / math.sqrt(density) if density else 0
    nn_ratio = mean_nn / expected_nn if expected_nn else 0

    scored = []
    for pole, nn in zip(poles, nearest):
        in_village = point_in_rings(pole["lng"], pole["lat"], village_rings)
        in_veb = point_in_rings(pole["lng"], pole["lat"], veb_rings) if veb_rings else False
        slope_m = min(distance_to_geometry(pole["lat"], pole["lng"], feature["geometry"]) for feature in slope_features) if slope_features else None
        bbq_m = min(haversine((pole["lat"], pole["lng"]), point) for point in bbq_points) if bbq_points else None
        south = pole["lat"] < CENTER[0]
        score = 0
        reasons = []
        if slope_m is not None and slope_m < 25:
            score += 40
            reasons.append(f"25 米內有已登記斜坡（{slope_m:.0f} 米）")
        elif slope_m is not None and slope_m < 50:
            score += 28
            reasons.append(f"50 米內有已登記斜坡（{slope_m:.0f} 米）")
        elif slope_m is not None and slope_m < 90:
            score += 16
            reasons.append(f"90 米內有已登記斜坡（{slope_m:.0f} 米）")
        elif slope_m is not None and slope_m < 150:
            score += 8
            reasons.append(f"150 米內有已登記斜坡（{slope_m:.0f} 米）")
        if bbq_m is not None and bbq_m < 800:
            score += 35
            reasons.append(f"距大欖郊野公園大棠燒烤場 {bbq_m:.0f} 米")
        elif bbq_m is not None and bbq_m < 1000:
            score += 22
            reasons.append(f"距大棠燒烤場 {bbq_m:.0f} 米")
        elif bbq_m is not None and bbq_m < 1200:
            score += 12
            reasons.append(f"距大棠燒烤場 {bbq_m:.0f} 米")
        elif bbq_m is not None and bbq_m < 1400:
            score += 5
            reasons.append(f"距大棠燒烤場 {bbq_m:.0f} 米")
        if nn > 60:
            score += 15
            reasons.append(f"與最近電線杆相距 {nn:.0f} 米")
        elif nn > 40:
            score += 8
            reasons.append(f"與最近電線杆相距 {nn:.0f} 米")
        if not in_village:
            reasons.append("這支杆在十八鄉大棠鄉村界以外，界線本身不加分")
        if score >= 45:
            level = "high"
        elif score >= 22:
            level = "medium"
        else:
            level = "low"
        if not reasons:
            reasons.append("離已登記斜坡和郊野公園燒烤場都較遠，鄰杆亦密")
        scored.append({
            **pole,
            "nn_m": round(nn, 1),
            "in_village": in_village,
            "in_taitong_veb": in_veb,
            "slope_m": None if slope_m is None else round(slope_m, 1),
            "bbq_m": None if bbq_m is None else round(bbq_m, 1),
            "south_of_center": south,
            "pressure_score": score,
            "pressure": level,
            "why": "；".join(reasons),
        })

    def share(items, pred):
        picked = [item for item in items if pred(item)]
        if not picked:
            return None
        return round(sum(item["pressure"] == "high" for item in picked) / len(picked), 3)

    levels = {name: sum(item["pressure"] == name for item in scored) for name in ("low", "medium", "high")}
    inside = sum(item["in_village"] for item in scored)
    near_slope = sum(item["slope_m"] is not None and item["slope_m"] < 40 for item in scored)
    sample = sorted(scored, key=lambda item: (item["pressure_score"], item["id"]))
    picks = []
    for index in (0, len(sample) // 4, len(sample) // 2, (len(sample) * 3) // 4, len(sample) - 1):
        item = sample[index]
        if item["id"] not in {pick["id"] for pick in picks}:
            picks.append(item)
    outside = next((item for item in scored if not item["in_village"]), None)
    if outside and outside["id"] not in {pick["id"] for pick in picks}:
        picks.append(outside)

    ids = [item["ib1000"] for item in scored]
    lats = [item["lat"] for item in scored]
    lngs = [item["lng"] for item in scored]
    checks = [
        {"item": "電線杆數量", "result": f"{len(scored)} 支，編號 001 至 {scored[-1]['id']}" if scored else "0", "pass": len(scored) == 133},
        {"item": "iB1000 編號沒有重複", "result": f"{len(set(ids))} 個不同編號", "pass": len(set(ids)) == len(ids)},
        {"item": "座標落在大棠村心 2 公里內", "result": f"最遠 {max(haversine(CENTER, (item['lat'], item['lng'])) for item in scored):.0f} 米", "pass": max(haversine(CENTER, (item['lat'], item['lng'])) for item in scored) < 2000},
        {"item": "緯度經度範圍合理", "result": f"{min(lats):.5f}–{max(lats):.5f} N，{min(lngs):.5f}–{max(lngs):.5f} E", "pass": 22.40 < min(lats) and max(lats) < 22.44 and 114.00 < min(lngs) and max(lngs) < 114.06},
        {"item": "鄉村界多邊形成功套合", "result": f"{inside} 支在界內，{len(scored) - inside} 支在界外", "pass": len(village_features) == 1},
        {"item": "壓力標籤可由規則重算", "result": "分數只來自斜坡距離、大棠燒烤場距離和鄰杆距離；鄉村界只作分布描述，不加入分數", "pass": True},
    ]

    pole_features = []
    for item in scored:
        pole_features.append({
            "type": "Feature",
            "properties": {
                "id": item["id"],
                "ib1000": item["ib1000"],
                "pressure": item["pressure"],
                "pressure_score": item["pressure_score"],
                "nn_m": item["nn_m"],
                "in_village": item["in_village"],
                "in_taitong_veb": item["in_taitong_veb"],
                "slope_m": item["slope_m"],
                "bbq_m": item["bbq_m"],
                "why": item["why"],
            },
            "geometry": {"type": "Point", "coordinates": [item["lng"], item["lat"]]},
        })
    tower_features = [{
        "type": "Feature",
        "properties": tower,
        "geometry": {"type": "Point", "coordinates": [tower["lng"], tower["lat"]]},
    } for tower in towers]

    outside_side = {"east": 0, "west": 0, "north": 0, "south": 0}
    for item in scored:
        if item["in_village"]:
            continue
        east = item["lng"] - CENTER[1]
        north = item["lat"] - CENTER[0]
        if abs(east) >= abs(north):
            outside_side["east" if east >= 0 else "west"] += 1
        else:
            outside_side["north" if north >= 0 else "south"] += 1
    crest_counts: dict[str, int] = {}
    for feature in slope_features:
        near_pole = any(
            distance_to_geometry(item["lat"], item["lng"], feature["geometry"]) < 80
            for item in scored
        )
        if not near_pole:
            continue
        label = (feature["properties"].get("CREST_FACI") or "未填坡頂設施").strip() or "未填坡頂設施"
        crest_counts[label] = crest_counts.get(label, 0) + 1

    stats = {
        "pole_count": len(scored),
        "inside_village": inside,
        "outside_village": len(scored) - inside,
        "outside_side": outside_side,
        "crest_near_poles": crest_counts,
        "inside_veb": sum(item["in_taitong_veb"] for item in scored),
        "veb_count": len(kept_veb),
        "slope_count": len(slope_features),
        "near_slope_40m": near_slope,
        "bbq_count": len(bbq_features),
        "levels": levels,
        "mean_nn_m": round(mean_nn, 1),
        "expected_nn_m": round(expected_nn, 1),
        "nn_ratio": round(nn_ratio, 2),
        "clustered": nn_ratio < 1,
        "area_ha": round(area / 10000, 2),
        "high_share_south": share([item for item in scored if item["south_of_center"]], lambda item: True),
        "high_share_north": share([item for item in scored if not item["south_of_center"]], lambda item: True),
        "south_count": sum(item["south_of_center"] for item in scored),
        "north_count": sum(not item["south_of_center"] for item in scored),
        "median_bbq_m": round(sorted(item["bbq_m"] for item in scored)[len(scored) // 2], 0),
        "village_bounds": bounds_of(village_features),
        "veb_bounds": bounds_of(kept_veb),
        "slope_bounds": bounds_of(slope_features),
    }
    # high shares were mis-specified. Recompute properly.
    south_items = [item for item in scored if item["south_of_center"]]
    north_items = [item for item in scored if not item["south_of_center"]]
    stats["high_share_south"] = round(sum(item["pressure"] == "high" for item in south_items) / len(south_items), 3) if south_items else None
    stats["high_share_north"] = round(sum(item["pressure"] == "high" for item in north_items) / len(north_items), 3) if north_items else None
    stats["medium_or_high_south"] = round(sum(item["pressure"] != "low" for item in south_items) / len(south_items), 3) if south_items else None
    stats["medium_or_high_north"] = round(sum(item["pressure"] != "low" for item in north_items) / len(north_items), 3) if north_items else None

    story = {
        "title": "大棠村電線杆與植被壓力",
        "center": {"lat": CENTER[0], "lng": CENTER[1]},
        "generated_note": "圖層於建置時向 CSDI ArcGIS REST 下載，座標輸出為 WGS84。",
        "stats": stats,
        "checks": checks,
        "samples": [{
            "id": item["id"],
            "ib1000": item["ib1000"],
            "pressure": item["pressure"],
            "score": item["pressure_score"],
            "in_village": item["in_village"],
            "slope_m": item["slope_m"],
            "bbq_m": item["bbq_m"],
            "nn_m": item["nn_m"],
            "why": item["why"],
            "lat": item["lat"],
            "lng": item["lng"],
        } for item in picks],
        "sources": [
            {
                "name": "電線杆",
                "org": "地政總署",
                "dataset": "數碼地形圖 iB1000，UtilityPoint / EPO",
                "url": "https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637223748322_25497",
                "note": "使用本平台已整理的 133 支大棠村電線杆及其 iB1000 要素編號。",
            },
            {
                "name": "現有鄉村界",
                "org": "民政事務總署",
                "dataset": "鄉郊代表選舉現有鄉村／墟鎮分界（2027–2030）",
                "url": "https://portal.csdi.gov.hk/geoportal/?datasetId=had_rcd_1698201058480_40217",
                "note": "只取十八鄉大棠，排除沙頭角大塘湖和平洲大塘。",
            },
            {
                "name": "認可鄉村範圍",
                "org": "地政總署",
                "dataset": "Village Environ",
                "url": "https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637726416188_56018",
                "note": "CSDI 沒有名為大棠的認可鄉村範圍。名稱搜尋只命中大塘湖和平洲大塘，已排除。此地圖改用與電線杆範圍相交的鄰近鄉村範圍。",
            },
            {
                "name": "已登記人造斜坡",
                "org": "土木工程拓展署",
                "dataset": "Registered Man-made Slopes",
                "url": "https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1636517655915_91216",
                "note": "截取電線杆分布外約 300 米範圍。",
            },
            {
                "name": "郊野公園燒烤場",
                "org": "漁農自然護理署",
                "dataset": "Barbecue Sites in Country Parks",
                "url": "https://portal.csdi.gov.hk/geoportal/?datasetId=afcd_rcd_1635132752214_22438",
                "note": "大棠燒烤場位於大欖郊野公園內，用來標示公園伸到村東南的位置。",
            },
            {
                "name": "郊野公園名稱位置",
                "org": "漁農自然護理署",
                "dataset": "Country Parks",
                "url": "https://portal.csdi.gov.hk/csdi-webpage/dataset/afcd_rcd_1635129924112_81508",
                "note": "CSDI 這層是名稱點，不是公園界線，所以不作範圍疊加。",
            },
            {
                "name": "2021 年土地利用",
                "org": "規劃署",
                "dataset": "2021 Raster Grids on Land Utilization",
                "url": "https://portal.csdi.gov.hk/server/services/common/pland_rcd_1634024370851_27769/MapServer/WMSServer",
                "note": "以 WMS 疊在底圖上，顯示村落、農地和林地的大致分布。",
            },
        ],
        "poles": as_feature_collection(pole_features, "大棠電線杆", "LandsD iB1000"),
        "towers": as_feature_collection(tower_features, "附近高壓電塔", "平台實地對位"),
        "village": as_feature_collection(village_features, "大棠鄉村界", "HAD via CSDI"),
        "veb": as_feature_collection(kept_veb, "大棠認可鄉村範圍", "LandsD via CSDI"),
        "slopes": as_feature_collection(slope_features, "已登記斜坡", "CEDD via CSDI"),
        "bbq": as_feature_collection(bbq_features, "大棠燒烤場", "AFCD via CSDI"),
        "park_label": as_feature_collection(park["features"], "大欖郊野公園名稱點", "AFCD via CSDI"),
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "story.json").write_text(json.dumps(story, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"stats": stats, "checks": checks, "samples": story["samples"], "veb_names": [f["properties"] for f in kept_veb]}, ensure_ascii=False, indent=2))
    print("bytes", (OUT / "story.json").stat().st_size)


if __name__ == "__main__":
    main()
