(function () {
  'use strict';

  var A = window.Aqua;
  var els = {
    nav: document.getElementById('nav'),
    dateLabel: document.getElementById('dateLabel'),
    ringBar: document.getElementById('ringBar'),
    ringValue: document.getElementById('ringValue'),
    goalMl: document.getElementById('goalMl'),
    pillCups: document.getElementById('pillCups'),
    pillLeft: document.getElementById('pillLeft'),
    pillLast: document.getElementById('pillLast'),
    shelf: document.getElementById('shelf'),
    shelfHint: document.getElementById('shelfHint'),
    drinkChips: document.getElementById('drinkChips'),
    logList: document.getElementById('logList'),
    logCount: document.getElementById('logCount'),
    scrim: document.getElementById('scrim'),
    sheet: document.getElementById('sheet'),
    sheetDrinks: document.getElementById('sheetDrinks'),
    amountVal: document.getElementById('amountVal'),
    preview: document.getElementById('preview'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toastText'),
    toastAction: document.getElementById('toastAction'),
    confetti: document.getElementById('confetti')
  };

  var RING_LEN = 2 * Math.PI * 52;
  var state = {
    settings: A.loadSettings(),
    sheetDrinkId: null,
    sheetMl: 250,
    toastTimer: null,
    celebrated: false,
    pressTimer: null,
    pressIndex: null
  };

  els.ringBar.style.strokeDasharray = RING_LEN;
  els.ringBar.style.strokeDashoffset = RING_LEN;

  /* ================= glass geometry =================
     Straight-sided milk-glass tumbler: wide flat rim, gentle taper,
     thick rounded base. Inner cavity used for liquid layers.        */

  var RIM_Y = 22;
  var INNER_TOP = 27;
  var INNER_BOTTOM = 112;
  var INNER_H = INNER_BOTTOM - INNER_TOP;

  var OUTER_PATH =
    'M16,' + RIM_Y + ' C17,52 19,88 21,104 C22,116 30,121 50,121 ' +
    'C70,121 78,116 79,104 C81,88 83,52 84,' + RIM_Y + ' Z';
  var INNER_PATH =
    'M19.5,' + INNER_TOP + ' C20.5,52 22.5,88 24,103 C25,113 31,117.5 50,117.5 ' +
    'C69,117.5 75,113 76,103 C77.5,88 79.5,52 80.5,' + INNER_TOP + ' Z';

  function glassSVG(cup, key) {
    var uid = 'g' + key;
    var layers = cup.layers;
    var fillRatio = cup.fill / Math.max(1, state.settings.cupMl);
    var totalH = (cup.fill / Math.max(1, state.settings.cupMl)) * INNER_H;
    var emptyH = Math.max(0, INNER_BOTTOM - totalH);

    var s = '<svg class="cup-svg" viewBox="0 0 100 134" aria-hidden="true"><defs>' +
      '<clipPath id="' + uid + '-clip"><path d="' + INNER_PATH + '"/></clipPath>' +
      '<linearGradient id="' + uid + '-body" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.99"/>' +
        '<stop offset="9%" stop-color="#f7fbfd" stop-opacity="0.93"/>' +
        '<stop offset="30%" stop-color="#eaf2f8" stop-opacity="0.80"/>' +
        '<stop offset="56%" stop-color="#e4eef6" stop-opacity="0.72"/>' +
        '<stop offset="80%" stop-color="#eef5fa" stop-opacity="0.82"/>' +
        '<stop offset="94%" stop-color="#f9fcfe" stop-opacity="0.94"/>' +
        '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.99"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + uid + '-vol" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>' +
        '<stop offset="42%" stop-color="#ffffff" stop-opacity="0.06"/>' +
        '<stop offset="100%" stop-color="#8fa8bd" stop-opacity="0.30"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + uid + '-spec" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>' +
        '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + uid + '-veil" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.42"/>' +
        '<stop offset="22%" stop-color="#ffffff" stop-opacity="0.10"/>' +
        '<stop offset="62%" stop-color="#ffffff" stop-opacity="0.06"/>' +
        '<stop offset="88%" stop-color="#ffffff" stop-opacity="0.14"/>' +
        '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.46"/>' +
      '</linearGradient>' +
      '<filter id="' + uid + '-soft" x="-40%" y="-40%" width="180%" height="180%">' +
        '<feGaussianBlur stdDeviation="1.5"/></filter>' +
      '<filter id="' + uid + '-frost" x="0%" y="0%" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="' + key + '" result="n"/>' +
        '<feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.33 0.33 0.33 0 0"/>' +
      '</filter>' +
      '<clipPath id="' + uid + '-empty"><rect x="14" y="0" width="72" height="' + emptyH.toFixed(2) + '"/></clipPath>';

    layers.forEach(function (l, i) {
      s += '<linearGradient id="' + uid + '-L' + i + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + l.color + '" stop-opacity="0.95"/>' +
        '<stop offset="100%" stop-color="' + l.color + '" stop-opacity="0.72"/>' +
      '</linearGradient>';
    });
    s += '</defs>';

    // contact shadow
    s += '<ellipse cx="50" cy="122" rx="25" ry="4" fill="rgba(16,40,64,0.18)" filter="url(#' + uid + '-soft)"/>';

    // back wall of the milk glass
    s += '<path d="' + OUTER_PATH + '" fill="url(#' + uid + '-body)"/>';
    s += '<path d="' + OUTER_PATH + '" fill="url(#' + uid + '-vol)"/>';

    // liquid layers, stacked bottom-up
    if (layers.length) {
      s += '<g clip-path="url(#' + uid + '-clip)">';
      var acc = 0;
      for (var i = 0; i < layers.length; i++) {
        var l = layers[i];
        var h = (l.ml / state.settings.cupMl) * INNER_H;
        var y = INNER_BOTTOM - (acc + h);
        acc += h;
        s += '<rect class="liquid-layer" x="16" y="' + y.toFixed(2) + '" width="68" height="' + (h + 1).toFixed(2) + '" fill="url(#' + uid + '-L' + i + ')"/>';
        s += '<rect x="16" y="' + y.toFixed(2) + '" width="68" height="' + (h + 1).toFixed(2) + '" fill="none" stroke="' + l.edge + '" stroke-opacity="0.55" stroke-width="1.2"/>';
        if (i < layers.length - 1) {
          s += '<rect x="16" y="' + (y - 0.8).toFixed(2) + '" width="68" height="1.6" fill="rgba(255,255,255,0.28)"/>';
        }
      }
      // meniscus on the topmost layer
      var topY = INNER_BOTTOM - acc;
      s += '<g class="wave-a" opacity="0.75">' +
        '<path d="M10,' + topY.toFixed(2) + ' q10,-3.6 20,0 t20,0 t20,0 t20,0" stroke="#ffffff" stroke-opacity="0.8" stroke-width="1.5" fill="none"/></g>';
      s += '<g class="wave-b" opacity="0.5">' +
        '<path d="M10,' + (topY + 2).toFixed(2) + ' q10,-3.2 20,0 t20,0 t20,0 t20,0" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.1" fill="none"/></g>';
      s += '<ellipse cx="50" cy="' + topY.toFixed(2) + '" rx="30" ry="2.4" fill="rgba(255,255,255,0.18)"/>';
      s += '</g>';
    }

    // opaque opal core in the empty part -> reads as solid milk glass
    if (layers.length) {
      s += '<g clip-path="url(#' + uid + '-clip)">' +
        '<g clip-path="url(#' + uid + '-empty)">' +
          '<path d="' + OUTER_PATH + '" fill="#f4f9fc" fill-opacity="0.55"/></g></g>';
    } else {
      s += '<g clip-path="url(#' + uid + '-clip)">' +
        '<path d="' + OUTER_PATH + '" fill="#f4f9fc" fill-opacity="0.5"/></g>';
    }

    // front wall veil + frosted texture
    s += '<path d="' + OUTER_PATH + '" fill="url(#' + uid + '-veil)"/>';
    s += '<g clip-path="url(#' + uid + '-clip)">' +
      '<g clip-path="url(#' + uid + '-empty)">' +
        '<rect x="14" y="0" width="72" height="130" filter="url(#' + uid + '-frost)" opacity="0.62"/></g>' +
      '<rect x="14" y="0" width="72" height="130" filter="url(#' + uid + '-frost)" opacity="0.10"/></g>';
    // inner walls shading
    s += '<path d="' + OUTER_PATH + '" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="1.2"/>';
    s += '<path d="M23,26 C24,54 26,88 27.5,102 C28.5,112 34,116.5 50,116.5" fill="none" ' +
      'stroke="rgba(126,156,182,0.32)" stroke-width="1.5" stroke-linecap="round"/>';
    s += '<path d="M77,26 C76,54 74,88 72.5,102 C71.5,112 66,116.5 50,116.5" fill="none" ' +
      'stroke="rgba(255,255,255,0.75)" stroke-width="1.6" stroke-linecap="round"/>';
    // specular highlight
    s += '<path d="M30,30 C29,52 28,74 28.5,92" fill="none" stroke="url(#' + uid + '-spec)" stroke-width="6" stroke-linecap="round"/>';
    s += '<path d="M36,34 C35,54 34.5,68 34.8,80" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.5" stroke-linecap="round"/>';
    s += '<path d="M66,36 C67,54 68,70 67.6,82" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1.2" stroke-linecap="round"/>';
    // thick base
    s += '<path d="M21,104 C22,116 30,121 50,121 C70,121 78,116 79,104" fill="none" ' +
      'stroke="rgba(255,255,255,0.95)" stroke-width="3.4" stroke-linecap="round" filter="url(#' + uid + '-soft)"/>';
    s += '<ellipse cx="50" cy="114" rx="26" ry="5.6" fill="rgba(255,255,255,0.30)"/>';
    // rim
    s += '<ellipse cx="50" cy="' + RIM_Y + '" rx="34" ry="7.4" fill="none" stroke="rgba(255,255,255,0.96)" stroke-width="2.1"/>';
    s += '<ellipse cx="50" cy="' + (RIM_Y + 0.6) + '" rx="30" ry="5.4" fill="rgba(255,255,255,0.26)"/>';
    s += '<path d="M18,' + (RIM_Y - 1.2) + ' A34,7.4 0 0 1 82,' + (RIM_Y - 1.2) + '" fill="none" ' +
      'stroke="#ffffff" stroke-opacity="0.92" stroke-width="1.5" stroke-linecap="round"/>';
    s += '</svg>';
    return s;
  }

  /* ================= data ================= */

  function drinkById(id) {
    var ds = state.settings.drinks;
    for (var i = 0; i < ds.length; i++) if (ds[i].id === id) return ds[i];
    return ds[0];
  }

  // Distribute actual pours into cups, preserving order so each glass
  // shows the real liquid of the drink that filled it.
  function buildCups(recs) {
    var cap = state.settings.cupMl;
    var cups = [];
    for (var i = 0; i < state.settings.dailyCups; i++) cups.push({ layers: [], fill: 0 });
    var ci = 0;
    for (var k = 0; k < recs.length && ci < cups.length; k++) {
      var r = recs[k];
      var d = drinkById(r.typeId);
      var left = A.waterMl(r);
      while (left > 0.01 && ci < cups.length) {
        var space = cap - cups[ci].fill;
        var put = Math.min(space, left);
        var top = cups[ci].layers[cups[ci].layers.length - 1];
        if (top && top.color === d.color) top.ml += put;
        else cups[ci].layers.push({ color: d.color, edge: d.edge, ml: put, name: d.name });
        cups[ci].fill += put;
        left -= put;
        if (cups[ci].fill >= cap - 0.01) ci++;
      }
    }
    return cups;
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ================= rendering ================= */

  function render() {
    var s = state.settings;
    A.applyTheme(s.theme);

    var all = A.todayRecords();
    var order = {};
    all.forEach(function (r, i) { order[r.id] = i; });
    var asc = all.slice().sort(function (a, b) {
      return (a.ts - b.ts) || (order[a.id] - order[b.id]);
    });
    var recs = asc.slice().reverse();
    var total = recs.reduce(function (sum, r) { return sum + A.waterMl(r); }, 0);
    var goal = s.cupMl * s.dailyCups;
    var ratio = goal > 0 ? Math.min(1, total / goal) : 0;

    els.dateLabel.textContent = A.fmtDate(Date.now());
    els.goalMl.textContent = goal;
    els.ringValue.textContent = total;
    els.ringBar.style.strokeDashoffset = RING_LEN * (1 - ratio);

    var cups = buildCups(asc);
    var cupsShown = 0;
    for (var i = 0; i < cups.length; i++) if (cups[i].fill > 0.01) cupsShown++;

    els.pillCups.innerHTML = '<span class="dot"></span>' + cupsShown + ' / ' + s.dailyCups + ' 杯';
    els.pillLeft.textContent = total >= goal ? '已达标 · 今日完成' : '还差 ' + (goal - total) + ' ml';
    els.pillLast.innerHTML = recs.length
      ? '上次 <b style="color:var(--ink)">' + A.fmtTime(recs[0].ts) + '</b> · ' + recs.length + ' 次'
      : '还没有记录';
    els.shelfHint.textContent = total >= goal ? '目标已达成 🎉' : '点杯子喝一杯 · 长按换饮品';

    renderShelf(cups, s);
    renderChips(s);
    renderLog(recs);
    els.logCount.textContent = recs.length + ' 条';

    if (total >= goal && !state.celebrated) {
      state.celebrated = true;
      celebrate();
    }
    if (total < goal) state.celebrated = false;
  }

  function renderShelf(cups, s) {
    var html = cups.map(function (cup, i) {
      var has = cup.fill > 0.01;
      var names = cup.layers.map(function (l) { return l.name; });
      var label = has
        ? (cup.layers.length > 1 ? names.slice().reverse().join('+') : names[0])
        : '空杯';
      var ml = Math.round(cup.fill);
      return '<button class="cup' + (has ? ' filled' : '') + '" data-index="' + i + '" type="button" ' +
        'aria-label="第' + (i + 1) + '杯 ' + label + ' ' + ml + '毫升">' +
        '<span class="ripple"></span>' +
        glassSVG(cup, i) +
        '<span class="cup-label">' + (has ? ml + 'ml' : '空') + '</span>' +
        '</button>';
    }).join('');
    els.shelf.innerHTML = html;
  }

  function renderChips(s) {
    els.drinkChips.innerHTML = s.drinks.map(function (d) {
      return '<button class="chip" data-id="' + d.id + '" type="button">' +
        '<span class="emoji">' + d.emoji + '</span>' +
        '<span class="nm">' + esc(d.name) + '</span>' +
        '<span class="ml">' + d.defaultMl + ' ml</span>' +
        '<span class="rate">' + Math.round(d.ratio * 100) + '% 净水</span>' +
        '</button>';
    }).join('');
  }

  function renderLog(recs) {
    if (!recs.length) {
      els.logList.innerHTML = '<div class="empty"><span class="big">🫙</span>今天还没有记录<br>点一个杯子开始吧</div>';
      return;
    }
    els.logList.innerHTML = recs.map(function (r) {
      var d = drinkById(r.typeId);
      var w = A.waterMl(r);
      var pct = Math.round(d.ratio * 100);
      return '<div class="log-row">' +
        '<div class="log-emoji">' + d.emoji + '</div>' +
        '<div class="log-main">' +
          '<div class="log-title">' + esc(d.name) +
            '<span class="badge' + (pct < 100 ? ' warm' : '') + '">' + pct + '%</span></div>' +
          '<div class="log-sub">' + r.ml + ' ml · 折算净水 ' + w + ' ml</div>' +
        '</div>' +
        '<div class="log-time">' + A.fmtTime(r.ts) + '</div>' +
        '<button class="log-del" data-id="' + r.id + '" type="button" aria-label="删除">' +
          '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/></svg>' +
        '</button>' +
      '</div>';
    }).join('');
  }

  /* ================= actions ================= */

  function record(typeId, ml, cupIndex) {
    var rec = A.addRecord(typeId, ml);
    if (state.settings.haptics) A.haptic(14);
    if (cupIndex !== undefined) {
      var cup = els.shelf.querySelector('[data-index="' + cupIndex + '"]');
      if (cup) {
        cup.classList.add('cup-fill-anim');
        var rp = cup.querySelector('.ripple');
        if (rp) { rp.classList.remove('go'); void rp.offsetWidth; rp.classList.add('go'); }
      }
    }
    render();
    var d = drinkById(typeId);
    showToast('已记录 ' + d.name + ' ' + ml + ' ml', function () {
      A.removeRecord(rec.id);
      render();
    });
  }

  function showToast(text, onUndo) {
    els.toastText.textContent = text;
    els.toastAction.style.display = onUndo ? '' : 'none';
    els.toastAction.onclick = function () {
      if (onUndo) onUndo();
      hideToast();
    };
    els.toast.classList.add('on');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(hideToast, 4200);
  }

  function hideToast() { els.toast.classList.remove('on'); }

  // tap to pour one glass of the first drink; long-press to pick another
  els.shelf.addEventListener('click', function (e) {
    var btn = e.target.closest('.cup');
    if (!btn || state.pressMoved) return;
    var idx = parseInt(btn.getAttribute('data-index'), 10);
    record(state.settings.drinks[0].id, state.settings.cupMl, idx);
  });

  els.shelf.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.cup');
    if (!btn) return;
    var idx = parseInt(btn.getAttribute('data-index'), 10);
    state.pressMoved = false;
    state.pressIndex = idx;
    state.pressTimer = setTimeout(function () {
      state.pressMoved = true;
      if (state.settings.haptics) A.haptic(24);
      openSheet();
    }, 520);
  });

  function cancelPress() {
    clearTimeout(state.pressTimer);
    state.pressTimer = null;
  }
  ['pointerup', 'pointercancel', 'pointerleave', 'pointermove'].forEach(function (ev) {
    els.shelf.addEventListener(ev, function (e) {
      if (ev === 'pointermove' && e.buttons === 1) { /* still pressed */ }
      cancelPress();
    });
  });

  els.drinkChips.addEventListener('click', function (e) {
    var btn = e.target.closest('.chip');
    if (!btn) return;
    var d = drinkById(btn.getAttribute('data-id'));
    record(d.id, d.defaultMl);
  });

  els.logList.addEventListener('click', function (e) {
    var btn = e.target.closest('.log-del');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    var rec = A.loadRecords().filter(function (r) { return r.id === id; })[0];
    A.removeRecord(id);
    render();
    if (rec) {
      showToast('已删除一条记录', function () {
        A.saveRecords(A.loadRecords().concat([rec]));
        render();
      });
    }
  });

  /* ================= custom sheet ================= */

  function openSheet() {
    var s = state.settings;
    state.sheetDrinkId = s.drinks[0].id;
    state.sheetMl = s.drinks[0].defaultMl;
    paintSheet();
    els.scrim.classList.add('on');
    els.sheet.classList.add('on');
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    els.scrim.classList.remove('on');
    els.sheet.classList.remove('on');
    document.body.style.overflow = '';
  }

  function paintSheet() {
    var s = state.settings;
    els.sheetDrinks.innerHTML = s.drinks.map(function (d) {
      return '<button class="drink-pick' + (d.id === state.sheetDrinkId ? ' on' : '') + '" data-id="' + d.id + '" type="button">' +
        '<span class="swatch" style="background:' + d.color + '"></span>' + esc(d.name) +
        '<span style="opacity:.6;font-size:11px">' + Math.round(d.ratio * 100) + '%</span></button>';
    }).join('');
    els.amountVal.innerHTML = state.sheetMl + '<small>ml</small>';
    var d = drinkById(state.sheetDrinkId);
    var w = Math.round(state.sheetMl * d.ratio);
    els.preview.innerHTML = '折算净水 <b>' + w + '</b> ml <span style="opacity:.6">（' + esc(d.name) + ' ' + Math.round(d.ratio * 100) + '% 含水）</span>';
  }

  els.sheetDrinks.addEventListener('click', function (e) {
    var b = e.target.closest('.drink-pick');
    if (!b) return;
    state.sheetDrinkId = b.getAttribute('data-id');
    var d = drinkById(state.sheetDrinkId);
    state.sheetMl = d.defaultMl;
    paintSheet();
  });

  document.getElementById('minusBtn').addEventListener('click', function () {
    state.sheetMl = Math.max(10, state.sheetMl - 10);
    paintSheet();
  });
  document.getElementById('plusBtn').addEventListener('click', function () {
    state.sheetMl = Math.min(2000, state.sheetMl + 10);
    paintSheet();
  });
  document.getElementById('openCustom').addEventListener('click', openSheet);
  document.getElementById('confirmBtn').addEventListener('click', function () {
    var id = state.sheetDrinkId, ml = state.sheetMl;
    closeSheet();
    record(id, ml);
  });
  els.scrim.addEventListener('click', closeSheet);

  /* ================= confetti ================= */

  function celebrate() {
    var cv = els.confetti;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var colors = ['#38c3cf', '#f2a154', '#f5b169', '#7fd0e0', '#ff8a7a', '#ffffff'];
    var parts = [];
    for (var i = 0; i < 140; i++) {
      parts.push({
        x: window.innerWidth * (0.12 + Math.random() * 0.76),
        y: window.innerHeight * 0.4 + Math.random() * 50,
        vx: (Math.random() - 0.5) * 12,
        vy: -6 - Math.random() * 10,
        s: 5 + Math.random() * 8,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.36,
        c: colors[(Math.random() * colors.length) | 0],
        round: Math.random() > 0.55
      });
    }
    var start = performance.now();
    function frame(now) {
      var t = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var alive = false;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.vy += 0.34;
        p.vx *= 0.995;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y < window.innerHeight + 40) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.s * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        }
        ctx.restore();
      }
      if (t < 4600 && alive) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    requestAnimationFrame(frame);
    if (state.settings.haptics) A.haptic([18, 60, 18, 60, 30]);
    showToast('今日目标达成！干得漂亮 🎉');
  }

  /* ================= reminders ================= */

  var remindState = { lastFired: 0, timer: null };

  function remindAllowed() {
    var rem = state.settings.reminder;
    if (!rem.enabled) return false;
    var h = new Date().getHours();
    if (h < rem.fromHour || h >= rem.toHour) return false;
    var s = A.loadSettings();
    var goal = s.cupMl * s.dailyCups;
    var total = A.todayRecords().reduce(function (sum, r) { return sum + A.waterMl(r); }, 0);
    return total < goal;
  }

  function remindDue() {
    var rem = state.settings.reminder;
    var last = remindState.lastFired;
    if (!last) return true;
    return Date.now() - last >= rem.intervalMin * 60000;
  }

  function fireReminder() {
    if (!remindAllowed() || !remindDue()) return;
    remindState.lastFired = Date.now();
    var s = A.loadSettings();
    var total = A.todayRecords().reduce(function (sum, r) { return sum + A.waterMl(r); }, 0);
    var goal = s.cupMl * s.dailyCups;
    var left = goal - total;
    A.sendNotify('该喝水了 💧', '今日还差 ' + left + ' ml 净水，' + s.dailyCups + ' 杯目标已完成 ' + Math.floor(total / s.cupMl) + ' 杯。');
    showToast('该喝水了 · 还差 ' + left + ' ml', null);
    if (state.settings.haptics) A.haptic([24, 80, 24]);
  }

  function scheduleReminder() {
    clearInterval(remindState.timer);
    remindState.timer = setInterval(function () {
      fireReminder();
    }, 60000);
  }

  // ================= boot =================

  window.addEventListener('scroll', function () {
    els.nav.classList.toggle('scrolled', window.scrollY > 8);
  });

  window.addEventListener('resize', function () { render(); });

  // desktop keyboard shortcuts
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key >= '1' && e.key <= '9') {
      var idx = parseInt(e.key, 10) - 1;
      if (idx < state.settings.dailyCups) record(state.settings.drinks[0].id, state.settings.cupMl, idx);
    } else if (e.key === '0') {
      record(state.settings.drinks[0].id, state.settings.cupMl);
    }
  });

  // 凌晨 1 点跨日重置
  function scheduleMidnightReset() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), A.RESET_HOUR, 0, 5, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    setTimeout(function () {
      state.celebrated = false;
      render();
      scheduleMidnightReset();
    }, next - now);
  }

  render();
  scheduleMidnightReset();
  scheduleReminder();
  window.Tabs.render('home');

  // a reminder should not fire immediately on load
  remindState.lastFired = Date.now();

  // re-check when the tab becomes visible again
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { state.celebrated = false; render(); }
  });
})();
