(function (global) {
  'use strict';

  var LS_SETTINGS = 'aqua.settings.v1';
  var LS_RECORDS = 'aqua.records.v1';
  var RESET_HOUR = 1;

  var DEFAULT_DRINKS = [
    { id: 'water',    name: '白水',     emoji: '💧', ratio: 1.00, defaultMl: 250, color: '#3ea9c4', edge: '#1f7d97' },
    { id: 'spark',    name: '苏打水',   emoji: '🫧', ratio: 1.00, defaultMl: 250, color: '#6fc8dc', edge: '#2f8fa6' },
    { id: 'coffee',   name: '黑咖啡',   emoji: '☕️', ratio: 0.97, defaultMl: 120, color: '#6b4a34', edge: '#3d2718' },
    { id: 'tea',      name: '茶',       emoji: '🍵', ratio: 0.99, defaultMl: 250, color: '#8fae62', edge: '#5d7a38' },
    { id: 'soda',     name: '碳酸饮料', emoji: '🥤', ratio: 0.92, defaultMl: 330, color: '#b06a9b', edge: '#7a4170' },
    { id: 'juice',    name: '果汁',     emoji: '🧃', ratio: 0.88, defaultMl: 200, color: '#e0863f', edge: '#a5541c' },
    { id: 'milk',     name: '牛奶',     emoji: '🥛', ratio: 0.89, defaultMl: 250, color: '#f2e7d4', edge: '#b9a488' }
  ];

  function defaults() {
    return {
      cupMl: 250,
      dailyCups: 8,
      resetHour: RESET_HOUR,
      theme: 'auto',
      haptics: true,
      reminder: {
        enabled: false,
        intervalMin: 90,
        fromHour: 9,
        toHour: 21
      },
      drinks: DEFAULT_DRINKS.map(function (d) {
        return { id: d.id, name: d.name, emoji: d.emoji, ratio: d.ratio, defaultMl: d.defaultMl, color: d.color, edge: d.edge };
      })
    };
  }

  // Darken a hex colour for use as a readable edge/outline on pale drinks.
  function shade(hex, amount) {
    var k = amount === undefined ? 0.42 : amount;
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex).trim());
    if (!m) return '#5a6b7a';
    var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    r = Math.round(r * (1 - k)); g = Math.round(g * (1 - k)); b = Math.round(b * (1 - k));
    return '#' + [r, g, b].map(function (v) {
      var h = v.toString(16);
      return h.length < 2 ? '0' + h : h;
    }).join('');
  }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return (val === null || val === undefined) ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function loadSettings() {
    var s = readJSON(LS_SETTINGS, null);
    var base = defaults();
    if (!s || typeof s !== 'object') return base;
    var rem = s.reminder && typeof s.reminder === 'object' ? s.reminder : {};
    var merged = {
      cupMl: typeof s.cupMl === 'number' ? s.cupMl : base.cupMl,
      dailyCups: typeof s.dailyCups === 'number' ? s.dailyCups : base.dailyCups,
      resetHour: typeof s.resetHour === 'number' ? s.resetHour : RESET_HOUR,
      theme: s.theme || 'auto',
      haptics: s.haptics !== false,
      reminder: {
        enabled: rem.enabled === true,
        intervalMin: typeof rem.intervalMin === 'number' ? rem.intervalMin : base.reminder.intervalMin,
        fromHour: typeof rem.fromHour === 'number' ? rem.fromHour : base.reminder.fromHour,
        toHour: typeof rem.toHour === 'number' ? rem.toHour : base.reminder.toHour
      },
      drinks: Array.isArray(s.drinks) && s.drinks.length ? s.drinks : base.drinks
    };
    merged.drinks = merged.drinks.map(function (d, i) {
      return {
        id: d.id || ('d' + i + '_' + Date.now()),
        name: d.name || '饮品',
        emoji: d.emoji || '🥤',
        ratio: typeof d.ratio === 'number' ? Math.min(1, Math.max(0, d.ratio)) : 1,
        defaultMl: typeof d.defaultMl === 'number' ? d.defaultMl : 250,
        color: d.color || '#3ea9c4',
        edge: d.edge || shade(d.color || '#3ea9c4')
      };
    });
    return merged;
  }

  function saveSettings(s) { writeJSON(LS_SETTINGS, s); }

  function loadRecords() {
    var r = readJSON(LS_RECORDS, []);
    return Array.isArray(r) ? r : [];
  }

  function saveRecords(list) { writeJSON(LS_RECORDS, list); }

  // Day key: a day runs 01:00 -> 01:00 next day.
  function dayKey(ts) {
    var d = new Date(ts - RESET_HOUR * 3600 * 1000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function todayRecords() {
    var key = dayKey(Date.now());
    return loadRecords().filter(function (r) { return dayKey(r.ts) === key; });
  }

  function findDrink(drinks, id) {
    for (var i = 0; i < drinks.length; i++) if (drinks[i].id === id) return drinks[i];
    return null;
  }

  function waterMl(rec, settings) {
    var st = settings || loadSettings();
    var drink = findDrink(st.drinks, rec.typeId);
    var ratio = drink ? drink.ratio : 1;
    return Math.round(rec.ml * ratio);
  }

  function addRecord(typeId, ml) {
    var list = loadRecords();
    var rec = { id: 'r' + Date.now() + '_' + Math.floor(Math.random() * 1000), ts: Date.now(), typeId: typeId, ml: ml };
    list.push(rec);
    saveRecords(list);
    return rec;
  }

  function removeRecord(id) {
    var list = loadRecords().filter(function (r) { return r.id !== id; });
    saveRecords(list);
    return list;
  }

  /* ---------------- history & stats ---------------- */

  // Aggregate records into the last N drinking days, newest last.
  // A "drinking day" is named by the calendar date it starts on (01:00 boundary).
  function history(days) {
    var recs = loadRecords();
    var settings = loadSettings();
    var byKey = {};
    recs.forEach(function (r) {
      var k = dayKey(r.ts);
      if (!byKey[k]) byKey[k] = { total: 0, count: 0, drinks: {} };
      var w = waterMl(r, settings);
      byKey[k].total += w;
      byKey[k].count += 1;
      byKey[k].drinks[r.typeId] = (byKey[k].drinks[r.typeId] || 0) + w;
    });

    var now = Date.now();
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var ts = now - i * 86400000;
      var key = dayKey(ts);
      var bucket = byKey[key] || { total: 0, count: 0, drinks: {} };
      out.push({
        key: key,
        ts: ts,
        label: key.slice(5).replace('-', '/'),
        weekday: '日一二三四五六'[new Date(key.replace(/-/g, '/')).getDay()],
        total: bucket.total,
        count: bucket.count,
        drinks: bucket.drinks
      });
    }
    return out;
  }

  // Consecutive days meeting the goal. Today still in progress never breaks it.
  function streak() {
    var settings = loadSettings();
    var goal = settings.cupMl * settings.dailyCups;
    var hist = history(60);
    var n = 0;
    var started = false;
    for (var i = hist.length - 1; i >= 0; i--) {
      var hit = hist[i].total >= goal;
      if (!started) {
        // today may still be in progress
        if (i === hist.length - 1) { if (hit) n++; continue; }
        started = true;
      }
      if (hit) n++; else break;
    }
    return n;
  }

  // Best streak ever, computed over all stored history.
  function bestStreak() {
    var settings = loadSettings();
    var goal = settings.cupMl * settings.dailyCups;
    var recs = loadRecords();
    var byKey = {};
    recs.forEach(function (r) {
      var k = dayKey(r.ts);
      byKey[k] = (byKey[k] || 0) + waterMl(r, settings);
    });
    var keys = Object.keys(byKey).sort();
    var best = 0, cur = 0, prev = null;
    keys.forEach(function (k) {
      if (prev) {
        var a = new Date(prev.replace(/-/g, '/'));
        var b = new Date(k.replace(/-/g, '/'));
        var diff = Math.round((b - a) / 86400000);
        cur = (diff === 1) ? cur + 1 : 0;
      }
      if (byKey[k] >= goal) { cur = cur || 1; best = Math.max(best, cur); }
      else cur = 0;
      prev = k;
    });
    return best;
  }

  function fmtTime(ts) {
    var d = new Date(ts);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    var week = ['日', '一', '二', '三', '四', '五', '六'];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + week[d.getDay()];
  }

  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    if (theme === 'auto') {
      dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0c141d' : '#e9eff7');
  }

  /* ---------------- notifications ---------------- */

  function notifySupported() {
    return typeof Notification !== 'undefined';
  }

  function notifyPermission() {
    if (!notifySupported()) return 'unsupported';
    return Notification.permission;
  }

  // Must be called from a user gesture.
  function askNotify() {
    if (!notifySupported()) return Promise.resolve('unsupported');
    if (Notification.permission === 'granted') return Promise.resolve('granted');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return Notification.requestPermission();
  }

  function sendNotify(title, body) {
    if (!notifySupported() || Notification.permission !== 'granted') return false;
    try {
      var n = new Notification(title, {
        body: body,
        icon: 'icon.svg',
        badge: 'icon.svg',
        tag: 'aqua-reminder',
        renotify: false,
        silent: false
      });
      n.onclick = function () { try { window.focus(); n.close(); } catch (e) {} };
      setTimeout(function () { try { n.close(); } catch (e) {} }, 15000);
      return true;
    } catch (e) {
      return false;
    }
  }

  global.Aqua = {
    DEFAULT_DRINKS: DEFAULT_DRINKS,
    RESET_HOUR: RESET_HOUR,
    defaults: defaults,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    loadRecords: loadRecords,
    saveRecords: saveRecords,
    todayRecords: todayRecords,
    addRecord: addRecord,
    removeRecord: removeRecord,
    waterMl: waterMl,
    findDrink: findDrink,
    dayKey: dayKey,
    history: history,
    streak: streak,
    bestStreak: bestStreak,
    fmtTime: fmtTime,
    fmtDate: fmtDate,
    haptic: haptic,
    shade: shade,
    applyTheme: applyTheme,
    notifySupported: notifySupported,
    notifyPermission: notifyPermission,
    askNotify: askNotify,
    sendNotify: sendNotify
  };
})(window);
