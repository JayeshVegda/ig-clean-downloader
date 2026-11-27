// ==UserScript==
// @name         IG Clean Downloader (HQ Media, Thumbnails, Avatars, EXIF & Picker)
// @namespace    https://github.com/mandy321/ig-clean-downloader
// @version      1.4.5
// @author       mandy321
// @license      MIT
// @description  Download or preview in a new tab the highest-quality Instagram posts, carousels, reels, stories, highlights, video thumbnails, and HD profile pictures, with thumbnail picker modal, EXIF injection, story tagged profiles, and native video controls.
// @icon         https://www.google.com/s2/favicons?domain=www.instagram.com&sz=32
// @homepageURL  https://github.com/mandy321/ig-clean-downloader
// @supportURL   https://github.com/mandy321/ig-clean-downloader/issues
// @downloadURL  https://github.com/mandy321/ig-clean-downloader/releases/latest/download/ig-clean-downloader.user.js
// @updateURL    https://github.com/mandy321/ig-clean-downloader/releases/latest/download/ig-clean-downloader.user.js
// @match        https://*.instagram.com/*
// @run-at       document-start
// @require      https://cdn.jsdelivr.net/npm/piexifjs@1.0.6/piexif.min.js
// @grant        GM_addStyle
// @grant        GM_download
// @grant        GM_openInTab
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// @connect      cdninstagram.com
// @connect      fbcdn.net
// @connect      instagram.com
// @connect      *
// ==/UserScript==

(function () {
    'use strict';

    const IG_APP_ID = '936619743392459';
    const ENABLE_EXIF = true;
    const RESERVED_SEGMENTS = new Set(['audio', 'videos', 'comments', 'liked_by', 'explore', 'reels', 'reel', 'p']);
    const mediaByCode = new Map();
    const mediaById = new Map();
    const userByName = new Map();
    const storyTrays = new Map();

    let savedVolume = typeof GM_getValue === 'function' ? GM_getValue('ig_clean_volume', 1) : 1;

    // -------------------------------------------------------------------------
    // 1. Media Extractors & Merging (Highest Quality Always)
    // -------------------------------------------------------------------------
    function pickBestImage(item) {
        const candidates = item?.image_versions2?.candidates;
        if (Array.isArray(candidates) && candidates.length) {
            const sorted = [...candidates]
                .filter(c => c?.url)
                .sort((a, b) => ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0)));
            if (sorted[0]?.url) return sorted[0].url;
        }
        return item?.display_url || item?.display_resources?.at(-1)?.src || null;
    }

    function pickBestVideoFromDash(manifestXml) {
        if (!manifestXml || typeof manifestXml !== 'string') return null;
        try {
            const doc = new DOMParser().parseFromString(manifestXml, 'application/xml');
            const reps = [...doc.querySelectorAll('AdaptationSet[contentType="video"] Representation, Representation[mimeType^="video"]')];
            let bestUrl = null;
            let bestScore = -1;
            for (const rep of reps) {
                const base = rep.querySelector('BaseURL')?.textContent?.trim();
                if (!base) continue;
                const w = parseInt(rep.getAttribute('width') || '0', 10);
                const h = parseInt(rep.getAttribute('height') || '0', 10);
                const bw = parseInt(rep.getAttribute('bandwidth') || '0', 10);
                const score = (w * h * 1000000) + bw;
                if (score > bestScore) {
                    bestScore = score;
                    bestUrl = base;
                }
            }
            return bestUrl;
        } catch (_) {
            return null;
        }
    }

    function pickBestVideo(item) {
        if (!item) return null;
        const versions = item.video_versions;
        if (Array.isArray(versions) && versions.length) {
            const sorted = [...versions]
                .filter(v => v?.url)
                .sort((a, b) => ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0)));
            if (sorted[0]?.url) return sorted[0].url;
        }
        return (
            item.playable_url_quality_hd ||
            item.video_url ||
            item.playable_url ||
            item.video_resources?.at(-1)?.src ||
            pickBestVideoFromDash(item.video_dash_manifest) ||
            null
        );
    }

    function pickBestAvatar(user) {
        if (user?.hd_profile_pic_url_info?.url) return user.hd_profile_pic_url_info.url;
        if (Array.isArray(user?.hd_profile_pic_versions) && user.hd_profile_pic_versions.length) {
            const sorted = [...user.hd_profile_pic_versions]
                .filter(v => v?.url)
                .sort((a, b) => ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0)));
            if (sorted[0]?.url) return sorted[0].url;
        }
        return user?.profile_pic_url_hd || user?.profile_pic_url || null;
    }

    function maxMediaArea(list) {
        if (!Array.isArray(list) || !list.length) return 0;
        return Math.max(...list.map(c => (c?.width || 0) * (c?.height || 0)));
    }

    function mergeMediaEntry(map, key, incoming) {
        const existing = map.get(key);
        if (!existing) {
            map.set(key, incoming);
            return;
        }
        const merged = { ...existing, ...incoming };
        const existingVidArea = maxMediaArea(existing.video_versions);
        const incomingVidArea = maxMediaArea(incoming.video_versions);
        if (existingVidArea > incomingVidArea || (!incoming.video_versions?.length && existing.video_versions?.length)) {
            merged.video_versions = existing.video_versions;
        }
        if (!incoming.video_url && existing.video_url) merged.video_url = existing.video_url;
        if (!incoming.playable_url_quality_hd && existing.playable_url_quality_hd) merged.playable_url_quality_hd = existing.playable_url_quality_hd;
        if (!incoming.video_dash_manifest && existing.video_dash_manifest) merged.video_dash_manifest = existing.video_dash_manifest;
        if (!incoming.carousel_media?.length && existing.carousel_media?.length) merged.carousel_media = existing.carousel_media;

        const existingImgArea = maxMediaArea(existing.image_versions2?.candidates);
        const incomingImgArea = maxMediaArea(incoming.image_versions2?.candidates);
        if (
            existingImgArea > incomingImgArea ||
            (existingImgArea === incomingImgArea && (existing.image_versions2?.candidates?.length || 0) > (incoming.image_versions2?.candidates?.length || 0))
        ) {
            merged.image_versions2 = existing.image_versions2;
        }
        map.set(key, merged);
    }

    function indexMediaObject(obj, depth = 0, seen = new WeakSet()) {
        if (!obj || typeof obj !== 'object' || depth > 14) return;
        if (seen.has(obj)) return;
        seen.add(obj);

        if (obj.username && (obj.hd_profile_pic_url_info || obj.hd_profile_pic_versions || obj.profile_pic_url_hd || obj.profile_pic_url)) {
            userByName.set(String(obj.username).toLowerCase(), obj);
        }

        if (Array.isArray(obj.items) && obj.items.length > 0 && (obj.id || obj.user?.username)) {
            const trayKey = obj.id ? String(obj.id) : null;
            const uname = obj.user?.username ? String(obj.user.username).toLowerCase() : null;
            if (trayKey) storyTrays.set(trayKey, obj.items);
            if (uname) storyTrays.set(uname, obj.items);
        }

        if (obj.image_versions2 || obj.video_versions || obj.carousel_media || obj.display_url || obj.video_url || obj.playable_url_quality_hd || obj.video_dash_manifest) {
            const code = obj.code || obj.shortcode;
            const id = obj.pk ? String(obj.pk) : (obj.id ? String(obj.id).split('_')[0] : null);
            if (code) mergeMediaEntry(mediaByCode, code, obj);
            if (id) mergeMediaEntry(mediaById, id, obj);

            if (Array.isArray(obj.carousel_media)) {
                obj.carousel_media.forEach(slide => indexMediaObject(slide, depth + 1, seen));
            }
        }

        if (Array.isArray(obj)) {
            for (const item of obj) indexMediaObject(item, depth + 1, seen);
        } else {
            for (const key of Object.keys(obj)) {
                if (key === 'return' || key === 'child' || key === 'sibling' || key === '_owner' || key === 'stateNode') continue;
                const val = obj[key];
                if (val && typeof val === 'object') indexMediaObject(val, depth + 1, seen);
            }
        }
    }

    function safeParseAndIndex(text) {
        if (!text || typeof text !== 'string') return;
        const cleaned = text.startsWith('for (;;);') ? text.slice(9) : text;
        if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) return;
        try {
            indexMediaObject(JSON.parse(cleaned));
        } catch (_) {}
    }

    const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    const origFetch = pageWin.fetch;
    if (typeof origFetch === 'function') {
        pageWin.fetch = async function (...args) {
            const res = await origFetch.apply(this, args);
            try {
                const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
                if (url.includes('instagram.com') && (url.includes('graphql') || url.includes('/api/v1/'))) {
                    res.clone().text().then(safeParseAndIndex).catch(() => {});
                }
            } catch (_) {}
            return res;
        };
    }

    const origOpen = pageWin.XMLHttpRequest.prototype.open;
    const origSend = pageWin.XMLHttpRequest.prototype.send;
    pageWin.XMLHttpRequest.prototype.open = function (method, url) {
        this._igUrl = url || '';
        return origOpen.apply(this, arguments);
    };
    pageWin.XMLHttpRequest.prototype.send = function () {
        this.addEventListener('load', function () {
            try {
                if (this._igUrl && (this._igUrl.includes('graphql') || this._igUrl.includes('/api/v1/'))) {
                    safeParseAndIndex(this.responseText);
                }
            } catch (_) {}
        });
        return origSend.apply(this, arguments);
    };

    function scanEmbeddedScripts() {
        document.querySelectorAll('script[type="application/json"]').forEach(s => {
            if (s.dataset.igScanned) return;
            s.dataset.igScanned = '1';
            safeParseAndIndex(s.textContent);
        });
    }

    // -------------------------------------------------------------------------
    // 2. React Fiber Extraction (Zero Network Calls)
    // -------------------------------------------------------------------------
    function findMediaInReactFiber(el, targetCode) {
        if (!el) return null;
        const candidates = [el, el.querySelector('video'), el.querySelector('img')].filter(Boolean);
        let bestMatch = null;

        for (const node of candidates) {
            const fiberKey = Object.keys(node).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
            if (!fiberKey) continue;

            let fiber = node[fiberKey];
            let steps = 0;
            while (fiber && steps < 50) {
                const props = fiber.memoizedProps;
                if (props && typeof props === 'object') {
                    indexMediaObject(props, 0);
                    if (targetCode && mediaByCode.has(targetCode)) {
                        const hit = mediaByCode.get(targetCode);
                        if (pickBestVideo(hit) || pickBestImage(hit)) bestMatch = hit;
                    }
                    const direct = props.media || props.clips_item || props.item || props.post || props.shortcode_media;
                    if (direct && typeof direct === 'object' && (pickBestVideo(direct) || pickBestImage(direct))) {
                        if (!targetCode || direct.code === targetCode || direct.shortcode === targetCode) {
                            return direct;
                        }
                        if (!bestMatch) bestMatch = direct;
                    }
                }
                fiber = fiber.return;
                steps++;
            }
        }
        return bestMatch;
    }

    function findStoryTrayInReactFiber(el) {
        if (!el) return null;
        const candidates = [el, el.querySelector('video'), el.querySelector('img')].filter(Boolean);
        for (const node of candidates) {
            const fiberKey = Object.keys(node).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
            if (!fiberKey) continue;
            let fiber = node[fiberKey];
            let steps = 0;
            while (fiber && steps < 50) {
                const props = fiber.memoizedProps;
                if (props && typeof props === 'object') {
                    const tray = props.reel?.items || props.story?.items || props.items;
                    if (Array.isArray(tray) && tray.length > 0 && (tray[0]?.image_versions2 || tray[0]?.video_versions)) {
                        return tray;
                    }
                }
                fiber = fiber.return;
                steps++;
            }
        }
        return null;
    }

    // -------------------------------------------------------------------------
    // 3. API Fallbacks (with CSRF Token)
    // -------------------------------------------------------------------------
    function getCookie(name) {
        const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
        return m ? decodeURIComponent(m[1]) : '';
    }

    function getIgHeaders() {
        const headers = { 'x-ig-app-id': IG_APP_ID };
        const csrf = getCookie('csrftoken');
        if (csrf) headers['x-csrftoken'] = csrf;
        return headers;
    }

    function shortcodeToId(shortcode) {
        if (!shortcode) return null;
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
        let id = 0n;
        for (const ch of shortcode.trim()) {
            const idx = alphabet.indexOf(ch);
            if (idx === -1) return null;
            id = id * 64n + BigInt(idx);
        }
        return id.toString();
    }

    async function fetchMediaInfoFallback(shortcode) {
        const mediaId = shortcodeToId(shortcode);
        if (mediaId) {
            try {
                const res = await pageWin.fetch(`/api/v1/media/${mediaId}/info/`, {
                    credentials: 'include',
                    headers: getIgHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    indexMediaObject(data);
                    const found = data?.items?.[0] || mediaByCode.get(shortcode) || mediaById.get(mediaId);
                    if (found) return found;
                }
            } catch (_) {}
        }

        try {
            const res = await pageWin.fetch(`/p/${encodeURIComponent(shortcode)}/?__a=1&__d=dis`, {
                credentials: 'include',
                headers: getIgHeaders()
            });
            if (res.ok) {
                const text = await res.text();
                safeParseAndIndex(text);
                if (mediaByCode.has(shortcode)) return mediaByCode.get(shortcode);
            }
        } catch (_) {}

        return mediaByCode.get(shortcode) || null;
    }

    async function fetchUserProfileFallback(username) {
        try {
            const res = await pageWin.fetch(`/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`, {
                credentials: 'include',
                headers: getIgHeaders()
            });
            if (!res.ok) return null;
            const data = await res.json();
            const user = data?.data?.user;
            if (user) {
                indexMediaObject(user);
                if (user.id) {
                    const infoRes = await pageWin.fetch(`/api/v1/users/${user.id}/info/`, {
                        credentials: 'include',
                        headers: getIgHeaders()
                    }).catch(() => null);
                    if (infoRes?.ok) {
                        const infoJson = await infoRes.json();
                        if (infoJson?.user) indexMediaObject(infoJson.user);
                        return infoJson?.user || user;
                    }
                }
            }
            return user || null;
        } catch (_) {
            return null;
        }
    }

    async function fetchStoryTrayFallback(reelIdOrUsername) {
        try {
            let reelId = reelIdOrUsername;
            if (reelId && !/^(highlight:)?\d+$/.test(reelId)) {
                const user = userByName.get(reelId.toLowerCase()) || await fetchUserProfileFallback(reelId);
                reelId = user?.id || user?.pk || null;
            }
            if (!reelId) return null;
            const res = await pageWin.fetch(`/api/v1/feed/reels_media/?reel_ids=${encodeURIComponent(reelId)}`, {
                credentials: 'include',
                headers: getIgHeaders()
            });
            if (!res.ok) return null;
            const data = await res.json();
            indexMediaObject(data);
            const tray = data?.reels?.[reelId]?.items || data?.reels_media?.[0]?.items || null;
            return Array.isArray(tray) ? tray : null;
        } catch (_) {
            return null;
        }
    }

    // -------------------------------------------------------------------------
    // 4. Download, EXIF Injection, New Tab & Date Helpers
    // -------------------------------------------------------------------------
    function getTimestampDate(item, container) {
        const ts = item?.taken_at_timestamp || item?.taken_at;
        let dateObj = ts ? new Date(ts > 1e12 ? ts : ts * 1000) : null;
        if (!dateObj || isNaN(dateObj.getTime())) {
            const dt = container?.querySelector('time[datetime]')?.getAttribute('datetime');
            if (dt) dateObj = new Date(dt);
        }
        return (dateObj && !isNaN(dateObj.getTime())) ? dateObj : null;
    }

    function formatDatePrefix(item, container) {
        const d = getTimestampDate(item, container);
        if (!d) return null;
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function formatExifDate(d) {
        if (!d) return null;
        return `${d.getFullYear()}:${String(d.getMonth() + 1).padStart(2, '0')}:${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    }

    function injectExifIntoJpegBlob(blob, exifMeta) {
        return new Promise((resolve) => {
            if (typeof piexif === 'undefined' || !exifMeta || !blob || !blob.size || (blob.type && !blob.type.includes('jpeg'))) {
                return resolve(blob);
            }
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const dataUrl = reader.result;
                    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/jpeg')) {
                        return resolve(blob);
                    }
                    const zeroth = {};
                    const exif = {};
                    const exifStr = formatExifDate(exifMeta.date);
                    if (exifStr) {
                        zeroth[piexif.ImageIFD.DateTime] = exifStr;
                        exif[piexif.ExifIFD.DateTimeOriginal] = exifStr;
                        exif[piexif.ExifIFD.DateTimeDigitized] = exifStr;
                    }
                    if (exifMeta.username) {
                        zeroth[piexif.ImageIFD.Artist] = `@${exifMeta.username}`;
                    }
                    if (exifMeta.sourceUrl) {
                        zeroth[piexif.ImageIFD.ImageDescription] = exifMeta.sourceUrl;
                    }
                    const exifBytes = piexif.dump({ '0th': zeroth, Exif: exif });
                    const updatedDataUrl = piexif.insert(exifBytes, dataUrl);
                    const bin = atob(updatedDataUrl.split(',')[1]);
                    const arr = new Uint8Array(bin.length);
                    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                    resolve(new Blob([arr], { type: 'image/jpeg' }));
                } catch (_) {
                    resolve(blob);
                }
            };
            reader.onerror = () => resolve(blob);
            reader.readAsDataURL(blob);
        });
    }

    function triggerBlobDownload(blob, filename) {
        // Do not pass page-scoped blob: URLs to GM_download(); background workers
        // in MV3 extensions often fail silently on them. Use a direct <a download>.
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    }

    function openUrlInNewTab(url) {
        if (!url) return alert('Could not find media URL.');
        if (typeof GM_openInTab === 'function') {
            GM_openInTab(url, { active: true, insert: true });
        } else {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    }

    function downloadFile(url, filename, exifMeta = null) {
        if (!url) return alert('Could not find media URL.');

        const isJpg = filename.toLowerCase().endsWith('.jpg') || filename.toLowerCase().endsWith('.jpeg');

        const directGmDownload = () => {
            if (typeof GM_download === 'function') {
                try {
                    GM_download({
                        url,
                        name: filename,
                        saveAs: false,
                        onerror: () => openUrlInNewTab(url),
                        ontimeout: () => openUrlInNewTab(url)
                    });
                    return;
                } catch (_) {}
            }
            openUrlInNewTab(url);
        };

        const fetchBlobAndSave = () => {
            GM_xmlhttpRequest({
                method: 'GET',
                url,
                responseType: 'blob',
                onload: async (res) => {
                    if (res.status >= 400 || !res.response || !res.response.size) {
                        console.warn('[IG Clean] GM_xmlhttpRequest fallback:', res.status);
                        return directGmDownload();
                    }
                    try {
                        let blob = res.response;
                        if (isJpg && exifMeta && ENABLE_EXIF) {
                            blob = await injectExifIntoJpegBlob(blob, exifMeta);
                        }
                        triggerBlobDownload(blob, filename);
                    } catch (err) {
                        console.warn('[IG Clean] Blob save error, falling back:', err);
                        directGmDownload();
                    }
                },
                onerror: (err) => {
                    console.warn('[IG Clean] GM_xmlhttpRequest error:', err);
                    directGmDownload();
                },
                ontimeout: directGmDownload
            });
        };

        if (isJpg && exifMeta && ENABLE_EXIF && typeof piexif !== 'undefined') {
            return fetchBlobAndSave();
        }

        if (typeof GM_download === 'function') {
            try {
                GM_download({
                    url,
                    name: filename,
                    saveAs: false,
                    onerror: fetchBlobAndSave,
                    ontimeout: fetchBlobAndSave
                });
                return;
            } catch (_) {}
        }
        fetchBlobAndSave();
    }

    // -------------------------------------------------------------------------
    // 5. Modals: Thumbnail Picker & Story Tagged Profiles
    // -------------------------------------------------------------------------
    function closeModals() {
        document.querySelectorAll('.ig-clean-modal-backdrop').forEach(m => m.remove());
    }

    function openPickerModal(titleText, entries) {
        closeModals();

        const backdrop = document.createElement('div');
        backdrop.className = 'ig-clean-modal-backdrop';
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeModals();
        });

        const modal = document.createElement('div');
        modal.className = 'ig-clean-modal';

        const header = document.createElement('div');
        header.className = 'ig-clean-modal-header';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = `${titleText} (${entries.length})`;
        header.appendChild(titleSpan);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ig-clean-modal-close';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', closeModals);
        header.appendChild(closeBtn);

        const actions = document.createElement('div');
        actions.className = 'ig-clean-modal-actions';

        const selectAllLabel = document.createElement('label');
        selectAllLabel.className = 'ig-clean-select-all';
        const selectAllCb = document.createElement('input');
        selectAllCb.type = 'checkbox';
        selectAllCb.checked = true;
        selectAllLabel.appendChild(selectAllCb);
        selectAllLabel.appendChild(document.createTextNode(' Select All'));

        const dlSelectedBtn = document.createElement('button');
        dlSelectedBtn.type = 'button';
        dlSelectedBtn.className = 'ig-clean-modal-btn primary';
        dlSelectedBtn.textContent = 'Download Selected';

        const dlAllBtn = document.createElement('button');
        dlAllBtn.type = 'button';
        dlAllBtn.className = 'ig-clean-modal-btn';
        dlAllBtn.textContent = 'Download All';

        const dlAllVideosBtn = document.createElement('button');
        dlAllVideosBtn.type = 'button';
        dlAllVideosBtn.className = 'ig-clean-modal-btn';
        dlAllVideosBtn.textContent = 'Save All Videos';

        const dlAllThumbsBtn = document.createElement('button');
        dlAllThumbsBtn.type = 'button';
        dlAllThumbsBtn.className = 'ig-clean-modal-btn';
        dlAllThumbsBtn.textContent = 'Save All Thumbnails';

        actions.appendChild(selectAllLabel);
        actions.appendChild(dlSelectedBtn);
        actions.appendChild(dlAllBtn);
        if (entries.some(e => e.isVideo)) {
            actions.appendChild(dlAllVideosBtn);
        }
        if (entries.some(e => e.thumbUrl)) {
            actions.appendChild(dlAllThumbsBtn);
        }

        const grid = document.createElement('div');
        grid.className = 'ig-clean-modal-grid';

        const checkboxes = [];
        entries.forEach((entry, idx) => {
            const card = document.createElement('div');
            card.className = 'ig-clean-card';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.className = 'ig-clean-card-cb';
            cb.checked = true;
            checkboxes.push(cb);

            const thumbWrap = document.createElement('div');
            thumbWrap.className = 'ig-clean-card-thumb';
            const img = document.createElement('img');
            img.src = entry.previewUrl || entry.thumbUrl || entry.url;
            img.loading = 'lazy';
            thumbWrap.appendChild(img);

            const badge = document.createElement('span');
            badge.className = 'ig-clean-card-badge';
            badge.textContent = entry.label || `${idx + 1} · ${entry.isVideo ? 'VID' : 'IMG'}`;
            thumbWrap.appendChild(badge);

            thumbWrap.addEventListener('click', () => {
                cb.checked = !cb.checked;
                selectAllCb.checked = checkboxes.every(c => c.checked);
            });

            const cardFooter = document.createElement('div');
            cardFooter.className = 'ig-clean-card-footer';

            const dlOne = document.createElement('button');
            dlOne.type = 'button';
            dlOne.title = 'Save Highest Quality';
            dlOne.textContent = '↓ Save';
            dlOne.addEventListener('click', () => downloadFile(entry.url, entry.filename, entry.exifMeta));

            const openOne = document.createElement('button');
            openOne.type = 'button';
            openOne.title = 'Open in New Tab';
            openOne.textContent = '↗ Tab';
            openOne.addEventListener('click', () => openUrlInNewTab(entry.url));

            cardFooter.appendChild(dlOne);
            cardFooter.appendChild(openOne);

            if (entry.isVideo && entry.thumbUrl) {
                const dlThumb = document.createElement('button');
                dlThumb.type = 'button';
                dlThumb.title = 'Save Video Thumbnail';
                dlThumb.textContent = '🖼';
                dlThumb.addEventListener('click', () => downloadFile(entry.thumbUrl, entry.thumbFilename || `${entry.filename}_thumb.jpg`, entry.exifMeta));

                const viewThumb = document.createElement('button');
                viewThumb.type = 'button';
                viewThumb.title = 'Preview Video Thumbnail in New Tab';
                viewThumb.textContent = '👁';
                viewThumb.addEventListener('click', () => openUrlInNewTab(entry.thumbUrl));

                cardFooter.appendChild(dlThumb);
                cardFooter.appendChild(viewThumb);
            }

            card.appendChild(cb);
            card.appendChild(thumbWrap);
            card.appendChild(cardFooter);
            grid.appendChild(card);
        });

        selectAllCb.addEventListener('change', () => {
            checkboxes.forEach(c => { c.checked = selectAllCb.checked; });
        });

        const batchSave = (list) => {
            list.forEach((entry, i) => {
                setTimeout(() => downloadFile(entry.url, entry.filename, entry.exifMeta), i * 450);
            });
            closeModals();
        };

        dlSelectedBtn.addEventListener('click', () => {
            const chosen = entries.filter((_, i) => checkboxes[i].checked);
            if (!chosen.length) return alert('Select at least one item.');
            batchSave(chosen);
        });
        dlAllBtn.addEventListener('click', () => batchSave(entries));
        dlAllVideosBtn.addEventListener('click', () => {
            const videoEntries = entries.filter(e => e.isVideo);
            if (!videoEntries.length) return alert('No videos found.');
            batchSave(videoEntries);
        });
        dlAllThumbsBtn.addEventListener('click', () => {
            const thumbEntries = entries
                .filter(e => e.thumbUrl || !e.isVideo)
                .map(e => ({
                    url: e.thumbUrl || e.url,
                    filename: e.isVideo ? (e.thumbFilename || `${e.filename}_thumb.jpg`) : e.filename,
                    exifMeta: e.exifMeta
                }));
            if (!thumbEntries.length) return alert('No thumbnails found.');
            batchSave(thumbEntries);
        });

        modal.appendChild(header);
        modal.appendChild(actions);
        modal.appendChild(grid);
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);
    }

    function extractTaggedProfilesFromItem(item) {
        const found = new Set();
        const scan = (obj, depth = 0) => {
            if (!obj || typeof obj !== 'object' || depth > 8) return;
            if (obj.user?.username) found.add(obj.user.username);
            if (obj.username && (obj.full_name !== undefined || obj.pk || obj.id)) found.add(obj.username);
            if (Array.isArray(obj)) {
                obj.forEach(x => scan(x, depth + 1));
            } else {
                for (const k of Object.keys(obj)) {
                    if (k === 'image_versions2' || k === 'video_versions') continue;
                    if (typeof obj[k] === 'object') scan(obj[k], depth + 1);
                }
            }
        };

        if (item) {
            const owner = item.user?.username || item.owner?.username;
            scan(item.reel_mentions);
            scan(item.story_bloks_stickers);
            scan(item.story_feed_media);
            scan(item.story_app_stickers);
            scan(item.usertags);
            if (owner) found.delete(owner);
        }
        return [...found];
    }

    function openTaggedProfilesModal(usernames) {
        closeModals();

        const backdrop = document.createElement('div');
        backdrop.className = 'ig-clean-modal-backdrop';
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeModals();
        });

        const modal = document.createElement('div');
        modal.className = 'ig-clean-modal ig-clean-modal-sm';

        const header = document.createElement('div');
        header.className = 'ig-clean-modal-header';
        const titleSpan = document.createElement('span');
        titleSpan.textContent = `Tagged Profiles (${usernames.length})`;
        header.appendChild(titleSpan);
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ig-clean-modal-close';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', closeModals);
        header.appendChild(closeBtn);

        const list = document.createElement('div');
        list.className = 'ig-clean-tag-list';

        if (!usernames.length) {
            list.innerHTML = '<div class="ig-clean-empty">No tagged profiles found in this story.</div>';
        } else {
            usernames.forEach(u => {
                const a = document.createElement('a');
                a.href = `https://www.instagram.com/${encodeURIComponent(u)}/`;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.className = 'ig-clean-tag-item';
                a.textContent = `@${u}`;
                list.appendChild(a);
            });
        }

        modal.appendChild(header);
        modal.appendChild(list);
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);
    }

    // -------------------------------------------------------------------------
    // 6. Context & Action Handlers
    // -------------------------------------------------------------------------
    function isValidShortcode(code) {
        return !!code && !RESERVED_SEGMENTS.has(code.toLowerCase()) && /^[A-Za-z0-9_-]{6,}$/.test(code);
    }

    function getShortcodeFromContainer(container) {
        const pathMatch = location.pathname.match(/\/(p|reel|reels)\/([^/?#]+)/);
        if (isValidShortcode(pathMatch?.[2])) return pathMatch[2];

        const links = container.querySelectorAll('a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"]');
        for (const a of links) {
            const href = a.getAttribute('href') || '';
            if (href.includes('/reels/audio/')) continue;
            const m = href.match(/\/(p|reel|reels)\/([^/?#]+)/);
            if (isValidShortcode(m?.[2])) return m[2];
        }
        return null;
    }

    function getVisibleSlideIndex(container) {
        const imgIdx = new URLSearchParams(location.search).get('img_index');
        if (imgIdx && /^\d+$/.test(imgIdx)) return Math.max(0, parseInt(imgIdx, 10) - 1);

        const ul = container.querySelector('ul');
        if (!ul) return 0;

        const slides = [...ul.children].filter(li => li.getBoundingClientRect().width > 64 && li.querySelector('img, video'));
        if (slides.length <= 1) return 0;

        const vpRect = ul.parentElement?.getBoundingClientRect() || container.getBoundingClientRect();
        const vpCenter = (vpRect.left + vpRect.right) / 2;

        let bestIdx = 0;
        let minDist = Infinity;
        slides.forEach((li, idx) => {
            const r = li.getBoundingClientRect();
            const dist = Math.abs(((r.left + r.right) / 2) - vpCenter);
            if (dist < minDist) {
                minDist = dist;
                bestIdx = idx;
            }
        });
        return bestIdx;
    }

    function getUsernameFromContainer(container, mediaObj) {
        if (mediaObj?.user?.username) return mediaObj.user.username;
        if (mediaObj?.owner?.username) return mediaObj.owner.username;
        const a = container.querySelector('header a[href^="/"], a[href^="/"] span[dir="auto"]');
        const txt = a?.textContent?.trim();
        return (txt && !txt.includes(' ')) ? txt : 'instagram';
    }

    async function handleAvatarAction(headerImg, openInTab = false) {
        scanEmbeddedScripts();
        const username = location.pathname.split('/').filter(Boolean)[0] || 'profile';
        let user = userByName.get(username.toLowerCase());
        let url = pickBestAvatar(user);

        if (!user?.hd_profile_pic_url_info) {
            const fetched = await fetchUserProfileFallback(username);
            url = pickBestAvatar(fetched) || url;
        }

        const finalUrl = url || headerImg?.src;
        if (openInTab) return openUrlInNewTab(finalUrl);
        downloadFile(finalUrl, `${username}_avatar.jpg`, { username, sourceUrl: `https://www.instagram.com/${username}/` });
    }

    async function handleAction(container, mode /* 'media' | 'thumb' | 'thumb_newtab' | 'all' | 'newtab' | 'tagged' */) {
        scanEmbeddedScripts();
        const isNewTab = (mode === 'newtab');
        const isThumbNewTab = (mode === 'thumb_newtab');

        // Story / Highlight handling
        if (location.pathname.startsWith('/stories/')) {
            const hlMatch = location.pathname.match(/\/stories\/highlights\/(\d+)/);
            const stMatch = location.pathname.match(/\/stories\/([^/]+)\/(\d+)/);
            const highlightId = hlMatch?.[1] ? `highlight:${hlMatch[1]}` : null;
            const storyUserFromUrl = stMatch?.[1] || null;
            const storyId = stMatch?.[2] || null;

            if (mode === 'all') {
                const trayKey = highlightId || (storyUserFromUrl ? storyUserFromUrl.toLowerCase() : null);
                let items = (trayKey ? storyTrays.get(trayKey) : null) || findStoryTrayInReactFiber(container);
                const enrich = (arr) => (arr || []).map(x => {
                    const id = x?.pk ? String(x.pk) : (x?.id ? String(x.id).split('_')[0] : null);
                    return (id && mediaById.get(id)) ? mediaById.get(id) : x;
                });
                items = enrich(items);

                const hasDomVideo = !!container.querySelector('video');
                if ((!items.length || (hasDomVideo && !items.some(i => pickBestVideo(i)))) && (highlightId || storyUserFromUrl)) {
                    const fetchedTray = await fetchStoryTrayFallback(highlightId || storyUserFromUrl);
                    if (fetchedTray?.length) items = enrich(fetchedTray);
                }
                if (!items.length) return alert('Could not find story/highlight tray items.');

                const entries = items.map((sItem, idx) => {
                    const uname = getUsernameFromContainer(container, sItem);
                    const dateStr = formatDatePrefix(sItem, container);
                    const sid = sItem.pk || sItem.id || (idx + 1);
                    const prefix = [uname, dateStr, 'story', sid].filter(Boolean).join('_');
                    const vUrl = pickBestVideo(sItem);
                    const iUrl = pickBestImage(sItem);
                    return {
                        isVideo: !!vUrl,
                        url: vUrl || iUrl,
                        thumbUrl: iUrl,
                        previewUrl: iUrl || vUrl,
                        filename: `${prefix}.${vUrl ? 'mp4' : 'jpg'}`,
                        thumbFilename: `${prefix}_thumb.jpg`,
                        exifMeta: {
                            date: getTimestampDate(sItem, container),
                            username: uname,
                            sourceUrl: location.href
                        }
                    };
                }).filter(e => e.url);

                return openPickerModal('Story / Highlight Picker', entries);
            }

            let item = (storyId ? mediaById.get(storyId) : null) || findMediaInReactFiber(container, null);

            if (mode === 'tagged') {
                if (!item && (highlightId || storyUserFromUrl)) {
                    const tray = await fetchStoryTrayFallback(highlightId || storyUserFromUrl);
                    item = tray?.find(x => String(x.pk || x.id) === String(storyId)) || tray?.[0] || item;
                }
                return openTaggedProfilesModal(extractTaggedProfilesFromItem(item));
            }

            if (!item) {
                const video = container.querySelector('video');
                const img = [...container.querySelectorAll('img')].find(i => i.getBoundingClientRect().width > 150);
                const url = (mode === 'thumb' || isThumbNewTab)
                    ? (video?.poster || img?.src)
                    : ((video?.src && !video.src.startsWith('blob:')) ? video.src : (video?.poster || img?.src));
                if (isNewTab || isThumbNewTab) return openUrlInNewTab(url);
                const ext = (mode !== 'thumb' && video?.src && !video.src.startsWith('blob:')) ? 'mp4' : 'jpg';
                return downloadFile(url, `story_${storyId || Date.now()}.${ext}`);
            }

            const username = getUsernameFromContainer(container, item);
            const dateStr = formatDatePrefix(item, container);
            const sid = storyId || item.pk || 'item';
            const prefix = [username, dateStr, 'story', sid].filter(Boolean).join('_');
            const videoUrl = pickBestVideo(item);
            const imageUrl = pickBestImage(item);
            const exifMeta = { date: getTimestampDate(item, container), username, sourceUrl: location.href };

            if (isThumbNewTab) return openUrlInNewTab(imageUrl);
            if (isNewTab) return openUrlInNewTab(videoUrl || imageUrl);
            if (mode === 'thumb') return downloadFile(imageUrl, `${prefix}_thumb.jpg`, exifMeta);
            if (videoUrl) return downloadFile(videoUrl, `${prefix}.mp4`);
            return downloadFile(imageUrl, `${prefix}.jpg`, exifMeta);
        }

        // Post / Reel handling
        const shortcode = getShortcodeFromContainer(container);
        const hasDomVideo = !!container.querySelector('video');
        let media = (shortcode ? mediaByCode.get(shortcode) : null) || findMediaInReactFiber(container, shortcode);

        const slideIndex = getVisibleSlideIndex(container);
        let activeItem = Array.isArray(media?.carousel_media)
            ? (media.carousel_media[slideIndex] || media.carousel_media[0])
            : media;

        if (shortcode && (!media || (mode !== 'thumb' && !isThumbNewTab && hasDomVideo && !pickBestVideo(activeItem)))) {
            const fetched = await fetchMediaInfoFallback(shortcode);
            if (fetched) {
                media = fetched;
                activeItem = Array.isArray(media?.carousel_media)
                    ? (media.carousel_media[slideIndex] || media.carousel_media[0])
                    : media;
            }
        }

        const username = getUsernameFromContainer(container, media);

        // Popup Visual Media & Thumbnail Picker Modal (Carousels, Single Posts, Videos & Reels)
        if (mode === 'all') {
            if (Array.isArray(media?.carousel_media) && media.carousel_media.length) {
                const entries = media.carousel_media.map((slide, idx) => {
                    const dateStr = formatDatePrefix(slide, container) || formatDatePrefix(media, container);
                    const base = [username, dateStr, shortcode, idx + 1].filter(Boolean).join('_');
                    const vUrl = pickBestVideo(slide);
                    const iUrl = pickBestImage(slide);
                    return {
                        isVideo: !!vUrl,
                        url: vUrl || iUrl,
                        thumbUrl: iUrl,
                        previewUrl: iUrl || vUrl,
                        filename: `${base}.${vUrl ? 'mp4' : 'jpg'}`,
                        thumbFilename: `${base}_thumb.jpg`,
                        exifMeta: {
                            date: getTimestampDate(slide, container) || getTimestampDate(media, container),
                            username,
                            sourceUrl: shortcode ? `https://www.instagram.com/p/${shortcode}/` : location.href
                        }
                    };
                }).filter(e => e.url);

                return openPickerModal(`Post ${shortcode || ''}`, entries);
            }

            if (activeItem) {
                const dateStr = formatDatePrefix(activeItem, container) || formatDatePrefix(media, container);
                const base = [username, dateStr, shortcode || Date.now()].filter(Boolean).join('_');
                const vUrl = pickBestVideo(activeItem);
                const iUrl = pickBestImage(activeItem);
                const exifMeta = {
                    date: getTimestampDate(activeItem, container) || getTimestampDate(media, container),
                    username,
                    sourceUrl: shortcode ? `https://www.instagram.com/p/${shortcode}/` : location.href
                };

                const entries = [];
                if (vUrl) {
                    entries.push({
                        isVideo: true,
                        label: '1 · VID',
                        url: vUrl,
                        thumbUrl: iUrl,
                        previewUrl: iUrl || vUrl,
                        filename: `${base}.mp4`,
                        thumbFilename: `${base}_thumb.jpg`,
                        exifMeta
                    });
                }
                if (iUrl) {
                    entries.push({
                        isVideo: false,
                        label: vUrl ? '2 · THUMB' : '1 · IMG',
                        url: iUrl,
                        thumbUrl: iUrl,
                        previewUrl: iUrl,
                        filename: vUrl ? `${base}_thumb.jpg` : `${base}.jpg`,
                        exifMeta
                    });
                }
                if (entries.length) {
                    return openPickerModal(`Post ${shortcode || ''}`, entries);
                }
            }

            // DOM fallback for Picker Modal
            const domVideo = container.querySelector('video');
            const domImgs = [...container.querySelectorAll('img')].filter(i => {
                const r = i.getBoundingClientRect();
                return r.width > 150 && !i.closest('header');
            });
            const base = [username, formatDatePrefix(null, container), shortcode || Date.now()].filter(Boolean).join('_');
            const entries = [];
            if (domVideo?.src && !domVideo.src.startsWith('blob:')) {
                entries.push({
                    isVideo: true,
                    label: '1 · VID',
                    url: domVideo.src,
                    thumbUrl: domVideo.poster || domImgs[0]?.src,
                    previewUrl: domVideo.poster || domImgs[0]?.src,
                    filename: `${base}.mp4`,
                    thumbFilename: `${base}_thumb.jpg`,
                    exifMeta: null
                });
            }
            const seenSrc = new Set();
            [domVideo?.poster, ...domImgs.map(i => i.src)].filter(Boolean).forEach((src) => {
                if (seenSrc.has(src)) return;
                seenSrc.add(src);
                entries.push({
                    isVideo: false,
                    label: domVideo ? 'THUMB' : `IMG ${entries.length + 1}`,
                    url: src,
                    thumbUrl: src,
                    previewUrl: src,
                    filename: `${base}${domVideo ? '_thumb' : `_${entries.length + 1}`}.jpg`,
                    exifMeta: null
                });
            });
            if (entries.length) {
                return openPickerModal(`Post ${shortcode || ''}`, entries);
            }
            return alert('Could not find post media or thumbnails.');
        }

        const dateStr = formatDatePrefix(activeItem, container) || formatDatePrefix(media, container);
        const slideTag = Array.isArray(media?.carousel_media) ? `${slideIndex + 1}` : null;
        const baseName = [username, dateStr, shortcode || Date.now(), slideTag].filter(Boolean).join('_');
        const exifMeta = {
            date: getTimestampDate(activeItem, container) || getTimestampDate(media, container),
            username,
            sourceUrl: shortcode ? `https://www.instagram.com/p/${shortcode}/` : location.href
        };

        if (activeItem) {
            const videoUrl = pickBestVideo(activeItem);
            const imageUrl = pickBestImage(activeItem);

            if (isThumbNewTab) return openUrlInNewTab(imageUrl);
            if (isNewTab) return openUrlInNewTab(videoUrl || imageUrl);
            if (mode === 'thumb') return downloadFile(imageUrl, `${baseName}_thumb.jpg`, exifMeta);
            if (videoUrl) return downloadFile(videoUrl, `${baseName}.mp4`);
            if (imageUrl) return downloadFile(imageUrl, `${baseName}.jpg`, exifMeta);
        }

        // Last-resort DOM fallback
        const video = container.querySelector('video');
        const imgs = [...container.querySelectorAll('img')].filter(i => {
            const r = i.getBoundingClientRect();
            return r.width > 150 && !i.closest('header');
        });
        const domImgUrl = imgs[0]?.src || video?.poster || null;
        const domMediaUrl = (video?.src && !video.src.startsWith('blob:')) ? video.src : domImgUrl;

        console.warn('[IG Clean] Fell back to DOM:', { shortcode, hasMedia: !!media, hasDomVideo, domMediaUrl });

        if (isThumbNewTab) return openUrlInNewTab(video?.poster || imgs[0]?.src);
        if (isNewTab) return openUrlInNewTab(domMediaUrl);
        if (mode === 'thumb') return downloadFile(video?.poster || imgs[0]?.src, `${baseName}_thumb.jpg`, exifMeta);
        if (video?.src && !video.src.startsWith('blob:')) return downloadFile(video.src, `${baseName}.mp4`);
        return downloadFile(domImgUrl, `${baseName}.jpg`, exifMeta);
    }

    // -------------------------------------------------------------------------
    // 7. Native Video Controls, Volume Memory & Auto-Skip "View Story"
    // -------------------------------------------------------------------------
    function enhanceVideo(video, container) {
        if (!video || video.dataset.igVideoEnhanced) return;
        video.dataset.igVideoEnhanced = '1';

        const applySavedVolume = () => {
            if (typeof savedVolume === 'number' && !isNaN(savedVolume)) {
                video.volume = Math.min(1, Math.max(0, savedVolume));
            }
        };
        applySavedVolume();
        video.addEventListener('play', applySavedVolume);
        video.addEventListener('loadedmetadata', applySavedVolume);

        video.addEventListener('volumechange', () => {
            if (!video.muted && typeof GM_setValue === 'function') {
                savedVolume = video.volume;
                GM_setValue('ig_clean_volume', savedVolume);
            }
        });

        const toggleVideoControls = (vid, e) => {
            e.preventDefault();
            e.stopPropagation();
            const enabling = !vid.controls;
            vid.controls = enabling;
            if (enabling) {
                vid.dataset.igOrigZ = vid.style.zIndex || '';
                vid.style.zIndex = '9998';
                vid.style.position = vid.style.position || 'relative';
            } else {
                vid.style.zIndex = vid.dataset.igOrigZ || '';
            }
        };

        video.addEventListener('contextmenu', (e) => toggleVideoControls(video, e));
        if (container && !container.dataset.igContextBound) {
            container.dataset.igContextBound = '1';
            container.addEventListener('contextmenu', (e) => {
                if (e.target.closest('.ig-clean-bar') || e.target.closest('.ig-clean-modal-backdrop')) return;
                const activeVid = [...container.querySelectorAll('video')].find(v => {
                    const r = v.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
                });
                if (activeVid) toggleVideoControls(activeVid, e);
            });
        }
    }

    function autoClickViewStoryConfirm() {
        if (!location.pathname.startsWith('/stories/')) return;
        const buttons = document.querySelectorAll('section div[role="button"], section button');
        for (const btn of buttons) {
            if (btn.dataset.igAutoClicked) continue;
            const txt = (btn.textContent || '').trim().toLowerCase();
            if (txt === 'view story') {
                btn.dataset.igAutoClicked = '1';
                btn.click();
                break;
            }
        }
    }

    // -------------------------------------------------------------------------
    // 8. UI Injection (No Duplicate Bars + Mixed Carousel Safe)
    // -------------------------------------------------------------------------
    const SVG_DL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>';
    const SVG_TAB = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
    const SVG_TH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>';
    const SVG_EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const SVG_ALL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13v8l-4-4"/><path d="m12 21 4-4"/><path d="M4.4 15.3A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.4 8.3"/></svg>';
    const SVG_AT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></svg>';

    function makeBtn(svg, title, cls, onClick) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ig-clean-btn${cls ? ` ${cls}` : ''}`;
        btn.title = title;
        btn.innerHTML = svg;
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            onClick();
        });
        return btn;
    }

    function injectButtons(container, isStory = false) {
        if (!container) return;
        container.querySelectorAll('video').forEach(v => enhanceVideo(v, container));

        let bar = container.querySelector(':scope > .ig-clean-bar');
        if (!bar) {
            const rect = container.getBoundingClientRect();
            if (rect.width < 180 || rect.height < 180) return;

            container.dataset.igCleanAttached = '1';
            if (getComputedStyle(container).position === 'static') {
                container.style.position = 'relative';
            }

            bar = document.createElement('div');
            bar.className = `ig-clean-bar${isStory ? ' ig-clean-story' : ''}`;
            bar.appendChild(makeBtn(SVG_DL, 'Download Highest Quality', 'ig-clean-dl-btn', () => handleAction(container, 'media')));
            bar.appendChild(makeBtn(SVG_TAB, 'Open Highest Quality in New Tab', 'ig-clean-tab-btn', () => handleAction(container, 'newtab')));

            if (isStory) {
                bar.appendChild(makeBtn(SVG_AT, 'Tagged Profiles in Story', 'ig-clean-at-btn', () => handleAction(container, 'tagged')));
            }

            container.appendChild(bar);
        }

        if (!bar.querySelector('.ig-clean-all-btn')) {
            bar.appendChild(makeBtn(SVG_ALL, isStory ? 'Open Story / Highlight Picker' : 'Open Visual Media & Thumbnail Picker', 'ig-clean-all-btn', () => handleAction(container, 'all')));
        }

        if (container.querySelector('video')) {
            if (!bar.querySelector('.ig-clean-th-btn')) {
                bar.appendChild(makeBtn(SVG_TH, 'Download Thumbnail', 'ig-clean-th-btn', () => handleAction(container, 'thumb')));
            }
            if (!bar.querySelector('.ig-clean-eye-btn')) {
                bar.appendChild(makeBtn(SVG_EYE, 'Preview Thumbnail in New Tab', 'ig-clean-eye-btn', () => handleAction(container, 'thumb_newtab')));
            }
        } else {
            bar.querySelectorAll('.ig-clean-th-btn, .ig-clean-eye-btn').forEach(b => b.remove());
        }
    }

    function injectProfileAvatarButton() {
        if (!/^\/[A-Za-z0-9._]+\/?(reels|tagged|saved)?\/?$/.test(location.pathname)) return;
        const avatarImg = document.querySelector('header img[alt]');
        if (!avatarImg) return;
        const box = avatarImg.closest('span, div[role="button"], a')?.parentElement || avatarImg.parentElement;
        if (!box || box.dataset.igAvatarAttached) return;

        box.dataset.igAvatarAttached = '1';
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';

        const bar = document.createElement('div');
        bar.className = 'ig-clean-bar ig-clean-avatar';
        bar.appendChild(makeBtn(SVG_DL, 'Download HD Profile Picture', '', () => handleAvatarAction(avatarImg, false)));
        bar.appendChild(makeBtn(SVG_TAB, 'Open HD Profile Picture in New Tab', '', () => handleAvatarAction(avatarImg, true)));
        box.appendChild(bar);
    }

    function scanAndAttach() {
        scanEmbeddedScripts();
        autoClickViewStoryConfirm();
        injectProfileAvatarButton();

        document.querySelectorAll('article').forEach(art => {
            if (art.querySelector('video, img')) injectButtons(art);
        });

        document.querySelectorAll('section > main hr').forEach(hr => {
            const root = hr.parentElement?.parentElement?.parentElement?.parentElement;
            if (root && !root.querySelector('article') && !root.querySelector('.ig-clean-bar')) {
                injectButtons(root);
            }
        });

        if (location.pathname.startsWith('/reels/')) {
            document.querySelectorAll('section video').forEach(v => {
                let box = v.parentElement;
                while (box && box !== document.body) {
                    const r = box.getBoundingClientRect();
                    if (r.width >= 200 && r.height >= 320 && box.querySelector('a[href*="/reel"], button, svg')) {
                        break;
                    }
                    box = box.parentElement;
                }
                if (box && box !== document.body && !box.querySelector('video ~ video')) {
                    injectButtons(box);
                } else if (v.parentElement) {
                    injectButtons(v.parentElement);
                }
            });
        }

        if (location.pathname.startsWith('/stories/')) {
            document.querySelectorAll('section video, section img').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width < 220 || r.height < 300) return;
                const box = el.closest('div[style][class]') || el.parentElement;
                if (box) injectButtons(box, true);
            });
        }
    }

    function initUI() {
        GM_addStyle(`
            .ig-clean-bar {
                position: absolute;
                top: 46px;
                right: 12px;
                z-index: 9999;
                display: flex;
                gap: 6px;
                pointer-events: auto;
            }
            .ig-clean-bar.ig-clean-story {
                top: 64px;
                right: 12px;
            }
            .ig-clean-bar.ig-clean-avatar {
                top: auto;
                bottom: 4px;
                right: 4px;
            }
            .ig-clean-btn {
                width: 32px;
                height: 32px;
                padding: 0;
                border: none;
                background: transparent;
                color: #fff;
                opacity: 0.8;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.85));
                transition: transform 0.15s ease, opacity 0.15s ease;
            }
            .ig-clean-btn:hover {
                opacity: 1;
                transform: scale(1.1);
            }
            .ig-clean-modal-backdrop {
                position: fixed;
                inset: 0;
                z-index: 999999;
                background: rgba(0, 0, 0, 0.78);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .ig-clean-modal {
                width: 100%;
                max-width: 680px;
                max-height: 85vh;
                background: #18191c;
                color: #f5f5f5;
                border: 1px solid #2e3036;
                border-radius: 12px;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                font-family: system-ui, -apple-system, sans-serif;
            }
            .ig-clean-modal.ig-clean-modal-sm {
                max-width: 360px;
            }
            .ig-clean-modal-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 12px 16px;
                border-bottom: 1px solid #2e3036;
                font-weight: 600;
                font-size: 14px;
            }
            .ig-clean-modal-close {
                background: none;
                border: none;
                color: #aaa;
                font-size: 18px;
                cursor: pointer;
            }
            .ig-clean-modal-close:hover { color: #fff; }
            .ig-clean-modal-actions {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px 16px;
                border-bottom: 1px solid #2e3036;
                font-size: 13px;
            }
            .ig-clean-select-all {
                margin-right: auto;
                cursor: pointer;
                user-select: none;
            }
            .ig-clean-modal-btn {
                padding: 6px 12px;
                border-radius: 6px;
                border: 1px solid #3c3f47;
                background: #26282e;
                color: #fff;
                font-size: 12px;
                cursor: pointer;
            }
            .ig-clean-modal-btn.primary {
                background: #0095f6;
                border-color: #0095f6;
            }
            .ig-clean-modal-grid {
                padding: 14px;
                overflow-y: auto;
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(135px, 1fr));
                gap: 12px;
            }
            .ig-clean-card {
                position: relative;
                background: #22242a;
                border-radius: 8px;
                overflow: hidden;
                border: 1px solid #32353d;
            }
            .ig-clean-card-cb {
                position: absolute;
                top: 6px;
                left: 6px;
                z-index: 2;
                width: 16px;
                height: 16px;
                cursor: pointer;
            }
            .ig-clean-card-thumb {
                position: relative;
                aspect-ratio: 1 / 1;
                cursor: pointer;
                background: #111;
            }
            .ig-clean-card-thumb img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }
            .ig-clean-card-badge {
                position: absolute;
                bottom: 6px;
                right: 6px;
                background: rgba(0, 0, 0, 0.75);
                color: #fff;
                font-size: 10px;
                padding: 2px 5px;
                border-radius: 4px;
            }
            .ig-clean-card-footer {
                display: flex;
                border-top: 1px solid #32353d;
            }
            .ig-clean-card-footer button {
                flex: 1;
                padding: 6px 4px;
                border: none;
                background: transparent;
                color: #ddd;
                font-size: 11px;
                cursor: pointer;
            }
            .ig-clean-card-footer button:hover {
                background: #2f323b;
                color: #fff;
            }
            .ig-clean-tag-list {
                padding: 12px 16px;
                max-height: 60vh;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .ig-clean-tag-item {
                color: #4db5ff;
                text-decoration: none;
                font-size: 14px;
                padding: 6px 8px;
                border-radius: 6px;
                background: #22242a;
            }
            .ig-clean-tag-item:hover {
                background: #2d3038;
            }
            .ig-clean-empty {
                color: #999;
                font-size: 13px;
                padding: 8px 0;
            }
        `);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModals();
        });

        scanAndAttach();
        let timer = null;
        const obs = new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(scanAndAttach, 200);
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUI, { once: true });
    } else {
        initUI();
    }
})();
