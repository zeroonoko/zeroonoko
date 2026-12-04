/* 北魏枭雄 · 六镇风起 — 舆图 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = BW.Utils;
  const S = BW.State;
  const M = (BW.Map = {});

  const MAP_W = 1600;
  const MAP_H = 920;
  const REGION_COLORS = {
    朔漠: '#96915a',
    河套: '#a08d58',
    代北: '#8d7051',
    幽燕: '#6e7b69',
    河北: '#9a7c50',
    河南: '#a48655',
    并州: '#8d6f50',
    关中: '#a58455',
    陇右: '#9b7d55',
    河西: '#ad8b59',
    荆襄: '#58725c',
    巴蜀: '#4e7259',
    江东: '#4f7072',
    淮南: '#627c5e',
  };
  const LON_MIN = 93.7;
  const LON_MAX = 122.2;
  const LAT_MIN = 29.1;
  const LAT_MAX = 43.2;
  const PAD = 48;

  let canvas, ctx, st = null;
  let dpr = 1;
  let w = 0, h = 0;
  let view = { scale: 0.6, panX: 0, panY: 0 };
  let baseFit = 0.5;
  let selectedId = null;
  let hoverId = null;
  let raf = 0;
  let lastFrame = 0;
  let dragging = false;
  let dragStart = null;
  let didDrag = false;
  let fitDone = false;
  let anim = null;
  let march = null;
  let preview = null;
  const flashes = new Map();
  const hiddenLevels = new Set();
  M.showRoutes = true;
  M.showLabels = true;
  M.showFactions = true;
  let fitScaleCache = 0.6;

  M.ready = false;

  function lonToX(lon) {
    return ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W;
  }
  function latToY(lat) {
    return ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  }
  function cityPoint(city) {
    return { x: lonToX(city.lon), y: latToY(city.lat) };
  }
  function screenPoint(p) {
    return {
      x: (p.x - MAP_W / 2) * view.scale + w / 2 + view.panX,
      y: (p.y - MAP_H / 2) * view.scale + h / 2 + view.panY,
    };
  }
  function screenFromLonLat(lon, lat) {
    return screenPoint({ x: lonToX(lon), y: latToY(lat) });
  }
  function clampView() {
    const minScale = fitScaleCache * 0.65;
    const maxScale = fitScaleCache * 6.2;
    view.scale = U.clamp(view.scale, minScale, maxScale);
    const maxPanX = Math.max(0, (MAP_W * view.scale - w) / 2 + w * 0.22);
    const maxPanY = Math.max(0, (MAP_H * view.scale - h) / 2 + h * 0.22);
    view.panX = U.clamp(view.panX, -maxPanX, maxPanX);
    view.panY = U.clamp(view.panY, -maxPanY, maxPanY);
  }

  /* ------------------------------------------------------------------ */
  /* 初始化                                                             */
  /* ------------------------------------------------------------------ */
  M.init = function (el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    M.resize();
    bindEvents();
    U.bus.on('mapReveal', (payload) => {
      if (!payload || !payload.cities) return;
      payload.cities.forEach((id) => flashes.set(id, performance.now() + 4200));
      if (payload.cities.length >= 3 && st) {
        window.setTimeout(() => {
          if (st) M.fitCities(st.knownCities, true);
        }, 450);
      }
    });
    U.bus.on('cityChanged', (payload) => {
      if (payload?.city) flashes.set(payload.city.id, performance.now() + 3200);
    });
    U.bus.on('mapMarch', (payload) => {
      if (!payload) return;
      march = { ...payload, start: performance.now(), duration: 1600 };
    });
    window.addEventListener('resize', U.debounce(() => {
      M.resize();
    }, 100));
    if (!raf) loop(performance.now());
    M.ready = true;
  };

  M.resize = function () {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(280, rect.width);
    h = Math.max(240, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    baseFit = Math.min(w / MAP_W, h / MAP_H);
    fitScaleCache = baseFit;
    if (!fitDone && st) {
      fitDone = true;
      M.fitKnown(false);
    } else {
      clampView();
    }
  };

  M.setSelected = function (id) {
    selectedId = id || null;
  };

  M.setState = function (state, opts = {}) {
    const changedGame = st !== state;
    st = state;
    M.updateLegend();
    if (changedGame) {
      fitDone = false;
      if (w && h) M.fitKnown(false);
    } else if (opts.fit) {
      M.fitKnown(true);
    }
    if (st?.story?.focusCities) {
      st.story.focusCities.forEach((id) => {
        if (!flashes.has(id)) flashes.set(id, performance.now() + 3000);
      });
    }
  };

  M.refresh = function () {
    M.updateLegend();
  };

  /* ------------------------------------------------------------------ */
  /* 视图                                                               */
  /* ------------------------------------------------------------------ */
  M.fitKnown = function (animate = true) {
    if (!st) return;
    const ids = st.knownCities || [];
    M.fitCities(ids, animate);
  };

  M.fitCities = function (ids, animate = true) {
    if (!st) return;
    const cities = (ids || []).map((id) => S.getCity(st, id)).filter(Boolean);
    if (!cities.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    cities.forEach((c) => {
      const p = cityPoint(c);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    });
    const bw = Math.max(180, maxX - minX);
    const bh = Math.max(140, maxY - minY);
    const padding = Math.min(130, Math.max(55, w * 0.1));
    let scale = Math.min((w - padding * 2) / bw, (h - padding * 2) / bh);
    scale = U.clamp(scale, baseFit * 1.02, baseFit * 4.5);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const panX = -(cx - MAP_W / 2) * scale;
    const panY = -(cy - MAP_H / 2) * scale;
    if (animate) {
      anim = {
        from: { ...view },
        to: { scale, panX, panY },
        start: performance.now(),
        duration: 700,
      };
    } else {
      view = { scale, panX, panY };
      anim = null;
      clampView();
    }
  };

  M.focusCity = function (id, zoom = 1.8) {
    const c = S.getCity(st, id);
    if (!c) return;
    const p = cityPoint(c);
    const scale = U.clamp(baseFit * zoom, baseFit * 1.2, baseFit * 5.6);
    anim = {
      from: { ...view },
      to: {
        scale,
        panX: -(p.x - MAP_W / 2) * scale,
        panY: -(p.y - MAP_H / 2) * scale,
      },
      start: performance.now(),
      duration: 620,
    };
  };

  M.zoom = function (factor, cx = w / 2, cy = h / 2) {
    const prev = view.scale;
    const target = U.clamp(prev * factor, baseFit * 0.65, baseFit * 6.2);
    if (Math.abs(target - prev) < 0.0001) return;
    const wx = (cx - w / 2 - view.panX) / prev + MAP_W / 2;
    const wy = (cy - h / 2 - view.panY) / prev + MAP_H / 2;
    view.scale = target;
    view.panX = cx - w / 2 - (wx - MAP_W / 2) * target;
    view.panY = cy - h / 2 - (wy - MAP_H / 2) * target;
    clampView();
  };

  M.previewPath = function (ids) {
    preview = ids && ids.length ? ids : null;
  };
  M.clearPreview = function () {
    preview = null;
  };

  /* ------------------------------------------------------------------ */
  /* 事件                                                               */
  /* ------------------------------------------------------------------ */
  function localPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function nearestCity(pos, maxDist = 18) {
    if (!st) return null;
    let best = null;
    let bestD = maxDist * maxDist;
    st.knownCities.forEach((id) => {
      const c = S.getCity(st, id);
      if (!c) return;
      const p = screenPoint(cityPoint(c));
      const d = (p.x - pos.x) ** 2 + (p.y - pos.y) ** 2;
      if (d < bestD) { bestD = d; best = c; }
    });
    return best;
  }

  function bindEvents() {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const p = localPos(e);
      dragging = true;
      didDrag = false;
      dragStart = { pointer: p, panX: view.panX, panY: view.panY };
      canvas.setPointerCapture?.(e.pointerId);
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove', (e) => {
      const pos = localPos(e);
      if (dragging && dragStart) {
        const dx = pos.x - dragStart.pointer.x;
        const dy = pos.y - dragStart.pointer.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) didDrag = true;
        view.panX = dragStart.panX + dx;
        view.panY = dragStart.panY + dy;
        clampView();
        hideTooltip();
        return;
      }
      const city = nearestCity(pos);
      if (city?.id !== hoverId) {
        hoverId = city?.id || null;
        canvas.style.cursor = city ? 'pointer' : 'grab';
      }
      if (city) showTooltip(city, pos);
      else hideTooltip();
    });
    const endDrag = (e) => {
      if (!dragging) return;
      const pos = localPos(e);
      dragging = false;
      canvas.classList.remove('is-dragging');
      if (!didDrag) {
        const city = nearestCity(pos);
        if (city) M.selectCity(city.id);
      }
      dragStart = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', () => {
      dragging = false;
      canvas.classList.remove('is-dragging');
    });
    canvas.addEventListener('pointerleave', () => {
      hoverId = null;
      hideTooltip();
      if (!dragging) canvas.style.cursor = 'grab';
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = localPos(e);
      const factor = Math.pow(1.0016, -e.deltaY);
      M.zoom(factor, p.x, p.y);
      hideTooltip();
    }, { passive: false });
    canvas.addEventListener('dblclick', (e) => {
      e.preventDefault();
      const p = localPos(e);
      M.zoom(1.45, p.x, p.y);
    });
    M.toggleRoutes = function (force) { M.showRoutes = force != null ? !!force : !M.showRoutes; updateToolbar(); M.updateLegend(); };
    M.toggleLabels = function (force) { M.showLabels = force != null ? !!force : !M.showLabels; updateToolbar(); };
    M.toggleFactions = function (force) { M.showFactions = force != null ? !!force : !M.showFactions; updateToolbar(); M.updateLegend(); };
    const zIn = document.getElementById('map-zoom-in');
    const zOut = document.getElementById('map-zoom-out');
    const fit = document.getElementById('map-fit');
    const rBtn = document.getElementById('toggle-routes');
    const lBtn = document.getElementById('toggle-labels');
    const fBtn = document.getElementById('toggle-factions');
    zIn?.addEventListener('click', () => M.zoom(1.3));
    zOut?.addEventListener('click', () => M.zoom(1 / 1.3));
    fit?.addEventListener('click', () => M.fitKnown(true));
    rBtn?.addEventListener('click', () => M.toggleRoutes());
    lBtn?.addEventListener('click', () => M.toggleLabels());
    fBtn?.addEventListener('click', () => M.toggleFactions());
    updateToolbar();
  }

  function updateToolbar() {
    document.getElementById('toggle-routes')?.classList.toggle('active', M.showRoutes);
    document.getElementById('toggle-labels')?.classList.toggle('active', M.showLabels);
    document.getElementById('toggle-factions')?.classList.toggle('active', M.showFactions);
  }

  M.selectCity = function (id) {
    selectedId = id;
    if (BW.UI && BW.UI.selectCity) BW.UI.selectCity(id);
  };

  function showTooltip(city, pos) {
    const tip = document.getElementById('map-tooltip');
    if (!tip) return;
    const faction = S.faction(st, city.faction);
    const governor = city.governor === 'player' ? '<em>你的治下</em>' : '';
    const siege = city.siege ? '<span class="tip-war">围城中</span>' : '';
    tip.innerHTML = `
      <div class="tip-head"><span class="tip-dot" style="background:${faction?.color || '#aaa'}"></span><b>${U.escapeHTML(city.name)}</b><small>${U.escapeHTML(city.level)} · ${U.escapeHTML(faction?.name || '')}</small></div>
      <div class="tip-grid">
        <span>人口 <b>${U.fmtNum(city.population)}</b></span>
        <span>守军 <b>${U.fmtNum(city.garrison)}</b></span>
        <span>存粮 <b>${U.fmtNum(city.granary)}石</b></span>
        <span>士气 <b>${Math.round(city.morale)}</b></span>
      </div>
      <div class="tip-foot">${governor}${siege}<span>${U.escapeHTML(city.region)} · ${U.escapeHTML(city.terrain)}</span></div>`;
    tip.hidden = false;
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const tW = tip.offsetWidth || 190;
    const tH = tip.offsetHeight || 90;
    let x = pos.x + 18;
    let y = pos.y + 16;
    if (x + tW > w - 10) x = pos.x - tW - 14;
    if (y + tH > h - 10) y = pos.y - tH - 12;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTooltip() {
    const tip = document.getElementById('map-tooltip');
    if (tip) tip.hidden = true;
  }

  /* ------------------------------------------------------------------ */
  /* 绘制                                                               */
  /* ------------------------------------------------------------------ */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!ctx || !st) return;
    if (now - lastFrame < 30) return;
    lastFrame = now;
    if (anim) {
      const t = U.clamp((now - anim.start) / anim.duration, 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      view.scale = U.lerp(anim.from.scale, anim.to.scale, e);
      view.panX = U.lerp(anim.from.panX, anim.to.panX, e);
      view.panY = U.lerp(anim.from.panY, anim.to.panY, e);
      if (t >= 1) anim = null;
    }
    draw(now);
  }

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawBase(now);
    drawRegionWash(now);
    if (M.showFactions) drawFactions(now);
    drawTerrain(now);
    if (M.showRoutes) drawRoads(now);
    drawFronts(now);
    drawCities(now);
    drawPreview(now);
    drawMarch(now);
    drawArmyMarker(now);
    drawEdgeFade();
  }

  function drawBase(now) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0d1510');
    bg.addColorStop(0.42, '#152016');
    bg.addColorStop(0.72, '#101a13');
    bg.addColorStop(1, '#090f0c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // 淡淡的经纬网
    ctx.save();
    ctx.strokeStyle = 'rgba(196,178,135,0.035)';
    ctx.lineWidth = 1;
    for (let lon = 96; lon <= 121; lon += 4) {
      const a = screenFromLonLat(lon, LAT_MIN);
      const b = screenFromLonLat(lon, LAT_MAX);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let lat = 30; lat <= 42; lat += 2) {
      const a = screenFromLonLat(LON_MIN, lat);
      const b = screenFromLonLat(LON_MAX, lat);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();

    // 海
    drawSea();
    // 塞外与中原的底色
    const steppe = screenFromLonLat(106, 41.6);
    const steppe2 = screenFromLonLat(118, 39.5);
    const g = ctx.createLinearGradient(steppe.x, steppe.y, steppe2.x, steppe2.y);
    g.addColorStop(0, 'rgba(80,88,58,0.10)');
    g.addColorStop(1, 'rgba(31,44,33,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 光晕
    const glow = ctx.createRadialGradient(w * 0.48, h * 0.42, 0, w * 0.48, h * 0.42, Math.max(w, h) * 0.7);
    glow.addColorStop(0, 'rgba(206,177,111,0.045)');
    glow.addColorStop(0.55, 'rgba(30,40,31,0)');
    glow.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    drawDeserts(now);
    drawMountainRanges(now);
    drawRivers(now);
  }

  function drawRegionWash(now) {
    if (!st) return;
    const groups = new Map();
    (st.knownCities || []).forEach((id) => {
      const city = S.getCity(st, id);
      if (!city) return;
      if (!groups.has(city.region)) groups.set(city.region, []);
      groups.get(city.region).push(city);
    });
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    groups.forEach((cities, region) => {
      const color = REGION_COLORS[region] || '#887b5e';
      const pts = cities.map((c) => screenPoint(cityPoint(c)));
      if (!pts.length) return;
      const cx = U.avg(pts, (p) => p.x);
      const cy = U.avg(pts, (p) => p.y);
      const spanX = Math.max(70, (Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x))) * 0.7 + 90);
      const spanY = Math.max(55, (Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y))) * 0.7 + 70);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(spanX, spanY));
      grad.addColorStop(0, U.hexToRgba(color, 0.105));
      grad.addColorStop(0.58, U.hexToRgba(color, 0.045));
      grad.addColorStop(1, U.hexToRgba(color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, spanX, spanY, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // 地形纹理：细小的土脊与草线，避免整张图只有色块。
      const rng = U.rng(`map-region:${region}`);
      ctx.strokeStyle = U.hexToRgba(color, 0.055);
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 16; i++) {
        const a = rng() * Math.PI * 2;
        const rr = Math.sqrt(rng());
        const px = cx + Math.cos(a) * spanX * rr * 0.8;
        const py = cy + Math.sin(a) * spanY * rr * 0.8;
        const len = 4 + rng() * 12;
        const slope = (rng() - 0.5) * 5;
        ctx.beginPath();
        ctx.moveTo(px - len / 2, py);
        ctx.quadraticCurveTo(px, py + slope, px + len / 2, py);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  function drawSea() {
    const coast = [
      [121.8, 40.8], [121.3, 40.2], [120.4, 39.5], [119.4, 39.15],
      [118.4, 39.0], [117.7, 38.75], [117.65, 38.1], [118.15, 37.55],
      [119.2, 37.1], [120.15, 36.65], [120.7, 36.0], [121.45, 36.25],
      [122.3, 37.0], [121.8, 35.9], [120.9, 35.0], [120.55, 34.25],
      [120.95, 33.25], [121.7, 32.45], [121.85, 31.8], [121.35, 31.0],
      [120.55, 30.4], [120.0, 29.9],
    ];
    const pts = coast.map((p) => screenFromLonLat(p[0], p[1]));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const mx = (prev.x + cur.x) / 2;
      const my = (prev.y + cur.y) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
    }
    ctx.lineTo(w + 100, pts[pts.length - 1].y);
    ctx.lineTo(w + 100, h + 100);
    ctx.lineTo(pts[0].x + 30, h + 100);
    ctx.closePath();
    const sea = ctx.createLinearGradient(w * 0.8, 0, w, h);
    sea.addColorStop(0, '#0d2224');
    sea.addColorStop(0.42, '#0b1d20');
    sea.addColorStop(0.78, '#091719');
    sea.addColorStop(1, '#071213');
    ctx.fillStyle = sea;
    ctx.fill();
    // 海纹
    ctx.clip();
    ctx.strokeStyle = 'rgba(105,145,146,0.10)';
    for (let y = 0; y < h; y += 12) {
      ctx.beginPath();
      ctx.moveTo(w * 0.72, y);
      ctx.bezierCurveTo(w * 0.83, y - 4, w * 0.94, y + 5, w + 30, y);
      ctx.stroke();
    }
    ctx.restore();
    // 海岸
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const mx = (prev.x + cur.x) / 2;
      const my = (prev.y + cur.y) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
    }
    ctx.strokeStyle = 'rgba(150,167,143,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawDeserts(now) {
    const patches = [
      { lon: 108.1, lat: 39.1, rx: 155, ry: 90, label: '毛乌素' },
      { lon: 109.2, lat: 40.5, rx: 150, ry: 42, label: '库布齐' },
      { lon: 104.3, lat: 38.65, rx: 115, ry: 68, label: '腾格里' },
      { lon: 101.5, lat: 40.3, rx: 125, ry: 85, label: '巴丹吉林' },
      { lon: 106.0, lat: 42.1, rx: 220, ry: 72, label: '瀚海戈壁' },
    ];
    ctx.save();
    patches.forEach((p, pi) => {
      const c = screenFromLonLat(p.lon, p.lat);
      const rx = p.rx * view.scale;
      const ry = p.ry * view.scale;
      const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(rx, ry));
      grad.addColorStop(0, 'rgba(168,147,103,0.10)');
      grad.addColorStop(0.7, 'rgba(138,121,83,0.045)');
      grad.addColorStop(1, 'rgba(128,112,78,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx, ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
      if (view.scale > baseFit * 1.35) {
        const rng = U.rng('desert' + pi);
        ctx.fillStyle = 'rgba(205,185,141,0.10)';
        for (let i = 0; i < 18; i++) {
          const a = rng() * Math.PI * 2;
          const r = Math.sqrt(rng());
          const px = c.x + Math.cos(a) * rx * r;
          const py = c.y + Math.sin(a) * ry * r;
          ctx.fillRect(px, py, 1.2, 1);
        }
      }
      if (view.scale > baseFit * 1.5) {
        drawRegionLabel(p.label, c.x, c.y - ry * 0.2, 'rgba(196,177,136,0.20)', 9);
      }
    });
    ctx.restore();
  }

  function drawMountainRanges(now) {
    const ranges = [
      { name: '阴山', pts: [[107, 41.7], [110, 41.9], [113.5, 41.75], [116.5, 41.4]] },
      { name: '贺兰山', pts: [[105.5, 38.3], [106.1, 39.2]] },
      { name: '六盘山', pts: [[105.8, 35.0], [106.3, 36.3]] },
      { name: '祁连山', pts: [[96.0, 39.3], [99.0, 38.5], [102.0, 37.4]] },
      { name: '秦岭', pts: [[105.2, 34.0], [107.5, 33.9], [109.8, 33.7], [111.8, 33.65]] },
      { name: '太行山', pts: [[113.2, 35.1], [113.6, 36.6], [114.1, 38.2], [114.7, 39.8]] },
      { name: '吕梁山', pts: [[111.0, 35.5], [111.4, 36.8], [111.8, 38.6]] },
      { name: '燕山', pts: [[115.0, 40.4], [117.0, 40.6], [119.2, 40.7]] },
      { name: '大别山', pts: [[114.2, 31.3], [115.3, 31.05], [116.5, 31.2]] },
      { name: '桐柏山', pts: [[113.0, 32.4], [113.9, 32.1]] },
      { name: '伏牛山', pts: [[111.4, 33.8], [112.5, 33.6], [113.5, 33.5]] },
      { name: '崤山', pts: [[110.5, 34.4], [111.6, 34.6], [112.3, 34.55]] },
      { name: '泰山', pts: [[116.6, 36.2], [117.3, 36.0], [117.9, 35.9]] },
      { name: '大巴山', pts: [[106.0, 32.2], [107.5, 32.0], [109.2, 31.9]] },
    ];
    ctx.save();
    const lowZoom = view.scale < baseFit * 1.15;
    ranges.forEach((r, ri) => {
      const pts = r.pts.map((p) => screenFromLonLat(p[0], p[1]));
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        const steps = Math.max(2, Math.round(len / 23));
        for (let s = 0; s < steps; s++) {
          const t = (s + 0.5) / steps;
          const x = U.lerp(a.x, b.x, t);
          const y = U.lerp(a.y, b.y, t);
          const seed = U.rng(`${r.name}:${s}`);
          const ww = 5 + seed() * 7;
          const hh = 3 + seed() * 6;
          const mountainTints = ['#96805d', '#78806d', '#a08763', '#6d786a'];
          const tint = mountainTints[ri % mountainTints.length];
          ctx.strokeStyle = U.hexToRgba(tint, 0.18 + seed() * 0.16);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - ww, y + 2);
          ctx.lineTo(x, y - hh);
          ctx.lineTo(x + ww, y + 2);
          ctx.stroke();
          // 山脊背光，给山体一点暖色与层次。
          ctx.strokeStyle = U.hexToRgba('#d8c49a', 0.055 + seed() * 0.04);
          ctx.beginPath();
          ctx.moveTo(x - ww * 0.82, y + 1.4);
          ctx.lineTo(x, y - hh);
          ctx.stroke();
          if (view.scale > baseFit * 1.8 && s % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(x - ww * 0.4, y + 1);
            ctx.lineTo(x + ww * 0.2, y - hh * 0.45);
            ctx.strokeStyle = 'rgba(196,181,145,0.13)';
            ctx.stroke();
          }
          if (r.pts[0][1] > 37.5 && s % 5 === 0) {
            ctx.strokeStyle = 'rgba(228,218,190,0.16)';
            ctx.beginPath();
            ctx.moveTo(x - ww * 0.22, y - hh * 0.42);
            ctx.lineTo(x, y - hh);
            ctx.lineTo(x + ww * 0.22, y - hh * 0.42);
            ctx.stroke();
          }
        }
      }
      if (!lowZoom && view.scale > baseFit * 1.1) {
        const mid = pts[Math.floor(pts.length / 2)];
        drawRegionLabel(r.name, mid.x, mid.y - 12, 'rgba(167,157,127,0.36)', 9.5, 2);
      }
    });
    ctx.restore();
  }

  function drawRivers(now) {
    const rivers = [
      { name: '黄河', width: 2.1, pts: [[96.4, 34.9], [99.5, 35.2], [101.8, 35.85], [103.5, 36.1], [104.3, 36.6], [105.5, 37.2], [106.7, 38.0], [107.8, 38.8], [108.7, 39.6], [109.6, 40.3], [110.6, 40.65], [111.3, 40.4], [111.6, 39.7], [111.0, 38.8], [110.7, 37.5], [110.5, 36.3], [110.6, 35.4], [111.1, 34.85], [112.2, 34.8], [113.4, 34.9], [114.3, 35.0], [115.4, 35.4], [116.4, 36.2], [117.4, 36.8], [118.3, 37.4], [119.1, 37.75]] },
      { name: '渭水', width: 1.2, pts: [[104.0, 34.7], [105.7, 34.6], [107.0, 34.4], [108.5, 34.35], [109.7, 34.4], [110.3, 34.6]] },
      { name: '汾水', width: 1.1, pts: [[111.65, 38.8], [112.25, 38.1], [112.55, 37.86], [111.9, 36.9], [111.4, 36.1], [110.8, 35.6], [110.55, 35.35]] },
      { name: '洛水', width: 0.9, pts: [[109.8, 34.15], [110.8, 34.3], [111.7, 34.45], [112.45, 34.6]] },
      { name: '淮水', width: 1.3, pts: [[113.3, 32.45], [114.2, 32.5], [115.2, 32.5], [116.3, 32.65], [117.3, 32.9], [118.3, 33.2], [119.2, 33.55]] },
      { name: '长江', width: 2.4, pts: [[103.8, 30.6], [105.2, 30.45], [106.8, 30.6], [108.2, 30.8], [109.5, 30.8], [110.7, 30.6], [111.6, 30.45], [112.2, 30.3], [113.2, 30.5], [114.3, 30.6], [115.5, 30.1], [116.5, 29.8], [117.6, 30.25], [118.8, 31.1], [119.7, 32.0], [121.0, 31.7]] },
      { name: '汉水', width: 1.4, pts: [[106.4, 33.15], [107.0, 33.05], [108.4, 32.8], [109.9, 32.6], [111.2, 32.5], [112.1, 32.0], [112.6, 31.2], [113.3, 30.8], [114.2, 30.6]] },
      { name: '桑干河', width: 0.8, pts: [[112.3, 39.5], [112.5, 39.35], [113.3, 40.05], [114.4, 40.1]] },
      { name: '洮水', width: 0.8, pts: [[102.5, 34.5], [103.4, 35.2], [103.3, 35.6], [103.2, 35.9]] },
    ];
    ctx.save();
    rivers.forEach((river) => {
      const pts = river.pts.map((p) => screenFromLonLat(p[0], p[1]));
      drawSmoothPath(pts);
      const first = pts[0];
      const last = pts[pts.length - 1];
      const riverGrad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
      riverGrad.addColorStop(0, 'rgba(64,132,150,0.34)');
      riverGrad.addColorStop(0.45, 'rgba(74,153,166,0.52)');
      riverGrad.addColorStop(1, 'rgba(57,119,139,0.30)');
      ctx.strokeStyle = riverGrad;
      ctx.lineWidth = Math.max(1, river.width * U.clamp(view.scale / baseFit, 0.7, 2.1));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(91,174,184,0.13)';
      ctx.lineWidth = ctx.lineWidth * 3.2;
      ctx.stroke();
      if (view.scale > baseFit * 1.35 && ['黄河', '长江', '淮水', '汉水'].includes(river.name)) {
        const mid = pts[Math.floor(pts.length * 0.45)];
        drawRegionLabel(river.name, mid.x + 8, mid.y + 2, 'rgba(115,162,164,0.36)', 9, 1);
      }
    });
    ctx.restore();
  }

  function drawSmoothPath(pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  function drawRegionLabel(text, x, y, color, size, spacing = 0) {
    ctx.save();
    ctx.font = `${size}px "Noto Serif SC","Songti SC","STSong","SimSun",serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (spacing) {
      const chars = [...text];
      const total = chars.length * (size + spacing) - spacing;
      chars.forEach((ch, i) => ctx.fillText(ch, x - total / 2 + i * (size + spacing) + size / 2, y));
    } else {
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  function drawFactions(now) {
    if (!st) return;
    const known = st.knownCities.map((id) => S.getCity(st, id)).filter(Boolean);
    const byFaction = new Map();
    known.forEach((c) => {
      if (!byFaction.has(c.faction)) byFaction.set(c.faction, []);
      byFaction.get(c.faction).push(c);
    });
    // 城郊的势力晕染
    byFaction.forEach((cities, fid) => {
      const f = S.faction(st, fid);
      if (!f) return;
      cities.forEach((c) => {
        const p = screenPoint(cityPoint(c));
        const radius = (c.tier === 1 ? 78 : c.level === '牙帐' ? 50 : 48) * U.clamp(view.scale, 0.55, 1.8);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        grad.addColorStop(0, U.hexToRgba(f.color, 0.20));
        grad.addColorStop(0.55, U.hexToRgba(f.color, 0.075));
        grad.addColorStop(1, U.hexToRgba(f.color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    // 势力外围包络
    byFaction.forEach((cities, fid) => {
      const f = S.faction(st, fid);
      if (!f || cities.length < 2) return;
      const pts = cities.map((c) => screenPoint(cityPoint(c)));
      const hull = convexHull(pts);
      if (hull.length < 3) return;
      const expanded = expandPolygon(hull, 28 + view.scale * 5);
      ctx.save();
      ctx.beginPath();
      smoothPolygon(expanded);
      ctx.fillStyle = U.hexToRgba(f.color, 0.055);
      ctx.fill();
      ctx.strokeStyle = U.hexToRgba(f.color, 0.32);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 8]);
      ctx.stroke();
      ctx.restore();
    });
  }

  function convexHull(points) {
    if (points.length <= 2) return points.slice();
    const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
  }
  function expandPolygon(pts, amount) {
    const cx = U.avg(pts, (p) => p.x);
    const cy = U.avg(pts, (p) => p.y);
    return pts.map((p) => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.max(1, Math.hypot(dx, dy));
      return { x: p.x + (dx / d) * amount, y: p.y + (dy / d) * amount };
    });
  }
  function smoothPolygon(pts) {
    if (!pts.length) return;
    if (pts.length < 3) {
      ctx.arc(pts[0].x, pts[0].y, 20, 0, Math.PI * 2);
      return;
    }
    ctx.moveTo((pts[0].x + pts[pts.length - 1].x) / 2, (pts[0].y + pts[pts.length - 1].y) / 2);
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const next = pts[(i + 1) % pts.length];
      const midX = (cur.x + next.x) / 2;
      const midY = (cur.y + next.y) / 2;
      ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
    }
    ctx.closePath();
  }

  function drawMacroLabels() {
    const labels = [
      { text: '朔 漠', lon: 108.7, lat: 42.05, size: 27 },
      { text: '阴 山', lon: 112.1, lat: 41.7, size: 13 },
      { text: '河 套', lon: 109.5, lat: 40.55, size: 17 },
      { text: '河 西', lon: 100.8, lat: 39.1, size: 25 },
      { text: '关 中', lon: 108.8, lat: 34.05, size: 24 },
      { text: '中 原', lon: 113.9, lat: 34.95, size: 25 },
      { text: '河 北', lon: 115.1, lat: 37.7, size: 26 },
      { text: '陇 右', lon: 104.3, lat: 35.45, size: 20 },
      { text: '江 淮', lon: 117.4, lat: 32.2, size: 22 },
    ];
    ctx.save();
    labels.forEach((l) => {
      const p = screenFromLonLat(l.lon, l.lat);
      if (p.x < -80 || p.x > w + 80 || p.y < -50 || p.y > h + 50) return;
      drawRegionLabel(l.text, p.x, p.y, 'rgba(208, 184, 132, 0.055)', l.size, 2);
    });
    ctx.restore();
  }

  function drawTerrain(now) {
    drawMacroLabels();
    // 六镇防线
    const line = ['woye', 'huaishuo', 'wuchuan', 'fuming', 'rouxuan', 'huaihuang', 'yuyi'].map((id) => S.getCity(st, id)).filter(Boolean);
    if (line.length > 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(193,166,112,0.20)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      line.forEach((c, i) => {
        const p = screenPoint(cityPoint(c));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      const mid = screenPoint(cityPoint(line[Math.floor(line.length / 2)]));
      drawRegionLabel('六 镇 防 线', mid.x, mid.y - 24, 'rgba(213,185,130,0.26)', 8, 2);
      ctx.restore();
    }
    // 长城/边墙意象，用稀疏的短横
    ctx.save();
    ctx.strokeStyle = 'rgba(175,154,111,0.055)';
    ctx.lineWidth = 1;
    const rng = U.rng('north-wall');
    for (let i = 0; i < 90; i++) {
      const lon = 105 + rng() * 12;
      const lat = 41.1 + rng() * 0.9;
      const p = screenFromLonLat(lon, lat);
      ctx.beginPath();
      ctx.moveTo(p.x - 3, p.y);
      ctx.lineTo(p.x + 3, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function isMajorRoad(road, a, b) {
    if (!a || !b) return false;
    if (road.type !== '驿道') return true;
    if ((a.province || a.region) !== (b.province || b.region)) return true;
    const parkA = a.level === '州' || a.level === '都';
    const parkB = b.level === '州' || b.level === '都';
    if (parkA || parkB) return true;
    return a.level === '关' || b.level === '关' || a.level === '牙帐' || b.level === '牙帐';
  }

  function drawRoads(now) {
    if (!st) return;
    const playerFaction = st.player.faction;
    ctx.save();
    st.knownCities.forEach((cityId) => {});
    BW.ROADS.forEach((road, idx) => {
      const a = S.getCity(st, road.a);
      const b = S.getCity(st, road.b);
      if (!a || !b) return;
      if (!st.knownCities.includes(a.id) || !st.knownCities.includes(b.id)) return;
      const pa = screenPoint(cityPoint(a));
      const pb = screenPoint(cityPoint(b));
      const atWar = a.faction !== b.faction && S.isAtWar(st, a.faction, b.faction);
      const same = a.faction === b.faction;
      const isPlayer = a.faction === playerFaction || b.faction === playerFaction || a.governor === 'player' || b.governor === 'player';
      if (!isMajorRoad(road, a, b) && !isPlayer && !atWar) return;
      let color = 'rgba(183,161,118,0.16)';
      if (atWar) color = 'rgba(204,78,57,0.34)';
      else if (same) {
        const f = S.faction(st, a.faction);
        color = U.hexToRgba(f ? f.color : '#b7a176', isPlayer ? 0.38 : 0.20);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = atWar ? 1.15 : 0.85;
      ctx.setLineDash(atWar ? [2, 5] : [1, 6]);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      if (same && isPlayer) {
        const t = ((now / 3600) + idx * 0.12) % 1;
        const x = U.lerp(pa.x, pb.x, t);
        const y = U.lerp(pa.y, pb.y, t);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(226,189,112,0.62)';
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function drawFronts(now) {
    if (!st) return;
    ctx.save();
    BW.ROADS.forEach((road) => {
      const a = S.getCity(st, road.a);
      const b = S.getCity(st, road.b);
      if (!a || !b || !st.knownCities.includes(a.id) || !st.knownCities.includes(b.id)) return;
      if (a.faction === b.faction) return;
      if (!S.isAtWar(st, a.faction, b.faction)) return;
      const pa = screenPoint(cityPoint(a));
      const pb = screenPoint(cityPoint(b));
      const mx = (pa.x + pb.x) / 2;
      const my = (pa.y + pb.y) / 2;
      const s = 3.5;
      ctx.strokeStyle = 'rgba(205,80,58,0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(mx - s, my - s); ctx.lineTo(mx + s, my + s);
      ctx.moveTo(mx + s, my - s); ctx.lineTo(mx - s, my + s);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawCities(now) {
    if (!st) return;
    ctx.save();
    const labels = [];
    const playerFaction = st.player.faction;
    const focus = new Set(st.story?.focusCities || []);
    st.knownCities.forEach((id) => {
      const city = S.getCity(st, id);
      if (!city) return;
      const p = screenPoint(cityPoint(city));
      if (p.x < -50 || p.x > w + 50 || p.y < -40 || p.y > h + 40) return;
      const f = S.faction(st, city.faction) || BW.FACTIONS.wei;
      const isHover = hoverId === city.id;
      const isSelected = selectedId === city.id;
      const isFocus = focus.has(city.id);
      const isPlayerHere = st.locationId === city.id;
      const governed = city.governor === 'player' || city.faction === 'player';
      const flashUntil = flashes.get(city.id) || 0;
      const flashing = now < flashUntil;
      if (flashing) {
        const t = 1 - (flashUntil - now) / 4200;
        const r = 10 + t * 34;
        ctx.strokeStyle = U.hexToRgba(f.color, Math.max(0, 0.5 - t * 0.5));
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isFocus && !isSelected) {
        const pulse = (Math.sin(now / 600) + 1) / 2;
        ctx.strokeStyle = `rgba(220,184,110,${0.14 + pulse * 0.20})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isSelected) {
        const pulse = (Math.sin(now / 420) + 1) / 2;
        ctx.fillStyle = `rgba(228,189,106,${0.06 + pulse * 0.06})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 22 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(232,196,122,0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232,196,122,0.28)';
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (isHover) {
        ctx.strokeStyle = 'rgba(239,224,188,0.64)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (governed) {
        ctx.strokeStyle = 'rgba(226,189,112,0.66)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (city.siege || (city.faction !== playerFaction && S.isAtWar(st, city.faction, playerFaction) && isPlayerHere)) {
        const pulse = (Math.sin(now / 300) + 1) / 2;
        ctx.strokeStyle = `rgba(205,69,51,${0.25 + pulse * 0.3})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawCityIcon(p, city, f, isSelected || isHover);
      drawArmyMarkerAt(p, city, f, now);
      if (isPlayerHere) drawPlayerPin(p, now);
      // 标签候选
      const levelTier = city.tier || 2;
      const zoomRatio = view.scale / Math.max(0.001, baseFit);
      const show = M.showLabels && (
        isSelected || isHover || isPlayerHere || governed || isFocus ||
        levelTier === 1 ||
        (levelTier === 2 && zoomRatio > 1.35) ||
        (levelTier === 3 && zoomRatio > 2.0)
      );
      if (show) {
        labels.push({
          city, p, f,
          priority: (isSelected ? 100 : 0) + (isPlayerHere ? 95 : 0) + (governed ? 80 : 0) + (isFocus ? 70 : 0) + (levelTier === 1 ? 50 : levelTier === 2 ? 25 : 8) + (isHover ? 120 : 0),
        });
      }
    });
    ctx.restore();

    // 选中的城市最后画标签，保证在最上
    labels.sort((a, b) => a.priority - b.priority);
    const placed = [];
    labels.forEach(({ city, p, f }) => {
      const label = cityLabelRect(city, p);
      if (placed.some((r) => rectsOverlap(r, label))) return;
      placed.push(label);
      drawCityLabel(city, p, f, now);
    });
  }

  function drawCityIcon(p, city, faction, emphasize) {
    const color = faction.color || '#c4553f';
    const deep = faction.deep || '#70291f';
    const size = city.tier === 1 ? 6.4 : city.tier === 2 ? 5.2 : 4.2;
    ctx.save();
    ctx.translate(p.x, p.y);
    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 4, size + 2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (city.level === '牙帐') {
      ctx.fillStyle = deep;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(7, 5);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, 5);
      ctx.strokeStyle = U.hexToRgba(color, 0.6);
      ctx.stroke();
    } else if (city.level === '关') {
      ctx.fillStyle = deep;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-6, 5); ctx.lineTo(-6, -3); ctx.lineTo(-2, -6); ctx.lineTo(2, -6); ctx.lineTo(6, -3); ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(8,10,8,0.8)';
      ctx.beginPath();
      ctx.arc(0, 2, 2.2, Math.PI, 0);
      ctx.fill();
    } else {
      // 城/镇：小城垛
      ctx.fillStyle = deep;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.rect(-size, -size * 0.5, size * 2, size * 1.45);
      ctx.fill();
      ctx.stroke();
      // 城垛
      ctx.fillStyle = color;
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * size * 0.62 - 1.3, -size * 0.82, 2.6, 3);
      }
      // 城门
      ctx.fillStyle = 'rgba(7,9,7,0.85)';
      ctx.fillRect(-1.4, size * 0.2, 2.8, size * 0.75);
    }
    // 都城星标
    if (city.level === '都') {
      drawStar(0, -size - 5, 3.2, 1.5, 5, '#e3c27a');
    }
    // 玩家治下的小旗
    ctx.restore();
  }

  function drawStar(cx, cy, outer, inner, points, fill) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (Math.PI / points) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  function drawArmyMarkerAt(p, city, faction, now) {
    if (!st.army?.units?.length) return;
    if (city.faction !== st.player.faction && city.governor !== 'player') return;
    // 有驻军的友城挂一面小旗
    if (city.id !== st.locationId) return;
    ctx.save();
    ctx.strokeStyle = U.hexToRgba(faction.color, 0.65);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + 6);
    ctx.lineTo(p.x + 10, p.y - 13);
    ctx.stroke();
    const wave = Math.sin(now / 350) * 1.2;
    ctx.fillStyle = U.hexToRgba(faction.color, 0.8);
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y - 13);
    ctx.lineTo(p.x + 20 + wave, p.y - 10);
    ctx.lineTo(p.x + 10, p.y - 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayerPin(p, now) {
    const bob = Math.sin(now / 380) * 1.5;
    ctx.save();
    ctx.translate(p.x, p.y - 17 + bob);
    ctx.fillStyle = 'rgba(13,17,13,0.86)';
    ctx.strokeStyle = 'rgba(225,190,111,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0bd70';
    ctx.font = '8px "Songti SC","STSong","SimSun",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('你', 0, 0.5);
    ctx.restore();
  }

  function cityLabelRect(city, p) {
    const text = city.name;
    const font = `${city.tier === 1 ? 13 : city.tier === 2 ? 11.5 : 10.5}px "Noto Serif SC","Songti SC","STSong","SimSun",serif`;
    ctx.save();
    ctx.font = font;
    const tw = ctx.measureText(text).width;
    ctx.restore();
    return { x: p.x - tw / 2 - 5, y: p.y + 9, w: tw + 10, h: 17 };
  }
  function rectsOverlap(a, b) {
    return !(a.x + a.w < b.x - 2 || b.x + b.w < a.x - 2 || a.y + a.h < b.y - 1 || b.y + b.h < a.y - 1);
  }

  function drawCityLabel(city, p, faction, now) {
    const tier = city.tier || 2;
    const fontSize = tier === 1 ? 13 : tier === 2 ? 11.5 : 10.5;
    const y = p.y + 18;
    ctx.save();
    ctx.font = `${fontSize}px "Noto Serif SC","Songti SC","STSong","SimSun",serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(city.name).width;
    const pad = 5;
    ctx.fillStyle = 'rgba(7,11,8,0.66)';
    roundRect(p.x - tw / 2 - pad, y - 8, tw + pad * 2, 16, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(188,164,113,0.10)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.fillStyle = city.governor === 'player' ? '#e6c27a' : '#e7dcc7';
    ctx.fillText(city.name, p.x, y + 0.5);
    // 小色点
    ctx.fillStyle = faction.color;
    ctx.beginPath();
    ctx.arc(p.x - tw / 2 - pad + 1, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
    if (tier === 1) {
      ctx.fillStyle = 'rgba(222,192,129,0.45)';
      ctx.fillRect(p.x, y + 9, 9, 0.7);
    }
    ctx.restore();
  }

  function roundRect(x, y, wi, he, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + wi, y, x + wi, y + he, r);
    ctx.arcTo(x + wi, y + he, x, y + he, r);
    ctx.arcTo(x, y + he, x, y, r);
    ctx.arcTo(x, y, x + wi, y, r);
    ctx.closePath();
  }

  function drawPreview(now) {
    if (!preview || preview.length < 2) return;
    const pts = preview.map((id) => S.getCity(st, id)).filter(Boolean).map((c) => screenPoint(cityPoint(c)));
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(227,193,118,0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 7]);
    ctx.lineDashOffset = -now / 70;
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.setLineDash([]);
    pts.forEach((p, i) => {
      if (i === 0 || i === pts.length - 1) return;
      ctx.fillStyle = 'rgba(227,193,118,0.5)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawMarch(now) {
    if (!march) return;
    const t = U.clamp((now - march.start) / march.duration, 0, 1);
    if (t >= 1) { march = null; return; }
    const from = S.getCity(st, march.fromId);
    const to = S.getCity(st, march.toId);
    if (!from || !to) { march = null; return; }
    const a = screenPoint(cityPoint(from));
    const b = screenPoint(cityPoint(to));
    const p = { x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * 8 };
    ctx.save();
    ctx.strokeStyle = 'rgba(226,189,112,0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e0bd70';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 12);
    ctx.lineTo(p.x + 9, p.y - 8);
    ctx.lineTo(p.x, p.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,204,152,0.75)';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 13); ctx.lineTo(p.x, p.y + 1); ctx.stroke();
    ctx.restore();
  }

  function drawArmyMarker(now) {
    // 行军中已由 drawMarch 处理
  }

  function drawEdgeFade() {
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.30, w / 2, h / 2, Math.max(w, h) * 0.78);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  /* ------------------------------------------------------------------ */
  /* 图例                                                               */
  /* ------------------------------------------------------------------ */
  M.updateLegend = function () {
    const legend = document.getElementById('map-legend');
    if (!legend || !st) return;
    const counts = new Map();
    st.knownCities.forEach((id) => {
      const c = S.getCity(st, id);
      if (!c) return;
      counts.set(c.faction, (counts.get(c.faction) || 0) + 1);
    });
    const items = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([fid, count]) => {
        const f = S.faction(st, fid);
        if (!f) return '';
        return `<span class="legend-item"><i style="background:${f.color}"></i>${U.escapeHTML(f.name)}<b>${count}</b></span>`;
      }).join('');
    legend.innerHTML = `
      <div class="legend-title">势力与粮道</div>
      <div class="legend-items">${items || '<span class="legend-muted">尚未探明</span>'}</div>
      <div class="legend-route">
        <span><i class="route gold"></i>我的粮道</span>
        <span><i class="route war"></i>交战</span>
      </div>`;
  };

  M.getView = () => ({ ...view });
  M.getSelected = () => selectedId;
  M.flashCity = function (id) {
    flashes.set(id, performance.now() + 3600);
  };
})();
