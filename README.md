<div align="center">

![IG Clean Downloader Banner](https://capsule-render.vercel.app/api?type=waving&color=0:f09433,25:e6683c,50:dc2743,75:cc2366,100:bc1888&height=210&section=header&text=IG%20Clean%20Downloader&fontSize=42&fontColor=ffffff&fontAlignY=38&desc=JayeshVegda%20Edition%20%E2%80%A2%20HQ%20Media%2C%20Hotkeys%2C%20Dedup%20%26%20Follow%20Toggle&descAlignY=58&descSize=15)

[![Version](https://img.shields.io/badge/Version-v1.7.2-ff4d6d?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/ig-clean-downloader.user.js)
[![Stars](https://img.shields.io/github/stars/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=f59e0b&logo=github)](https://github.com/JayeshVegda/ig-clean-downloader/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=8b5cf6&logo=git&logoColor=white)](https://github.com/JayeshVegda/ig-clean-downloader/commits/main)
[![License](https://img.shields.io/github/license/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=10b981)](https://github.com/JayeshVegda/ig-clean-downloader/blob/main/LICENSE)
[![Forked From](https://img.shields.io/badge/Upstream-mandy321%2Fig--clean--downloader-0ea5e9?style=for-the-badge&logo=github)](https://github.com/mandy321/ig-clean-downloader)

<br />

**[⚡ 1-Click Install (Raw GitHub)](https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/ig-clean-downloader.user.js)** &nbsp;•&nbsp;
**[⌨️ Shortcuts](#-keyboard-shortcuts--tampermonkey-menu)** &nbsp;•&nbsp;
**[⚙️ MV3 Setup](#-installation--tampermonkey-mv3-setup)** &nbsp;•&nbsp;
**[🙏 Upstream Credits](#-credits--license)**

<br />

> **Full credit to [@mandy321](https://github.com/mandy321) ([mandy321/ig-clean-downloader](https://github.com/mandy321/ig-clean-downloader))** — this edition builds on mandy321's zero-bloat local extraction engine with keyboard-first workflows, `Alt+Q` follow/unfollow toggling, `story_`/`post_` filename tagging, persistent deduplication, and MV3 reliability fixes.

</div>

---

## ✨ Why This Edition?

Most Instagram downloaders are **ad-ridden websites** or **bloated extensions** that serve compressed copies. **IG Clean Downloader** runs **100% locally in your browser**—no external servers, no trackers, no ZIP archives.

| Capability | Upstream (`mandy321`) | JayeshVegda Edition (`v1.7.2`) |
| :--- | :---: | :---: |
| **Untransformed Originals** (`width × height`, anti-`stp`) | ✅ | ✅ + Bitrate & `type: 101` video tie-breaker |
| **Keyboard Shortcuts** (`Alt+S`, `Alt+Z`, `Alt+T`, `Alt+P`) | — | ✅ + `GM_registerMenuCommand` popup entries |
| **Follow / Unfollow Toggle** (`Alt+Q`) on Stories, Posts & Profiles | — | ✅ Live status check + Web/GQL fallback |
| **Explicit `story_` / `post_` Filename Tags** | Partial | ✅ 100% consistent across media, thumbs & frames |
| **Persistent Download Deduplication** (no ` (1).mp4` copies) | — | ✅ `Set` + `GM_getValue` (2,500 history) |
| **Dynamic GraphQL `doc_id` Sniffing** | — | ✅ Auto-adapts when IG rotates `doc_id`s |
| **Carousel Resync, Bounded Caches & Frosted Toasts** | — | ✅ Zero `alert()` popups, pointer-capture seekbar |

---

## ⌨️ Keyboard Shortcuts & Tampermonkey Menu

Shortcuts target the **hovered post**, **open post modal**, or **active Story/Highlight**—and automatically pause while you type in comments, DMs, or search.

| Shortcut | Single-Key Alt | Tampermonkey Menu | Action |
| :--- | :---: | :--- | :--- |
| <kbd>Alt</kbd> + <kbd>S</kbd> | <kbd>D</kbd> | `Download Story / Post` | Download highest-res video (`.mp4`) or photo (`.jpg`) |
| <kbd>Alt</kbd> + <kbd>Z</kbd> | <kbd>Z</kbd> / <kbd>F</kbd> | `Capture Frame / Thumbnail` | Capture lossless video frame (`.png`), or thumbnail (`.jpg`) if image |
| <kbd>Alt</kbd> + <kbd>T</kbd> | <kbd>T</kbd> | `Download Thumbnail` | Download highest-res cover thumbnail (`.jpg`) |
| <kbd>Alt</kbd> + <kbd>P</kbd> | <kbd>P</kbd> | `Open Visual Picker` | Open Visual Media & Thumbnail Picker (individual files, never ZIP) |
| <kbd>Alt</kbd> + <kbd>Q</kbd> | — | `Follow / Unfollow Author` | Toggle Follow / Unfollow for active Story, Post, or Profile author |
| <kbd>Esc</kbd> | — | — | Close any open modal |

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/post-carousel-pill.jpg" alt="Photo & Carousel Action Pill" width="100%" /><br />
      <sub><b>Photo & Carousel Pill</b><br />Download • New Tab • Visual Picker</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/video-seekbar-frame-capture.jpg" alt="Video Seekbar & Exact Frame Capture" width="100%" /><br />
      <sub><b>Video / Reel Seekbar & Frame Capture</b><br />Scrub ±0.04s • Save or Preview PNG</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/story-highlight-pill.jpg" alt="Story & Highlight Controls" width="100%" /><br />
      <sub><b>Stories & Highlights</b><br />Save • Tagged Profiles (@) • Picker</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/story-tagged-profiles.png" alt="Story Tagged Profiles Popup" width="360" /><br />
  <sub><b>Tagged Profiles Popup</b> — Clickable list of accounts mentioned or tagged in any Story or Highlight</sub>
</p>

---

## 🗂️ Filename & Deduplication Rules

Every saved file uses an unambiguous, sortable naming scheme:

| Media Type | Filename Pattern |
| :--- | :--- |
| **Story / Highlight** | `<username>_YYYY-MM-DD_story_<id>.mp4` / `.jpg` |
| **Post / Carousel / Reel** | `<username>_YYYY-MM-DD_post_<shortcode>_<idx>.mp4` / `.jpg` |
| **Video Thumbnail** | `..._thumb.jpg` |
| **Exact Video Frame** | `..._t<seconds>s_frame.png` |
| **HD Profile Picture** | `<username>_avatar.jpg` |

- **Deduplication:** Downloaded filenames are persisted in `GM_getValue('ig_clean_downloaded')` (capped at the 2,500 most recent items, with `localStorage` fallback). Clicking twice on an already-saved item skips the duplicate download and shows a non-blocking toast (`Already downloaded: ...`), preventing ` (1).mp4` / ` (1).jpg` clutter.

---

## ⚙️ Installation & Tampermonkey MV3 Setup

1. Install **[Tampermonkey](https://www.tampermonkey.net/)** (Chrome, Brave, Edge, or Firefox).
2. **Chromium Manifest V3 Permissions** (`chrome://extensions` or `brave://extensions` → **Tampermonkey → Details**):
   - Toggle **ON** **Allow User Scripts** *(or **Developer Mode** on older Chromium builds)*.
   - Set **Site access** to **On all sites**.
3. *(Recommended)* In **Tampermonkey Dashboard → Settings**:
   - Set **Config Mode** → **Advanced**.
   - Set **Downloads → Download Mode** → **Browser API** (ensures custom filenames work cleanly).
4. Click **[Install ig-clean-downloader.user.js](https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/ig-clean-downloader.user.js)** and confirm **Install**.
5. Refresh `instagram.com`.

<details>
<summary><strong>Developer Mode: Live-Link Local File via <code>@require</code></strong></summary>

If you edit the script locally on disk and want changes on page refresh, enable **Allow access to file URLs** in extension details and create a stub in Tampermonkey:

```javascript
// ==UserScript==
// @name         jayeshvegda (Local)
// @namespace    https://github.com/mandy321/ig-clean-downloader
// @version      1.7.2-local
// @match        https://*.instagram.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_download
// @grant        GM_openInTab
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      cdninstagram.com
// @connect      fbcdn.net
// @connect      instagram.com
// @connect      *
// @require      file:///home/arch/project/ig-clean-downloader/ig-clean-downloader.user.js
// ==/UserScript==
```

</details>

---

## 🎛️ Button Guide

| Icon | Action | Where it Appears |
| :---: | :--- | :--- |
| **↓** | Download highest-quality photo, video, or avatar | Posts, Reels, Stories, Highlights, Profiles |
| **↗** | Open highest-quality media or avatar in a new tab | Posts, Reels, Stories, Highlights, Profiles |
| **☁️** | Open Visual Media & Thumbnail Picker Modal | Posts, Carousels, Reels, Stories, Highlights |
| **🖼** | Download highest-resolution video thumbnail | Video Posts, Reels, Video Stories |
| **👁** | Preview highest-resolution video thumbnail in a new tab | Video Posts, Reels, Video Stories |
| **📷** | Capture exact current video frame as lossless `.png` | Video Posts, Reels, Video Stories |
| **🔍** | Preview exact current video frame in a new tab | Video Posts, Reels, Video Stories |
| **@** | View tagged/mentioned profiles in current story | Stories, Highlights |

---

## 🧠 Architecture (Under the Hood)

```mermaid
flowchart LR
    A["Page Load / Scroll / Nav"] --> B["Passive Fetch, XHR & SSR Indexer"]
    B --> C["BoundedMap Caches + Live doc_id Sniffer"]
    C --> D{"Media Found?"}
    D -- "Yes" --> E["Quality Ranker (area, anti-stp, bitrate)"]
    D -- "No" --> F["React Fiber Walk"]
    F --> G{"Found?"}
    G -- "No" --> H["Polaris GraphQL / REST / HTML Fallback"]
    G -- "Yes" --> E
    H --> E
    E --> I["Dedup Check (GM_getValue Set)"]
    I -- "New" --> J["GM_download / Blob Fallback"]
    I -- "Seen" --> K["Frosted Toast (Skipped)"]
```

---

## 🙏 Credits & License

- **Original Author:** **[mandy321](https://github.com/mandy321)** — creator of **[mandy321/ig-clean-downloader](https://github.com/mandy321/ig-clean-downloader)** and its local extraction architecture.
- **Fork Maintainer:** **[JayeshVegda](https://github.com/JayeshVegda/ig-clean-downloader)**
- **License:** MIT — see [LICENSE](https://github.com/JayeshVegda/ig-clean-downloader/blob/main/LICENSE).

<div align="center">

![Footer Wave](https://capsule-render.vercel.app/api?type=waving&color=0:bc1888,50:dc2743,100:f09433&height=100&section=footer)

</div>
