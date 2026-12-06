# 腕上研诗 / 古诗词检索

本仓库包含两个手表版本的本地古诗词检索应用。

## 分支说明

| 分支 | 平台 | 应用名 | 说明 |
|---|---|---|---|
| `master` | 安卓版 OPPO Watch | **腕上研诗** | 基于 OPPO Watch ColorOS 公共组件（heytap-widget-v7.0.18）的定制版本 |
| `watchS` | 轻智能 OPPO Watch S（Glyphix OS） | **古诗词检索** | 基于 Glyphix 的定制版本，源码在本分支根目录 |

## watchS 分支

- 运行平台：OPPO Watch S（OWW262）/ Glyphix OS
- 技术栈：Glyphix（TypeScript + `.ux`）
- 源码目录：`src/`
- 数据文件：`src/common/poems.json`、`poems_junior.json`、`authors*.json`、`curriculum.json`

### 构建

```bash
npm install
npm run build
```

构建产物使用瑰元助手或侧载工具安装到手表。

## 说明

1. 主程序在 `master` 分支里；`watchS` 分支是轻智能手表版本。
2. 此程序部分内容由人工智能生成。
3. 使用者应当遵循 GPLv3.0 协议。
4. 有问题欢迎联系 QQ：1971298757。
5. `master` 分支使用 OPPO 提供的 OPPO Watch ColorOS 公共组件（heytap-widget-v7.0.18）；`watchS` 分支使用 Glyphix SDK。
