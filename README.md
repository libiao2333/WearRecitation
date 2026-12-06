# 腕上研诗

安卓版 OPPO Watch 的本地古诗词研究与背诵应用。

> 轻智能 OPPO Watch S（Glyphix OS）版本请使用 `watchS` 分支的「古诗词检索」。

## 平台与依赖

- Android / Kotlin
- OPPO Watch ColorOS 公共组件：`app/libs/heytap-widget-v7.0.18.aar`
- Gradle（Kotlin DSL）

## 功能

- 古诗文检索：按篇名、作者、名句搜索
- 诗词详情：原文、译文、作者
- 名句检索
- 诗人/作者信息
- 背诵复习：基于艾宾浩斯遗忘曲线的调度（`EbbinghausScheduler`）

## 目录结构

```
app/
  src/main/
    java/com/libiao/WearRecitation/
      MainActivity.kt
      model/        Poem、Poet、Sentence、EbbinghausScheduler
      scr/          主界面、搜索、详情、作者页
      util/         PoetDatabaseHelper
    assets/Ancientpoetry/   古文、名句、诗人 JSON 数据
    res/                    布局、图标、主题
  libs/heytap-widget-v7.0.18.aar
```

## 构建

1. 用 Android Studio 打开本分支。
2. 确认 `app/libs/heytap-widget-v7.0.18.aar` 存在。
3. Gradle Sync 后构建 `app`，安装到 OPPO Watch。

## 说明

- 部分内容由人工智能生成。
- 遵循 GPLv3.0 协议。
- 联系 QQ：1971298757。
