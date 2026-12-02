# IG Clean Downloader (JayeshVegda Edition)

> Forked from and full credit to **[mandy321/ig-clean-downloader](https://github.com/mandy321/ig-clean-downloader)** — built on mandy321's zero-bloat local extraction engine with custom keyboard shortcuts, explicit `story_`/`post_` naming, download deduplication, and reliability upgrades.

**Download & preview Instagram's highest-quality Photos, Reels, Carousels, Stories, Highlights, Thumbnails & Exact Video Frames — 100% locally in your browser with zero ads, zero tracking, and zero ZIPs.**

[![Stars](https://img.shields.io/github/stars/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=f59e0b)](https://github.com/JayeshVegda/ig-clean-downloader/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=8b5cf6)](https://github.com/JayeshVegda/ig-clean-downloader/commits/main)
[![License](https://img.shields.io/github/license/JayeshVegda/ig-clean-downloader?style=for-the-badge&color=6c757d)](https://github.com/JayeshVegda/ig-clean-downloader/blob/main/LICENSE)

**[⚡ 1-Click Install (Raw GitHub)](https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/ig-clean-downloader.user.js)** · **[Upstream Repo (mandy321)](https://github.com/mandy321/ig-clean-downloader)** · **[Report a Bug](https://github.com/JayeshVegda/ig-clean-downloader/issues)**

---

## Why IG Clean Downloader?

Most Instagram downloaders are either **ad-filled websites** that force you to paste links, or **bloated browser extensions** that break, inject trackers, or serve compressed copies.

**IG Clean Downloader** runs **100% locally inside your browser** as a lightweight userscript:

- **Untransformed Originals:** Picks the highest `width × height` source (avoiding `stp`-resized thumbnails, breaking video ties by highest bitrate/`type: 101`, with highest-bandwidth DASH fallback).
- **Zero External Servers:** Nothing leaves your browser. No logins, no cookies sent anywhere, no ads.
- **Explicit `story_` & `post_` Filenames:** Unambiguous naming (`<username>_YYYY-MM-DD_story_<id>.ext` and `<username>_YYYY-MM-DD_post_<shortcode>_<idx>.ext`).
- **Duplicate Download Protection:** Remembers downloaded IDs/filenames persistently so clicking twice never creates ` (1).mp4` / ` (1).jpg` duplicates.
- **Keyboard Shortcuts + Tampermonkey Menu:** Instant `Alt+S` / `Alt+Z` / `Alt+T` / `Alt+P` hotkeys plus official `GM_registerMenuCommand` entries.
- **Exact Frame Capture + Built-In Seekbar:** Scrub any Reel, Video Post, or Story frame-by-frame (`±0.04s`) and save or preview the exact moment as a lossless `.png`.

---

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/post-carousel-pill.jpg" alt="Photo & Carousel Action Pill" width="100%" /><br />
      <sub><b>Photo & Carousel Pill</b><br />Download · New Tab · Visual Picker</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/video-seekbar-frame-capture.jpg" alt="Video Seekbar & Exact Frame Capture" width="100%" /><br />
      <sub><b>Video / Reel Seekbar & Frame Capture</b><br />Scrub ±0.04s · Save or Preview PNG</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/story-highlight-pill.jpg" alt="Story & Highlight Controls" width="100%" /><br />
      <sub><b>Stories & Highlights</b><br />Save · Tagged Profiles (@) · Picker</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/assets/story-tagged-profiles.png" alt="Story Tagged Profiles Popup" width="360" /><br />
  <sub><b>Tagged Profiles Popup</b> — Clickable list of accounts mentioned/tagged in any Story or Highlight</sub>
</p>

---

## Keyboard Shortcuts & Tampermonkey Menu

All actions work on the hovered post, open post modal, or active Story/Highlight (and are automatically ignored while typing in comments/DMs/search):

| Shortcut | Alternate Key | Tampermonkey Menu | Action |
| :--- | :---: | :--- | :--- |
| **`Alt + S`** | **`D`** | `Download Story / Post` | Download full video (`.mp4`) or photo (`.jpg`) |
| **`Alt + Z`** | **`Z`** / **`F`** | `Capture Frame / Thumbnail` | Capture exact video frame (`.png`), or thumbnail (`.jpg`) if image |
| **`Alt + T`** | **`T`** | `Download Thumbnail` | Download highest-resolution cover thumbnail (`.jpg`) |
| **`Alt + P`** | **`P`** | `Open Visual Picker` | Open Visual Media & Thumbnail Picker modal |
| **`Alt + Q`** | — | `Follow / Unfollow Author` | Toggle Follow / Unfollow for the active Story, Post, or Profile author |
| **`Esc`** | — | — | Close any open modal |

---

## Filename & Deduplication Rules

- **Stories & Highlights:** `<username>_YYYY-MM-DD_story_<id>.mp4` (or `.jpg`, `_thumb.jpg`, `_tX.Xs_frame.png`)
- **Posts, Carousels & Reels:** `<username>_YYYY-MM-DD_post_<shortcode>_<idx>.mp4` (or `.jpg`, `_thumb.jpg`, `_tX.Xs_frame.png`)
- **Avatars:** `<username>_avatar.jpg`
- **Deduplication:** Downloaded filenames are stored in `GM_getValue` (`ig_clean_downloaded`, up to 2,500 recent items). Re-triggering an already-downloaded item shows a toast and skips the duplicate save.

---

## Installation & Tampermonkey Setup

1. Install **[Tampermonkey](https://www.tampermonkey.net/)** (Chrome, Brave, Edge, or Firefox).
2. **Chromium MV3 Permissions** (`chrome://extensions` or `brave://extensions` → **Tampermonkey → Details**):
   - Turn **ON** **Allow User Scripts** (or **Developer Mode** on older browsers).
   - Set **Site access** to **On all sites**.
3. *(Recommended)* In **Tampermonkey Dashboard → Settings**:
   - Set **Config Mode** to **Advanced**.
   - Set **Downloads → Download Mode** to **Browser API** for reliable custom filenames.
4. Click **[Install ig-clean-downloader.user.js](https://raw.githubusercontent.com/JayeshVegda/ig-clean-downloader/main/ig-clean-downloader.user.js)** and confirm **Install**.
5. Refresh `instagram.com`.

---

## Button Guide

| Icon | Action | Where it Appears |
| :--- | :--- | :--- |
| **↓** | Download highest-quality photo, video, or avatar | Posts, Reels, Stories, Highlights, Profiles |
| **↗** | Open highest-quality media or avatar in a new tab | Posts, Reels, Stories, Highlights, Profiles |
| **☁️** | Open Visual Media & Thumbnail Picker Modal (individual saves, never ZIP) | Posts, Carousels, Reels, Stories, Highlights |
| **🖼** | Download highest-resolution video thumbnail | Video Posts, Reels, Video Stories |
| **👁** | Preview highest-resolution video thumbnail in a new tab | Video Posts, Reels, Video Stories |
| **📷** | Capture exact current video frame as lossless `.png` | Video Posts, Reels, Video Stories |
| **🔍** | Preview exact current video frame in a new tab | Video Posts, Reels, Video Stories |
| **@** | View tagged/mentioned profiles in current story | Stories, Highlights |

---

<details>
<summary><strong>Under the Hood & Fork Improvements</strong></summary>

- **Zero-Hang Extraction Pipeline (by mandy321):** Passively indexes Instagram's SSR JSON, streaming NDJSON, GraphQL responses, and React Fiber state first—falling back to authenticated Polaris Web GraphQL, `/api/v1/` REST, and permalink HTML only when needed.
- **Dynamic GraphQL `doc_id` Sniffing:** Automatically learns rotated `doc_id` values from live `/graphql/query` requests.
- **Carousel Resync & Memory Safety:** Resyncs seekbars/buttons on carousel slide transitions, uses pointer capture to avoid listener leaks, and caps in-memory media caches (`BoundedMap`).
- **Non-Blocking Toasts:** Frosted-glass status notifications replace blocking `alert()` dialogs.
- **Reliable Native Saves:** Uses `GM_download` with automatic `GM_xmlhttpRequest` → `Blob` fallback.

</details>

---

## Credits & License

- **Original Author:** **[mandy321](https://github.com/mandy321/ig-clean-downloader)** — creator of the core IG Clean Downloader architecture and extraction pipeline.
- **Fork Maintainer:** **[JayeshVegda](https://github.com/JayeshVegda/ig-clean-downloader)**
- **License:** MIT License — see [LICENSE](https://github.com/JayeshVegda/ig-clean-downloader/blob/main/LICENSE).
