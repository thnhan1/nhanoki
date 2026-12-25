(function () {
  var STORAGE_KEY = 'color-scheme';
  var meta = document.querySelector('meta[name="color-scheme"]');
  var mq = window.matchMedia('(prefers-color-scheme: dark)');

  function getStored() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      return val === 'light' || val === 'dark' ? val : null;
    } catch (_) {
      return null;
    }
  }

  function applyScheme(value) {
    if (meta) meta.content = value || 'light dark';
  }

  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var system = mq.matches ? 'dark' : 'light';
      var current = getStored() || system;
      var target = current === 'dark' ? 'light' : 'dark';

      try {
        if (target === system) {
          localStorage.removeItem(STORAGE_KEY);
          applyScheme(null);
        } else {
          localStorage.setItem(STORAGE_KEY, target);
          applyScheme(target);
        }
      } catch (_) {
        applyScheme(target);
      }
    });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      applyScheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
    }
  });

  var yearEl = document.getElementById('copyright-year');
  if (yearEl) {
    var nowYear = new Date().getFullYear();
    if (nowYear > parseInt(yearEl.textContent, 10)) {
      yearEl.textContent = String(nowYear);
    }
  }

  var searchInput = document.getElementById('note-search');
  var searchBox = searchInput && searchInput.closest('.search-box');
  var searchResults = document.getElementById('search-results');
  var searchStatus = document.getElementById('search-status');
  var tagIndex = document.querySelector('.tag-index');

  if (searchInput && searchBox && searchResults && searchStatus) {
    var indexCache = null;
    var indexPromise = null;

    function normalize(str) {
      return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    }

    function loadIndex() {
      if (indexCache) return Promise.resolve(indexCache);
      if (!indexPromise) {
        var url = searchBox.getAttribute('data-search-index') || '/index.json';
        indexPromise = fetch(url)
          .then(function (r) { return r.json(); })
          .then(function (data) {
            indexCache = Array.isArray(data) ? data : [];
            return indexCache;
          })
          .catch(function () { return []; });
      }
      return indexPromise;
    }

    function renderResults(query, items) {
      var q = normalize(query.trim());
      if (!q) {
        searchResults.hidden = true;
        searchStatus.hidden = true;
        searchResults.textContent = '';
        if (tagIndex) tagIndex.hidden = false;
        return;
      }

      var terms = q.split(/\s+/).filter(Boolean);
      var matches = items.filter(function (item) {
        var haystack = normalize(
          item.title + ' ' + (item.tags || []).join(' ') + ' ' + item.summary + ' ' + item.content
        );
        return terms.every(function (t) { return haystack.indexOf(t) !== -1; });
      });

      if (tagIndex) tagIndex.hidden = true;
      searchStatus.hidden = false;
      searchStatus.textContent = matches.length === 0
        ? 'No matching notes.'
        : matches.length + (matches.length === 1 ? ' note found' : ' notes found');

      searchResults.textContent = '';
      if (matches.length === 0) {
        searchResults.hidden = true;
        return;
      }

      var frag = document.createDocumentFragment();
      matches.forEach(function (item) {
        var li = document.createElement('li');
        var time = document.createElement('time');
        time.className = 'note-date';
        time.setAttribute('datetime', item.date);
        time.textContent = item.date;
        var a = document.createElement('a');
        a.href = item.url;
        a.textContent = item.title;
        li.appendChild(time);
        li.appendChild(a);
        frag.appendChild(li);
      });
      searchResults.appendChild(frag);
      searchResults.hidden = false;
    }

    searchInput.addEventListener('focus', loadIndex, { once: true });
    searchInput.addEventListener('input', function () {
      var val = searchInput.value;
      loadIndex().then(function (items) { renderResults(val, items); });
    });
  }

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    var timer;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-clipboard-text');
      if (!text || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('copied');
          btn.textContent = 'Copy';
        }, 1600);
      });
    });
  });
})();
