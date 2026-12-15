/* 电视盒子应用库 — 前端渲染
 * 数据来源：data/apps.json，改内容只需改这个文件，无需动代码。
 */
(function () {
  'use strict';

  var DATA_URL = 'data/apps.json';
  var el = function (id) { return document.getElementById(id); };

  var state = { apps: [], categories: [], cat: '全部', q: '', sort: 'default' };
  var grid = el('grid');
  var modal = el('modal');

  /* ---------- 工具 ---------- */
  function hue(str) {                 // 由 id 稳定生成色相，保证图标颜色固定
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }

  function iconNode(app, cls) {
    var box = document.createElement('div');
    box.className = 'app-icon' + (cls ? ' ' + cls : '');
    if (app.icon) {
      var img = document.createElement('img');
      img.src = app.icon;
      img.alt = app.name;
      img.loading = 'lazy';
      img.onerror = function () { box.removeChild(img); fillLetter(box, app); };
      box.appendChild(img);
    } else {
      fillLetter(box, app);
    }
    return box;
  }

  function fillLetter(box, app) {
    var h = hue(app.id || app.name);
    box.style.background = 'linear-gradient(135deg, hsl(' + h + ',72%,58%), hsl(' + ((h + 38) % 360) + ',72%,48%))';
    box.textContent = (app.name || '?').trim().charAt(0);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 渲染骨架屏 ---------- */
  function renderSkeleton(n) {
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<div class="card skeleton"><div class="sk sk-icon"></div>'
           + '<div class="card-body"><div class="sk sk-line w60"></div>'
           + '<div class="sk sk-line"></div><div class="sk sk-line w90"></div></div></div>';
    }
    grid.innerHTML = html;
  }

  /* ---------- 分类标签 ---------- */
  function renderTabs() {
    var counts = {};
    state.apps.forEach(function (a) { counts[a.category] = (counts[a.category] || 0) + 1; });
    var cats = ['全部'].concat(state.categories.length ? state.categories : Object.keys(counts));
    var tabs = el('tabs');
    tabs.innerHTML = '';
    cats.forEach(function (c) {
      var n = c === '全部' ? state.apps.length : (counts[c] || 0);
      var b = document.createElement('button');
      b.className = 'tab' + (c === state.cat ? ' on' : '');
      b.type = 'button';
      b.innerHTML = esc(c) + '<span class="n">' + n + '</span>';
      b.addEventListener('click', function () {
        state.cat = c;
        renderTabs();
        renderGrid();
      });
      tabs.appendChild(b);
    });
  }

  /* ---------- 列表 ---------- */
  function currentList() {
    var q = state.q.trim().toLowerCase();
    var list = state.apps.filter(function (a) {
      if (state.cat !== '全部' && a.category !== state.cat) return false;
      if (!q) return true;
      var hay = [a.name, a.category, a.desc, (a.tags || []).join(' '), (a.compat || []).join(' ')]
        .join(' ').toLowerCase();
      return hay.indexOf(q) > -1;
    });

    if (state.sort === 'name') {
      list.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-Hans-CN'); });
    } else if (state.sort === 'updated') {
      list.sort(function (a, b) { return String(b.updated || '').localeCompare(String(a.updated || '')); });
    }
    return list;
  }

  function renderGrid() {
    var list = currentList();
    grid.innerHTML = '';

    var empty = el('empty');
    empty.hidden = list.length > 0;
    if (!empty.hidden) {
      if (state.q.trim()) {
        empty.textContent = '没有找到匹配「' + state.q.trim() + '」的应用，换个关键词试试。';
      } else if (state.cat !== '全部') {
        empty.textContent = '「' + state.cat + '」分类下暂无应用，后续会陆续补充。';
      } else {
        empty.textContent = '本站还没有上架任何应用。';
      }
    }

    var frag = document.createDocumentFragment();
    list.forEach(function (app) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('aria-label', app.name + ' 详情');

      card.appendChild(iconNode(app));

      var body = document.createElement('div');
      body.className = 'card-body';

      // 元信息按实际有值的字段拼，避免壁纸这类条目出现「— · —」
      var bits = [];
      if (app.version) bits.push('<span>' + esc(app.version) + '</span>');
      if (app.count) bits.push('<span>' + esc(app.count) + '</span>');
      if (app.size) bits.push('<span>' + esc(app.size) + '</span>');
      var compatHtml = (app.compat && app.compat.length)
        ? '<span class="compat">' + esc(app.compat.join(' / ')) + '</span>' : '';
      var metaHtml = (bits.length || compatHtml)
        ? '<div class="card-meta">' + bits.join('<span class="dot"></span>') + compatHtml + '</div>'
        : '';

      body.innerHTML =
        '<div class="card-title"><span class="name">' + esc(app.name) + '</span>' +
        '<span class="chip">' + esc(app.category) + '</span></div>' +
        (app.desc ? '<div class="card-desc">' + esc(app.desc) + '</div>' : '') +
        metaHtml;

      card.appendChild(body);
      card.addEventListener('click', function () { openModal(app); });
      frag.appendChild(card);
    });
    grid.appendChild(frag);
  }

  /* ---------- 详情弹窗 ---------- */
  function openModal(app) {
    el('m-icon').replaceWith(withId(iconNode(app, 'large'), 'm-icon'));
    el('m-name').textContent = app.name;
    el('m-cat').textContent = app.category;

    el('m-tags').innerHTML = (app.tags || [])
      .map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');

    // 规格行：只显示有值的字段，全空时整块隐藏（壁纸类条目用得上）
    var SPECS = [
      ['m-version', '版本', app.version],
      ['m-size', '体积', app.size],
      ['m-count', '数量', app.count],
      ['m-type', '类型', app.type],
      ['m-updated', '更新', app.updated],
      ['m-android', '适用', app.android]
    ];
    var specs = el('m-specs');
    specs.innerHTML = '';
    var shown = 0;
    SPECS.forEach(function (s) {
      if (!s[2]) return;
      shown++;
      var wrap = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = s[1];
      dd.textContent = s[2];
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      specs.appendChild(wrap);
    });
    specs.hidden = shown === 0;
    specs.style.gridTemplateColumns = 'repeat(' + Math.min(shown || 1, 4) + ',1fr)';

    el('m-desc').textContent = app.desc || '';

    var actions = el('m-actions');
    actions.innerHTML = '';

    // 两个固定网盘入口：移动云盘 / 夸克云盘（填了链接就直接跳转）
    var CLOUDS = [
      { key: 'mobile', label: '移动云盘', cls: 'btn-primary' },
      { key: 'quark', label: '夸克云盘', cls: 'btn-ghost' }
    ];
    var hasLink = false;

    CLOUDS.forEach(function (c) {
      var url = app.links && app.links[c.key];
      var node;
      if (url) {
        hasLink = true;
        node = document.createElement('a');
        node.href = url;
        node.target = '_blank';
        node.rel = 'noopener nofollow';
      } else {
        node = document.createElement('button');
        node.type = 'button';
        node.addEventListener('click', function () {
          el('m-hint').textContent = '「' + c.label + '」链接还在整理，补充后会直接跳转。';
        });
      }
      node.className = 'btn ' + c.cls;
      node.textContent = c.label;
      actions.appendChild(node);
    });

    el('m-hint').textContent = hasLink
      ? '点击按钮跳转到对应网盘，链接失效欢迎反馈。'
      : '云盘链接整理中，补充后点击即可跳转。';

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    history.replaceState(null, '', '#app=' + encodeURIComponent(app.id));
  }

  function withId(node, id) { node.id = id; return node; }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (location.hash.indexOf('#app=') === 0) history.replaceState(null, '', location.pathname);
  }

  /* ---------- 事件 ---------- */
  el('search').addEventListener('input', function (e) {
    state.q = e.target.value;
    renderGrid();
  });
  el('sort').addEventListener('change', function (e) {
    state.sort = e.target.value;
    renderGrid();
  });
  modal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
    if (e.key === '/' && document.activeElement !== el('search')) {
      e.preventDefault();
      el('search').focus();
    }
  });

  /* ---------- 启动 ---------- */
  renderSkeleton(8);

  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      state.apps = data.apps || [];
      state.categories = data.categories || [];

      if (data.site) {
        if (data.site.name) {
          el('site-name').textContent = data.site.name;
          document.title = data.site.name + ' - 精选 Android TV 电视盒子应用下载';
        }
        if (data.site.tagline) el('site-tagline').textContent = data.site.tagline;
      }

      el('stat-apps').textContent = state.apps.length;
      el('stat-cats').textContent = state.categories.length ||
        new Set(state.apps.map(function (a) { return a.category; })).size;
      var latest = state.apps.map(function (a) { return a.updated || ''; }).sort().pop() || '—';
      el('stat-updated').textContent = latest;
      el('year').textContent = new Date().getFullYear();

      renderTabs();
      renderGrid();

      // 支持直接分享 /#app=xxx 打开某个应用
      var m = location.hash.match(/^#app=(.+)$/);
      if (m) {
        var id = decodeURIComponent(m[1]);
        var hit = state.apps.filter(function (a) { return a.id === id; })[0];
        if (hit) openModal(hit);
      }
    })
    .catch(function (err) {
      grid.innerHTML =
        '<div class="empty" style="grid-column:1/-1">' +
        '数据加载失败：' + esc(err.message) + '<br>' +
        '如果你是本地直接双击打开的 index.html，浏览器会拦截读取 JSON。' +
        '请在项目目录执行 <code>python -m http.server 8080</code> 后访问 http://localhost:8080 。' +
        '</div>';
    });
})();
