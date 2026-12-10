(function initPilotExplore() {
  if (window.__pilotExploreReady) {
    return;
  }
  window.__pilotExploreReady = true;

  const LIGHT_INNER_M = 28;
  const LIGHT_OUTER_M = 85;
  const STEP_MS = 420;

  const PLANTS = [
    { poleId: "008", level: "critical", desc: "雜草過密" },
    { poleId: "021", level: "noncritical", desc: "路邊草叢" },
    { poleId: "036", level: "critical", desc: "枯樹區" },
    { poleId: "047", level: "noncritical", desc: "未修剪樹枝" },
    { poleId: "070", level: "critical", desc: "樹枝靠近電線" },
    { poleId: "088", level: "noncritical", desc: "視線受阻" },
    { poleId: "104", level: "critical", desc: "密集灌木" },
    { poleId: "121", level: "noncritical", desc: "圍欄旁雜草" },
  ];

  function boot() {
    const ids = [
      "pilot-explore-open",
      "pilot-explore",
      "pilot-explore-close",
      "pilot-village",
      "pilot-status",
      "pilot-percent",
      "pilot-poles",
      "pilot-critical",
      "pilot-noncritical",
      "pilot-gps",
      "pilot-progress",
      "pilot-start",
      "pilot-pause",
      "pilot-reset",
      "pilot-step",
      "pilot-export",
      "pilot-map",
      "pilot-map-empty",
    ];
    const nodes = {};
    let missing = false;
    ids.forEach((id) => {
      const node = document.getElementById(id);
      if (!node) {
        console.warn(`飛手探索版缺少 #${id}`);
        missing = true;
        return;
      }
      nodes[id] = node;
    });
    if (missing) {
      return;
    }

    const openBtn = nodes["pilot-explore-open"];
    const overlay = nodes["pilot-explore"];
    const closeBtn = nodes["pilot-explore-close"];
    const village = nodes["pilot-village"];
    const statusEl = nodes["pilot-status"];
    const percentEl = nodes["pilot-percent"];
    const polesEl = nodes["pilot-poles"];
    const criticalEl = nodes["pilot-critical"];
    const noncriticalEl = nodes["pilot-noncritical"];
    const gpsEl = nodes["pilot-gps"];
    const progressEl = nodes["pilot-progress"];
    const startBtn = nodes["pilot-start"];
    const pauseBtn = nodes["pilot-pause"];
    const resetBtn = nodes["pilot-reset"];
    const stepBtn = nodes["pilot-step"];
    const exportBtn = nodes["pilot-export"];
    const mapNode = nodes["pilot-map"];
    const emptyNote = nodes["pilot-map-empty"];

    let poles = [];
    let center = { lat: 22.417445, lng: 114.023785 };
    let exploreMap = null;
    let fog = null;
    let poleMarkers = [];
    let plantMarkers = [];
    let droneMarker = null;

    const state = {
      mode: "idle",
      timer: 0,
      moved: false,
      pos: { lat: center.lat, lng: center.lng },
      explored: new Set(),
      currentId: "",
    };

    function pad2(value) {
      return String(value).padStart(2, "0");
    }

    function metersBetween(a, b) {
      const north = (a.lat - b.lat) * 111320;
      const east = (a.lng - b.lng) * 111320 * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
      return Math.hypot(north, east);
    }

    function mapsReady() {
      return Boolean(window.google && window.google.maps);
    }

    function loadVillage() {
      const pack = window.SMARTPOLE_MAP;
      if (village.value === "大棠村" && pack && Array.isArray(pack.poles)) {
        center = { lat: pack.center.lat, lng: pack.center.lng };
        poles = pack.poles.map((pole) => ({ id: pole.id, lat: pole.lat, lng: pole.lng }));
      } else {
        center = pack && pack.center
          ? { lat: pack.center.lat, lng: pack.center.lng }
          : { lat: 22.417445, lng: 114.023785 };
        poles = [];
      }
    }

    function poleIcon(lit) {
      return {
        path: google.maps.SymbolPath.CIRCLE,
        scale: lit ? 6.5 : 4.6,
        fillColor: lit ? "#eaff6a" : "#07080a",
        fillOpacity: 1,
        strokeColor: lit ? "#ffffff" : "#b7c0b0",
        strokeWeight: lit ? 2 : 1.6,
      };
    }

    function plantIcon(level) {
      return {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 5,
        fillColor: level === "critical" ? "#ff2d2d" : "#ffe14a",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 1,
      };
    }

    function droneIcon() {
      return {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 9,
        fillColor: "#3aa0ff",
        fillOpacity: 0.35,
        strokeColor: "#8ecbff",
        strokeWeight: 3,
      };
    }

    function clearMarkers() {
      poleMarkers.forEach((marker) => marker.setMap(null));
      plantMarkers.forEach((marker) => marker.setMap(null));
      if (droneMarker) {
        droneMarker.setMap(null);
      }
      poleMarkers = [];
      plantMarkers = [];
      droneMarker = null;
    }

    function buildMarkers() {
      clearMarkers();
      if (!exploreMap) {
        return;
      }
      poleMarkers = poles.map((pole) => {
        const marker = new google.maps.Marker({
          position: { lat: pole.lat, lng: pole.lng },
          map: exploreMap,
          title: `電線桿 ${pole.id} · 未探索`,
          icon: poleIcon(false),
          zIndex: 3,
        });
        marker.addListener("click", () => visit(pole));
        return marker;
      });
      plantMarkers = PLANTS.map((plant) => {
        const pole = poles.find((item) => item.id === plant.poleId);
        if (!pole) {
          return null;
        }
        return new google.maps.Marker({
          position: { lat: pole.lat, lng: pole.lng + 0.00012 },
          map: exploreMap,
          title: `${plant.level === "critical" ? "危急植被" : "非危急植被"} · ${plant.desc}`,
          icon: plantIcon(plant.level),
          visible: false,
          zIndex: 4,
        });
      }).filter(Boolean);
      droneMarker = new google.maps.Marker({
        position: center,
        map: exploreMap,
        title: "無人機",
        icon: droneIcon(),
        visible: false,
        zIndex: 6,
      });
    }

    function metersToPx(meters, lat) {
      const zoom = exploreMap.getZoom() || 17;
      const metersPerPixel = 156543.03392 * Math.cos(lat * Math.PI / 180) / (2 ** zoom);
      return meters / metersPerPixel;
    }

    function paintFog() {
      if (!fog || !fog.canvas || !fog.getProjection() || !exploreMap) {
        return;
      }
      const projection = fog.getProjection();
      const bounds = exploreMap.getBounds();
      if (!bounds) {
        return;
      }
      const sw = projection.fromLatLngToDivPixel(bounds.getSouthWest());
      const ne = projection.fromLatLngToDivPixel(bounds.getNorthEast());
      const left = Math.min(sw.x, ne.x);
      const top = Math.min(sw.y, ne.y);
      const width = Math.max(1, Math.abs(ne.x - sw.x));
      const height = Math.max(1, Math.abs(sw.y - ne.y));
      const canvas = fog.canvas;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(5, 6, 10, 0.94)";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "destination-out";
      poles.forEach((pole) => {
        if (!state.explored.has(pole.id)) {
          return;
        }
        const point = projection.fromLatLngToDivPixel(new google.maps.LatLng(pole.lat, pole.lng));
        const x = point.x - left;
        const y = point.y - top;
        const outer = metersToPx(LIGHT_OUTER_M, pole.lat);
        const inner = Math.min(outer * 0.45, Math.max(10, metersToPx(LIGHT_INNER_M, pole.lat)));
        const glow = ctx.createRadialGradient(x, y, inner, x, y, outer);
        glow.addColorStop(0, "rgba(0,0,0,1)");
        glow.addColorStop(0.58, "rgba(0,0,0,0.9)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, outer, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";
    }

    function fitVillage() {
      if (!exploreMap || poles.length === 0) {
        return;
      }
      const bounds = new google.maps.LatLngBounds();
      poles.forEach((pole) => bounds.extend({ lat: pole.lat, lng: pole.lng }));
      exploreMap.fitBounds(bounds, 40);
    }

    function ensureMap() {
      if (!mapsReady() || poles.length === 0) {
        return false;
      }
      if (!exploreMap) {
        exploreMap = new google.maps.Map(mapNode, {
          center,
          zoom: 17,
          mapTypeId: "hybrid",
          backgroundColor: "#05060a",
          gestureHandling: "greedy",
          clickableIcons: false,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        });
        fog = new google.maps.OverlayView();
        fog.onAdd = function onAdd() {
          this.canvas = document.createElement("canvas");
          this.canvas.style.position = "absolute";
          this.canvas.style.pointerEvents = "none";
          this.getPanes().overlayLayer.appendChild(this.canvas);
        };
        fog.draw = function draw() {
          paintFog();
        };
        fog.onRemove = function onRemove() {
          if (this.canvas) {
            this.canvas.remove();
            this.canvas = null;
          }
        };
        fog.setMap(exploreMap);
        buildMarkers();
        fitVillage();
      }
      google.maps.event.trigger(exploreMap, "resize");
      return true;
    }

    function syncMarkers() {
      poleMarkers.forEach((marker, index) => {
        const pole = poles[index];
        if (!pole) {
          return;
        }
        const lit = state.explored.has(pole.id);
        marker.setIcon(poleIcon(lit));
        marker.setTitle(`電線桿 ${pole.id} · ${lit ? "已開亮" : "未探索"}`);
        marker.setZIndex(state.currentId === pole.id ? 5 : 3);
      });
      plantMarkers.forEach((marker) => {
        const title = marker.getTitle() || "";
        const plant = PLANTS.find((item) => title.includes(item.desc));
        marker.setVisible(Boolean(plant) && state.explored.has(plant.poleId));
      });
      if (droneMarker) {
        droneMarker.setPosition(state.pos);
        droneMarker.setVisible(state.moved);
      }
    }

    function showBoard() {
      const ready = poles.length > 0 && mapsReady();
      mapNode.hidden = !ready;
      emptyNote.hidden = ready;
      if (!ready) {
        emptyNote.textContent = poles.length === 0
          ? "這條村尚未載入電線杆"
          : "Google 地圖尚未就緒";
      }
    }

    function stopTimer() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = 0;
      }
    }

    function nextPole() {
      let best = null;
      let bestDistance = Infinity;
      poles.forEach((pole) => {
        if (state.explored.has(pole.id)) {
          return;
        }
        const distance = metersBetween(state.pos, pole);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = pole;
        }
      });
      return best;
    }

    function paint() {
      showBoard();
      syncMarkers();
      paintFog();
      const total = poles.length;
      const done = state.explored.size;
      const percent = total === 0 ? 0 : Math.round((done / total) * 100);
      const critical = PLANTS.filter((plant) => plant.level === "critical" && state.explored.has(plant.poleId)).length;
      const noncritical = PLANTS.filter((plant) => plant.level === "noncritical" && state.explored.has(plant.poleId)).length;
      const statusText = state.mode === "running"
        ? "探索中"
        : state.mode === "paused"
          ? "已暫停"
          : state.mode === "done"
            ? "探索完成"
            : "待命";

      statusEl.textContent = statusText;
      statusEl.classList.toggle("is-run", state.mode === "running");
      statusEl.classList.toggle("is-pause", state.mode === "paused");
      statusEl.classList.toggle("is-done", state.mode === "done");
      percentEl.textContent = `${percent}%`;
      progressEl.style.width = `${percent}%`;
      polesEl.textContent = `${pad2(done)} / ${pad2(total)}`;
      criticalEl.textContent = String(village.value === "大棠村" ? critical : 0);
      noncriticalEl.textContent = String(village.value === "大棠村" ? noncritical : 0);
      gpsEl.textContent = state.moved
        ? `${village.value} · ${state.pos.lat.toFixed(6)}, ${state.pos.lng.toFixed(6)}`
        : "尚未定位";

      const finished = total > 0 && done >= total;
      startBtn.disabled = state.mode === "running" || finished || total === 0;
      pauseBtn.disabled = state.mode !== "running";
      stepBtn.disabled = state.mode === "paused" || finished || total === 0;
    }

    function visit(pole) {
      state.pos = { lat: pole.lat, lng: pole.lng };
      state.moved = true;
      state.currentId = pole.id;
      state.explored.add(pole.id);
      if (exploreMap) {
        exploreMap.panTo({ lat: pole.lat, lng: pole.lng });
      }
      if (poles.length > 0 && state.explored.size >= poles.length) {
        state.mode = "done";
        stopTimer();
      }
      paint();
    }

    function resetMap() {
      stopTimer();
      state.mode = "idle";
      state.moved = false;
      state.pos = { lat: center.lat, lng: center.lng };
      state.explored = new Set();
      state.currentId = "";
      if (!overlay.hidden) {
        ensureMap();
      }
      if (exploreMap && poles.length > 0) {
        fitVillage();
      }
      paint();
    }

    function openOverlay() {
      overlay.hidden = false;
      document.body.classList.add("pilot-open");
      closeBtn.focus();
      requestAnimationFrame(() => {
        ensureMap();
        paint();
      });
    }

    function closeOverlay() {
      if (state.mode === "running") {
        state.mode = "paused";
        stopTimer();
        paint();
      }
      overlay.hidden = true;
      document.body.classList.remove("pilot-open");
      openBtn.focus();
    }

    function step() {
      if (state.mode === "paused") {
        console.warn("飛手探索版已暫停，請先按開始探索。");
        return;
      }
      const pole = nextPole();
      if (!pole) {
        state.mode = poles.length ? "done" : "idle";
        stopTimer();
        paint();
        return;
      }
      visit(pole);
    }

    openBtn.addEventListener("click", openOverlay);
    closeBtn.addEventListener("click", closeOverlay);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !overlay.hidden) {
        closeOverlay();
      }
    });
    startBtn.addEventListener("click", () => {
      if (state.mode === "running" || poles.length === 0 || state.explored.size >= poles.length) {
        return;
      }
      ensureMap();
      state.mode = "running";
      stopTimer();
      step();
      if (state.mode === "running") {
        state.timer = window.setInterval(step, STEP_MS);
      }
    });
    pauseBtn.addEventListener("click", () => {
      if (state.mode !== "running") {
        return;
      }
      state.mode = "paused";
      stopTimer();
      paint();
    });
    resetBtn.addEventListener("click", resetMap);
    stepBtn.addEventListener("click", () => {
      ensureMap();
      step();
    });
    village.addEventListener("change", () => {
      loadVillage();
      if (exploreMap) {
        clearMarkers();
        exploreMap = null;
        if (fog) {
          fog.setMap(null);
          fog = null;
        }
        mapNode.replaceChildren();
      }
      resetMap();
    });
    exportBtn.addEventListener("click", () => {
      console.log("飛手探索紀錄", {
        village: village.value,
        status: statusEl.textContent,
        progress: percentEl.textContent,
        poles: polesEl.textContent,
        critical: criticalEl.textContent,
        noncritical: noncriticalEl.textContent,
        gps: gpsEl.textContent,
      });
    });

    const board = mapNode.parentElement;
    if (board && typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        if (!overlay.hidden && exploreMap) {
          google.maps.event.trigger(exploreMap, "resize");
          paintFog();
        }
      });
      observer.observe(board);
    }

    loadVillage();
    resetMap();
    if (!mapsReady()) {
      const wait = window.setInterval(() => {
        if (!mapsReady()) {
          return;
        }
        clearInterval(wait);
        if (!overlay.hidden) {
          ensureMap();
          paint();
        }
      }, 300);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}());
