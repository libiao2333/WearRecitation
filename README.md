# 腕上研诗 / 古诗词检索

本仓库包含两个手表平台的本地古诗词应用。

## 分支说明

| 分支 | 平台 | 应用名 | 说明 |
|---|---|---|---|
| `main` | — | 仓库首页 | 分支说明与导航 |
| `master` | 安卓版 OPPO Watch（ColorOS Watch） | **腕上研诗** | Kotlin + Android，基于 OPPO Watch ColorOS 公共组件 heytap-widget-v7.0.18 |
| `watchS` | 轻智能 OPPO Watch S（Glyphix OS） | **古诗词检索** | Glyphix（TypeScript + `.ux`），源码在分支根目录 |

## 快速开始

- **安卓版**：切到 `master` 分支，用 Android Studio 打开，Gradle 构建。
- **Watch S 版**：切到 `watchS` 分支，执行 `npm install` 和 `npm run build`，再用瑰元助手或侧载工具安装。

## 功能概览

- 古诗文检索：按篇名、作者、名句搜索
- 诗词详情：原文、译文、作者
- 名句检索与赏析
- 诗人/作者信息
- 背诵复习：基于艾宾浩斯遗忘曲线的调度

## 说明

1. 两个分支面向不同平台，请勿直接合并。
2. 部分内容由人工智能生成。
3. 使用者应当遵循 GPLv3.0 协议。
4. 有问题欢迎联系 QQ：1971298757。
5. `master` 使用 OPPO Watch ColorOS 公共组件（heytap-widget-v7.0.18）；`watchS` 使用 Glyphix SDK。
