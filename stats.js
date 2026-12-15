(function () {
  'use strict';

  var A = window.Aqua;
  var els = {
    nav: document.getElementById('nav'),
    statStreak: document.getElementById('statStreak'),
    statAvg: document.getElementById('statAvg'),
    statRate: document.getElementById('statRate'),
    statBest: document.getElementById('statBest'),
    bars: document.getElementById('bars'),
    chartTitle: document.getElementById('chartTitle'),
    breakdown: document.getElementById('breakdown'),
    bdHint: document.getElementById('bdHint'),
    heat: document.getElementById('heat'),
    rangeSeg: document.getElementById('rangeSeg')
  };

  var range = 7;

  function goal() {
    var s = A.loadSettings();
    return s.cupMl * s.dailyCups;
  }

  function render() {
    var g = goal();
    var hist = A.history(range);
    var todayKey = A.dayKey(Date.now());

    // tiles
    var streak = A.streak();
    els.statStreak.innerHTML = streak + '<span class="u">天</span>';
    var sum = 0, hitDays = 0, activeDays = 0;
    hist.forEach(function (d) {
      sum += d.total;
      if (d.total > 0) activeDays++;
      if (d.total >= g) hitDays++;
    });
    var avg = activeDays ? Math.round(sum / activeDays) : 0;
    els.statAvg.innerHTML = avg + '<span class="u">ml</span>';
    var rate = activeDays ? Math.round(hitDays / activeDays * 100) : 0;
    els.statRate.innerHTML = rate + '<span class="u">%</span>';
    els.statBest.textContent = A.bestStreak();

    // bars
    var max = Math.max(g, 1);
    hist.forEach(function (d) { if (d.total > max) max = d.total; });
    var scaleMax = max * 1.12;
    var goalPct = (g / scaleMax) * 100;

    var html = '<div class="goal-line" style="bottom:' + goalPct + '%"><span>目标 ' + g + '</span></div>';
    hist.forEach(function (d) {
      var h = Math.max(d.total > 0 ? 4 : 2, (d.total / scaleMax) * 100);
      var cls = d.total >= g ? (d.total > g * 1.25 ? 'over' : 'hit') : '';
      var isToday = d.key === todayKey;
      html += '<div class="col">' +
        '<span class="col-detail">' + d.total + ' ml' + (d.count ? ' · ' + d.count + ' 次' : '') + '</span>' +
        '<div class="fill ' + cls + '" style="height:' + h + '%"></div>' +
        '<span class="lb' + (isToday ? ' today' : '') + '">' + (range === 7 ? d.weekday : d.label) + '</span>' +
      '</div>';
    });
    els.bars.innerHTML = html;
    els.chartTitle.textContent = '最近 ' + range + ' 天';

    // breakdown
    var totals = {};
    var grand = 0;
    hist.forEach(function (d) {
      for (var id in d.drinks) {
        if (!Object.prototype.hasOwnProperty.call(d.drinks, id)) continue;
        totals[id] = (totals[id] || 0) + d.drinks[id];
        grand += d.drinks[id];
      }
    });
    var settings = A.loadSettings();
    var rows = Object.keys(totals).map(function (id) {
      var d = A.findDrink(settings.drinks, id) || { name: '未知', emoji: '🥤', color: '#8fa8bd' };
      return { name: d.name, emoji: d.emoji, color: d.color, edge: d.edge || A.shade(d.color), ml: totals[id] };
    }).sort(function (a, b) { return b.ml - a.ml; });

    if (!rows.length) {
      els.breakdown.innerHTML = '<div class="empty" style="padding:22px">还没有数据<br>记录一次饮水后这里会出现构成分析</div>';
    } else {
      els.breakdown.innerHTML = rows.map(function (r) {
        var pct = grand ? Math.round(r.ml / grand * 100) : 0;
        return '<div class="bd-row">' +
          '<div class="bd-emoji">' + r.emoji + '</div>' +
          '<div class="bd-main">' +
            '<div class="bd-top"><span class="bd-name">' + esc(r.name) + '</span>' +
            '<span class="bd-val">' + r.ml + ' ml · ' + pct + '%</span></div>' +
            '<div class="bd-bar"><i style="width:' + pct + '%;background:' + r.color + '"></i></div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    els.bdHint.textContent = '最近 ' + range + ' 天';

    renderHeat();
  }

  // Five calendar weeks, Sunday-first, aligned like a contribution graph.
  // Days in the future stay blank; days before the window are hidden.
  function renderHeat() {
    var g = goal();
    var max = Math.max(g, 1);
    var byKey = {};
    A.history(35).forEach(function (d) { byKey[d.key] = d.total; });

    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var start = new Date(today);
    start.setDate(start.getDate() - start.getDay() - 28);   // 5 weeks back, snapped to Sunday

    var cells = '';
    for (var i = 0; i < 35; i++) {
      var day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var key = day.getFullYear() + '-' + pad2(day.getMonth() + 1) + '-' + pad2(day.getDate());
      var future = day.getTime() > today.getTime();
      var total = byKey[key] || 0;
      if (future) {
        cells += '<i class="void"></i>';
        continue;
      }
      var ratio = Math.min(1, total / max);
      var bg;
      if (total <= 0) bg = 'var(--stroke-soft)';
      else if (ratio < 0.35) bg = 'rgba(56,195,207,.25)';
      else if (ratio < 0.7) bg = 'rgba(56,195,207,.5)';
      else if (ratio < 1) bg = 'rgba(56,195,207,.75)';
      else bg = 'var(--accent-deep)';
      cells += '<i style="background:' + bg + '" title="' + (day.getMonth() + 1) + '/' + day.getDate() + ' · ' + total + 'ml"></i>';
    }
    els.heat.innerHTML = cells;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  els.rangeSeg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    range = parseInt(b.getAttribute('data-v'), 10);
    var btns = els.rangeSeg.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i] === b);
    render();
  });

  window.addEventListener('scroll', function () {
    els.nav.classList.toggle('scrolled', window.scrollY > 8);
  });

  A.applyTheme(A.loadSettings().theme);
  window.Tabs.render('stats');
  render();
})();
