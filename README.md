# IG Clean Downloader

A fast, lightweight Tampermonkey userscript for Instagram that downloads or previews **highest-quality** photos, videos, carousels, Reels, Stories, Highlights, video thumbnails, and HD profile pictures—without heavy bloat or hanging API modals.

---

## Key Features

- **Highest-Resolution Media Always:** Automatically picks the largest `width × height` (and highest-bandwidth DASH fallback) candidate for every photo, video, Reel, Story, Highlight, and HD profile picture.
- **Separate New-Tab Previews:**
  - Open **Photos / Videos / Reels / Stories** directly in a new tab (`↗`).
  - Open **Video Thumbnails** in a new tab (`👁`) with a dedicated preview button.
  - Open **HD Profile Pictures** in a new tab (`↗`).
- **One-Click Download + Thumbnail Picker Modal:**
  - Instant 1-click download (`↓`) for the currently visible photo/video.
  - **Visual Media & Thumbnail Picker (`☁️`):** Opens a clean dark modal showing all slides, photos, videos, and video thumbnails for any Post, Carousel, Reel, or Story/Highlight—with checkboxes, **Select All**, **Download Selected**, **Download All**, **Save All Videos**, **Save All Thumbnails**, and per-card video thumbnail buttons (`🖼` / `👁`).
- **EXIF Metadata Injection:** Automatically embeds the original post/story **Date & Time** (`DateTimeOriginal`), **Artist** (`@username`), and **Source URL** into downloaded `.jpg` files via `piexifjs` so photo libraries sort them by original publish date.
- **Smart Filenames:** Saves files cleanly as `username_YYYY-MM-DD_shortcode.mp4` (or `.jpg` / `_thumb.jpg`).
- **Story Tagged-Profiles Popup (`@`):** Lists accounts mentioned or tagged in the current Story/Highlight with clickable profile links.
- **Auto-Skip "View Story" Gate:** Automatically clicks Instagram's *"View story"* confirmation prompt when opening story links.
- **Native Video Controls & Volume Memory:** Right-click any video (Post, Reel, or Story) to toggle the native HTML5 seek bar; right-click again to restore Instagram's overlay. Volume preferences are saved across videos.
- **Zero-Hang Extraction Pipeline:** Passively reads Instagram's own GraphQL/API JSON and React Fiber state first, falling back to authenticated `/api/v1/` only when needed.

---

## Installation

1. Install **[Tampermonkey](https://www.tampermonkey.net/)** (Chrome, Edge, Brave, or Firefox).
2. Download or open **`ig-clean-downloader.user.js`** from the [Releases](https://github.com/mandy321/ig-clean-downloader/releases) page (or raw file) and click **Install**.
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
| **@** | View tagged/mentioned profiles in current story | Stories, Highlights |

---

## License

MIT License — see [LICENSE](https://github.com/mandy321/ig-clean-downloader/blob/main/LICENSE).
