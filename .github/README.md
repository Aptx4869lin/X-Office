<p align="center"><img src="../fork/brand/icon/x-office.png" alt="X Office icon" width="140"></p>

<h1 align="center">X Office</h1>

<p align="center"><b>A personal office suite that works with your own AI.</b><br>
Docs, Sheets, Slides, PDF, Markdown, HTML and Whiteboard in one desktop app.</p>

<p align="center">English · <a href="../fork/i18n/X-OFFICE.zh.md">简体中文</a> <!-- lang-switcher --></p>

X Office is a fork of the open-source project
[GenOffice](https://github.com/genspark-ai/genoffice). It follows the official
releases and keeps its own changes on top. It is not made or endorsed by the
GenOffice authors.

## What is different

- **Your own AI only.** The hosted Genspark AI and its sign-in are gone. Chat,
  image generation, media analysis, web search and voice use the providers you
  set up yourself.
- **Several AI sources.** Add as many as you like, including several keys for
  one provider and your own servers. Switch in the settings or in the AI panel
  of any editor.
- **Any file for the AI.** Every AI panel takes files of any type, chosen,
  dropped or pasted: documents, spreadsheets, old Office formats, archives, mail,
  source code.
- **Notion inside.** Open Notion in a tab and let your AI read and edit its
  pages. Changes wait for your confirmation and can be taken back with one click.
- **Safer delete.** Home deletes only files kept in a sidebar folder, never one
  you merely opened from elsewhere.
- **No usage statistics.** The analytics code, the GitHub star prompts and the
  update check are removed.
- **Own name and icon.** The first launch takes over the settings and documents
  folder of an installed GenOffice.

Everything else works as in GenOffice; see the
[official README](../README.md) for the features. The command-line tool is
still called `genoffice`.

## Set up AI

Open **Settings › AI Model**, choose **Add AI source**, enter the API key and
save. Keys are stored on your computer only.

## Build it

There are no ready-made downloads. You need Node.js and Rust.

```bash
npm ci
npm run dev
```

The official README has the details under
[Development](../README.md#development).

## Maintenance

[AGENTS.md](../AGENTS.md) holds the rules for changes and for merging official
updates; the full guide, in Chinese, is
[fork/i18n/README.zh.md](../fork/i18n/README.zh.md).

## License

[Apache License 2.0](../LICENSE), like GenOffice; see [NOTICE](../NOTICE).
GenOffice and Genspark are trademarks of Mainfunc, Inc.
