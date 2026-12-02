/* 北魏枭雄 · 六镇风起 — 基础工具 */
(function () {
  'use strict';
  const BW = (window.BW = window.BW || {});
  const U = (BW.Utils = {});

  U.clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.round = (n, digits = 0) => {
    const m = Math.pow(10, digits);
    return Math.round(n * m) / m;
  };
  U.sum = (arr, fn = (x) => x) => arr.reduce((a, b) => a + (fn(b) || 0), 0);
  U.avg = (arr, fn = (x) => x) => (arr.length ? U.sum(arr, fn) / arr.length : 0);
  U.uniq = (arr) => [...new Set(arr)];
  U.deepClone = (v) => JSON.parse(JSON.stringify(v));
  U.sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  U.escapeHTML = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  U.hashString = function (str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  // 可复现的伪随机数生成器
  U.rng = function (seed) {
    let a = typeof seed === 'number' ? seed : U.hashString(String(seed));
    a = a >>> 0;
    return function () {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.rand = (min = 0, max = 1) => min + Math.random() * (max - min);
  U.randInt = (min, max) => Math.floor(U.rand(min, max + 1));
  U.pick = (arr) => (arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : undefined);
  U.pickSeeded = (arr, seed) => {
    if (!arr || !arr.length) return undefined;
    return arr[Math.floor(U.rng(seed)() * arr.length)];
  };
  U.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.weightedPick = (items, weightFn = (x) => x.weight || 1) => {
    const total = items.reduce((s, x) => s + Math.max(0, weightFn(x)), 0);
    if (total <= 0) return U.pick(items);
    let roll = Math.random() * total;
    for (const item of items) {
      roll -= Math.max(0, weightFn(item));
      if (roll <= 0) return item;
    }
    return items[items.length - 1];
  };
  U.chance = (p) => Math.random() * 100 < p;

  U.distanceKm = function (lon1, lat1, lon2, lat2) {
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  U.fmtInt = (n) => {
    n = Math.round(Number(n) || 0);
    return n.toLocaleString('zh-CN');
  };
  U.fmtNum = (n) => {
    n = Number(n) || 0;
    const abs = Math.abs(n);
    if (abs >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + '亿';
    if (abs >= 10000) return (n / 10000).toFixed(abs >= 100000 ? 0 : 1).replace(/\.0$/, '') + '万';
    return U.fmtInt(n);
  };
  U.fmtSigned = (n, unit = '') => {
    n = Math.round(Number(n) || 0);
    return (n > 0 ? '+' : '') + U.fmtInt(n) + unit;
  };
  U.fmtMoney = (n) => U.fmtNum(n) + ' 两';
  U.fmtGrain = (n) => U.fmtNum(n) + ' 石';
  U.pct = (n) => Math.round(Number(n) || 0) + '%';

  U.ordinal = (n) => {
    const names = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    if (n <= 10) return names[n];
    if (n < 20) return '十' + names[n - 10];
    return String(n);
  };

  U.escapeRegExp = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // 安全本地存储（file:// 或隐私模式下可能不可用）
  U.storage = {
    get(key, fallback = null) {
      try {
        const v = window.localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  // Pogglo cloud save bridge. Local storage remains the synchronous fallback.
  U.pogglo = {
    available: !globalThis.__poggloStub && typeof globalThis.pogglo !== 'undefined',
    cachedSave: null,
    _timer: null,
    async restore() {
      if (!this.available) return false;
      try {
        const raw = await Promise.race([
          globalThis.pogglo.save.get(),
          new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
        ]);
        if (!raw) return false;
        const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!data || typeof data !== 'object') return false;
        this.cachedSave = data;
        try { window.localStorage.setItem(BW.SAVE_KEY, JSON.stringify(data)); } catch (e) { /* platform storage may be restricted */ }
        return true;
      } catch (e) {
        return false;
      }
    },
    save(state) {
      if (!this.available || !state) return;
      this.cachedSave = state;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => {
        try {
          Promise.resolve(globalThis.pogglo.save.set(state)).catch(() => {});
        } catch (e) { /* ignore */ }
      }, 300);
    },
    clear() {
      this.cachedSave = null;
      if (!this.available) return;
      try { Promise.resolve(globalThis.pogglo.save.clear()).catch(() => {}); } catch (e) { /* ignore */ }
    },
  };

  U.query = function (name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  };

  U.byId = (id) => document.getElementById(id);
  U.qs = (sel, root = document) => root.querySelector(sel);
  U.qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  U.html = (el, markup) => {
    if (el) el.innerHTML = markup;
    return el;
  };
  U.on = (el, evt, fn, opts) => {
    if (el) el.addEventListener(evt, fn, opts);
    return el;
  };
  U.raf = (fn) => requestAnimationFrame(fn);

  U.preventDefault = (e) => {
    if (e && e.cancelable) e.preventDefault();
  };

  U.debounce = (fn, ms = 120) => {
    let timer = 0;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  };

  // 简易事件总线
  U.bus = (function () {
    const map = new Map();
    return {
      on(name, fn) {
        if (!map.has(name)) map.set(name, new Set());
        map.get(name).add(fn);
        return () => this.off(name, fn);
      },
      off(name, fn) {
        if (map.has(name)) map.get(name).delete(fn);
      },
      emit(name, payload) {
        if (map.has(name)) [...map.get(name)].forEach((fn) => fn(payload));
      },
    };
  })();

  // 带权随机天气与月份工具
  U.SEASONS = [
    { key: 'spring', name: '春', months: [1, 2, 3], poem: '春风不度塞门关' },
    { key: 'summer', name: '夏', months: [4, 5, 6], poem: '赤日黄沙马上寒' },
    { key: 'autumn', name: '秋', months: [7, 8, 9], poem: '秋风吹地百草干' },
    { key: 'winter', name: '冬', months: [10, 11, 12], poem: '朔气传金柝，寒光照铁衣' },
  ];
  U.getSeason = (month) => U.SEASONS.find((s) => s.months.includes(month)) || U.SEASONS[0];
  U.monthNames = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  U.dayName = (day) => {
    const names = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    if (day <= 10) return '初' + names[Math.max(0, day - 1)];
    return String(day);
  };

  // 把一句长文拆成三段，便于事件排版
  U.splitParagraphs = (text) =>
    String(text || '')
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

  U.nowStamp = () => {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  };

  U.hexToRgba = function (hex, alpha = 1) {
    let h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  };

  U.mixColors = function (c1, c2, t = 0.5) {
    const parse = (c) => {
      const h = String(c).replace('#', '');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const a = parse(c1);
    const b = parse(c2);
    const m = a.map((v, i) => Math.round(U.lerp(v, b[i], t)));
    return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  // 数值断点，用于 AI 导演与 UI 的一致性
  U.riskWord = (n) => {
    if (n < 20) return '低';
    if (n < 45) return '中';
    if (n < 70) return '高';
    return '极险';
  };
})();
