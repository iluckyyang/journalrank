# JournalRank

Tampermonkey 用户脚本 / 浏览器扩展 —— 在学术网站自动识别期刊并显示期刊分区与收录信息。

> 当前版本暂支持 CNKI 、WOS、 Google scholar。

## 功能

- 在搜索结果页与文章详情页自动识别期刊名

- 查询本地内嵌数据库并在期刊名旁添加彩色徽章，直观展示：
  
  - JCR 分区 (Q1/Q2/Q3/Q4)
  - 中科院分区
  - 新锐分区

- 各类中文收录：EI、CSCD、CSSCI、北大核心等

- 校定期刊分类：河南财经政法大学学术期刊分类目录（2026 版）特殊奖励 / A / B / C 类
  （A、B 类为目录明确名单；C 类按校方规则实时判定）

## 支持网站

| 网站                                | 搜索结果页 | 文章详情页 | 备注  |
| --------------------------------- |:-----:|:-----:| --- |
| CNKI 中国知网 (cnki.net)              | ✅     | ✅     |     |
| Google Scholar (scholar.google.*) | ✅     |      |     |
| Web of Science (webofscience.com) | ✅     | ✅     |     |

## 安装

1. 安装 Tampermonkey 浏览器扩展
2. 打开 [journalrank.js](https://gcore.jsdelivr.net/gh/iluckyyang/journalrank@main/journalrank.user.js)，Tampermonkey 会提示安装
3. 安装时脚本会从 jsDelivr CDN 自动拉取期刊数据（`journals_flat.json.gz`），无需本地后端

## 浏览器扩展

`extension/` 是同一功能的扩展版本，支持 Chrome、Edge、Firefox。数据已打包进扩展，无需联网、无需额外权限。

**生成**（修改脚本后重新生成）：

```bash
node extension/build.js
```

构建脚本会读取 `journalrank.user.js`：去掉 userscript 元数据头、注入 `GM_*` 兼容层与扩展桥接、按 `@match` 生成 manifest，并打包期刊数据。因此脚本侧的修复会自动同步到扩展。

**安装**（构建产物为两个可直接加载的目录）：

| 浏览器 | 步骤 |
| --- | --- |
| Chrome / Edge | 打开 `chrome://extensions`（Edge 为 `edge://extensions`）→ 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `extension/dist/chrome/` 目录 |
| Firefox | 打开 `about:debugging#/runtime/this-firefox` →「临时载入附加组件」→ 选择 `extension/dist/firefox/manifest.json` |

**使用**：点击工具栏图标打开弹窗，可开关脚本、开关悬浮提示、勾选要显示的分区/收录库，以及立即重新扫描或清除缓存。

## 数据格式

本脚本使用 `journals_flat.json.gz` 内嵌数据，每条期刊数据包含：

```json
{
  "name": "期刊名",
  "name_en": "英文刊名",
  "issn": "ISSN",
  "if": 影响因子,
  "jcr_quartile": "Q1",
  "cas_zone": "1区",
  "ei": true,
  "cscd": true,
  "cssci": true,
  "pku": true,
  ...
}
```

## 更新日志

- **v0.0.5**

  - 新增河南财经政法大学学术期刊分类目录（2026 版）：特殊奖励 4 种、A 类 273 种、B 类 505 种
  - C 类按校方规则运行时判定（CSSCI 来源 / CSCD 核心库 / 中科院 1-3 区 / EI 收录）

- **v0.0.1**
  
  - 首次发布（GitHub 托管）
  - 数据源使用 jsDelivr CDN，去除本地后端依赖
  - 支持 CNKI 知网、Web of Science、Google Scholar

## License

AGPL-3.0-or-later
