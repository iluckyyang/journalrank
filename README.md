# JournalRank

Tampermonkey 用户脚本 / 浏览器扩展 —— 在学术网站自动识别期刊，并在期刊名旁显示分区与收录信息。

浏览器插件版不发起任何网络请求，不采集任何用户数据。

## 功能

- 自动识别搜索结果页与文章详情页中的期刊名与 ISSN
- 在期刊名旁添加彩色徽章，展示：
  - 影响因子（IF）
  - JCR 分区（Q1–Q4）
  - 中科院分区（含 Top）
  - 新锐分区（大类 / 小类 / Top / 预警）
  - EI、CSCD、CSSCI、北大核心、科技核心

## 支持网站

| 站点                       | 域名                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| 中国知网 CNKI              | `cnki.net`                                                                                                |
| 万方数据                   | `wanfangdata.com.cn`                                                                                      |
| Google Scholar             | `scholar.google.com` / `.com.hk` / `.com.tw` / `.co.uk` / `.com.au` / `.ca`，以及 `googleusercontent.com` |
| 百度学术                   | `xueshu.baidu.com`                                                                                        |
| Web of Science / Clarivate | `webofscience.com`、`clarivate.cn`、`webofscience.clarivate.cn`、`clarivate.com`                          |
| ScienceDirect              | `sciencedirect.com`                                                                                       |
| Springer                   | `springer.com`                                                                                            |
| Wiley Online Library       | `wiley.com`（含 `agupubs.onlinelibrary.wiley.com` 等子站）                                                |
| Nature                     | `nature.com`                                                                                              |
| PubMed                     | `pubmed.ncbi.nlm.nih.gov`                                                                                 |
| Taylor & Francis           | `tandfonline.com`                                                                                         |

初步适配，支持效果不一定好，可自行添加支持网站。

## 安装

### 用户脚本（Tampermonkey）

1. 安装 Tampermonkey 浏览器扩展
2. 打开 [journalrank.user.js](https://cdn.jsdelivr.net/gh/iluckyyang/journalrank@main/journalrank.user.js)，Tampermonkey 会提示安装；若该地址无法访问，改用[备用地址](https://gcore.jsdelivr.net/gh/iluckyyang/journalrank@main/journalrank.user.js)，也可直接点击 GitHub 仓库中的原文件
3. 安装时脚本会从 jsDelivr CDN 拉取期刊数据（`journals_flat.json.gz`），无需本地后端
4. 第一次使用Tampermonkey（篡改猴），需要更改插件选项，打开“允许用户脚本”

### 浏览器扩展（Chrome / Edge / Firefox）

`extension/` 是同一功能的扩展版本，数据随扩展打包，无需联网、无需额外权限（仅 `storage`）。

| 浏览器        | 步骤                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Chrome / Edge | 打开 `chrome://extensions`（Edge 为 `edge://extensions`）→ 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `extension/dist/chrome/` 目录 |
| Firefox       | 打开 `about:debugging#/runtime/this-firefox` →「临时载入附加组件」→ 选择 `extension/dist/firefox/manifest.json`                            |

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

| 字段                            | 说明                                                             |
| ------------------------------- | ---------------------------------------------------------------- |
| `ti`                            | 刊名                                                             |
| `in` / `es`                     | ISSN / eISSN（8 位，不含连字符）                                 |
| `zh`                            | 中文刊名或别名，用于中文期刊匹配                                 |
| `IF`                            | 影响因子，`v` 值、`y` 年份                                       |
| `jcr`                           | JCR 分区（Q1–Q4）                                                |
| `cas`                           | 中科院分区，`tp` 表示 Top                                        |
| `xr` / `xrSmall`                | 新锐分区大类 / 小类，数组元素含 `c` 学科、`t` 是否 Top、`w` 预警 |
| `xrWarn`                        | 新锐预警                                                         |
| `ei` / `cscd` / `cssci` / `pku` | 各收录库标记                                                     |

数据来自公开分区与收录名单的整理，仅供参考，请以官方发布为准。

## 更新日志

- **v0.1.0**

  - 统一徽章色彩体系：分区与各收录库改用同一明度色阶，白字对比度一致
  - 修复 PubMed 页面识别（列表页引用串取刊名、详情页期刊按钮），并补充 NLM 期刊缩写数据
  - 修复 Springer 搜索页失效，更新搜索/文章/期刊主页选择器
  - 收紧模糊匹配并校验 ISSN，消除页面标题被误判成期刊的问题

- **v0.0.6**

  - 新增浏览器扩展（Chrome / Edge / Firefox），数据随扩展打包
  - 新增扩展弹窗：开关脚本与悬浮提示、勾选数据库、重新扫描、清除缓存
  - 新增「数据库选择」菜单，可自由开关 14 个分区/收录库
  - 移除依赖本地后端的失效菜单

- **v0.0.1**

  - 首次发布（GitHub 托管）
  - 数据源使用 jsDelivr CDN，去除本地后端依赖
  - 支持 CNKI 知网、Web of Science、Google Scholar

## License

AGPL-3.0-or-later
