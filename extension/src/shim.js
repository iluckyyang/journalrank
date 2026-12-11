// ===========================================================================
// JournalRank 浏览器扩展 —— GM_* 兼容层
// 将 Tampermonkey 专有 API 映射到 WebExtension API，供原脚本逻辑无改动复用。
// 本文件由 build.js 拼接进 content.js 顶部（IIFE 之外）。
// ===========================================================================

// 同步内存镜像：GM_getValue 是同步语义，而 chrome.storage 是异步的。
// 启动时先从 storage 载入到镜像，之后读写都走镜像，保证同步行为不变。
const JR_SYNC_STORE = Object.create(null);

// 超过该长度的值不落盘。期刊库解压后的原始文本约 7.7MB，写进 storage
// 会占满配额且毫无收益（每次都可直接从打包文件读取），此处直接跳过。
const JR_MAX_PERSIST = 1024 * 1024;

function GM_getValue(key, def) {
  return Object.prototype.hasOwnProperty.call(JR_SYNC_STORE, key)
    ? JR_SYNC_STORE[key]
    : def;
}

function GM_setValue(key, val) {
  JR_SYNC_STORE[key] = val;
  try {
    if (typeof val === 'string' && val.length > JR_MAX_PERSIST) return;
    chrome.storage.local.set({ [key]: val });
  } catch (e) { /* 配额或上下文失效，忽略 */ }
}

function GM_addStyle(css) {
  const el = document.createElement('style');
  el.textContent = css;
  (document.head || document.documentElement).appendChild(el);
  return el;
}

// 打包的期刊库（扩展内资源，同源，无需额外权限）
function GM_getResourceURL(name) {
  try {
    return chrome.runtime.getURL('data/journals_flat.json.gz');
  } catch (e) {
    return '';
  }
}

// 仅供参考：默认数据来自打包文件，不需要它。保留实现以便自定义地址时不崩。
function GM_xmlhttpRequest(details) {
  const d = details || {};
  const ctrl = new AbortController();
  const timer = setTimeout(() => {
    try { ctrl.abort(); } catch (e) { /* ignore */ }
    if (d.ontimeout) d.ontimeout();
  }, d.timeout || 30000);

  fetch(d.url, {
    method: d.method || 'GET',
    headers: d.headers || {},
    body: d.data,
    signal: ctrl.signal,
    credentials: 'include',
  }).then(async (r) => {
    let body;
    if (d.responseType === 'blob') body = await r.blob();
    else if (d.responseType === 'arraybuffer') body = await r.arrayBuffer();
    else body = await r.text();
    clearTimeout(timer);
    if (d.onload) {
      d.onload({
        status: r.status,
        responseText: typeof body === 'string' ? body : '',
        response: body,
        finalUrl: r.url,
      });
    }
  }).catch((e) => {
    clearTimeout(timer);
    if (d.onerror) d.onerror(e);
  });
}

// 启动时把持久化设置载入同步镜像（在脚本主体运行前完成一次即可）
try {
  chrome.storage.local.get(null, (all) => {
    if (!all) return;
    for (const k of Object.keys(all)) JR_SYNC_STORE[k] = all[k];
  });
} catch (e) { /* ignore */ }
