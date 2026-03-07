// ==UserScript==
// @name         Imaginted - Vinted Image Grabber
// @name:en      Imaginted - Vinted Image Grabber
// @name:es      Imaginted - Descargador de Imágenes de Vinted
// @name:fr      Imaginted - Téléchargeur d'Images Vinted
// @name:it      Imaginted - Downloader di Immagini Vinted
// @name:de      Imaginted - Vinted Bilder-Downloader
// @name:nl      Imaginted - Vinted Afbeeldingen Downloader
// @name:pl      Imaginted - Pobieracz Obrazów Vinted
// @name:pt      Imaginted - Downloader de Imagens do Vinted
// @name:ru      Imaginted - Загрузчик изображений Vinted
// @name:sv      Imaginted - Vinted Bildhämtare
// @name:zh-CN   Imaginted - Vinted 图片下载器
// @name:ja      Imaginted - Vinted 画像ダウンローダー
// @name:ko      Imaginted - Vinted 이미지 다운로더
// @description  Download Vinted images (ZIP or individual). Configurable naming and format with optional 'info.txt' metadata.
// @description:en Download Vinted images (ZIP or individual). Configurable naming and format with optional 'info.txt' metadata.
// @description:es Descarga imágenes de Vinted (ZIP o individual). Nombres y formato configurables con metadatos opcionales en 'info.txt'.
// @description:fr Téléchargez les images Vinted (ZIP ou individuel). Nommage et format configurables avec métadonnées 'info.txt' en option.
// @description:it Scarica le immagini di Vinted (ZIP o singole). Nome e formato configurabili con metadati opzionali in 'info.txt'.
// @description:de Vinted-Bilder herunterladen (ZIP oder einzeln). Konfigurierbare Benennung und Format mit optionalen 'info.txt'-Metadaten.
// @description:nl Download Vinted-afbeeldingen (ZIP of individueel). Configureerbare naamgeving en formaat met optionele 'info.txt'-metadata.
// @description:pl Pobierz obrazy Vinted (ZIP lub pojedyncze). Konfigurowalne nazewnictwo i format z opcjonalnymi metadanymi 'info.txt'.
// @description:pt Baixe imagens do Vinted (ZIP ou individual). Nomeação e formato configuráveis com metadados opcionais 'info.txt'.
// @description:ru Загрузка изображений Vinted (ZIP или по отдельности). Настраиваемые имена и формат с опциональными метаданными 'info.txt'.
// @description:sv Ladda ner Vinted-bilder (ZIP eller individuellt). Konfigurerbar namngivning och format med valfri 'info.txt'-metadata.
// @description:zh-CN 下载Vinted图片（ZIP或单个）。可配置命名和格式，附带可选的“info.txt”元数据。
// @description:ja Vintedの画像をダウンロード（ZIPまたは個別）。名前付けとフォーマットを設定可能、オプションで'info.txt'メタデータ付き。
// @description:ko Vinted 이미지 다운로드(ZIP 또는 개별). 구성 가능한 이름 및 형식, 선택적 'info.txt' 메타데이터 포함.
// @namespace    http://tampermonkey.net/
// @version      1.0
// @license      MIT
// @author       0ctop3dus
// @match        https://www.vinted.es/*
// @match        https://www.vinted.fr/*
// @match        https://www.vinted.be/*
// @match        https://www.vinted.it/*
// @match        https://www.vinted.nl/*
// @match        https://www.vinted.pt/*
// @match        https://www.vinted.co.uk/*
// @match        https://www.vinted.de/*
// @match        https://www.vinted.pl/*
// @match        https://www.vinted.com/*
// @grant        GM_xmlhttpRequest
// @connect      images1.vinted.net
// @connect      images2.vinted.net
// @connect      images3.vinted.net
// @connect      vinted.net
// @require      https://unpkg.com/@zip.js/zip.js@2.7.44/dist/zip.min.js
// ==/UserScript==

/* global zip */

// Main userscript wrapper to avoid leaking globals
(function () {
    'use strict';

    // ====== CONFIGURATION ======
    // Script configuration options (tweak as needed)

    // If true include seller avatar in images (often last image).
    const INCLUDE_AVATAR = false;

    // If true include a text file with item metadata inside ZIP or as separate download.
    const CREATE_INFO_TXT = true;

    // If true pack images+info into a single ZIP; otherwise download files individually.
    const USE_ZIP = true;

    // Desired local image format; conversion attempted if server returns different type.
    const IMAGE_SAVE_FORMAT = 'jpg';

    // Base filename template; placeholders: {seller}, {itemId}, {title}.
    const NAMING_FORMAT = 'Vinted_{seller}_{itemId}';

    // How long the "Done!" state remains on the button (ms).
    const DONE_TIMEOUT = 5000;

    // ===========================

    // UI icons used in the floating button (SVG/data URIs).
    const VDL_ICON_IMG = `<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MjkiIGhlaWdodD0iNTQ2Ij48ZyBzdHJva2UtbGluZWNhcD0iYnV0dCIgc3Ryb2tlPSIjMDAwIiBzdHJva2Utd2lkdGg9IjEyIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBzdHlsZT0ib3BhY2l0eToxIiBmaWxsPSIjNjNiM2JlIiBkPSJNMjAwIDMySDMyOFYxMjBIMzQ4TDI2NCAzMDAgMTgwIDEyMEgyMDAgMjAwWiIgc3Ryb2tlLWxpbmVjYXA9InNxdWFyZSIvPjwvZz48ZyBzdHJva2UtbGluZWNhcD0ic3F1YXJlIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMTIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIHN0eWxlPSJvcGFjaXR5OjEiIGZpbGw9IiM2M2IzYmUiIGQ9Ik00MCAxMjBIMTQwTDI2NCAzODYgMzg4IDEyMEg0ODZMMjk4IDUxNkgyMzBaIi8+PC9nPjwvc3ZnPg==" width="28" height="28" style="display:block !important;">`;
    const VDL_SPINNER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" style="display:block;animation:vdl-spin 0.8s linear infinite;flex-shrink:0;"><circle cx="12" cy="12" r="9" fill="none" stroke="white" stroke-width="3" stroke-dasharray="30 60" stroke-linecap="round"/></svg>`;
    const VDL_TICK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" style="display:block;flex-shrink:0;"><circle cx="12" cy="12" r="10" fill="none" stroke="white" stroke-width="2.5"/><path d="M7 12l3 3 7-7" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    // Inject UI styles for the floating button (transparent only in initial state)
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes vdl-spin{100%{transform:rotate(360deg)}}
        .vdl-btn{background-color:rgba(136,201,209,0.6)!important;color:white!important;padding:0!important;border-radius:6px!important;cursor:pointer!important;z-index:10!important;display:flex!important;align-items:center!important;justify-content:center!important;width:36px!important;height:36px!important;min-width:36px!important;max-width:36px!important;box-sizing:border-box!important;transition:background-color 0.18s ease,border-color 0.18s ease,box-shadow 0.18s ease,transform 0.12s ease;border:2px solid rgba(99,179,190,0.6)!important;-webkit-appearance:none!important;outline:none!important;will-change:background-color,border-color,box-shadow}
        .vdl-btn:hover{background-color:rgba(136,201,209,1)!important;border-color:rgba(99,179,190,1)!important;box-shadow:0 6px 14px rgba(99,179,190,0.12)!important;transform:translateY(-1px)}
        .vdl-btn-progress{background-color:rgba(136,201,209,1)!important;border-color:rgba(99,179,190,1)!important;box-shadow:0 6px 14px rgba(99,179,190,0.12)!important;padding:0 12px!important;gap:8px!important;width:auto!important;min-width:110px!important;max-width:none!important}
        .vdl-btn:disabled{background-color:rgba(136,201,209,1)!important;cursor:not-allowed!important;border-color:rgba(99,179,190,1)!important;box-shadow:none!important}
        .vdl-btn-float{position:absolute!important;top:10px!important;left:10px!important}
        .item-photos{position:relative!important}
    `;
    document.head.appendChild(style);

    // Return a filesystem-safe filename component
    function safeName(s) {
        return (s || '').toString().trim().replace(/\s+/g, ' ').replace(/[^a-zA-Z0-9 _\-\u00C0-\u017F]/g, '').replace(/\s/g, '_').slice(0, 120) || 'unknown';
    }

    // Format base filename from template and item metadata
    function formatName(template, sellerObj, itemId, title) {
        return template
            .replace(/\{seller\}/gi, safeName(sellerObj.name || 'seller'))
            .replace(/\{itemId\}/gi, safeName(itemId || 'item'))
            .replace(/\{title\}/gi, safeName(title || 'title'));
    }

    // Extract seller name and numeric ID from page DOM
    function extractSellerInfo() {
        const profileNameEl = document.querySelector('[data-testid="profile-username"]');
        const name = profileNameEl ? profileNameEl.textContent.trim() : 'Unknown';
        let id = 'Unknown';
        if (profileNameEl) {
            let el = profileNameEl;
            while (el && el !== document.body) {
                if (el.tagName === 'A' && el.href && (/\/member(s)?\//.test(el.href))) {
                    try {
                        const url = new URL(el.href, location.origin);
                        const match = url.pathname.match(/\/member(?:s)?\/(\d+)/);
                        if (match && match[1]) {
                            const candidate = match[1];
                            if (/^\d{4,12}$/.test(candidate)) {
                                id = candidate;
                                break;
                            }
                        }
                    } catch { }
                }
                el = el.parentElement;
            }
        }
        return { name, id };
    }

    // Get item ID from the current URL
    function extractItemIdFromUrl() {
        const m = window.location.pathname.match(/\/items\/(\d+)/);
        return m ? m[1] : 'item';
    }

    // Extract seller location string from DOM
    function extractLocation() {
        const locEl = document.querySelector('[data-testid="seller-location"]') || document.querySelector('.seller-location');
        return locEl ? (locEl.innerText || locEl.textContent || '').trim() : 'Unknown';
    }

    // Build the info text content with item metadata
    function extractItemDetails(sellerObj, itemId) {
        const titleEl = document.querySelector('.details-list--main-info h1') ||
                        document.querySelector('[data-testid="item-title"]') ||
                        document.querySelector('h1');
        const title = (titleEl?.innerText || '').trim() || 'No title';
        const priceEl = document.querySelector('[data-testid="total-combined-price"]') ||
                        document.querySelector('[data-testid="item-price"]') ||
                        document.querySelector('.item-price');
        const price = (priceEl?.innerText || '').trim() || 'N/A';
        const locationText = extractLocation();
        const url = window.location.href;
        const descSelectors = [
            '[itemprop="description"]',
            '.u-text-wrap',
            '[data-testid="item-description"]',
            '.web_ui__Text__format'
        ];
        let description = '';
        for (const sel of descSelectors) {
            const el = document.querySelector(sel);
            if (el) {
                const clone = el.cloneNode(true);
                const buttons = clone.querySelectorAll('button');
                buttons.forEach(btn => btn.remove());

                const txt = clone.innerText?.trim();
                if (txt && txt.length >= 5) {
                    description = txt.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
                    break;
                }
            }
        }
        if (!description) description = 'No description';
        const sellerUrl = sellerObj && sellerObj.id && sellerObj.id !== 'Unknown' ? `${window.location.origin}/member/${sellerObj.id}` : 'Unknown';
        return [
            `Title: ${title}`,
            `Price: ${price}`,
            `Location: ${locationText}`,
            `URL Seller: ${sellerUrl}`,
            `URL: ${url}`,
            ``,
            `Description:`,
            `${description}`,
            ``,
            `User Name: ${sellerObj.name}`,
            `User ID: ${sellerObj.id}`,
            `Item ID: ${itemId}`
        ].join('\n');
    }

    // Extract image URLs from page scripts or DOM (avoid duplicates)
    function extractItemPhotos() {
        const seen = new Set();
        const urls = [];
        const allScripts = [...document.querySelectorAll('script')];
        const imageRegex = /https:\/\/images\d*\.vinted\.net\/t\/[^\s"\\,]+\/f[^\/]+\/[^\s"\\,]+/g;
        allScripts.forEach(s => {
            const text = s.textContent;
            if (!text || !text.includes('vinted.net')) return;
            let match;
            while ((match = imageRegex.exec(text)) !== null) {
                let url = match[0].replace(/\\/g, '');
                if (!seen.has(url)) { seen.add(url); urls.push(url); }
            }
        });
        // Fallback: scan visible DOM img elements if no script-based URLs found
        if (urls.length === 0) {
            const domImgs = [...document.querySelectorAll('.item-photos img')]
                .map(img => img.src).filter(Boolean);
            domImgs.forEach(rawUrl => {
                if (!rawUrl || !rawUrl.includes('vinted.net')) return;
                const url = rawUrl.replace(/\\/g, '');
                if (!seen.has(url)) { seen.add(url); urls.push(url); }
            });
        }
        // Optionally drop avatar image (historical behavior)
        if (!INCLUDE_AVATAR && urls.length > 1) urls.pop();
        return urls;
    }

    // Convert image blob to desired format using canvas (if needed)
    function blobToDesiredFormat(blob, format = 'jpg', quality = 0.92) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || img.width;
                    canvas.height = img.naturalHeight || img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const mime = (format === 'jpg') ? 'image/jpeg' : (format === 'png' ? 'image/png' : 'image/webp');
                    canvas.toBlob((b) => { URL.revokeObjectURL(url); if (b) resolve(b); else reject(); }, mime, (mime === 'image/png') ? undefined : quality);
                } catch (e) {
                    URL.revokeObjectURL(url);
                    reject(e);
                }
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image load error')); };
            img.src = url;
        });
    }

    // Fetch blob with retry/backoff using GM_xmlhttpRequest
    async function fetchBlobWithRetries(url, retries = 2, timeout = 60000) {
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                const blob = await new Promise((resolve, reject) => {
                    GM_xmlhttpRequest({
                        method: 'GET', url, responseType: 'blob', timeout,
                        onload: r => r.status === 200 ? resolve(r.response) : reject(new Error('Status ' + r.status)),
                        onerror: () => reject(new Error('Network error')),
                    });
                });
                return blob;
            } catch (err) {
                if (attempt === retries) throw err;
                await new Promise(res => setTimeout(res, 400 * (attempt + 1)));
            }
        }
    }

    // Download/process all image URLs and either create ZIP or trigger individual downloads
    async function processAndSave(urls, sellerObj, itemId, btn) {
        const titleEl = document.querySelector('.details-list--main-info h1') ||
                        document.querySelector('[data-testid="item-title"]') ||
                        document.querySelector('h1');
        const title = (titleEl?.innerText || '').trim() || '';
        const baseName = formatName(NAMING_FORMAT, sellerObj, itemId, title);

        let downloaded = 0;

        if (USE_ZIP) {
            // Create ZIP and add files (info + images)
            const zipWriter = new zip.ZipWriter(new zip.BlobWriter('application/zip'));
            if (CREATE_INFO_TXT) {
                const details = extractItemDetails(sellerObj, itemId);
                await zipWriter.add(`${baseName}.txt`, new zip.TextReader(details));
            }
            for (let i = 0; i < urls.length; i++) {
                if (btn) {
                    btn.classList.add('vdl-btn-progress');
                    btn.innerHTML = `${VDL_SPINNER_SVG}<span>${i + 1}/${urls.length}</span>`;
                }
                try {
                    const blob = await fetchBlobWithRetries(urls[i], 2, 60000);
                    let finalBlob = blob;
                    try {
                        const t = (blob.type || '').toLowerCase();
                        const desiredIndicator = (IMAGE_SAVE_FORMAT === 'jpg') ? 'jpeg' : IMAGE_SAVE_FORMAT;
                        if (!t.includes(desiredIndicator)) {
                            finalBlob = await blobToDesiredFormat(blob, IMAGE_SAVE_FORMAT, 0.92);
                        }
                    } catch (e) {
                        finalBlob = blob;
                    }
                    const index = String(downloaded + 1).padStart(2, '0');
                    const ext = (IMAGE_SAVE_FORMAT === 'jpg') ? 'jpg' : IMAGE_SAVE_FORMAT;
                    const filename = `${baseName}_${index}.${ext}`;
                    await zipWriter.add(filename, new zip.BlobReader(finalBlob));
                    downloaded++;
                } catch (err) {
                    console.warn(`Error photo ${i + 1}`, err);
                }
            }
            if (downloaded === 0) return false;
            btn.innerHTML = `${VDL_SPINNER_SVG}<span>ZIP...</span>`;
            const finalBlob = await zipWriter.close();
            const link = document.createElement('a');
            link.href = URL.createObjectURL(finalBlob);
            link.download = `${baseName}.zip`;
            link.click();
            return downloaded;
        } else {
            // Individual downloads: optionally save info.txt first
            if (CREATE_INFO_TXT) {
                const details = extractItemDetails(sellerObj, itemId);
                const infoBlob = new Blob([details], { type: 'text/plain;charset=utf-8' });
                const infoLink = document.createElement('a');
                infoLink.href = URL.createObjectURL(infoBlob);
                infoLink.download = `${baseName}.txt`;
                document.body.appendChild(infoLink);
                infoLink.click();
                setTimeout(() => { URL.revokeObjectURL(infoLink.href); infoLink.remove(); }, 5000);
            }

            for (let i = 0; i < urls.length; i++) {
                if (btn) {
                    btn.classList.add('vdl-btn-progress');
                    btn.innerHTML = `${VDL_SPINNER_SVG}<span>${i + 1}/${urls.length}</span>`;
                }
                try {
                    const blob = await fetchBlobWithRetries(urls[i], 2, 60000);
                    let finalBlob = blob;
                    try {
                        const t = (blob.type || '').toLowerCase();
                        const desiredIndicator = (IMAGE_SAVE_FORMAT === 'jpg') ? 'jpeg' : IMAGE_SAVE_FORMAT;
                        if (!t.includes(desiredIndicator)) {
                            finalBlob = await blobToDesiredFormat(blob, IMAGE_SAVE_FORMAT, 0.92);
                        }
                    } catch (e) {
                        finalBlob = blob;
                    }
                    const index = String(downloaded + 1).padStart(2, '0');
                    const ext = (IMAGE_SAVE_FORMAT === 'jpg') ? 'jpg' : IMAGE_SAVE_FORMAT;
                    const filename = `${baseName}_${index}.${ext}`;
                    const urlObj = URL.createObjectURL(finalBlob);
                    const a = document.createElement('a');
                    a.href = urlObj;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => { URL.revokeObjectURL(urlObj); a.remove(); }, 5000);
                    downloaded++;
                } catch (err) {
                    console.warn(`Error photo ${i + 1}`, err);
                }
            }
            return downloaded;
        }
    }

    // Initialize and add the floating download button on item pages
    function initItemPage() {
        if (document.getElementById('vdl-item-btn')) return;
        const container = document.querySelector('.item-photos');
        if (!container) return;

        const btn = document.createElement('button');
        btn.id = 'vdl-item-btn';
        btn.className = 'vdl-btn vdl-btn-float';
        btn.style.setProperty('border', '2px solid #63b3be', 'important');
        btn.innerHTML = VDL_ICON_IMG;

        // Button click handler: extract images and start download flow
        btn.onclick = async () => {
            btn.disabled = true;
            const urls = extractItemPhotos();
            if (!urls || urls.length === 0) {
                alert('No images found');
                btn.disabled = false;
                btn.innerHTML = VDL_ICON_IMG;
                return;
            }
            const sellerObj = extractSellerInfo();
            const itemId = extractItemIdFromUrl();
            const count = await processAndSave(urls, sellerObj, itemId, btn);
            if (count) {
                btn.classList.add('vdl-btn-progress');
                btn.innerHTML = `${VDL_TICK_SVG}<span>Done! (${count})</span>`;
            } else {
                btn.innerHTML = VDL_ICON_IMG;
            }
            setTimeout(() => {
                btn.innerHTML = VDL_ICON_IMG;
                btn.classList.remove('vdl-btn-progress');
                btn.disabled = false;
            }, DONE_TIMEOUT);
        };
        container.appendChild(btn);
    }

    // Route logic to determine when to init item UI
    function route() {
        if (/\/items\/\d+/.test(window.location.pathname)) initItemPage();
    }

    // Observe DOM mutations to handle SPA navigation and dynamic content
    const observer = new MutationObserver(() => route());
    observer.observe(document.body, { childList: true, subtree: true });
    route();
})();
