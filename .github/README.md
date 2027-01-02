<p align="center"><img src="../fork/brand/icon/x-office.png" alt="X Office icon" width="120"></p>

<h1 align="center">X Office</h1>

<p align="center"><b>Say it, and it is done. The office suite you edit by talking, with your own AI.</b><br>
Docs, Sheets, Slides, PDF, Markdown, HTML, Whiteboard and your Notion in one desktop app.</p>

<p align="center">English · <a href="../fork/i18n/X-OFFICE.zh.md">简体中文</a> <!-- lang-switcher --></p>

<p align="center"><img src="../fork/brand/readme/editor.en.png" alt="A Word document in X Office with the AI panel on the right" width="100%"></p>

X Office is a fork of [GenOffice](https://github.com/genspark-ai/genoffice), the
open-source AI office suite. It keeps the official editors and adds what we
missed: live voice, Notion inside, no hosted AI, no tracking, and fewer ways to
lose a file.

## Just say it

<p align="center"><img src="../fork/brand/readme/voice.en.gif" alt="One spoken sentence fills a Notion page with text and a table of six cities; two more change it and turn it into a board" width="100%"></p>

<p align="center"><a href="https://github.com/Aptx4869lin/X-Office/releases/download/video-voice/X-Office-voice.en.mp4">Get the full film</a> (1:25, with sound, 26 MB)</p>

Open the voice bar, turn on the microphone and talk. There is no button to hold
and no command to learn. Keep talking while it works.

> “Make the title blue.” “Center it.” “Write a section about the budget at the
> end.” “Then add a closing line that thanks the volunteers.”

- **Small edits happen right away.** Colors, bold, alignment, words, cells and
  sticky notes are changed by the model that listens, Gemini Live.
- **Bigger work goes to your own AI.** Writing a section, building a database or
  drawing a flow chart is done by the model you chose in that editor. Say the
  next thing meanwhile; it waits its turn.
- **One sentence can fill a page.** In Notion, ask for a title, an introduction
  and a database with tags, a status and a budget, then say “show it as a board”.
- **You stay in control.** Before a change in Notion, the bar asks. Answer “yes,
  go ahead” or “no, don't do that”, by voice or with a click. “Undo that” takes
  back the last change.
- **The bar is all you need.** It floats over your work, in full screen too, and
  no panel opens unless you open it.

It works in every editor and in the Notion tab. To start, add a Gemini API key
under **Settings › Voice**, then press the sound wave at the top right or
<kbd>⌘</kbd><kbd>⇧</kbd><kbd>Space</kbd>. While you use it, your speech and text
from the file in front of you go to Google. The bin in the voice bar makes it
forget the conversation.

## How it differs from GenOffice

|                     | GenOffice                                     | X Office                                                                 |
| ------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| **Voice**           | One command at a time                         | [Live](#just-say-it): keep talking while it edits; needs a Gemini key    |
| **AI**              | Hosted Genspark AI with sign-in, or your keys | Only providers you set up yourself                                       |
| **Keys**            | One per provider, plus custom endpoints       | As many as you like, several for one provider too                        |
| **Notion**          | —                                             | Open it in a tab; the AI reads and edits pages, and asks before it edits |
| **Files for AI**    | A list of accepted file types                 | Any file, in every AI panel                                              |
| **Delete on Home**  | Any file in the list                          | Only files in your sidebar folders                                       |
| **Usage analytics** | On by default in official builds              | Removed                                                                  |
| **Downloads**       | Ready-made for macOS, Windows and Linux       | [The same three](#download), not tested                                  |

Everything else works as in GenOffice: real `.docx`, `.xlsx` and `.pptx` files,
edits you can review, the command line and the MCP server. The [official README](../README.md)
describes those features.

## Your own AI, as many as you like

<img src="../fork/brand/readme/sources.en.png" alt="Settings with five AI sources: Claude, DeepSeek, two OpenAI keys and a server of your own" width="100%">

Add Claude, OpenAI, Gemini, DeepSeek and others, a second key for the same
provider, or a server of your own. Switch with one click in the settings or in
the AI panel of any editor. Image generation, media analysis and web search also
use only the providers you choose. Live voice listens with Gemini and gives the
bigger work to the AI you picked.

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
- Live voice sends your speech and text from the open file to Google, and only
  while you use it.
- The Notion sign-in is stored encrypted. API keys are stored in a settings file
  that is not encrypted yet
  ([planned](https://github.com/Aptx4869lin/X-Office/issues/8)).

## Download

**[X Office 1.0.7 for macOS (Apple silicon), Windows and Linux](https://github.com/Aptx4869lin/X-Office/releases/tag/v1.0.7)**

> [!WARNING]
> These installers are not tested. GitHub builds them automatically, and nobody
> has tried them on a real computer yet. Keep copies of your documents.

They carry no paid certificate, so your system blocks the first launch; the
download page says how to open the app. There are no automatic updates. The first
launch takes over the settings and documents folder of an installed GenOffice.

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
Inc. Gemini is a trademark of Google LLC.
