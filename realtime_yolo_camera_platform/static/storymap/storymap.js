(function initDashboard() {
  const COLOR = { low: "#3d7ed8", medium: "#f0a202", high: "#e23d3d" };
  const STATUS = { low: "正常", medium: "留意", high: "有問題" };
  const MAPS_KEY = "AIzaSyA4P0k_kY59L1yvHJMCKK__bY_RmXoGbEQ";
  const left = document.getElementById("left");
  const right = document.getElementById("right");
  const mapTitle = document.getElementById("map-title");
  const streetView = document.getElementById("street-view");
  const streetTitle = document.getElementById("street-title");
  const streetPano = document.getElementById("street-pano");
  const streetNote = document.getElementById("street-note");

  function loadMaps() {
    if (window.google && google.maps && google.maps.StreetViewService) {
      return Promise.resolve();
    }
    if (!loadMaps.promise) {
      loadMaps.promise = new Promise((resolve, reject) => {
        window.initStoryStreet = () => resolve();
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&language=zh-HK&region=HK&v=weekly&callback=initStoryStreet`;
        script.onerror = () => reject(new Error("街景載入失敗"));
        document.head.appendChild(script);
      });
    }
    return loadMaps.promise;
  }

  function headingToward(from, to) {
    const lat1 = from.lat * Math.PI / 180;
    const lat2 = to.lat * Math.PI / 180;
    const delta = (to.lng - from.lng) * Math.PI / 180;
    const y = Math.sin(delta) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(delta);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function streetViewpointUrl(lat, lng, heading) {
    const viewpoint = `${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
    let url = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${encodeURIComponent(viewpoint)}&pitch=10&fov=75`;
    if (Number.isFinite(heading)) {
      url += `&heading=${Math.round(heading)}`;
    }
    return url;
  }

  function findStreetPano(pole) {
    const service = new google.maps.StreetViewService();
    const points = [{ lat: pole.lat, lng: pole.lng }];
    [70, 140].forEach((meters) => {
      for (let step = 0; step < 8; step += 1) {
        const bearing = step * Math.PI / 4;
        points.push({
          lat: pole.lat + (Math.cos(bearing) * meters) / 111320,
          lng: pole.lng + (Math.sin(bearing) * meters) / (111320 * Math.cos(pole.lat * Math.PI / 180)),
        });
      }
    });
    return Promise.all(points.map((point) => new Promise((resolve) => {
      service.getPanorama({
        location: point,
        radius: 40,
        source: google.maps.StreetViewSource.OUTDOOR,
        preference: google.maps.StreetViewPreference.NEAREST,
      }, (data, status) => {
        if (status !== "OK" || !data || !data.location || !data.location.pano || !data.location.latLng) {
          resolve(null);
          return;
        }
        if (!Array.isArray(data.links) || !data.links.length || !String(data.copyright || "").includes("Google")) {
          resolve(null);
          return;
        }
        const panoPos = { lat: data.location.latLng.lat(), lng: data.location.latLng.lng() };
        const north = (panoPos.lat - pole.lat) * 111320;
        const east = (panoPos.lng - pole.lng) * 111320 * Math.cos(pole.lat * Math.PI / 180);
        resolve({ pano: data.location.pano, panoPos, distance: Math.hypot(north, east) });
      });
    }))).then((found) => found.filter(Boolean).sort((a, b) => a.distance - b.distance)[0] || null);
  }

  function aimedStreetUrl(pole, best) {
    if (!best) {
      return streetViewpointUrl(pole.lat, pole.lng);
    }
    const heading = Math.round(headingToward(best.panoPos, pole));
    const viewpoint = `${best.panoPos.lat.toFixed(6)},${best.panoPos.lng.toFixed(6)}`;
    return "https://www.google.com/maps/@?api=1&map_action=pano"
      + `&pano=${encodeURIComponent(best.pano)}`
      + `&viewpoint=${encodeURIComponent(viewpoint)}`
      + `&heading=${heading}&pitch=12&fov=70`;
  }

  document.getElementById("street-close").addEventListener("click", () => {
    streetView.hidden = true;
  });
  streetView.addEventListener("click", (event) => {
    if (event.target === streetView) {
      streetView.hidden = true;
    }
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char]));
  }

  fetch("data/story.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("讀不到圖層");
      }
      return response.json();
    })
    .then(render)
    .catch((error) => {
      left.innerHTML = `<p class="loading">${escapeHtml(error.message)}</p>`;
      right.innerHTML = `<p class="loading">請由智桿視界首頁的「空間故事地圖」進入。</p>`;
    });

  function render(story) {
    const stats = story.stats;
    const polesData = story.poles.features.map((feature) => feature.properties);
    const problems = polesData
      .filter((item) => item.pressure === "high")
      .sort((a, b) => b.pressure_score - a.pressure_score);

    left.innerHTML = `
      <h2>圖例</h2>
      <ul class="legend">
        <li><i class="dot" style="background:${COLOR.high}"></i>有問題</li>
        <li><i class="dot" style="background:${COLOR.medium}"></i>留意</li>
        <li><i class="dot" style="background:${COLOR.low}"></i>正常</li>
        <li><i class="dot tower"></i>大電塔</li>
      </ul>
      <ul class="layers">
        <li><label><input type="checkbox" data-layer="towers" checked>大電塔</label></li>
        <li><label><input type="checkbox" data-layer="slopes">已登記斜坡</label></li>
        <li><label><input type="checkbox" data-layer="bbq">大棠燒烤場</label></li>
        <li><label><input type="checkbox" data-layer="veb">鄰近鄉村範圍</label></li>
        <li><label><input type="checkbox" data-layer="landuse">2021 土地利用</label></li>
        <li><label><input type="checkbox" data-layer="labels" checked>中文地名</label></li>
        <li><label><input type="checkbox" data-layer="imagery">衛星底圖</label></li>
      </ul>
    `;

    const map = L.map("map", { zoomControl: true }).setView([story.center.lat, story.center.lng], 16);
    const basemap = L.tileLayer("https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/{z}/{x}/{y}.png", {
      maxZoom: 20,
      attribution: "地圖：地政總署",
    }).addTo(map);
    const imagery = L.tileLayer("https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/{z}/{x}/{y}.png", {
      maxZoom: 20,
      attribution: "衛星：地政總署",
    });
    const labels = L.tileLayer("https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/label/hk/tc/WGS84/{z}/{x}/{y}.png", {
      maxZoom: 20,
      attribution: "地名：地政總署",
    }).addTo(map);
    const landuse = L.tileLayer.wms(
      "https://portal.csdi.gov.hk/server/services/common/pland_rcd_1634024370851_27769/MapServer/WMSServer",
      { layers: "LUM_end2021", format: "image/png", transparent: true, version: "1.1.1", opacity: 0.55 },
    );

    const slopes = L.geoJSON(story.slopes, {
      style: { color: "#c9842a", weight: 1, fillColor: "#e2a15a", fillOpacity: 0.25 },
      onEachFeature(feature, layer) {
        const props = feature.properties;
        layer.bindPopup(`<b>已登記斜坡</b><br>${escapeHtml(props.SLOPE_NO || "")}<br>${escapeHtml(props.LOCATION || "")}`);
      },
    });
    const veb = L.geoJSON(story.veb, {
      style: { color: "#2d8aa8", weight: 1.5, dashArray: "4 4", fillOpacity: 0.05 },
      onEachFeature(feature, layer) {
        layer.bindPopup(`<b>認可鄉村範圍</b><br>${escapeHtml(feature.properties.Title_TraditionalChinese)}`);
      },
    });
    const bbq = L.geoJSON(story.bbq, {
      pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
        radius: 6, color: "#fff", weight: 1, fillColor: "#d4534e", fillOpacity: 1,
      }),
      onEachFeature(feature, layer) {
        layer.bindPopup(`<b>${escapeHtml(feature.properties.SITE_NAME_TC)}</b><br>${escapeHtml(feature.properties.COUNTRY_PARK_TC)}`);
      },
    });
    const towers = L.geoJSON(story.towers, {
      pointToLayer(feature, latlng) {
        return L.marker(latlng, {
          icon: L.divIcon({
            className: "tower-pin",
            html: `<div class="tower-mark"><b>大電塔 ${escapeHtml(feature.properties.id)}</b><i></i></div>`,
            iconSize: [72, 36],
            iconAnchor: [36, 36],
          }),
          zIndexOffset: 500,
        });
      },
      onEachFeature(feature, layer) {
        const props = feature.properties;
        const latText = feature.geometry.coordinates[1].toFixed(6);
        const lngText = feature.geometry.coordinates[0].toFixed(6);
        layer.bindPopup(
          `<div class="pole-pop">`
          + `<strong>大電塔 ${escapeHtml(props.id)}</strong>`
          + `<p>400kV 高壓電塔，不是村內電線杆。村心${escapeHtml(props.bearing)}方約 ${props.meters} 米，靠近${escapeHtml(props.near)}。</p>`
          + `<table>`
          + `<tr><th>座標</th><td>${latText}, ${lngText}</td></tr>`
          + `</table>`
          + `</div>`,
          { className: "pole-popup", maxWidth: 300 },
        );
      },
    }).addTo(map);

    const markers = {};
    const poles = L.geoJSON(story.poles, {
      pointToLayer(feature, latlng) {
        const level = feature.properties.pressure;
        return L.circleMarker(latlng, {
          radius: level === "high" ? 12 : level === "medium" ? 10 : 9,
          color: "#fff",
          weight: 1.5,
          fillColor: COLOR[level],
          fillOpacity: 1,
        });
      },
      onEachFeature(feature, layer) {
        const props = feature.properties;
        markers[props.id] = layer;
        const latText = feature.geometry.coordinates[1].toFixed(6);
        const lngText = feature.geometry.coordinates[0].toFixed(6);
        layer.bindPopup(
          `<div class="pole-pop">`
          + `<strong>電線杆 ${escapeHtml(props.id)} · ${STATUS[props.pressure]}</strong>`
          + `<p>${escapeHtml(props.why)}</p>`
          + `<table>`
          + `<tr><th>地政編號</th><td>${escapeHtml(props.ib1000)}</td></tr>`
          + `<tr><th>座標</th><td>${latText}, ${lngText}</td></tr>`
          + `<tr><th>分數</th><td>${props.pressure_score}</td></tr>`
          + `<tr><th>最近斜坡</th><td>${props.slope_m == null ? "沒有" : `${props.slope_m} 米`}</td></tr>`
          + `<tr><th>最近燒烤場</th><td>${props.bbq_m == null ? "沒有" : `${props.bbq_m} 米`}</td></tr>`
          + `<tr><th>最近電線杆</th><td>${props.nn_m == null ? "沒有" : `${props.nn_m} 米`}</td></tr>`
          + `<tr><th>鄉村界</th><td>${props.in_village ? "十八鄉大棠界內" : "界外"}</td></tr>`
          + `</table>`
          + `<button type="button" class="view-pole" data-view="${escapeHtml(props.id)}">查看這個電線桿</button>`
          + `</div>`,
          { className: "pole-popup", maxWidth: 320, autoPanPadding: [24, 24] },
        );
        layer.on("click", () => showPole(props.id));
        if (props.pressure === "high") {
          layer.bindTooltip(`有問題 ${props.id}`, {
            permanent: true,
            direction: "top",
            className: "problem-tip",
            offset: [0, -6],
          });
        }
      },
    }).addTo(map);

    const groups = { slopes, veb, towers, bbq, labels, landuse, imagery };
    function setLayer(key, visible) {
      const layer = groups[key];
      const box = left.querySelector(`input[data-layer="${key}"]`);
      if (key === "imagery") {
        if (visible) {
          if (map.hasLayer(basemap)) {
            map.removeLayer(basemap);
          }
          imagery.addTo(map);
          imagery.bringToBack();
        } else {
          if (map.hasLayer(imagery)) {
            map.removeLayer(imagery);
          }
          if (!map.hasLayer(basemap)) {
            basemap.addTo(map);
            basemap.bringToBack();
          }
        }
      } else if (visible && !map.hasLayer(layer)) {
        layer.addTo(map);
        if (key === "landuse" || key === "labels") {
          labels.bringToFront();
        }
      } else if (!visible && map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
      if (box) {
        box.checked = visible;
      }
    }

    function showProblemsOnly(onlyProblems) {
      poles.eachLayer((marker) => {
        const level = marker.feature.properties.pressure;
        const visible = !onlyProblems || level !== "low";
        marker.setStyle({
          opacity: visible ? 1 : 0,
          fillOpacity: visible ? 1 : 0,
        });
        if (marker.getTooltip()) {
          marker.setTooltipContent(visible && level === "high" ? `有問題 ${marker.feature.properties.id}` : "");
          if (visible && level === "high") {
            marker.openTooltip();
          } else {
            marker.closeTooltip();
          }
        }
      });
    }

    function fitAll() {
      map.invalidateSize();
      map.fitBounds(L.featureGroup([poles, towers]).getBounds().pad(0.14));
    }

    function fitProblems() {
      map.invalidateSize();
      const group = L.featureGroup(problems.map((item) => markers[item.id]));
      map.fitBounds(group.getBounds().pad(0.45));
    }

    function problemList() {
      return `
        <h2>有問題的電線杆</h2>
        <div class="counts">
          <div class="count high"><b>${stats.levels.high}</b><span>有問題</span></div>
          <div class="count medium"><b>${stats.levels.medium}</b><span>留意</span></div>
          <div class="count"><b>${stats.levels.low}</b><span>正常</span></div>
        </div>
        <ul class="pole-list">
          ${problems.map((item) => `
            <li><button type="button" data-pole="${item.id}">
              <strong>杆 ${item.id}</strong>
              <small>分數 ${item.pressure_score} · 斜坡 ${item.slope_m} 米</small>
            </button></li>
          `).join("")}
        </ul>
        <p class="loading">紅色標籤是要先巡的 ${stats.levels.high} 支。橙色是留意。藍色是正常。等級來自位置推斷，還未用鏡頭逐支覆核。</p>
      `;
    }

    function notesPanel() {
      return `
        <div class="note">
          <h2>說明</h2>
          <p>133 支電線杆來自地政總署 iB1000，都在大棠村心 400 米內。紅色「有問題」是分數 45 或以上的 ${stats.levels.high} 支：${problems.map((item) => item.id).join("、")}。</p>
          <h3>怎樣判定有問題</h3>
          <ul>
            <li>靠近已登記斜坡會加分。</li>
            <li>靠近大欖郊野公園的大棠燒烤場會加分。</li>
            <li>離開其他電線杆較遠會加分。</li>
          </ul>
          <h3>分布</h3>
          <p>杆與杆平均相距 ${stats.mean_nn_m} 米，最近鄰指數 ${stats.nn_ratio}。村心以南的中或高壓力佔 ${Math.round(stats.medium_or_high_south * 100)}%，以北佔 ${Math.round(stats.medium_or_high_north * 100)}%。</p>
          <h3>局限</h3>
          <p>這不是鏡頭已經看到的樹患。CSDI 的郊野公園層是名稱點，所以用公園內的燒烤場代表東南邊緣。大電塔是 400kV 高壓塔，和村內電線杆不同。查看電線杆時的街景是地政總署街景 360，拍攝點在行車路上。</p>
        </div>
      `;
    }

    function layerPanel() {
      return `
        <div class="note">
          <h2>圖層</h2>
          <ul>
            <li>電線杆：地政總署 iB1000</li>
            <li>斜坡：土木工程拓展署已登記人造斜坡</li>
            <li>燒烤場：漁農自然護理署，位於大欖郊野公園</li>
            <li>鄉村範圍：地政總署認可鄉村範圍</li>
            <li>土地利用：規劃署 2021 年格網</li>
            <li>大電塔 A 至 D：平台實地對位的 400kV 高壓塔</li>
          </ul>
          <p>在左邊勾選圖層。底圖預設是地政總署彩色地圖。</p>
        </div>
      `;
    }

    const panels = {
      spread: problemList,
      problem: problemList,
      layers: layerPanel,
      notes: notesPanel,
    };
    const polesById = Object.fromEntries(story.poles.features.map((feature) => [feature.properties.id, {
      ...feature.properties,
      lat: feature.geometry.coordinates[1],
      lng: feature.geometry.coordinates[0],
    }]));
    let currentTab = "spread";
    let currentPoleId = "";
    const streetDock = document.getElementById("street-dock");
    const streetReturn = document.getElementById("street-return");
    const streetTitle = document.getElementById("street-dock-title");
    const streetNoteDock = document.getElementById("street-dock-note");
    const STREETSCAPE_KEY = "3967f8f365694e0798af3e7678509421";
    let streetscape = null;
    let streetscapePromise = null;
    let panoPack = null;
    let walkHeading = 0;
    const panoReady = fetch("data/panos.json?v=2")
      .then((response) => response.json())
      .then((data) => {
        panoPack = data;
      });
    proj4.defs(
      "EPSG:2326",
      "+proj=tmerc +lat_0=22.31213333333334 +lon_0=114.1785555555556 +k=1 +x_0=836694.05 +y_0=819069.8 +ellps=intl +towgs84=-162.619,-276.959,-161.764,0.067753,-2.24365,-1.15883,-1.09425 +units=m +no_defs",
    );
    const originalFetch = window.fetch.bind(window);

    function recordToPano(row) {
      return {
        panoId: row[3],
        layerId: row[9],
        panoName: row[4],
        url: panoPack.urls[row[8]],
        z: row[2],
        rotationX: row[5],
        rotationY: row[6],
        rotationZ: row[7],
        geom: JSON.stringify({ type: "Point", coordinates: [row[0], row[1], row[2]] }),
      };
    }

    function nearestRecord(lat, lng) {
      const found = nearbyRecords(lat, lng, 1, 80);
      return found[0] || null;
    }

    function nearbyRecords(lat, lng, limit, radius) {
      if (!panoPack) {
        return [];
      }
      const found = [];
      for (const row of panoPack.panos) {
        const distance = distanceMeters(lat, lng, row[1], row[0]);
        if (distance <= radius) {
          found.push({ row, distance });
        }
      }
      found.sort((a, b) => a.distance - b.distance);
      return found.slice(0, limit).map((item) => item.row);
    }

    function requestLatLng(body) {
      if (!Number.isFinite(body.x) || !Number.isFinite(body.y)) {
        return null;
      }
      if (Math.abs(body.x) <= 180 && Math.abs(body.y) <= 90) {
        return { lng: body.x, lat: body.y };
      }
      const [lng, lat] = proj4("EPSG:2326", "EPSG:4326", [body.x, body.y]);
      return { lng, lat };
    }

    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (String(url).includes("GetFeatureInfo") && String(url).includes("VMMS_PT")) {
        const response = await originalFetch(input, init);
        const data = await response.json();
        if (data.features && data.features.length) {
          return new Response(JSON.stringify(data), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        const bbox = new URL(url, window.location.href).searchParams.get("BBOX");
        const parts = bbox ? bbox.split(",").map(Number) : [];
        const point = parts.length === 4
          ? { lng: (parts[0] + parts[2]) / 2, lat: (parts[1] + parts[3]) / 2 }
          : null;
        const row = point ? nearestRecord(point.lat, point.lng) : null;
        const features = row ? [{
          type: "Feature",
          geometry: { type: "Point", coordinates: [row[0], row[1], row[2]] },
          properties: {},
        }] : [];
        return new Response(JSON.stringify({ type: "FeatureCollection", features }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("/sys/pano/search/nearby")) {
        let body = {};
        try {
          body = JSON.parse((init && init.body) || "{}");
        } catch (error) {
          body = {};
        }
        const point = panoPack ? requestLatLng(body) : null;
        const rows = point ? nearbyRecords(point.lat, point.lng, 15, 30) : [];
        return new Response(JSON.stringify({
          msg: "Success",
          code: 0,
          data: rows.map(recordToPano),
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return originalFetch(input, init);
    };

    function meters(value) {
      return value == null ? "沒有" : `${value} 米`;
    }

    function distanceMeters(aLat, aLng, bLat, bLng) {
      const earth = 6371000;
      const p1 = aLat * Math.PI / 180;
      const p2 = bLat * Math.PI / 180;
      const dLat = (bLat - aLat) * Math.PI / 180;
      const dLng = (bLng - aLng) * Math.PI / 180;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dLng / 2) ** 2;
      return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    function showPoleData(pole, extra) {
      const status = STATUS[pole.pressure];
      right.innerHTML = `
        <button type="button" class="back-list" data-back>返回名單</button>
        <h2 class="pole-head">電線杆 ${escapeHtml(pole.id)}</h2>
        <p class="pole-status ${pole.pressure}">${status}</p>
        <button type="button" class="view-pole" data-view="${escapeHtml(pole.id)}">查看這個電線桿</button>
        <h3>情況</h3>
        <p class="pole-why">${escapeHtml(pole.why)}</p>
        <table class="pole-data">
          <tr><th>狀態</th><td>${status}</td></tr>
          <tr><th>分數</th><td>${pole.pressure_score}</td></tr>
          <tr><th>地政編號</th><td>${escapeHtml(pole.ib1000)}</td></tr>
          <tr><th>最近斜坡</th><td>${meters(pole.slope_m)}</td></tr>
          <tr><th>最近燒烤場</th><td>${meters(pole.bbq_m)}</td></tr>
          <tr><th>最近電線杆</th><td>${meters(pole.nn_m)}</td></tr>
          <tr><th>鄉村界</th><td>${pole.in_village ? "十八鄉大棠界內" : "界外"}</td></tr>
          <tr><th>座標</th><td>${pole.lat.toFixed(6)}, ${pole.lng.toFixed(6)}</td></tr>
        </table>
        <p class="loading">${escapeHtml(extra)}</p>
      `;
    }

    function showPole(id) {
      const pole = polesById[id];
      const marker = markers[id];
      if (!pole || !marker) {
        return;
      }
      currentPoleId = id;
      map.setView(marker.getLatLng(), 18);
      showPoleData(pole, "這是位置推斷，還沒有用鏡頭逐支覆核。按「查看這個電線桿」會把街景放到中間。");
      marker.openPopup();
    }

    function panoBox(lat, lng, meters) {
      const latPad = meters / 111320;
      const lngPad = meters / (111320 * Math.cos(lat * Math.PI / 180));
      return [lng - lngPad, lat - latPad, lng + lngPad, lat + latPad];
    }

    async function nearestPano(lat, lng) {
      for (const radius of [80, 160, 320]) {
        const [west, south, east, north] = panoBox(lat, lng, radius);
        const url = "https://3d.map.gov.hk/geoserver/cite/wfs?service=WFS&version=1.0.0&request=GetFeature"
          + "&typeName=cite:VMMS_PT&outputFormat=application/json&srsName=EPSG:4326"
          + `&bbox=${west},${south},${east},${north},EPSG:4326&maxFeatures=300`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("街景位置查詢失敗");
        }
        const data = await response.json();
        let best = null;
        for (const feature of data.features || []) {
          const [featureLng, featureLat] = feature.geometry.coordinates;
          const distance = distanceMeters(lat, lng, featureLat, featureLng);
          if (!best || distance < best.distance) {
            best = {
              lat: featureLat,
              lng: featureLng,
              distance,
              date: String(feature.properties?.dateStr || "").replace(/Z$/, ""),
            };
          }
        }
        if (best) {
          return best;
        }
      }
      return null;
    }

    async function gotoSpot(sdk, spot) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        let result = null;
        try {
          result = await sdk.goto(spot.lng, spot.lat);
        } catch (error) {
          result = null;
        }
        const pos = sdk.getPosition();
        if (result && result.status === 1) {
          return { lat: spot.lat, lng: spot.lng };
        }
        if (pos && pos.lat > 22 && pos.lat < 23 && pos.lng > 113 && pos.lng < 115) {
          return pos;
        }
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      return null;
    }

    function ensureStreetscape() {
      if (streetscape) {
        return Promise.resolve(streetscape);
      }
      if (!streetscapePromise) {
        streetscapePromise = import("https://3d.map.gov.hk/mapviewer/files/mms-api/mms-sdk.module.min.js")
          .then((sdk) => sdk.init({
            containerId: "street-dock-view",
            key: STREETSCAPE_KEY,
          }).then(() => {
            streetscape = sdk;
            sdk.setOnHeadingChangeListener((value) => {
              const heading = typeof value === "number" ? value : Number(value && (value.heading ?? value));
              if (Number.isFinite(heading)) {
                walkHeading = heading;
              }
            });
            return sdk;
          }))
          .catch((error) => {
            streetscapePromise = null;
            throw error;
          });
      }
      return streetscapePromise;
    }

    function aimStreetscape(pole) {
      streetTitle.textContent = `街景 360 · 電線杆 ${pole.id}`;
      streetNoteDock.textContent = "正在對準這支電線杆…";
      showPoleData(pole, "這是位置推斷，還沒有用鏡頭逐支覆核。街景正在放到中間。");
      Promise.all([ensureStreetscape(), nearestPano(pole.lat, pole.lng), panoReady]).then(async ([sdk, spot]) => {
        if (currentPoleId !== pole.id) {
          return;
        }
        const local = nearestRecord(pole.lat, pole.lng);
        const target = local ? {
          lat: local[1],
          lng: local[0],
          distance: distanceMeters(pole.lat, pole.lng, local[1], local[0]),
          date: spot && spot.date,
        } : spot;
        if (!target) {
          streetNoteDock.textContent = "這附近沒有街景 360 拍攝點。";
          showPoleData(pole, "這是位置推斷，還沒有用鏡頭逐支覆核。這附近沒有街景 360 拍攝點。");
          return;
        }
        const arrived = await gotoSpot(sdk, target);
        if (currentPoleId !== pole.id) {
          return;
        }
        if (!arrived) {
          streetNoteDock.textContent = "街景 360 暫時對不準這支杆。";
          showPoleData(pole, "這是位置推斷，還沒有用鏡頭逐支覆核。街景 360 暫時對不準這支杆。");
          return;
        }
        const opened = nearestRecord(target.lat, target.lng);
        if (opened) {
          walkHeading = (-(opened[7] * 180 / Math.PI + 90) % 360 + 360) % 360;
        }
        resizeStreetscape();
        const when = target.date ? `，${target.date}` : "";
        const line = `拍攝點距這支杆約 ${Math.round(target.distance)} 米${when}。拖動可環視，前進後退可沿路移動。`;
        streetNoteDock.textContent = line;
        showPoleData(pole, `這是位置推斷，還沒有用鏡頭逐支覆核。${line}`);
      }).catch(() => {
        if (currentPoleId === pole.id) {
          streetNoteDock.textContent = "街景 360 載入失敗。";
        }
      });
    }

    function resizeStreetscape() {
      const view = document.getElementById("street-dock-view");
      const canvas = view.querySelector("canvas");
      const width = view.clientWidth;
      const height = view.clientHeight;
      if (canvas && width && height) {
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      window.dispatchEvent(new Event("resize"));
    }

    function setStreetFull(full) {
      streetDock.classList.toggle("is-full", full);
      streetReturn.hidden = !full;
      mapTitle.hidden = full;
      requestAnimationFrame(() => {
        resizeStreetscape();
        map.invalidateSize();
      });
    }

    function openPoleView(id) {
      const pole = polesById[id];
      const marker = markers[id];
      if (!pole || !marker) {
        return;
      }
      currentPoleId = id;
      map.closePopup();
      setStreetFull(true);
      aimStreetscape(pole);
    }

    function bearingDegrees(fromLat, fromLng, toLat, toLng) {
      const lat1 = fromLat * Math.PI / 180;
      const lat2 = toLat * Math.PI / 180;
      const delta = (toLng - fromLng) * Math.PI / 180;
      const y = Math.sin(delta) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(delta);
      return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }

    function stepStreet(direction) {
      if (!streetscape || !panoPack) {
        return;
      }
      const pos = streetscape.getPosition();
      if (!pos || !Number.isFinite(pos.lat) || Math.abs(pos.lat) < 1) {
        return;
      }
      const heading = (walkHeading + (direction < 0 ? 180 : 0) + 360) % 360;
      let best = null;
      for (const row of panoPack.panos) {
        const distance = distanceMeters(pos.lat, pos.lng, row[1], row[0]);
        if (distance < 2.5 || distance > 22) {
          continue;
        }
        let turn = Math.abs(bearingDegrees(pos.lat, pos.lng, row[1], row[0]) - heading);
        if (turn > 180) {
          turn = 360 - turn;
        }
        if (turn > 55) {
          continue;
        }
        if (!best || distance < best.distance) {
          best = { row, distance };
        }
      }
      if (!best) {
        return;
      }
      walkHeading = (-(best.row[7] * 180 / Math.PI + 90) % 360 + 360) % 360;
      streetscape.goto(best.row[0], best.row[1]);
    }

    function showTab(name) {
      setStreetFull(false);
      document.querySelectorAll(".tab").forEach((button) => {
        button.classList.toggle("active", button.dataset.tab === name);
      });
      currentTab = name;
      right.innerHTML = panels[name]();
      const onlyProblems = name === "problem";
      showProblemsOnly(onlyProblems);
      mapTitle.textContent = onlyProblems ? "大棠村 · 有問題的電線杆" : "大棠村電線杆分布";
      if (onlyProblems) {
        fitProblems();
      } else if (name === "spread") {
        fitAll();
      }
    }

    right.addEventListener("click", (event) => {
      if (event.target.closest("[data-back]")) {
        showTab(currentTab);
        return;
      }
      const button = event.target.closest("button[data-pole]");
      if (!button) {
        return;
      }
      showPole(button.dataset.pole);
    });

    document.addEventListener("click", (event) => {
      const view = event.target.closest(".view-pole");
      if (!view || !view.dataset.view) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      openPoleView(view.dataset.view);
    }, true);

    streetReturn.addEventListener("click", () => {
      setStreetFull(false);
    });

    document.getElementById("street-forward").addEventListener("click", () => stepStreet(1));
    document.getElementById("street-back").addEventListener("click", () => stepStreet(-1));

    left.addEventListener("change", (event) => {
      const box = event.target.closest("input[data-layer]");
      if (!box) {
        return;
      }
      setLayer(box.dataset.layer, box.checked);
    });

    document.querySelector(".tabs").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-tab]");
      if (button) {
        showTab(button.dataset.tab);
      }
    });

    showTab("spread");
  }
})();
