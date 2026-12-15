(function (global) {
  'use strict';

  var TABS = [
    { id: 'home',     href: 'index.html',    label: '今日', icon: '<path d="M8 3.5h8l-1.1 15.2a2 2 0 0 1-2 1.8h-1.8a2 2 0 0 1-2-1.8L8 3.5z"/><path d="M8.3 9.2h7.4"/>' },
    { id: 'stats',    href: 'stats.html',    label: '统计', icon: '<path d="M4 20V13M9.3 20V6M14.7 20v-9M20 20V9"/>' },
    { id: 'settings', href: 'settings.html', label: '设置', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.1 14.4a1.5 1.5 0 0 0 .3 1.7l.1.1a1.9 1.9 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.9 1.9 0 1 1-3.7 0v-.1a1.5 1.5 0 0 0-1-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.9 1.9 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9h-.2a1.9 1.9 0 1 1 0-3.7h.1a1.5 1.5 0 0 0 1.4-1 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.9 1.9 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4v-.2a1.9 1.9 0 1 1 3.7 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.9 1.9 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.9 1.9 0 1 1 0 3.7h-.1a1.5 1.5 0 0 0-1.4.9z"/>' }
  ];

  function render(current) {
    var bar = document.getElementById('tabbar');
    if (!bar) return;
    bar.innerHTML = TABS.map(function (t) {
      return '<a class="tab' + (t.id === current ? ' on' : '') + '" href="' + t.href + '">' +
        '<svg viewBox="0 0 24 24">' + t.icon + '</svg>' +
        '<span>' + t.label + '</span></a>';
    }).join('');
  }

  global.Tabs = { render: render, TABS: TABS };
})(window);
