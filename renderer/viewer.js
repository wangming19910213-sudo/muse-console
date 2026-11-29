const tabBar = document.getElementById('tabBar');
const stage = document.getElementById('stage');
const backBtn = document.getElementById('backBtn');
const forwardBtn = document.getElementById('forwardBtn');
const reloadBtn = document.getElementById('reloadBtn');
const urlInput = document.getElementById('urlInput');
const openChromeBtn = document.getElementById('openChromeBtn');

const tabs = [];
let activeTabId = null;

function formatShortTitle(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('drive.google.com')) return '☁️ Google 云端';
    if (u.hostname.includes('docs.google.com')) return '📊 Google 表格';
    return u.hostname;
  } catch (_) {
    return '新标签页';
  }
}

function getActiveTab() {
  return tabs.find((t) => t.id === activeTabId) || null;
}

function renderTabBar() {
  tabBar.innerHTML = '';
  tabs.forEach((tab) => {
    const el = document.createElement('div');
    el.className = `tab-item ${tab.id === activeTabId ? 'active' : ''}`;
    el.title = tab.url;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'tab-title';
    titleSpan.textContent = tab.title || formatShortTitle(tab.url);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tab-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeTab(tab.id);
    });

    el.appendChild(titleSpan);
    el.appendChild(closeBtn);
    el.addEventListener('click', () => activateTab(tab.id));
    tabBar.appendChild(el);
  });
}

function activateTab(id) {
  activeTabId = id;
  tabs.forEach((t) => {
    t.webview.classList.toggle('active', t.id === id);
  });
  const active = getActiveTab();
  urlInput.value = active ? active.url : '';
  document.title = active ? `${active.title || '云端/表格'} - Muse 大屏工作窗` : 'Muse 云端与表格大屏工作窗';
  renderTabBar();
}

function closeTab(id) {
  const idx = tabs.findIndex((t) => t.id === id);
  if (idx < 0) return;
  const [removed] = tabs.splice(idx, 1);
  if (removed.webview && removed.webview.parentNode) {
    removed.webview.parentNode.removeChild(removed.webview);
  }
  if (tabs.length === 0) {
    window.close();
    return;
  }
  if (activeTabId === id) {
    const next = tabs[Math.max(0, idx - 1)];
    activateTab(next.id);
  } else {
    renderTabBar();
  }
}

function openTab({ url, partition, title }) {
  if (!url) return;
  const existing = tabs.find((t) => t.url === url);
  if (existing) {
    activateTab(existing.id);
    return;
  }

  const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const wv = document.createElement('webview');
  wv.setAttribute('src', url);
  wv.setAttribute('partition', partition || 'persist:muse_viewer_shared');
  wv.setAttribute('allowpopups', 'true');

  const tabObj = {
    id,
    url,
    partition: partition || 'persist:muse_viewer_shared',
    title: title || formatShortTitle(url),
    webview: wv
  };

  wv.addEventListener('page-title-updated', (e) => {
    if (e.title) {
      tabObj.title = e.title;
      if (activeTabId === id) document.title = `${e.title} - Muse 大屏工作窗`;
      renderTabBar();
    }
  });

  wv.addEventListener('did-navigate', (e) => {
    tabObj.url = e.url;
    if (activeTabId === id) urlInput.value = e.url;
  });

  wv.addEventListener('did-navigate-in-page', (e) => {
    if (e.isMainFrame) {
      tabObj.url = e.url;
      if (activeTabId === id) urlInput.value = e.url;
    }
  });

  stage.appendChild(wv);
  tabs.push(tabObj);
  activateTab(id);
}

backBtn.addEventListener('click', () => {
  const t = getActiveTab();
  if (t && t.webview.canGoBack()) t.webview.goBack();
});

forwardBtn.addEventListener('click', () => {
  const t = getActiveTab();
  if (t && t.webview.canGoForward()) t.webview.goForward();
});

reloadBtn.addEventListener('click', () => {
  const t = getActiveTab();
  if (t) t.webview.reload();
});

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const t = getActiveTab();
    let target = urlInput.value.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) target = 'https://' + target;
    if (t) t.webview.loadURL(target);
  }
});

openChromeBtn.addEventListener('click', () => {
  const t = getActiveTab();
  if (t && t.url) window.viewerAPI.openExternal(t.url);
});

window.viewerAPI.onOpenTab((data) => {
  openTab(data || {});
});
