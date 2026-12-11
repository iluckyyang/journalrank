# JournalRank

Tampermonkey 用户脚本 / 浏览器扩展 —— 在学术网站自动识别期刊，并在期刊名旁显示分区与收录信息。

数据全部内嵌，无需本地后端；扩展版不发起任何网络请求，也不采集任何用户数据。

## 功能

- 自动识别搜索结果页与文章详情页中的期刊名与 ISSN
- 在期刊名旁添加彩色徽章，展示：
  - 影响因子（IF）
  - JCR 分区（Q1–Q4）
  - 中科院分区（含 Top）
  - 新锐分区（大类 / 小类 / Top / 预警）
  - EI、CSCD、CSSCI、北大核心、科技核心、CCF、DOAJ
  - 河南财经政法大学学术期刊分类目录（2026 版）：特殊奖励 / A / B / C
    （A、B 类为目录明确名单；C 类按校方规则实时判定）
- 鼠标悬停显示完整信息：数据年份、学科分类、是否 Top、预警状态等
- 可自由开关要显示的分区/收录库，不必忍受不关心的徽章
- 扩展版提供弹窗设置：启用脚本、悬浮提示、数据库勾选、重新扫描、清除缓存

> 徽章是否出现取决于数据源是否收录该期刊；例如科技核心、CCF、DOAJ 目前尚无数据，勾选后也不会产生徽章。

## 支持网站

| 站点 | 域名 |
| --- | --- |
| 中国知网 CNKI | `cnki.net` |
| 万方数据 | `wanfangdata.com.cn` |
| 维普 | `cqvip.com` |
| Google Scholar | `scholar.google.com` / `.com.hk` / `.com.tw` / `.co.uk` / `.com.au` / `.ca`，以及 `googleusercontent.com` |
| 百度学术 | `xueshu.baidu.com` |
| 蓝帆书（百度学术镜像） | `xueshu.lanfanshu.cn` |
| Web of Science / Clarivate | `webofscience.com`、`clarivate.cn`、`webofscience.clarivate.cn`、`clarivate.com` |
| 中科院分区表 | `fenqubiao.com` |
| ScienceDirect | `sciencedirect.com` |
| Springer | `springer.com` |
| Nature | `nature.com` |
| PubMed | `pubmed.ncbi.nlm.nih.gov` |
| Taylor & Francis | `tandfonline.com` |

适用范围以 `journalrank.user.js` 的 `@match` 与扩展 `manifest.json` 的 `matches` 为准，新增站点需同时补充站点选择器。

## 安装

### 用户脚本（Tampermonkey）

1. 安装 Tampermonkey 浏览器扩展
2. 打开 [journalrank.user.js](https://gcore.jsdelivr.net/gh/iluckyyang/journalrank@main/journalrank.user.js)，Tampermonkey 会提示安装
3. 安装时脚本会从 jsDelivr CDN 拉取期刊数据（`journals_flat.json.gz`），无需本地后端

### 浏览器扩展（Chrome / Edge / Firefox）

`extension/` 是同一功能的扩展版本，数据随扩展打包，无需联网、无需额外权限（仅 `storage`）。

| 浏览器 | 步骤 |
| --- | --- |
| Chrome / Edge | 打开 `chrome://extensions`（Edge 为 `edge://extensions`）→ 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `extension/dist/chrome/` 目录 |
| Firefox | 打开 `about:debugging#/runtime/this-firefox` →「临时载入附加组件」→ 选择 `extension/dist/firefox/manifest.json` |

Firefox 最低要求 140（manifest 中的 `data_collection_permissions` 自该版本起支持）；Chrome / Edge 需支持 Manifest V3。

## 构建

扩展产物由用户脚本自动生成，修改 `journalrank.user.js` 后执行：

```bash
node extension/build.js
```

构建脚本会：

1. 去掉 `==UserScript==` 元数据头
2. 前置 `GM_*` 兼容层（`extension/src/shim.js`），让原逻辑无需改动
3. 在启动代码前注入扩展桥接（`extension/src/bridge.js`），用弹窗取代 Tampermonkey 菜单
4. 按 `@match` 生成 manifest，并打包期刊数据

因此脚本侧的修复会自动同步到扩展，无需手动维护两份逻辑。

## 项目结构

```
journalrank.user.js      # 用户脚本源文件（唯一逻辑源）
data/
  journals_flat.json     # 期刊数据（明文）
  journals_flat.json.gz  # 期刊数据（压缩，脚本/扩展实际使用）
extension/
  build.js               # 构建脚本
  src/                   # GM 兼容层、扩展桥接、弹窗
  icons/                 # 扩展图标
  dist/chrome/           # Chrome / Edge 可直接加载
  dist/firefox/          # Firefox 可直接加载
```

## 数据格式

`journals_flat.json` 是数组，每条记录对应一本期刊：

```json
{
  "ti": "Annual Review of Psychology",
  "in": "00664308",
  "es": "15452085",
  "IF": { "v": "41.8", "y": 2025 },
  "jcr": { "v": "Q1", "y": 2026 },
  "cas": { "v": "1区", "tp": true, "y": 2025 },
  "xr": [{ "v": "1区", "y": 2026, "c": "心理学", "t": true, "w": "" }],
  "xrSmall": [{ "v": "1区", "y": 2026, "c": "心理学：综合", "t": false, "w": "" }],
  "hncj": [{ "v": "A", "y": 2026, "c": "心理学", "t": false, "w": "" }]
}
```

| 字段 | 说明 |
| --- | --- |
| `ti` | 刊名 |
| `in` / `es` | ISSN / eISSN（8 位，不含连字符） |
| `zh` | 中文刊名或别名，用于中文期刊匹配 |
| `IF` | 影响因子，`v` 值、`y` 年份 |
| `jcr` | JCR 分区（Q1–Q4） |
| `cas` | 中科院分区，`tp` 表示 Top |
| `xr` / `xrSmall` | 新锐分区大类 / 小类，数组元素含 `c` 学科、`t` 是否 Top、`w` 预警 |
| `xrWarn` | 新锐预警 |
| `ei` / `cscd` / `cssci` / `pku` | 各收录库标记 |
| `hncj` | 河南财经政法大学分类：`v` 为特殊奖励 / A / B / C |

数据来自公开分区与收录名单的整理，仅供参考，请以官方发布为准。

## 更新日志

- **v0.0.6**

  - 新增浏览器扩展（Chrome / Edge / Firefox），数据随扩展打包
  - 新增扩展弹窗：开关脚本与悬浮提示、勾选数据库、重新扫描、清除缓存
  - 新增「数据库选择」菜单，可自由开关 14 个分区/收录库
  - 移除依赖本地后端的失效菜单

- **v0.0.5**

  - 新增河南财经政法大学学术期刊分类目录（2026 版）：特殊奖励 4 种、A 类 273 种、B 类 505 种
  - C 类按校方规则运行时判定（CSSCI 来源 / CSCD 核心库 / 中科院 1-3 区 / EI 收录）

- **v0.0.1**

  - 首次发布（GitHub 托管）
  - 数据源使用 jsDelivr CDN，去除本地后端依赖
  - 支持 CNKI 知网、Web of Science、Google Scholar

## License

AGPL-3.0-or-later
