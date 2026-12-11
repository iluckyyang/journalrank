// JournalRank 扩展弹窗
// 分区库列表由内容脚本提供（与 userscript 中的 SELECTABLE_SOURCES 同源），
// 避免在两处各维护一份清单。
const STORE_KEY = 'os_settings';
const $ = (id) => document.getElementById(id);

let settings = {};
let tabId = null;
let pageSources = null;   // 由内容脚本返回

/** 读取持久化设置（userscript 以 JSON 字符串形式存在 os_settings）。 */
function loadSettings(cb) {
  chrome.storage.local.get(STORE_KEY, (all) => {
    let s = {};
    try { s = JSON.parse((all && all[STORE_KEY]) || '{}'); } catch (e) { s = {}; }
    settings = s || {};
    cb();
  });
}

function persist(cb) {
  chrome.storage.local.set({ [STORE_KEY]: JSON.stringify(settings) }, () => {
    if (cb) cb();
  });
}

/** 向当前标签页的内容脚本发消息；不可用时回调 null。 */
function send(type, cb) {
  if (tabId === null || !chrome.tabs || !chrome.tabs.sendMessage) {
    if (cb) cb(null);
    return;
  }
  chrome.tabs.sendMessage(tabId, { type }, (resp) => {
    // 内容脚本不存在时 lastError 会被设置，必须读取以免控制台报错
    void chrome.runtime.lastError;
    if (cb) cb(resp || null);
  });
}

/** 设置变更：先落盘，再通知内容脚本应用。 */
function applyChange() {
  persist(() => { send('jr-settings-changed'); });
}

function renderSources(list) {
  const box = $('sources');
  box.textContent = '';
  for (const src of list) {
    const row = document.createElement('label');
    row.className = 'src';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!src.on;
    cb.dataset.key = src.key;
    cb.addEventListener('change', onSourcesChanged);

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = src.full;

    const short = document.createElement('span');
    short.className = 'short';
    short.textContent = src.short;

    row.append(cb, name, short);
    box.appendChild(row);
  }
  $('sourcesBlock').classList.remove('hidden');
}

function onSourcesChanged() {
  const off = [];
  for (const cb of $('sources').querySelectorAll('input[type="checkbox"]')) {
    if (!cb.checked) off.push(cb.dataset.key);
  }
  settings.disabledSources = off;
  applyChange();
}

function setAll(value) {
  for (const cb of $('sources').querySelectorAll('input[type="checkbox"]')) {
    cb.checked = value;
  }
  onSourcesChanged();
}

function setStatus(text, warn) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('warn', !!warn);
}

function init() {
  $('version').textContent = 'v' + chrome.runtime.getManifest().version;

  // 两个开关与页面无关，直接从存储渲染
  $('enabled').addEventListener('change', (e) => {
    settings.enabled = e.target.checked;
    applyChange();
  });
  $('tooltip').addEventListener('change', (e) => {
    settings.showTooltip = e.target.checked;
    applyChange();
  });

  $('allBtn').addEventListener('click', () => setAll(true));
  $('noneBtn').addEventListener('click', () => setAll(false));

  $('rescanBtn').addEventListener('click', () => {
    send('jr-rerender', (resp) => {
      setStatus(resp ? '已重新扫描当前页面' : '当前页面不支持 JournalRank', !resp);
    });
  });

  $('clearBtn').addEventListener('click', () => {
    send('jr-clear-cache', (resp) => {
      setStatus(resp ? '缓存已清除并重新扫描' : '当前页面不支持 JournalRank', !resp);
    });
  });

  loadSettings(() => {
    $('enabled').checked = settings.enabled !== false;
    $('tooltip').checked = settings.showTooltip !== false;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0]) tabId = tabs[0].id;

      send('jr-ping', (resp) => {
        if (!resp || !resp.ok) {
          setStatus('当前页面不支持 JournalRank。请在知网、Web of Science、Google 学术等站点打开。', true);
          return;
        }
        pageSources = resp.sources || [];
        if (pageSources.length) renderSources(pageSources);
        const idx = resp.indexed || 0;
        setStatus(idx
          ? `数据库已就绪：${idx} 个期刊索引`
          : '数据库加载中，稍后会自动显示徽章');
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
