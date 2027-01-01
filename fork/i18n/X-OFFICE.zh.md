<p align="center"><img src="../brand/icon/x-office.png" alt="X Office 图标" width="120"></p>

<h1 align="center">X Office</h1>

<p align="center"><b>用你自己的 AI，还能直接操作 Notion 的办公软件。</b><br>
文档、表格、幻灯片、PDF、Markdown、HTML 和白板，都在一个桌面应用里。</p>

<p align="center"><a href="../../.github/README.md">English</a> · 简体中文</p>

<p align="center"><img src="../brand/readme/editor.zh.png" alt="在 X Office 里编辑 Word 文档，AI 面板在右侧" width="100%"></p>

X Office 是开源 AI 办公软件 [GenOffice](https://github.com/genspark-ai/genoffice) 的分叉。官方的编辑器全部保留，再补上我们想要的：不带自带的 AI，不统计使用情况，内置 Notion，也更不容易误删文件。

## 和官方版有什么不同

|                  | GenOffice 官方版                         | X Office                                                        |
| ---------------- | ---------------------------------------- | --------------------------------------------------------------- |
| **AI**           | 自带 Genspark AI（需登录），或自己的 Key | 只用你自己设置的服务                                            |
| **Key**          | 每家一个，另可加自定义接口               | 数量不限，同一家也能加多个                                      |
| **Notion**       | 没有                                     | 在标签页里打开，AI 能读取和修改，改之前先问你                   |
| **语音**         | 说完一句再执行                           | 填好 Gemini Key 后，边说边改；小改动立刻完成，大的交给你选的 AI |
| **给 AI 的文件** | 只接受列出的文件类型                     | 每个 AI 面板都接受任何文件                                      |
| **首页删除**     | 列表里的文件都能删                       | 只能删侧边栏文件夹里的文件                                      |
| **使用统计**     | 官方安装包默认开启                       | 已去掉                                                          |
| **安装包**       | 提供 macOS、Windows、Linux 版            | 没有，需要[自己编译](#自己编译)                                 |

其他功能和 GenOffice 一样：直接编辑真正的 `.docx`、`.xlsx`、`.pptx` 文件，AI 的修改可以逐条查看，还有语音控制、命令行和 MCP 服务器。介绍见[官方说明](../../docs/i18n/README.zh-CN.md)。

## 用你自己的 AI，想加几个都行

<img src="../brand/readme/sources.zh.png" alt="设置里有五个 AI 源：Claude、DeepSeek、两个 OpenAI 的 Key 和一台自建服务器" width="100%">

可以添加 Claude、OpenAI、Gemini、DeepSeek 等，也可以给同一家加第二个 Key，或接入自建服务器。在设置里或任何编辑器的 AI 面板里，点一下就能切换。生图、媒体解析、联网搜索和语音，也只用你选的服务。

## 内置 Notion，改什么由你决定

<img src="../brand/readme/notion.zh.png" alt="AI 想在 Notion 页面里加一行，先列出修改前后的内容并等待确认" width="100%">

- 在浏览器里登录一次就行，X Office 接触不到你的 Notion 密码。
- 可以在标签页里打开 Notion，AI 就在旁边；也可以直接在首页提问。
- AI 会先列出想改的内容，等你同意再动手。你可以让它在这次对话里不再询问，但删除，或一次修改多个页面，每次都会问。
- 一键撤销 AI 的修改。如果页面之后又被编辑过，会先提醒你。

## 任何文件都能交给 AI

选择、拖入或粘贴任意类型的文件到 AI 面板：文档、表格、旧版 Office 文件、压缩包、邮件、源代码都可以。X Office 看的是文件内容，不是扩展名。如果文件里没有文字，会直接告诉你。

## 不容易误删的首页

<img src="../brand/readme/delete.zh.png" alt="选中了两个文件，只有在侧边栏文件夹里的那个可以删除" width="100%">

只是打开看看的文件，比如“下载”里的，可以从列表中移除，但不会从电脑上删掉。只有侧边栏文件夹里的文件才能删除，而且是移到废纸篓。

## 默认保护隐私

- 没有使用统计，不检查更新，不用登录，也不会求 Star。
- 文件和对话都留在你的电脑上。你问 AI 的内容发给你选的服务；联网搜索和 Notion 的修改发给你接入的服务。
- Notion 的登录授权加密保存。API Key 目前保存在本机的设置文件里，还没有加密（[已列入计划](https://github.com/Aptx4869lin/X-Office/issues/8)）。

## 自己编译

需要先装好 Node.js 22 和 Rust。我们只在 Apple 芯片的 Mac 上编译和使用，没有测试过 Windows 和 Linux。

```bash
npm ci
npm run dev
```

然后打开 **设置 › AI 模型**，点 **添加 AI 源**，填入你的 Key。第一次打开时，会接管已安装的 GenOffice 的设置和文稿文件夹。命令行工具仍叫 `genoffice`。

## 接下来做什么

想法和计划都在 [Issues](https://github.com/Aptx4869lin/X-Office/issues) 里。我们会定期合并官方的新版本，同时保留自己的改动。怎样修改、怎样合并，见[分叉维护说明](README.zh.md)。

## 许可证

和 GenOffice 一样使用 [Apache License 2.0](../../LICENSE)，另见 [NOTICE](../../NOTICE)。X Office 不是 GenOffice 作者制作或认可的产品。GenOffice 和 Genspark 是 Mainfunc, Inc. 的商标，Notion 是 Notion Labs, Inc. 的商标。
