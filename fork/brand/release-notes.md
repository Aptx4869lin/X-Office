> [!WARNING]
> **Not tested.** GitHub built these files automatically and nobody has tried them on a real computer. Keep copies of your documents, and please [report problems](https://github.com/Aptx4869lin/X-Office/issues).

X Office {version}, based on GenOffice {genoffice}. We use X Office every day on one Mac, but not these packages.

| System                    | File                                       |
| ------------------------- | ------------------------------------------ |
| macOS, Apple silicon only | `X-Office-{version}-mac-arm64.dmg`         |
| Windows, 64-bit           | `X-Office-{version}-windows-x64.exe`       |
| Linux, any distribution   | `X-Office-{version}-linux-x86_64.AppImage` |
| Debian, Ubuntu            | `X-Office-{version}-linux-amd64.deb`       |
| Fedora, openSUSE          | `X-Office-{version}-linux-x86_64.rpm`      |

**The first launch is blocked**, because the files carry no paid certificate:

- **macOS:** try to open the app once, then go to System Settings › Privacy & Security and choose **Open Anyway**.
- **Windows:** in the blue window choose **More info**, then **Run anyway**. Some computers with Smart App Control do not allow it.
- **Linux:** make the AppImage executable first (`chmod +x`).

Good to know:

- You need your own AI key. Live voice also needs a Gemini API key.
- There are no automatic updates; look here for a new version.
- On its first launch X Office takes over the settings and documents folder of an installed GenOffice. The deb and rpm packages cannot be installed next to GenOffice.
- `SHA256SUMS.txt` lists the checksums.

X Office is not made or endorsed by the authors of GenOffice, Notion or Google.
