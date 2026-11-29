# IG Clean Downloader

A fast, lightweight Tampermonkey userscript for Instagram that downloads or previews **highest-quality** photos, videos, carousels, Reels, Stories, Highlights, video thumbnails, and HD profile pictures—without heavy bloat or hanging API modals.

---

## Key Features

- **Highest-Resolution Media Always:** Automatically picks the largest `width × height` (prefers untransformed originals over `stp`-resized variants, with highest-bandwidth DASH fallback) for every photo, video, Reel, Story, Highlight, and HD profile picture.
- **Separate New-Tab Previews:**
  - Open **Photos / Videos / Reels / Stories** directly in a new tab (`↗`).
  - Open **Video Thumbnails** in a new tab (`👁`) with a dedicated preview button.
  - Open **HD Profile Pictures** in a new tab (`↗`).
- **One-Click Download + Thumbnail Picker Modal:**
  - Instant 1-click download (`↓`) for the currently visible photo/video, and dedicated **Download Thumbnail (`🖼`)** for video posts, Reels, and video Stories.
  - **Exact Video Frame Capture (`📷` / `🔍`):** Dedicated buttons on video posts, Reels, carousels, and Stories to download or preview in a new tab the exact current playback frame at full native resolution as a lossless `.png` (`username_shortcode_t12.3s_frame.png`).
  - **Visual Media & Thumbnail Picker (`☁️`):** Opens a clean dark modal showing all slides, photos, videos, and video thumbnails for any Post, Carousel, Reel, or Story/Highlight—with checkboxes, **Select All**, **Download Selected**, **Download All**, **Save All Videos**, **Save All Thumbnails**, and per-card video thumbnail buttons (`🖼` / `👁`).
- **Fast, Reliable Native Downloads:** Downloads photos, videos, thumbnails, stories, and avatars directly via `GM_download` (with `GM_xmlhttpRequest` → blob fallback) for reliable saving in Chrome, Brave, Edge, and Firefox—including Chromium MV3 and mobile-emulated tabs.
- **Smart Filenames:** Saves files cleanly with the original publish date as `username_YYYY-MM-DD_shortcode.mp4` (or `.jpg` / `_thumb.jpg`).
- **Story Tagged-Profiles Popup (`@`):** Lists accounts mentioned or tagged in the current Story/Highlight with clickable profile links.
- **Auto-Skip "View Story" Gate:** Automatically clicks Instagram's *"View story"* confirmation prompt when opening story links.
- **Floating Video & Reel Playback Seekbar:** Sleek frosted-glass scrubber bar at the bottom of video Posts, Reels, and Stories with **Play/Pause (`▶`/`❚❚`)**, **Frame-Step (`‹`/`›` ±0.04s)**, smooth timeline scrubbing, and time readout—making it effortless to freeze the exact moment for **Exact Video Frame Capture**.
- **Native Video Controls & Volume Memory:** Right-click any video (Post, Reel, or Story) to toggle the native HTML5 seek bar; right-click again to restore Instagram's overlay. Volume preferences are saved across videos.
- **Zero-Hang Extraction Pipeline:** Passively indexes Instagram's SSR JSON, streaming NDJSON, GraphQL responses, and React Fiber state first, falling back to authenticated Polaris Web GraphQL (`PolarisPostRootQuery`, Stories, Highlights, Profiles) and `/api/v1/` REST + permalink HTML only when needed.

---

## Installation

1. Install **[Tampermonkey](https://www.tampermonkey.net/)** (Chrome, Edge, Brave, or Firefox).
2. Click to install the latest release directly: **[Install ig-clean-downloader.user.js](https://github.com/mandy321/ig-clean-downloader/releases/latest/download/ig-clean-downloader.user.js)** (or pick a version from [Releases](https://github.com/mandy321/ig-clean-downloader/releases)).
3. Refresh `instagram.com`.

---

## Button Guide

| Icon | Action | Where it Appears |
| :--- | :--- | :--- |
| **↓** | Download highest-quality photo/video/avatar | Posts, Reels, Stories, Highlights, Profiles |
| **↗** | Open highest-quality media/avatar in a new tab | Posts, Reels, Stories, Highlights, Profiles |
| **☁️** | Open visual Media & Thumbnail Picker Modal | All Posts, Carousels, Reels, Stories, Highlights |
| **🖼** | Download highest-resolution video thumbnail | Video Posts, Reels, Video Stories |
| **👁** | Preview highest-resolution video thumbnail in a new tab | Video Posts, Reels, Video Stories |
| **📷** | Capture exact current video frame at full resolution (`.png`) | Video Posts, Reels, Video Stories |
| **🔍** | Preview exact current video frame in a new tab | Video Posts, Reels, Video Stories |
| **@** | View tagged/mentioned profiles in current story | Stories, Highlights |

---

## License

MIT License — see [LICENSE](https://github.com/mandy321/ig-clean-downloader/blob/main/LICENSE).
