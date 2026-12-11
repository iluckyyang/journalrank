#!/usr/bin/env node
/**
 * 由 userscript 生成浏览器扩展（Chrome / Edge / Firefox 通用）。
 *
 * 转换内容：
 *   1. 去掉 ==UserScript== 元数据块
 *   2. 前置 GM_* 兼容层（src/shim.js），让原逻辑无需改动
 *   3. 在启动代码前注入扩展桥接（src/bridge.js），用弹窗取代 TM 菜单
 *   4. 由 @match / @version / @description 生成 manifest
 *   5. 打包 data/journals_flat.json.gz，无需联网与额外权限
 *
 * 产物为两个可直接加载的目录：
 *   dist/chrome/   —— Chrome / Edge
 *   dist/firefox/  —— Firefox
 *
 * 用法：node extension/build.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = __dirname;
const SRC = path.join(ROOT, 'journalrank.user.js');
const DIST = path.join(OUT, 'dist');

const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, s) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
};

// ---------------------------------------------------------------- 读取用户脚本
let src = read(SRC);

// 解析元数据
const meta = {};
const matches = [];
const metaMatch = src.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/);
if (!metaMatch) throw new Error('未找到 userscript 元数据块');
for (const raw of metaMatch[1].split(/\r?\n/)) {
  const line = raw.trim();
  const m = line.match(/^\/\/\s+@(\w+)\s+([\s\S]*)$/);
  if (!m) continue;
  const [, key, val] = m;
  if (key === 'match') matches.push(val.trim());
  else if (!(key in meta)) meta[key] = val.trim();
}
if (matches.length === 0) throw new Error('未解析到任何 @match');

const name = meta.name || 'JournalRank';
const version = meta.version || '0.0.0';
// Chrome 限制 manifest description 最长 132 字符
let description = meta.description || '';
if (description.length > 132) description = description.slice(0, 129) + '...';

// ---------------------------------------------------------------- 生成 content.js
const body = src.slice(src.indexOf('// ==/UserScript==') + '// ==/UserScript=='.length);
const shim = read(path.join(OUT, 'src', 'shim.js'));
const bridge = read(path.join(OUT, 'src', 'bridge.js'));

// 桥接必须注入到外层 IIFE 内部，才能访问 SETTINGS / rerenderAll 等；
// 且要放在启动代码之前，保证已存设置在首次扫描前被应用。
const kickoff = body.indexOf('// Kick off');
const closing = body.lastIndexOf('})();');
const injectAt = kickoff !== -1 ? kickoff : closing;
if (injectAt === -1) throw new Error('未找到注入点');

const contentJs =
  '// 本文件由 extension/build.js 自动生成，请勿直接编辑。\n' +
  '// 源文件：journalrank.user.js\n\n' +
  shim + '\n' +
  body.slice(0, injectAt) +
  '\n' + bridge + '\n' +
  body.slice(injectAt);

// ---------------------------------------------------------------- manifest
const hasIcons = [16, 48, 128].every((s) =>
  fs.existsSync(path.join(OUT, 'icons', `icon${s}.png`))
);
const iconBlock = hasIcons
  ? {
      icons: { 16: 'icons/icon16.png', 48: 'icons/icon48.png', 128: 'icons/icon128.png' },
      action: {
        default_popup: 'popup.html',
        default_icon: { 16: 'icons/icon16.png', 48: 'icons/icon48.png', 128: 'icons/icon128.png' },
      },
    }
  : { action: { default_popup: 'popup.html' } };

const base = {
  manifest_version: 3,
  name,
  version,
  description,
  permissions: ['storage'],
  ...iconBlock,
  content_scripts: [
    {
      matches,
      js: ['content.js'],
      run_at: 'document_idle',
      all_frames: false,
    },
  ],
  web_accessible_resources: [
    {
      resources: ['data/journals_flat.json.gz'],
      matches: ['<all_urls>'],
    },
  ],
};

// Firefox：MV3 允许无 background；补上 gecko id 供临时/正式安装，
// data_collection_permissions 是 AMO 新增强制项，本扩展不采集任何数据。
const firefoxManifest = {
  ...base,
  browser_specific_settings: {
    gecko: {
      id: 'journalrank@iluckyyang.github.io',
      strict_min_version: '140.0',
      data_collection_permissions: {
        required: ['none'],
      },
    },
  },
};

// ---------------------------------------------------------------- 产出两个可直接加载的目录
// 先清空 dist，避免上一次构建的残留文件混进扩展包
fs.rmSync(DIST, { recursive: true, force: true });

const files = {
  'content.js': contentJs,
  'popup.html': read(path.join(OUT, 'src', 'popup.html')),
  'popup.js': read(path.join(OUT, 'src', 'popup.js')),
};

const targets = [
  { dir: 'chrome', manifest: base },
  { dir: 'firefox', manifest: firefoxManifest },
];

for (const { dir, manifest } of targets) {
  const out = path.join(DIST, dir);
  for (const [file, text] of Object.entries(files)) write(path.join(out, file), text);
  write(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  fs.mkdirSync(path.join(out, 'data'), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, 'data', 'journals_flat.json.gz'),
    path.join(out, 'data', 'journals_flat.json.gz')
  );

  if (hasIcons) {
    fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
    for (const s of [16, 48, 128]) {
      fs.copyFileSync(
        path.join(OUT, 'icons', `icon${s}.png`),
        path.join(out, 'icons', `icon${s}.png`)
      );
    }
  }
}

console.log('✔ 构建完成');
console.log(`  版本 ${version} | 匹配站点 ${matches.length} 个 | 图标 ${hasIcons ? '已包含' : '未提供'}`);
console.log('');
console.log('  Chrome / Edge : 加载', path.join(DIST, 'chrome'));
console.log('  Firefox       : 加载', path.join(DIST, 'firefox'));
