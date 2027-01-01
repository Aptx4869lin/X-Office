<p align="center"><img src="../fork/brand/icon/x-office.png" alt="X Office icon" width="120"></p>

<h1 align="center">X Office</h1>

<p align="center"><b>The office suite that works with your own AI, and reaches into your Notion.</b><br>
Docs, Sheets, Slides, PDF, Markdown, HTML and Whiteboard in one desktop app.</p>

<p align="center">English · <a href="../fork/i18n/X-OFFICE.zh.md">简体中文</a> <!-- lang-switcher --></p>

<p align="center"><img src="../fork/brand/readme/editor.en.png" alt="A Word document in X Office with the AI panel on the right" width="100%"></p>

X Office is a fork of [GenOffice](https://github.com/genspark-ai/genoffice), the
open-source AI office suite. It keeps the official editors and adds what we
missed: no hosted AI, no tracking, Notion inside, and fewer ways to lose a file.

## How it differs from GenOffice

|                     | GenOffice                                     | X Office                                                                        |
| ------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| **AI**              | Hosted Genspark AI with sign-in, or your keys | Only providers you set up yourself                                              |
| **Keys**            | One per provider, plus custom endpoints       | As many as you like, several for one provider too                               |
| **Notion**          | —                                             | Open it in a tab; the AI reads and edits pages, and asks before it edits        |
| **Voice**           | One command at a time                         | With a Gemini key, it edits while you talk and hands bigger work to your own AI |
| **Files for AI**    | A list of accepted file types                 | Any file, in every AI panel                                                     |
| **Delete on Home**  | Any file in the list                          | Only files in your sidebar folders                                              |
| **Usage analytics** | On by default in official builds              | Removed                                                                         |
| **Downloads**       | Ready-made for macOS, Windows and Linux       | None, you [build it yourself](#build-it)                                        |

Everything else works as in GenOffice: real `.docx`, `.xlsx` and `.pptx` files,
edits you can review, voice control, the command line and the MCP server. The
[official README](../README.md) describes those features.

## Your own AI, as many as you like

<img src="../fork/brand/readme/sources.en.png" alt="Settings with five AI sources: Claude, DeepSeek, two OpenAI keys and a server of your own" width="100%">

Add Claude, OpenAI, Gemini, DeepSeek and others, a second key for the same
provider, or a server of your own. Switch with one click in the settings or in
the AI panel of any editor. Image generation, media analysis, web search and
voice also use only the providers you choose.

## Notion, with you in control

<img src="../fork/brand/readme/notion.en.png" alt="The AI asks before it adds a line to a Notion page, showing the text before and after" width="100%">

- Sign in once in your browser. X Office never sees your Notion password.
- Open Notion in a tab with the AI beside it, or ask from the home screen.
- The AI shows what it wants to change and waits for your answer. You can let it
  stop asking for one conversation, but deleting, or changing several pages at
  once, always asks.
- One click takes the AI's changes back. If a page was edited since, X Office
  warns you first.

## Any file for the AI

Choose, drop or paste a file of any type into an AI panel: documents,
spreadsheets, old Office formats, archives, mail, source code. X Office looks at
the content, not at the file extension. If a file holds no text, it says so.

## A home screen that does not lose files

<img src="../fork/brand/readme/delete.en.png" alt="Two files are selected; only the one in a sidebar folder can be deleted" width="100%">

A file you only opened to read, say from Downloads, can leave the list but not
your disk. Delete works for files in your sidebar folders, and moves them to the
Trash.

## Private by default

- No usage analytics, no update check, no sign-in, no requests for GitHub stars.
- Files and conversations stay on your computer. What you ask the AI goes to the
  provider you chose; searches and Notion edits go to the services you connected.
- The Notion sign-in is stored encrypted. API keys are stored in a settings file
  that is not encrypted yet
  ([planned](https://github.com/Aptx4869lin/X-Office/issues/8)).

## Build it

You need Node.js 22 and Rust. We build and use X Office on macOS with Apple
silicon; Windows and Linux are not tested.

```bash
npm ci
npm run dev
```

Then open **Settings › AI Model**, choose **Add AI source** and enter your key.
The first launch takes over the settings and documents folder of an installed
GenOffice. The command-line tool is still called `genoffice`. More details are
in the official README under [Development](../README.md#development).

## What comes next

Ideas and plans are in the
[issues](https://github.com/Aptx4869lin/X-Office/issues). Official releases are
merged in regularly, with our changes kept on top. [AGENTS.md](../AGENTS.md)
holds the rules for changes; the full guide, in Chinese, is
[fork/i18n/README.zh.md](../fork/i18n/README.zh.md).

## License

[Apache License 2.0](../LICENSE), like GenOffice; see [NOTICE](../NOTICE).
X Office is not made or endorsed by the GenOffice authors. GenOffice and
Genspark are trademarks of Mainfunc, Inc. Notion is a trademark of Notion Labs,
Inc.
