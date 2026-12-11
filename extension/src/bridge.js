// ===========================================================================
// JournalRank 浏览器扩展 —— 扩展桥接
// 原 Tampermonkey 菜单由扩展弹窗取代：内容脚本这边负责响应弹窗指令、
// 并在页面载入时把持久化设置应用上来。
// 本文件由 build.js 注入到 IIFE 结束前，因此可直接访问脚本内部变量。
// ===========================================================================
(function initExtensionBridge() {
  if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) return;

  /** 从扩展存储读取设置并应用（rerender=true 时立即重绘徽章）。 */
  function applyStoredSettings(rerender) {
    try {
      chrome.storage.local.get('os_settings', function (all) {
        const raw = all && all.os_settings;
        if (raw) {
          try { Object.assign(SETTINGS, JSON.parse(raw)); } catch (e) { /* 忽略损坏的设置 */ }
        }
        SETTINGS.useLocal = true;   // 扩展只有本地打包库可用
        if (rerender) rerenderAll();
      });
    } catch (e) { /* 扩展上下文失效（如被卸载）时静默忽略 */ }
  }

  chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
    if (!msg || typeof msg !== 'object') return;

    switch (msg.type) {
      case 'jr-ping':
        reply({
          ok: true,
          version: SCRIPT_VERSION,
          ready: !!localDB._ready,
          indexed: localDB._byTitle ? localDB._byTitle.size : 0,
          enabled: !!SETTINGS.enabled,
          showTooltip: !!SETTINGS.showTooltip,
          sources: SELECTABLE_SOURCES.map(function (k) {
            const lbl = sourceLabel(k);
            return { key: k, short: lbl.short, full: lbl.full, on: !isSourceDisabled(k) };
          }),
        });
        return true;

      case 'jr-rerender':
        rerenderAll();
        reply({ ok: true });
        return true;

      case 'jr-clear-cache':
        try { GM_set('os_cache:__cleared__', String(Date.now())); } catch (e) { /* ignore */ }
        rerenderAll();
        reply({ ok: true });
        return true;

      case 'jr-settings-changed':
        applyStoredSettings(true);
        reply({ ok: true });
        return true;
    }
  });

  // 页面载入即应用已存设置（默认值下等同于无操作）
  applyStoredSettings(true);
})();
