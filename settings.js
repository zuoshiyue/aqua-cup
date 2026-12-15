(function () {
  'use strict';

  var A = window.Aqua;
  var els = {
    nav: document.getElementById('nav'),
    cupVal: document.getElementById('cupVal'),
    cupsVal: document.getElementById('cupsVal'),
    goalHint: document.getElementById('goalHint'),
    drinkList: document.getElementById('drinkList'),
    themeSeg: document.getElementById('themeSeg'),
    hapticToggle: document.getElementById('hapticToggle'),
    remindToggle: document.getElementById('remindToggle'),
    remindDesc: document.getElementById('remindDesc'),
    remindIntervalRow: document.getElementById('remindIntervalRow'),
    remindWindowRow: document.getElementById('remindWindowRow'),
    intervalSeg: document.getElementById('intervalSeg'),
    windowSeg: document.getElementById('windowSeg'),
    windowDesc: document.getElementById('windowDesc'),
    recordCount: document.getElementById('recordCount'),
    scrim: document.getElementById('scrim'),
    sheet: document.getElementById('sheet'),
    sheetTitle: document.getElementById('sheetTitle'),
    nameInput: document.getElementById('nameInput'),
    mlVal: document.getElementById('mlVal'),
    ratioInput: document.getElementById('ratioInput'),
    ratioVal: document.getElementById('ratioVal'),
    drinkPreview: document.getElementById('drinkPreview'),
    deleteDrink: document.getElementById('deleteDrink'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toastText')
  };

  var state = { settings: A.loadSettings(), editing: null, isNew: false, toastTimer: null };

  function save() {
    A.saveSettings(state.settings);
    A.applyTheme(state.settings.theme);
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showToast(text) {
    els.toastText.textContent = text;
    els.toast.classList.add('on');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { els.toast.classList.remove('on'); }, 2600);
  }

  /* -------- goal controls -------- */

  function renderGoal() {
    els.cupVal.textContent = state.settings.cupMl;
    els.cupsVal.textContent = state.settings.dailyCups;
    els.goalHint.textContent = state.settings.cupMl * state.settings.dailyCups;
  }

  function bumpCup(d) {
    state.settings.cupMl = Math.min(1000, Math.max(50, state.settings.cupMl + d * 10));
    save(); renderGoal();
  }
  function bumpCups(d) {
    state.settings.dailyCups = Math.min(20, Math.max(1, state.settings.dailyCups + d));
    save(); renderGoal();
  }

  document.getElementById('cupMinus').addEventListener('click', function () { bumpCup(-1); });
  document.getElementById('cupPlus').addEventListener('click', function () { bumpCup(1); });
  document.getElementById('cupsMinus').addEventListener('click', function () { bumpCups(-1); });
  document.getElementById('cupsPlus').addEventListener('click', function () { bumpCups(1); });

  /* -------- drink list -------- */

  function renderDrinks() {
    els.drinkList.innerHTML = state.settings.drinks.map(function (d) {
      var pct = Math.round(d.ratio * 100);
      var net = Math.round(d.defaultMl * d.ratio);
      return '<div class="drink-item row-tap" data-id="' + d.id + '">' +
        '<div class="drink-emoji">' + d.emoji + '</div>' +
        '<div class="drink-meta">' +
          '<div class="drink-name">' + esc(d.name) +
            '<span class="badge' + (pct < 100 ? ' warm' : '') + '">' + pct + '% 含水</span></div>' +
          '<div class="drink-sub">' + d.defaultMl + ' ml → 折算 ' + net + ' ml</div>' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<span class="chevron">›</span>' +
      '</div>';
    }).join('');
  }

  els.drinkList.addEventListener('click', function (e) {
    var item = e.target.closest('.drink-item');
    if (!item) return;
    var id = item.getAttribute('data-id');
    var d = state.settings.drinks.filter(function (x) { return x.id === id; })[0];
    if (d) openSheet(d, false);
  });

  /* -------- drink sheet -------- */

  function openSheet(drink, isNew) {
    state.editing = drink;
    state.isNew = !!isNew;
    els.sheetTitle.textContent = isNew ? '添加饮品' : '编辑饮品';
    els.nameInput.value = drink ? drink.name : '';
    els.mlVal.innerHTML = (drink ? drink.defaultMl : 250) + '<small>ml</small>';
    els.ratioInput.value = drink ? Math.round(drink.ratio * 100) : 100;
    els.ratioVal.textContent = Math.round((drink ? drink.ratio : 1) * 100) + '%';
    els.deleteDrink.style.display = (isNew || state.settings.drinks.length <= 1) ? 'none' : '';
    paintPreview();
    els.scrim.classList.add('on');
    els.sheet.classList.add('on');
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    els.scrim.classList.remove('on');
    els.sheet.classList.remove('on');
    document.body.style.overflow = '';
    state.editing = null;
  }

  function sheetMl() {
    return parseInt(els.mlVal.textContent, 10) || 0;
  }

  function paintPreview() {
    var pct = parseInt(els.ratioInput.value, 10);
    els.ratioVal.textContent = pct + '%';
    var net = Math.round(sheetMl() * pct / 100);
    els.drinkPreview.innerHTML = sheetMl() + ' ml → 折算净水 <b>' + net + '</b> ml';
  }

  document.getElementById('mlMinus').addEventListener('click', function () {
    var v = Math.max(10, sheetMl() - 10);
    els.mlVal.innerHTML = v + '<small>ml</small>'; paintPreview();
  });
  document.getElementById('mlPlus').addEventListener('click', function () {
    var v = Math.min(2000, sheetMl() + 10);
    els.mlVal.innerHTML = v + '<small>ml</small>'; paintPreview();
  });
  els.ratioInput.addEventListener('input', paintPreview);
  els.scrim.addEventListener('click', closeSheet);

  document.getElementById('addDrink').addEventListener('click', function () {
    openSheet({ id: 'd' + Date.now(), name: '', emoji: '🥤', ratio: 1, defaultMl: 250, color: '#3ea9c4' }, true);
  });

  document.getElementById('saveDrink').addEventListener('click', function () {
    var name = els.nameInput.value.trim() || '自定义饮品';
    var ml = sheetMl();
    var ratio = parseInt(els.ratioInput.value, 10) / 100;
    if (state.isNew) {
      var color = pickColor(state.settings.drinks.length);
      state.settings.drinks.push({
        id: state.editing.id, name: name, emoji: '🥤', ratio: ratio,
        defaultMl: ml, color: color, edge: A.shade(color)
      });
    } else if (state.editing) {
      state.editing.name = name;
      state.editing.defaultMl = ml;
      state.editing.ratio = ratio;
    }
    save();
    renderDrinks();
    closeSheet();
    showToast(state.isNew ? '已添加「' + name + '」' : '已保存「' + name + '」');
  });

  document.getElementById('deleteDrink').addEventListener('click', function () {
    if (!state.editing) return;
    var name = state.editing.name;
    state.settings.drinks = state.settings.drinks.filter(function (x) { return x.id !== state.editing.id; });
    save();
    renderDrinks();
    closeSheet();
    showToast('已删除「' + name + '」');
  });

  function pickColor(i) {
    var pool = ['#3ea9c4', '#f2a154', '#8fae62', '#b06a9b', '#e0863f', '#6fc8dc', '#c96f8f'];
    return pool[i % pool.length];
  }

  /* -------- appearance -------- */

  function renderTheme() {
    var btns = els.themeSeg.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-v') === state.settings.theme);
    }
    els.hapticToggle.checked = state.settings.haptics !== false;
  }

  els.themeSeg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state.settings.theme = b.getAttribute('data-v');
    save(); renderTheme();
  });

  els.hapticToggle.addEventListener('change', function () {
    state.settings.haptics = els.hapticToggle.checked;
    save();
    if (state.settings.haptics) A.haptic(16);
  });

  /* -------- reminders -------- */

  var WINDOWS = {
    wake: { from: 7,  to: 12, label: '07:00 - 12:00' },
    day:  { from: 9,  to: 21, label: '09:00 - 21:00' },
    night:{ from: 14, to: 23, label: '14:00 - 23:00' }
  };

  function windowKey() {
    var r = state.settings.reminder;
    if (r.fromHour === WINDOWS.wake.from) return 'wake';
    if (r.fromHour === WINDOWS.night.from) return 'night';
    return 'day';
  }

  function renderReminder() {
    var rem = state.settings.reminder;
    els.remindToggle.checked = rem.enabled;
    var perm = A.notifyPermission();
    if (!rem.enabled) {
      els.remindDesc.textContent = '每隔一段时间提醒你喝水';
    } else if (perm === 'granted') {
      els.remindDesc.textContent = '每 ' + rem.intervalMin + ' 分钟发送一次系统通知';
    } else if (perm === 'unsupported') {
      els.remindDesc.textContent = '每 ' + rem.intervalMin + ' 分钟在页面内提示（此浏览器不支持系统通知）';
    } else {
      els.remindDesc.textContent = '每 ' + rem.intervalMin + ' 分钟在页面内提示（系统通知权限未开启）';
    }

    var ib = els.intervalSeg.querySelectorAll('button');
    for (var i = 0; i < ib.length; i++) {
      ib[i].classList.toggle('on', parseInt(ib[i].getAttribute('data-v'), 10) === rem.intervalMin);
    }
    var wb = els.windowSeg.querySelectorAll('button');
    var wk = windowKey();
    for (var j = 0; j < wb.length; j++) {
      wb[j].classList.toggle('on', wb[j].getAttribute('data-v') === wk);
    }
    els.windowDesc.textContent = WINDOWS[wk].label + ' 之间提醒';

    // dim dependent rows when reminders are off
    els.remindIntervalRow.style.opacity = rem.enabled ? '1' : '.45';
    els.remindWindowRow.style.opacity = rem.enabled ? '1' : '.45';
  }

  els.remindToggle.addEventListener('change', function () {
    var want = els.remindToggle.checked;
    if (!want) {
      state.settings.reminder.enabled = false;
      save(); renderReminder();
      showToast('提醒已关闭');
      return;
    }
    // Ask for permission, but never block the feature on it: if the browser
    // refuses system notifications we fall back to the in-page banner.
    A.askNotify().then(function (perm) {
      state.settings.reminder.enabled = true;
      save(); renderReminder();
      if (perm === 'granted') {
        showToast('提醒已开启，将发送系统通知');
      } else if (perm === 'unsupported') {
        showToast('提醒已开启（此浏览器不支持系统通知）');
      } else if (perm === 'denied') {
        showToast('提醒已开启，将在页面内提示');
      } else {
        showToast('提醒已开启，将在页面内提示');
      }
    });
  });

  els.intervalSeg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state.settings.reminder.intervalMin = parseInt(b.getAttribute('data-v'), 10);
    save(); renderReminder();
  });

  els.windowSeg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var w = WINDOWS[b.getAttribute('data-v')];
    if (!w) return;
    state.settings.reminder.fromHour = w.from;
    state.settings.reminder.toHour = w.to;
    save(); renderReminder();
  });

  /* -------- data -------- */

  function renderRecords() {
    var n = A.loadRecords().length;
    els.recordCount.textContent = '共 ' + n + ' 条记录';
  }

  document.getElementById('exportRow').addEventListener('click', function () {
    var recs = A.loadRecords().sort(function (a, b) { return a.ts - b.ts; });
    if (!recs.length) { showToast('暂无记录可导出'); return; }
    var lines = recs.map(function (r) {
      var d = state.settings.drinks.filter(function (x) { return x.id === r.typeId; })[0] || { name: '未知', ratio: 1 };
      return A.fmtDate(r.ts) + ' ' + A.fmtTime(r.ts) + '  ' + d.name + '  ' + r.ml + 'ml  (净水 ' + Math.round(r.ml * d.ratio) + 'ml)';
    });
    var text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast('已复制 ' + recs.length + ' 条记录'); },
        function () { showToast('复制失败，请手动选择'); });
    } else {
      showToast('当前环境不支持复制');
    }
  });

  document.getElementById('clearRow').addEventListener('click', function () {
    if (!A.loadRecords().length) { showToast('没有可清空的记录'); return; }
    if (confirm('确定清空全部饮水记录吗？此操作不可撤销。')) {
      A.saveRecords([]);
      renderRecords();
      showToast('已清空所有记录');
    }
  });

  document.getElementById('resetAll').addEventListener('click', function () {
    if (confirm('恢复默认设置？你的饮品配置会被重置，记录保留。')) {
      var d = A.defaults();
      state.settings = d;
      save();
      renderGoal(); renderDrinks(); renderTheme();
      showToast('已恢复默认设置');
    }
  });

  /* -------- boot -------- */

  window.addEventListener('scroll', function () {
    els.nav.classList.toggle('scrolled', window.scrollY > 8);
  });

  A.applyTheme(state.settings.theme);
  renderGoal();
  renderDrinks();
  renderTheme();
  renderReminder();
  renderRecords();
  window.Tabs.render('settings');
})();
