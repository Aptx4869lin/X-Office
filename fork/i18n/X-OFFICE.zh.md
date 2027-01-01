<p align="center"><img src="../brand/icon/x-office.png" alt="X Office 图标" width="140"></p>

<h1 align="center">X Office</h1>

<p align="center"><b>用你自己的 AI 的个人办公软件。</b><br>
文档、表格、幻灯片、PDF、Markdown、HTML 和白板，都在一个桌面应用里。</p>

<p align="center"><a href="../../.github/README.md">English</a> · 简体中文</p>

X Office 是开源项目 [GenOffice](https://github.com/genspark-ai/genoffice) 的分叉，会跟进官方的新版本，同时保留自己的改动。它不是 GenOffice 作者制作或认可的产品。

## 和官方版有什么不同

- **只用你自己的 AI。** 去掉了自带的 Genspark AI 和登录。对话、生图、媒体解析、联网搜索和语音，都用你自己设置的服务。
- **可以放多个 AI 源。** 数量不限，同一家可以加多个 Key，也可以加自建服务器。在设置里或任何编辑器的 AI 面板里都能切换。
- **任何文件都能交给 AI。** 每个 AI 面板都能选择、拖入或粘贴任意类型的文件：文档、表格、旧版 Office 文件、压缩包、邮件、源代码都可以。
- **内置 Notion。** 在标签页里打开 Notion，让你的 AI 读取和修改页面。修改前先由你确认，改完可以一键撤销。
- **更安全的删除。** 首页只能删除侧边栏文件夹里的文件，只是打开看过的其他文件不会被误删。
- **不统计使用情况。** 去掉了使用统计、求 Star 的提示和检查更新。
- **自己的名字和图标。** 第一次打开时，会接管已安装的 GenOffice 的设置和文稿文件夹。

其他功能和 GenOffice 一样，介绍见[官方说明](../../docs/i18n/README.zh-CN.md)。命令行工具仍叫 `genoffice`。

## 设置 AI

打开 **设置 › AI 模型**，点 **添加 AI 源**，填入 API Key 后保存。Key 只保存在你的电脑上。

## 自己编译

目前没有现成的安装包。需要先装好 Node.js 和 Rust。

```bash
npm ci
npm run dev
```

## 维护

怎样修改、怎样合并官方更新，见[分叉维护说明](README.zh.md)。

## 许可证

和 GenOffice 一样使用 [Apache License 2.0](../../LICENSE)，另见 [NOTICE](../../NOTICE)。GenOffice 和 Genspark 是 Mainfunc, Inc. 的商标。
