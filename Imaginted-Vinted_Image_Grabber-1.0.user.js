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
// @name:ro      Imaginted - Descărcător de imagini Vinted
// @description  Download Vinted images (ZIP or individual). Configurable naming and format with optional 'info.txt' metadata.
// @description:en Download Vinted images (ZIP or individual). Configurable naming and format with optional 'info.txt' metadata.
// @description:es Descarga imágenes de Vinted (ZIP o individual). Nombres y formato configurables con metadatos opcionales en 'info.txt'.
// @description:fr Téléchargez les images Vinted (ZIP ou individuel). Nommage et format configurables avec métadonnées 'info.txt' en option.
// @description:it Scarica le immagini di Vinted (ZIP ou singole). Nome e formato configurabili con metadati opzionali in 'info.txt'.
// @description:de Vinted-Bilder herunterladen (ZIP oder einzeln). Konfigurierbare Benennung und Format mit optionalen 'info.txt'-Metadaten.
// @description:nl Download Vinted-afbeeldingen (ZIP of individueel). Configureerbare naamgeving en formaat met optionele 'info.txt'-metadata.
// @description:pl Pobierz obrazy Vinted (ZIP lub pojedyncze). Konfigurowalne nazewnictwo i format z opcjonalnymi metadanymi 'info.txt'.
// @description:pt Baixe imagens do Vinted (ZIP ou individual). Nomeação e formato configuráveis com metadados opcionais 'info.txt'.
// @description:ru Загрузка изображений Vinted (ZIP или по отдельности). Настраиваемые имена и формат с опциональными метаданными 'info.txt'.
// @description:sv Ladda ner Vinted-bilder (ZIP eller individuellt). Konfigurerbar namngivning och format med valfri 'info.txt'-metadata.
// @description:zh-CN 下载Vinted图片（ZIP或单个）。可配置命名和格式，附带可选的“info.txt”元数据。
// @description:ja Vintedの画像をダウンロード（ZIPまたは個別）。名前付けとフォーマットを設定可能、オプションで'info.txt'メタデータ付き。
// @description:ko Vinted 이미지 다운로드(ZIP 또는 개별). 구성 가능한 이름 및 형식, 선택적 'info.txt' 메타데이터 포함.
// @description:ro Descărcați imaginile Vinted (ZIP sau individual). Denumire și format configurabile cu metadate opționale 'info.txt'.
// @namespace    http://tampermonkey.net/
// @version      1.2
// @license      MIT
// @author       0ctop3dus
// @match        https://*.vinted.ro/*
// @match        https://*.vinted.fr/*
// @match        https://*.vinted.es/*
// @match        https://*.vinted.de/*
// @match        https://*.vinted.it/*
// @match        https://*.vinted.nl/*
// @match        https://*.vinted.be/*
// @match        https://*.vinted.pt/*
// @match        https://*.vinted.pl/*
// @match        https://*.vinted.co.uk/*
// @match        https://*.vinted.com/*
// @match        https://*.vinted.at/*
// @match        https://*.vinted.cz/*
// @match        https://*.vinted.sk/*
// @match        https://*.vinted.lt/*
// @match        https://*.vinted.se/*
// @match        https://*.vinted.dk/*
// @match        https://*.vinted.fi/*
// @match        https://*.vinted.hu/*
// @match        https://*.vinted.gr/*
// @match        https://*.vinted.hr/*
// @match        https://*.vinted.ie/*
// @match        https://*.vinted.lu/*
// @grant        GM_xmlhttpRequest
// @connect      images1.vinted.net
// @connect      *.vinted.net
// @connect      vinted.net
// @require      https://unpkg.com/@zip.js/zip.js@2.7.44/dist/zip.min.js
// ==/UserScript==

/* global zip, GM_xmlhttpRequest */

(function (globalScope) {
  'use strict';

  // ====== CONFIGURATION ======
  // If true include seller avatar in images.
  const INCLUDE_AVATAR = false;

  // If true include a text file with item metadata inside ZIP or as separate download.
  const CREATE_INFO_TXT = true;

  // If true pack images+info into a single ZIP; otherwise download files individually.
  const USE_ZIP = true;

  // Desired local image format ('jpg', 'png', 'webp'); conversion attempted if server returns different type.
  const IMAGE_SAVE_FORMAT = 'jpg';

  // Base filename template; placeholders: {seller}, {itemId}, {title}.
  const NAMING_FORMAT = 'Vinted_{seller}_{itemId}';

  // How long the "Done!" / error state remains on the button (ms).
  const DONE_TIMEOUT = 5000;
  // ===========================

  const LOG_PREFIX = '[Imaginted]';

  // UI icons used in the floating button (SVG/data URIs).
  const VDL_ICON_IMG = `<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MjkiIGhlaWdodD0iNTQ2Ij48ZyBzdHJva2UtbGluZWNhcD0iYnV0dCIgc3Ryb2tlPSIjMDAwIiBzdHJva2Utd2lkdGg9IjEyIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBzdHlsZT0ib3BhY2l0eToxIiBmaWxsPSIjNjNiM2JlIiBkPSJNMjAwIDMySDMyOFYxMjBIMzQ4TDI2NCAzMDAgMTgwIDEyMEgyMDAgMjAwWiIgc3Ryb2tlLWxpbmVjYXA9InNxdWFyZSIvPjwvZz48ZyBzdHJva2UtbGluZWNhcD0ic3F1YXJlIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMTIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIHN0eWxlPSJvcGFjaXR5OjEiIGZpbGw9IiM2M2IzYmUiIGQ9Ik00MCAxMjBIMTQwTDI2NCAzODYgMzg4IDEyMEg0ODZMMjk4IDUxNkgyMzBaIi8+PC9nPjwvc3ZnPg==" width="28" height="28" style="display:block !important;">`;
  const VDL_SPINNER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" style="display:block;animation:vdl-spin 0.8s linear infinite;flex-shrink:0;"><circle cx="12" cy="12" r="9" fill="none" stroke="white" stroke-width="3" stroke-dasharray="30 60" stroke-linecap="round"/></svg>`;
  const VDL_TICK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" style="display:block;flex-shrink:0;"><circle cx="12" cy="12" r="10" fill="none" stroke="white" stroke-width="2.5"/><path d="M7 12l3 3 7-7" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // ====== URL, TOKEN & RESOLUTION HELPERS ======

  /**
   * Unescape JSON unicode / HTML entity escapes in an extracted URL without altering
   * signed CDN paths or stripping `?s=` query parameters.
   */
  function decodeEscapedUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    return rawUrl
      .trim()
      .replace(/\\u0026/gi, '&')
      .replace(/\\u003d/gi, '=')
      .replace(/\\u002f/gi, '/')
      .replace(/\\u003a/gi, ':')
      .replace(/\\\//g, '/')
      .replace(/&amp;/gi, '&');
  }

  /**
   * Check whether a URL points to a Vinted CDN image path (`/t/...` or `/tc/...`).
   */
  function isVintedCdnImageUrl(url) {
    return typeof url === 'string' && /^https:\/\/images\d*\.vinted\.net\/(?:t|tc)\//i.test(url);
  }

  /**
   * Extract the unique image token after `/t/` or `/tc/`.
   */
  function extractImageToken(url) {
    if (!url || typeof url !== 'string') return null;
    const m = url.match(/\/(?:t|tc)\/([^/?#]+)/i);
    return m ? m[1] : null;
  }

  /**
   * Score an image URL's resolution without mutating the URL.
   * Higher score = higher resolution; full-size unsigned-variant paths rank highest.
   */
  function getResolutionScore(url, hint = '') {
    if (!isVintedCdnImageUrl(url)) return 0;
    if (hint === 'full_size') return 10000;

    let pathname = '';
    try {
      pathname = new URL(url).pathname;
    } catch {
      pathname = url.split('?')[0];
    }

    const afterPrefix = pathname.replace(/^\/(?:t|tc)\//i, '');
    const segments = afterPrefix.split('/').filter(Boolean);
    if (segments.length === 2) {
      // Original full-size CDN layout: /t/<token>/<filename> with no size segment
      return 9000;
    }

    const fMatch = pathname.match(/\/f(\d+)(?:\/|$)/i);
    if (fMatch) {
      return 1000 + parseInt(fMatch[1], 10);
    }

    const dimMatch = pathname.match(/\/(\d+)x(\d+)(?:\/|$)/i);
    if (dimMatch) {
      const areaScore = Math.round((parseInt(dimMatch[1], 10) * parseInt(dimMatch[2], 10)) / 1000);
      return Math.min(999, Math.max(10, areaScore));
    }

    if (hint === 'high_resolution') return 2000;
    return 100;
  }

  /**
   * Select the highest-resolution signed URL verbatim from a Vinted photo object.
   */
  function selectBestPhotoUrl(photoObj) {
    if (!photoObj || typeof photoObj !== 'object') return null;
    const candidates = [];

    const addCandidate = (raw, hint, thumbWidth, thumbHeight) => {
      const url = decodeEscapedUrl(raw);
      if (!isVintedCdnImageUrl(url)) return;
      let score = getResolutionScore(url, hint);
      if (thumbWidth && thumbHeight && score < 1000) {
        score = Math.max(score, Math.min(999, Math.round((thumbWidth * thumbHeight) / 1000)));
      }
      candidates.push({ url, score, isFullSize: score >= 9000 });
    };

    addCandidate(photoObj.full_size_url, 'full_size');
    addCandidate(photoObj.high_resolution?.url, 'high_resolution');
    addCandidate(photoObj.url, '');
    if (Array.isArray(photoObj.thumbnails)) {
      for (const thumb of photoObj.thumbnails) {
        if (thumb && thumb.url) {
          addCandidate(thumb.url, '', thumb.width, thumb.height);
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }

  /**
   * Deduplicate photo candidates by CDN image token while preserving first-seen order
   * and keeping the highest-scoring signed URL per token.
   */
  function mergePhotoCandidates(candidates, { includeAvatar = false, avatarToken = null } = {}) {
    const tokenOrder = [];
    const byToken = new Map();

    for (const item of candidates) {
      const rawUrl = typeof item === 'string' ? item : item?.url;
      const cleanUrl = decodeEscapedUrl(rawUrl);
      if (!isVintedCdnImageUrl(cleanUrl)) continue;

      const token = extractImageToken(cleanUrl) || cleanUrl;
      if (!includeAvatar) {
        if (avatarToken && token === avatarToken) continue;
        if (cleanUrl.includes('/users/')) continue;
      }

      const score = typeof item === 'object' && item && typeof item.score === 'number'
        ? item.score
        : getResolutionScore(cleanUrl);
      const isFullSize = typeof item === 'object' && item && typeof item.isFullSize === 'boolean'
        ? item.isFullSize
        : score >= 9000;

      const existing = byToken.get(token);
      if (!existing) {
        tokenOrder.push(token);
        byToken.set(token, { url: cleanUrl, score, isFullSize });
      } else if (score > existing.score) {
        byToken.set(token, { url: cleanUrl, score, isFullSize });
      }
    }

    return tokenOrder.map((t) => byToken.get(t));
  }

  // ====== FILENAME & BINARY MIME HELPERS ======

  /**
   * Sanitize a string for safe cross-platform filenames (`\ / : * ? " < > |` stripped),
   * preserving international Unicode characters.
   */
  function sanitizeFilename(s) {
    const cleaned = (s || '')
      .toString()
      .replace(/[\x00-\x1f\\/:*?"<>|]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[.\s]+|[.\s]+$/g, '')
      .replace(/\s/g, '_')
      .slice(0, 120);
    return cleaned || 'unknown';
  }

  /**
   * Format base filename from template and item metadata, ensuring final safety.
   */
  function formatName(template, sellerObj, itemId, title) {
    const replaced = (template || 'Vinted_{seller}_{itemId}')
      .replace(/\{seller\}/gi, sanitizeFilename(sellerObj?.name || 'seller'))
      .replace(/\{itemId\}/gi, sanitizeFilename(itemId || 'item'))
      .replace(/\{title\}/gi, sanitizeFilename(title || 'title'));
    return sanitizeFilename(replaced);
  }

  /**
   * Sniff actual image MIME type from magic bytes, falling back to HTTP/Blob MIME.
   */
  function sniffImageMime(bytes, fallbackMime = '') {
    if (bytes && bytes.length >= 12) {
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return 'image/jpeg';
      }
      if (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      ) {
        return 'image/png';
      }
      if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
        return 'image/gif';
      }
      if (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      ) {
        return 'image/webp';
      }
      if (
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70 &&
        bytes[8] === 0x61 &&
        bytes[9] === 0x76 &&
        bytes[10] === 0x69
      ) {
        return 'image/avif';
      }
    }

    const normalized = (fallbackMime || '').split(';')[0].trim().toLowerCase();
    if (normalized === 'image/jpg') return 'image/jpeg';
    if (normalized.startsWith('image/')) return normalized;
    return 'image/jpeg';
  }

  /**
   * Map a MIME type to its canonical file extension.
   */
  function mimeToExtension(mime) {
    switch ((mime || '').toLowerCase()) {
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      case 'image/gif':
        return 'gif';
      case 'image/avif':
        return 'avif';
      case 'image/jpeg':
      case 'image/jpg':
      default:
        return 'jpg';
    }
  }

  function normalizeTargetMime(format) {
    const f = (format || 'jpg').toLowerCase();
    if (f === 'jpg' || f === 'jpeg') return 'image/jpeg';
    if (f === 'png') return 'image/png';
    if (f === 'webp') return 'image/webp';
    return 'image/jpeg';
  }

  // ====== NEXT.JS RSC FLIGHT & ITEM DATA EXTRACTION ======

  /**
   * Parse JS string literal at `quoteIdx` inside `push([n, "..."])` handling escapes.
   */
  function readJsStringLiteral(text, quoteIdx) {
    const quote = text[quoteIdx];
    if (quote !== '"' && quote !== "'") return null;

    let i = quoteIdx + 1;
    let escaped = false;
    while (i < text.length) {
      const ch = text[i];
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        const rawLiteral = text.slice(quoteIdx, i + 1);
        if (quote === '"') {
          try {
            return { value: JSON.parse(rawLiteral), endIdx: i + 1 };
          } catch {
            return null;
          }
        }
        // Single-quoted JS string literal fallback
        const inner = text.slice(quoteIdx + 1, i);
        const unescaped = inner
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\t/g, '\t')
          .replace(/\\'/g, "'")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\')
          .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
        return { value: unescaped, endIdx: i + 1 };
      }
      i++;
    }
    return null;
  }

  /**
   * Extract decoded RSC Flight text chunks from `<script>` tags and `window.__next_f`.
   */
  function extractFlightTextChunks(doc, win) {
    const chunks = [];

    if (win && Array.isArray(win.__next_f)) {
      for (const entry of win.__next_f) {
        if (Array.isArray(entry) && typeof entry[1] === 'string') {
          chunks.push(entry[1]);
        }
      }
    }

    if (doc && typeof doc.querySelectorAll === 'function') {
      const scripts = doc.querySelectorAll('script');
      for (const s of scripts) {
        const text = s.textContent || '';
        if (!text.includes('__next_f.push')) continue;

        let searchIdx = 0;
        while (true) {
          const pushPos = text.indexOf('__next_f.push(', searchIdx);
          if (pushPos === -1) break;

          let cursor = pushPos + '__next_f.push('.length;
          while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
          if (text[cursor] !== '[') {
            searchIdx = cursor + 1;
            continue;
          }
          cursor++;
          while (cursor < text.length && /\s/.test(text[cursor])) cursor++;

          // Skip channel number/token before first comma
          const commaPos = text.indexOf(',', cursor);
          if (commaPos === -1) {
            searchIdx = cursor + 1;
            continue;
          }
          cursor = commaPos + 1;
          while (cursor < text.length && /\s/.test(text[cursor])) cursor++;

          const parsedStr = readJsStringLiteral(text, cursor);
          if (parsedStr) {
            chunks.push(parsedStr.value);
            searchIdx = parsedStr.endIdx;
          } else {
            searchIdx = cursor + 1;
          }
        }
      }
    }

    return chunks;
  }

  /**
   * Extract a balanced JSON object substring starting at `startIdx` (`{`).
   */
  function extractBalancedJsonObject(str, startIdx) {
    if (!str || str[startIdx] !== '{') return null;
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = startIdx; i < str.length; i++) {
      const ch = str[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return str.slice(startIdx, i + 1);
        }
      }
    }
    return null;
  }

  /**
   * Return candidate `{` indices enclosing `pos` from innermost to outermost.
   */
  function findEnclosingObjectStarts(str, pos, maxLevels = 6) {
    const rowBoundary = Math.max(0, str.lastIndexOf('\n', pos) + 1);
    const openStack = [];
    let inString = false;
    let escaped = false;

    for (let i = rowBoundary; i < pos; i++) {
      const ch = str[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        openStack.push(i);
      } else if (ch === '}' && openStack.length > 0) {
        openStack.pop();
      }
    }

    if (openStack.length > 0) {
      return openStack.slice(-maxLevels).reverse();
    }

    // Backward heuristic fallback if a Flight row spanned unescaped newlines
    const fallbackStarts = [];
    let depth = 0;
    for (let i = pos - 1; i >= 0 && fallbackStarts.length < maxLevels; i--) {
      const ch = str[i];
      if (ch === '}' && str[i - 1] !== '\\') depth++;
      else if (ch === '{' && str[i - 1] !== '\\') {
        if (depth === 0) fallbackStarts.push(i);
        else depth--;
      }
    }
    return fallbackStarts;
  }

  function formatPriceValue(rawPrice, fallbackCurrency = '') {
    if (rawPrice == null) return null;
    if (typeof rawPrice === 'string') {
      const trimmed = rawPrice.trim();
      if (!trimmed) return null;
      if (fallbackCurrency && /^\d+(?:[.,]\d+)?$/.test(trimmed)) {
        return `${trimmed} ${fallbackCurrency}`.trim();
      }
      return trimmed;
    }
    if (typeof rawPrice === 'number') {
      return fallbackCurrency ? `${rawPrice} ${fallbackCurrency}`.trim() : String(rawPrice);
    }
    if (typeof rawPrice === 'object') {
      const amount = rawPrice.amount ?? rawPrice.value ?? rawPrice.numeric;
      const currency = rawPrice.currency_code || rawPrice.currency || fallbackCurrency || '';
      if (amount != null && amount !== '') {
        return currency ? `${amount} ${currency}`.trim() : String(amount);
      }
    }
    return null;
  }

  // ====== DYNAMIC ATTRIBUTES, NORMALIZATION & METADATA HELPERS ======

  const CORE_FIELD_ALIASES = {
    brand: new Set([
      'brand', 'marca', 'marque', 'marke', 'merk', 'marka', 'varumarke', 'maerke',
      'merkki', 'prekes zenklas', 'znacka', 'brandul', 'brend', 'μπραντα', 'μαρκα',
    ]),
    size: new Set([
      'size', 'talla', 'taille', 'taglia', 'grosse', 'groesse', 'maat', 'tamanho',
      'rozmiar', 'marime', 'velikost', 'velkost', 'dydis', 'storlek', 'storrelse',
      'koko', 'meret', 'velicina', 'μεγεθος',
    ]),
    condition: new Set([
      'condition', 'status', 'estado', 'etat', 'condizioni', 'zustand', 'staat',
      'stan', 'stare', 'stav', 'bukle', 'skick', 'stand', 'kunto', 'allapot',
      'stanje', 'κατασταση',
    ]),
    location: new Set([
      'location', 'ubicacion', 'emplacement', 'localisation', 'posizione', 'standort',
      'locatie', 'localizacao', 'lokalizacja', 'lokace', 'lokalita', 'vieta', 'plats',
      'placering', 'sijainti', 'hely', 'lokacija', 'τοποθεσια',
    ]),
    category: new Set([
      'category', 'categoria', 'categorie', 'kategorie', 'kategoria', 'kategorija',
      'kategori', 'κατηγορια',
    ]),
    price: new Set([
      'price', 'precio', 'prix', 'prezzo', 'preis', 'prijs', 'preco', 'cena',
      'pret', 'kaina', 'pris', 'hinta', 'ar', 'cijena', 'τιμη',
    ]),
    title: new Set([
      'title', 'titulo', 'titre', 'titolo', 'titel', 'tytul', 'titlu', 'nazev',
      'nazov', 'pavadinimas', 'otsikko', 'cim', 'naslov', 'τιτλος',
    ]),
  };

  const DYNAMIC_FIELD_ALIASES = {
    color: new Set([
      'color', 'colour', 'colors', 'colours', 'culoare', 'couleur', 'couleurs',
      'farbe', 'farben', 'colore', 'colori', 'kleur', 'kleuren', 'cor', 'cores',
      'kolor', 'kolory', 'farg', 'farve', 'vari', 'szin', 'boja', 'barva', 'farba',
      'spalva', 'χρωμα',
    ]),
    material: new Set([
      'material', 'materials', 'materiale', 'matiere', 'matieres', 'materiaal',
      'materialy', 'materiał', 'materiales', 'materiais', 'anyag', 'materijal',
      'medziaga', 'materiaali', 'υλικο',
    ]),
    uploaded: new Set([
      'uploaded', 'upload date', 'uploaded at', 'created at', 'incarcat', 'incarcata',
      'ajoute', 'ajoutee', 'hochgeladen', 'caricato', 'subido', 'geupload',
      'carregado', 'dodano', 'uppladdad', 'uploadet', 'ladattu', 'feltoltve',
      'objavljeno', 'nahrano', 'pridano', 'ikelta', 'μεταφορτωθηκε',
    ]),
  };

  const TESTID_TO_CANONICAL = {
    brand: 'brand',
    size: 'size',
    status: 'condition',
    condition: 'condition',
    location: 'location',
    category: 'category',
    color: 'color',
    colour: 'color',
    colors: 'color',
    material: 'material',
    materials: 'material',
    upload_date: 'uploaded',
    uploaded: 'uploaded',
    created_at: 'uploaded',
  };

  const CORE_CANONICAL_SET = new Set([
    'brand', 'size', 'condition', 'location', 'category', 'price', 'title',
  ]);

  const SCHEMA_CONDITION_MAP = {
    newcondition: 'New',
    usedcondition: 'Used',
    refurbishedcondition: 'Refurbished',
    damagedcondition: 'Damaged',
  };

  function normalizeAttrKey(str) {
    return (str || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[:\s_-]+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function getCanonicalField(key, testIdOrCode = '') {
    if (testIdOrCode) {
      const cleanedId = String(testIdOrCode)
        .replace(/^item-attributes-/i, '')
        .replace(/(--val|--label|-value|-label)$/i, '')
        .trim()
        .toLowerCase();
      if (TESTID_TO_CANONICAL[cleanedId]) {
        return TESTID_TO_CANONICAL[cleanedId];
      }
    }

    const norm = normalizeAttrKey(key);
    if (!norm) return null;

    for (const [canonical, aliases] of Object.entries(CORE_FIELD_ALIASES)) {
      if (aliases.has(norm)) return canonical;
    }
    for (const [canonical, aliases] of Object.entries(DYNAMIC_FIELD_ALIASES)) {
      if (aliases.has(norm)) return canonical;
    }
    return null;
  }

  function isCoreField(canonical) {
    return Boolean(canonical && CORE_CANONICAL_SET.has(canonical));
  }

  function formatCodeAsTitle(code) {
    if (!code || typeof code !== 'string') return '';
    const cleaned = code
      .replace(/^item-attributes-/i, '')
      .replace(/(--val|--label|-value|-label)$/i, '')
      .trim();
    if (!cleaned) return '';
    const lower = cleaned.toLowerCase();
    if (lower === 'isbn') return 'ISBN';
    if (lower === 'upload_date' || lower === 'uploaded_at' || lower === 'created_at') return 'Uploaded';
    if (lower === 'color' || lower === 'colors') return 'Colour';
    return cleaned
      .split(/[_\-\s]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  /**
   * Convert a raw attribute value (string, array, nested object, or measurements map)
   * into a clean human-readable string. Joins multi-value arrays with `, `.
   */
  function formatAttributeValue(rawVal) {
    if (rawVal == null) return null;
    if (typeof rawVal === 'string') {
      const trimmed = rawVal.replace(/\s+/g, ' ').trim();
      return trimmed || null;
    }
    if (typeof rawVal === 'number') {
      return Number.isFinite(rawVal) ? String(rawVal) : null;
    }
    if (typeof rawVal === 'boolean') {
      return rawVal ? 'Yes' : 'No';
    }
    if (Array.isArray(rawVal)) {
      const seen = new Set();
      const parts = [];
      for (const entry of rawVal) {
        const formatted = formatAttributeValue(entry);
        if (!formatted) continue;
        const dedupeKey = formatted.toLowerCase();
        if (!seen.has(dedupeKey)) {
          seen.add(dedupeKey);
          parts.push(formatted);
        }
      }
      return parts.length > 0 ? parts.join(', ') : null;
    }
    if (typeof rawVal === 'object') {
      const entityKeys = ['title', 'name', 'label', 'text', 'value', 'values'];
      for (const k of entityKeys) {
        if (Object.prototype.hasOwnProperty.call(rawVal, k)) {
          const direct = formatAttributeValue(rawVal[k]);
          if (direct) return direct;
        }
      }
      // Structured Vinted entity/DTO with an empty display label (e.g. emptybrand) must not leak internal metadata
      if (
        entityKeys.some((k) => Object.prototype.hasOwnProperty.call(rawVal, k)) ||
        Object.prototype.hasOwnProperty.call(rawVal, 'slug') ||
        Object.prototype.hasOwnProperty.call(rawVal, 'path')
      ) {
        return null;
      }

      // Handle plain measurement/dimension maps such as { width: "20 cm", height: "30 cm" }
      const entries = Object.entries(rawVal)
        .filter(([k, v]) => !/^id$/i.test(k) && v != null && typeof v !== 'object')
        .map(([k, v]) => `${formatCodeAsTitle(k)}: ${String(v).trim()}`)
        .filter((s) => !s.endsWith(': '));
      return entries.length > 0 ? entries.join(', ') : null;
    }
    return null;
  }

  function formatTimestampValue(rawTs) {
    if (rawTs == null) return null;
    if (typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0) {
      const ms = rawTs < 1e12 ? rawTs * 1000 : rawTs;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) {
        return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
      }
      return null;
    }
    if (typeof rawTs === 'string') {
      const trimmed = rawTs.trim();
      if (!trimmed) return null;
      if (/^\d{10,13}$/.test(trimmed)) {
        return formatTimestampValue(Number(trimmed));
      }
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
        const d = new Date(trimmed);
        if (!Number.isNaN(d.getTime())) {
          return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
        }
      }
      return trimmed;
    }
    return null;
  }

  function formatConditionValue(rawCond) {
    if (rawCond == null || typeof rawCond === 'number') return null;
    if (typeof rawCond === 'object') {
      return formatConditionValue(rawCond.title || rawCond.name || rawCond.label || rawCond.value);
    }
    if (typeof rawCond !== 'string') return null;
    const trimmed = rawCond.trim();
    if (!trimmed) return null;
    const schemaMatch = trimmed.match(/^https?:\/\/schema\.org\/([a-zA-Z]+)$/i);
    if (schemaMatch) {
      return SCHEMA_CONDITION_MAP[schemaMatch[1].toLowerCase()] || schemaMatch[1];
    }
    return trimmed;
  }

  function formatLocationValue(rawItem, userObj = {}) {
    const city =
      formatAttributeValue(rawItem?.city) ||
      formatAttributeValue(userObj?.city) ||
      formatAttributeValue(rawItem?.seller?.city) ||
      null;
    const country =
      formatAttributeValue(rawItem?.country_title) ||
      formatAttributeValue(rawItem?.country) ||
      formatAttributeValue(userObj?.country_title) ||
      formatAttributeValue(userObj?.country_title_local) ||
      formatAttributeValue(userObj?.country) ||
      formatAttributeValue(rawItem?.seller?.country_title) ||
      null;

    const parts = [];
    if (city) parts.push(city);
    if (country && (!city || !city.toLowerCase().includes(country.toLowerCase()))) {
      parts.push(country);
    }
    if (parts.length > 0) return parts.join(', ');
    return (
      formatAttributeValue(rawItem?.location) ||
      formatAttributeValue(userObj?.location) ||
      null
    );
  }

  const ROOT_BREADCRUMB_IGNORE = new Set([
    'home', 'vinted', 'acasa', 'accueil', 'startseite', 'inicio', 'pagina principale', 'start',
  ]);

  function filterRootBreadcrumbs(parts) {
    if (!Array.isArray(parts) || parts.length <= 1) return parts || [];
    return ROOT_BREADCRUMB_IGNORE.has(normalizeAttrKey(parts[0])) ? parts.slice(1) : parts;
  }

  function extractCategoryPath(rawItem) {
    if (!rawItem || typeof rawItem !== 'object') return null;
    if (typeof rawItem.catalog_branch_title === 'string' && rawItem.catalog_branch_title.trim()) {
      return rawItem.catalog_branch_title.trim();
    }
    const breadcrumbSources = [rawItem.breadcrumbs, rawItem.category_path, rawItem.catalog_path];
    for (const src of breadcrumbSources) {
      if (Array.isArray(src) && src.length > 0) {
        const names = filterRootBreadcrumbs(src.map((b) => formatAttributeValue(b)).filter(Boolean));
        if (names.length > 0) return names.join(' > ');
      } else if (typeof src === 'string' && src.trim()) {
        return src.trim();
      }
    }
    return (
      formatAttributeValue(rawItem.catalog_title) ||
      formatAttributeValue(rawItem.category_title) ||
      formatAttributeValue(rawItem.catalog) ||
      null
    );
  }

  /**
   * Deduplicate and merge dynamic attribute lists across multiple extraction stages,
   * excluding core fields that are already printed separately in `info.txt`.
   */
  function mergeDynamicAttributes(attributeLists) {
    const seenKeys = new Set();
    const merged = [];

    for (const list of attributeLists) {
      if (!Array.isArray(list)) continue;
      for (const attr of list) {
        if (!attr || typeof attr !== 'object') continue;
        const key = typeof attr.key === 'string' ? attr.key.replace(/:+$/, '').trim() : '';
        const value = formatAttributeValue(attr.value);
        if (!key || !value) continue;

        const normKey = normalizeAttrKey(key);
        const normVal = normalizeAttrKey(value);
        if (!normKey || normKey === normVal) continue;

        const canonical = attr.canonical || getCanonicalField(key, attr.code || attr.testId || '');
        if (isCoreField(canonical)) continue;

        const dedupeId = canonical || normKey;
        if (seenKeys.has(dedupeId)) continue;
        seenKeys.add(dedupeId);
        merged.push({ key, value, canonical: canonical || null });
      }
    }

    return merged;
  }

  /**
   * Normalize a raw Vinted item object (from RSC Flight, `__NEXT_DATA__`, or Wardrobe API).
   */
  function normalizeVintedItem(rawItem, source = 'unknown') {
    if (!rawItem || typeof rawItem !== 'object') return null;

    const itemId = rawItem.id != null ? String(rawItem.id) : null;
    const rawPhotos = Array.isArray(rawItem.photos)
      ? rawItem.photos
      : rawItem.photo
        ? [rawItem.photo]
        : [];
    const photos = rawPhotos
      .map((p) => (typeof p === 'string' ? { url: decodeEscapedUrl(p), score: getResolutionScore(decodeEscapedUrl(p)), isFullSize: getResolutionScore(decodeEscapedUrl(p)) >= 9000 } : selectBestPhotoUrl(p)))
      .filter(Boolean);

    const userObj = rawItem.user && typeof rawItem.user === 'object' ? rawItem.user : {};
    const avatarBest = selectBestPhotoUrl(userObj.photo) ||
      (typeof userObj.photo?.url === 'string'
        ? { url: decodeEscapedUrl(userObj.photo.url), score: getResolutionScore(decodeEscapedUrl(userObj.photo.url)) }
        : null);

    let brand =
      (typeof rawItem.brand_title === 'string' && rawItem.brand_title.trim()) ||
      formatAttributeValue(rawItem.brand_dto) ||
      formatAttributeValue(rawItem.brand) ||
      null;

    let size =
      (typeof rawItem.size_title === 'string' && rawItem.size_title.trim()) ||
      formatAttributeValue(rawItem.size) ||
      null;

    let condition =
      formatConditionValue(rawItem.status) ||
      formatConditionValue(rawItem.condition) ||
      formatConditionValue(rawItem.status_title) ||
      null;

    let location = formatLocationValue(rawItem, userObj);
    let category = extractCategoryPath(rawItem);

    const price =
      formatPriceValue(rawItem.price, rawItem.currency) ||
      formatPriceValue(rawItem.total_item_price, rawItem.currency) ||
      formatPriceValue(rawItem.price_numeric, rawItem.currency);

    // Extract dynamic attributes from item_attributes / attributes arrays and typed fields
    const rawDynamicAttrs = [];
    const attrArrays = [rawItem.item_attributes, rawItem.attributes].filter(Array.isArray);
    for (const arr of attrArrays) {
      for (const entry of arr) {
        if (!entry || typeof entry !== 'object') continue;
        // 2026 RSC Flight nests { code, data: { title, value }, type }
        const payload = entry.data && typeof entry.data === 'object' ? entry.data : entry;
        const code = entry.code || payload.code || '';
        const key =
          formatAttributeValue(payload.title) ||
          formatAttributeValue(payload.label) ||
          formatAttributeValue(payload.name) ||
          formatAttributeValue(entry.title) ||
          formatAttributeValue(entry.label) ||
          formatAttributeValue(entry.name) ||
          formatCodeAsTitle(code);
        const value =
          formatAttributeValue(payload.values) ||
          formatAttributeValue(payload.value) ||
          formatAttributeValue(payload.display_value) ||
          formatAttributeValue(entry.values) ||
          formatAttributeValue(entry.value) ||
          formatAttributeValue(entry.display_value);
        if (!key || !value) continue;

        const canonical = getCanonicalField(key, code);
        if (canonical === 'brand') {
          if (!brand) brand = value;
          continue;
        }
        if (canonical === 'size') {
          if (!size) size = value;
          continue;
        }
        if (canonical === 'condition') {
          if (!condition) condition = formatConditionValue(value);
          continue;
        }
        if (canonical === 'location') {
          if (!location) location = value;
          continue;
        }
        if (canonical === 'category') {
          if (!category) category = value;
          continue;
        }
        if (isCoreField(canonical)) continue;

        rawDynamicAttrs.push({ key, value, canonical, code });
      }
    }

    const materialVal = formatAttributeValue(rawItem.materials || rawItem.material);
    if (materialVal) {
      rawDynamicAttrs.push({ key: 'Material', value: materialVal, canonical: 'material' });
    }

    const colorVal =
      formatAttributeValue(rawItem.colors || rawItem.colours) ||
      formatAttributeValue([rawItem.color1, rawItem.color2]);
    if (colorVal) {
      rawDynamicAttrs.push({ key: 'Colour', value: colorVal, canonical: 'color' });
    }

    const extraStructuredProps = [
      ['ISBN', rawItem.isbn],
      ['Author', rawItem.author],
      ['Language', rawItem.language_title || rawItem.language],
      ['Measurements', rawItem.measurements || rawItem.dimensions],
      ['Platform', rawItem.platform_title || rawItem.platform],
      ['Model', rawItem.model_title || rawItem.model],
      ['Publisher', rawItem.publisher],
    ];
    for (const [label, rawVal] of extraStructuredProps) {
      const formatted = formatAttributeValue(rawVal);
      if (formatted) {
        rawDynamicAttrs.push({ key: label, value: formatted, canonical: null });
      }
    }

    const uploadedVal =
      formatTimestampValue(rawItem.created_at_ts) ||
      formatTimestampValue(rawItem.uploaded_at) ||
      formatTimestampValue(rawItem.created_at);
    if (uploadedVal) {
      rawDynamicAttrs.push({ key: 'Uploaded', value: uploadedVal, canonical: 'uploaded' });
    }

    const attributes = mergeDynamicAttributes([rawDynamicAttrs]);

    return {
      itemId,
      title: typeof rawItem.title === 'string' ? rawItem.title.trim() : null,
      price,
      brand,
      size,
      condition,
      category,
      description: typeof rawItem.description === 'string' ? rawItem.description.trim() : null,
      location,
      attributes,
      user: {
        id: userObj.id != null ? String(userObj.id) : (rawItem.user_id != null ? String(rawItem.user_id) : null),
        name: userObj.login || userObj.username || null,
        photoUrl: avatarBest?.url || null,
      },
      photos,
      source,
    };
  }

  /**
   * Collect rich metadata from 2026 Next.js RSC Flight plugins keyed by `"item_id": targetItemId`.
   */
  function parsePluginsFromFlightChunks(stream, targetItemId) {
    if (!stream || !targetItemId) return null;
    const escapedId = String(targetItemId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const itemIdRegex = new RegExp(`"item_id"\\s*:\\s*(?:${escapedId}(?=\\s*[,}])|"${escapedId}")`, 'g');

    const pluginMerged = {
      id: String(targetItemId),
      attributes: [],
      photos: [],
      user: {},
    };
    let foundAny = false;
    const visitedStarts = new Set();

    let match;
    while ((match = itemIdRegex.exec(stream)) !== null) {
      const starts = findEnclosingObjectStarts(stream, match.index, 6);
      for (const startIdx of starts) {
        if (visitedStarts.has(startIdx)) continue;
        const jsonSlice = extractBalancedJsonObject(stream, startIdx);
        if (!jsonSlice) continue;
        let parsed;
        try {
          parsed = JSON.parse(jsonSlice);
        } catch {
          continue;
        }
        if (!parsed || typeof parsed !== 'object') continue;

        // Unwrap either `{ name, type, data: { item_id, ... } }` or `{ data: { name, type, data: { item_id, ... } } }`
        const pluginObj =
          parsed.data && typeof parsed.data === 'object' && (parsed.data.name || parsed.data.type) && parsed.data.data
            ? parsed.data
            : parsed;
        const pluginName = pluginObj.name || pluginObj.type || '';
        const pluginData =
          pluginObj.data && typeof pluginObj.data === 'object' && !Array.isArray(pluginObj.data)
            ? pluginObj.data
            : pluginObj;

        if (!pluginData || String(pluginData.item_id) !== String(targetItemId)) continue;
        visitedStarts.add(startIdx);
        foundAny = true;

        if ((pluginName === 'attributes' || Array.isArray(pluginData.attributes)) && Array.isArray(pluginData.attributes)) {
          pluginMerged.attributes.push(...pluginData.attributes);
        }
        if ((pluginName === 'description' || typeof pluginData.description === 'string') && !pluginMerged.description && typeof pluginData.description === 'string') {
          pluginMerged.description = pluginData.description;
        }
        if (pluginName === 'make_offer' || pluginName === 'gallery' || pluginData.price || Array.isArray(pluginData.photos)) {
          if (!pluginMerged.title && typeof pluginData.title === 'string') pluginMerged.title = pluginData.title;
          if (!pluginMerged.price && pluginData.price != null) pluginMerged.price = pluginData.price;
          if (!pluginMerged.seller_id && pluginData.seller_id != null) pluginMerged.seller_id = pluginData.seller_id;
          if (pluginMerged.photos.length === 0 && Array.isArray(pluginData.photos) && pluginData.photos.length > 0) {
            pluginMerged.photos = pluginData.photos;
          }
        }
        if ((pluginName === 'breadcrumbs' || Array.isArray(pluginData.breadcrumbs)) && !pluginMerged.breadcrumbs && Array.isArray(pluginData.breadcrumbs)) {
          pluginMerged.breadcrumbs = pluginData.breadcrumbs;
        }
        if (pluginName === 'user_info_header' || (pluginData.name && pluginData.seller_id != null)) {
          if (!pluginMerged.user.id && pluginData.seller_id != null) pluginMerged.user.id = pluginData.seller_id;
          if (!pluginMerged.user.login && typeof pluginData.name === 'string') pluginMerged.user.login = pluginData.name;
          if (!pluginMerged.user.photo && pluginData.photo) pluginMerged.user.photo = pluginData.photo;
          if (!pluginMerged.location && Array.isArray(pluginData.user_info)) {
            const locEntry = pluginData.user_info.find(
              (info) =>
                info &&
                typeof info.text === 'string' &&
                (info.key === 'location' || /location|pin/i.test(info.icon || ''))
            );
            if (locEntry) pluginMerged.location = locEntry.text;
          }
        }
        break;
      }
    }

    return foundAny ? pluginMerged : null;
  }

  function mergeRawFlightCandidate(target, src) {
    if (!src || typeof src !== 'object') return;
    for (const [k, v] of Object.entries(src)) {
      if (v == null || (typeof v === 'string' && v.startsWith('$'))) continue;
      if (k === 'photos') {
        if ((!Array.isArray(target.photos) || target.photos.length === 0) && Array.isArray(v) && v.length > 0) {
          target.photos = v;
        }
      } else if (k === 'attributes' || k === 'item_attributes') {
        if (Array.isArray(v) && v.length > 0) {
          target[k] = Array.isArray(target[k]) ? [...target[k], ...v] : [...v];
        }
      } else if (k === 'user' && typeof v === 'object') {
        target.user = { ...(target.user || {}), ...v };
      } else if (target[k] == null || target[k] === '') {
        target[k] = v;
      }
    }
  }

  /**
   * Search parsed Flight chunks for the item matching `targetItemId`, merging both
   * `"id"` item objects and 2026 RSC `"item_id"` sidebar/content plugins.
   */
  function parseItemFromFlightChunks(chunks, targetItemId) {
    if (!Array.isArray(chunks) || chunks.length === 0 || !targetItemId) return null;
    const stream = chunks.join('\n');
    const escapedId = String(targetItemId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const idRegex = new RegExp(`"id"\\s*:\\s*(?:${escapedId}(?=\\s*[,}])|"${escapedId}")`, 'g');

    const mergedRaw = {};
    let hasPrimaryMatch = false;
    let match;
    while ((match = idRegex.exec(stream)) !== null) {
      const starts = findEnclosingObjectStarts(stream, match.index, 6);
      for (const startIdx of starts) {
        const jsonSlice = extractBalancedJsonObject(stream, startIdx);
        if (!jsonSlice) continue;
        try {
          const parsed = JSON.parse(jsonSlice);
          const candidates = [parsed, parsed?.item, parsed?.props?.item].filter(Boolean);
          for (const candidate of candidates) {
            if (
              candidate &&
              typeof candidate === 'object' &&
              String(candidate.id) === String(targetItemId) &&
              (Array.isArray(candidate.photos) || candidate.title || candidate.user || candidate.price)
            ) {
              hasPrimaryMatch = true;
              mergeRawFlightCandidate(mergedRaw, candidate);
            }
          }
        } catch {
          // Ignore partial/non-JSON slices and inspect outer enclosing objects
        }
      }
    }

    const pluginData = parsePluginsFromFlightChunks(stream, targetItemId);
    if (pluginData) {
      mergeRawFlightCandidate(mergedRaw, pluginData);
    }

    if (!hasPrimaryMatch && !pluginData) return null;
    const normalized = normalizeVintedItem(mergedRaw, 'next_f');
    if (
      !normalized ||
      (normalized.photos.length === 0 && !normalized.title && normalized.attributes.length === 0)
    ) {
      return null;
    }
    return normalized;
  }

  /**
   * Legacy `#__NEXT_DATA__` fallback extraction verified against `targetItemId`.
   */
  function parseItemFromNextData(doc, targetItemId) {
    const nextDataEl = doc?.getElementById?.('__NEXT_DATA__');
    if (!nextDataEl || !nextDataEl.textContent) return null;
    try {
      const parsed = JSON.parse(nextDataEl.textContent);
      const item = parsed?.props?.pageProps?.item || parsed?.props?.pageProps?.initialState?.item;
      if (item && (!targetItemId || String(item.id) === String(targetItemId))) {
        return normalizeVintedItem(item, 'next_data');
      }
    } catch {
      // Ignore malformed __NEXT_DATA__
    }
    return null;
  }

  // ====== STAGE 2: SELLER PUBLIC WARDROBE API FALLBACK ======

  /**
   * Query `/api/v2/users/{user_id}/items` with same-origin credentials to recover
   * `full_size_url` photos or SPA-navigated item details.
   */
  async function fetchItemFromWardrobeApi(userId, targetItemId, origin, fetchImpl) {
    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher || !userId || !/^\d+$/.test(String(userId)) || !targetItemId || !origin) {
      return null;
    }

    const maxPages = 3;
    for (let page = 1; page <= maxPages; page++) {
      const endpoint = `${origin}/api/v2/users/${encodeURIComponent(userId)}/items?page=${page}&per_page=20`;
      try {
        const res = await fetcher(endpoint, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          console.warn(`${LOG_PREFIX} Wardrobe API fallback HTTP ${res.status} on page ${page}`);
          break;
        }
        const data = await res.json();
        const items = Array.isArray(data?.items) ? data.items : [];
        const found = items.find((it) => it && String(it.id) === String(targetItemId));
        if (found) {
          console.info(`${LOG_PREFIX} Recovered item ${targetItemId} from seller wardrobe API (page ${page}).`);
          return normalizeVintedItem(found, 'wardrobe_api');
        }
        const totalPages = data?.pagination?.total_pages;
        if (items.length < 20 || (typeof totalPages === 'number' && page >= totalPages)) {
          break;
        }
      } catch (err) {
        console.warn(`${LOG_PREFIX} Wardrobe API fallback failed:`, err);
        break;
      }
    }

    return null;
  }

  // ====== STAGE 3: JSON-LD & RENDERED DOM FALLBACK ======

  function extractFromJsonLd(doc, targetItemId) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    const ldScripts = doc.querySelectorAll('script[type="application/ld+json"]');
    const photos = [];
    let meta = {};

    for (const s of ldScripts) {
      try {
        const json = JSON.parse(s.textContent);
        const queue = Array.isArray(json) ? [...json] : [json];
        while (queue.length > 0) {
          const entry = queue.shift();
          if (!entry || typeof entry !== 'object') continue;
          if (Array.isArray(entry['@graph'])) {
            queue.push(...entry['@graph']);
          }
          if (entry['@type'] === 'Product') {
            if (targetItemId && typeof entry.url === 'string') {
              const m = entry.url.match(/\/items\/(\d+)/);
              if (m && m[1] !== String(targetItemId)) continue;
            }
            const imgs = Array.isArray(entry.image) ? entry.image : entry.image ? [entry.image] : [];
            for (const imgUrl of imgs) {
              const decoded = decodeEscapedUrl(typeof imgUrl === 'string' ? imgUrl : imgUrl?.url || '');
              if (isVintedCdnImageUrl(decoded)) {
                photos.push({
                  url: decoded,
                  score: getResolutionScore(decoded),
                  isFullSize: getResolutionScore(decoded) >= 9000,
                });
              }
            }
            const offer = Array.isArray(entry.offers) ? entry.offers[0] : entry.offers;
            meta = {
              title: meta.title || (typeof entry.name === 'string' ? entry.name.trim() : null),
              description: meta.description || (typeof entry.description === 'string' ? entry.description.trim() : null),
              brand: meta.brand || (typeof entry.brand === 'string' ? entry.brand.trim() : entry.brand?.name || null),
              condition: meta.condition || formatConditionValue(entry.itemCondition),
              category: meta.category || formatAttributeValue(entry.category),
              price: meta.price || formatPriceValue(offer?.price, offer?.priceCurrency),
            };
          } else if (entry['@type'] === 'BreadcrumbList' && Array.isArray(entry.itemListElement)) {
            const crumbs = [...entry.itemListElement]
              .sort((a, b) => (Number(a?.position) || 0) - (Number(b?.position) || 0))
              .map((el) => formatAttributeValue(el?.name || el?.item?.name))
              .filter(Boolean);
            if (crumbs.length > 0 && !meta.category) {
              meta.category = crumbs.join(' > ');
            }
          }
        }
      } catch {
        // Ignore malformed JSON-LD block
      }
    }

    if (photos.length === 0 && !meta.title && !meta.description) return null;
    return { ...meta, photos, source: 'json_ld' };
  }

  /**
   * Parse an HTML `srcset` attribute safely without breaking on URL query parameters,
   * returning entries sorted highest-descriptor first.
   */
  function parseSrcsetUrls(srcset) {
    if (!srcset || typeof srcset !== 'string') return [];
    const parts = srcset.split(/,\s+(?=https?:\/\/)/i);
    const entries = [];
    for (const part of parts) {
      const tokens = part.trim().split(/\s+/);
      if (!tokens[0]) continue;
      const url = decodeEscapedUrl(tokens[0]);
      if (!isVintedCdnImageUrl(url)) continue;
      const desc = tokens[1] || '';
      let descriptorBonus = 0;
      const wMatch = desc.match(/^(\d+)w$/i);
      const xMatch = desc.match(/^(\d+(?:\.\d+)?)x$/i);
      if (wMatch) descriptorBonus = parseInt(wMatch[1], 10);
      else if (xMatch) descriptorBonus = Math.round(parseFloat(xMatch[1]) * 1000);
      const score = Math.max(getResolutionScore(url), descriptorBonus);
      entries.push({ url, score, isFullSize: getResolutionScore(url) >= 9000 });
    }
    entries.sort((a, b) => b.score - a.score);
    return entries;
  }

  function extractSellerFromDom(doc, origin) {
    const profileNameEl = doc.querySelector('[data-testid="profile-username"]');
    const name = profileNameEl ? profileNameEl.textContent.trim() : null;
    let id = null;

    const candidateLinks = [];
    if (profileNameEl) {
      let el = profileNameEl;
      while (el && el !== doc.body) {
        if (el.tagName === 'A' && el.getAttribute('href')) {
          candidateLinks.push(el.getAttribute('href'));
          break;
        }
        el = el.parentElement;
      }
    }
    const memberLink = doc.querySelector('a[href*="/member/"], a[href*="/members/"]');
    if (memberLink && memberLink.getAttribute('href')) {
      candidateLinks.push(memberLink.getAttribute('href'));
    }

    for (const href of candidateLinks) {
      try {
        const parsed = new URL(href, origin || 'https://www.vinted.com');
        const m = parsed.pathname.match(/\/member(?:s)?\/(\d+)/);
        if (m && /^\d{4,12}$/.test(m[1])) {
          id = m[1];
          break;
        }
      } catch {
        // Ignore invalid URL
      }
    }

    const avatarEl =
      profileNameEl?.closest('div, a')?.querySelector('img') ||
      doc.querySelector('[data-testid="avatar--img"]') ||
      doc.querySelector('.profile-avatar img') ||
      doc.querySelector('a[href*="/member"] img');

    let photoUrl = null;
    if (avatarEl) {
      const srcsetTop = parseSrcsetUrls(avatarEl.getAttribute?.('srcset') || '');
      const rawAvatar = srcsetTop[0]?.url || avatarEl.currentSrc || avatarEl.src || avatarEl.getAttribute?.('data-src');
      const decoded = decodeEscapedUrl(rawAvatar || '');
      if (isVintedCdnImageUrl(decoded)) photoUrl = decoded;
    }

    return { id, name, photoUrl };
  }

  function extractCleanElementText(el) {
    if (!el) return '';
    let target = el;
    if (typeof el.cloneNode === 'function') {
      target = el.cloneNode(true);
      if (typeof target.querySelectorAll === 'function') {
        target.querySelectorAll('svg, [aria-hidden="true"]').forEach((n) => n.remove?.());
        target.querySelectorAll('button').forEach((btn) => {
          const btnText = (btn.innerText || btn.textContent || '').trim();
          if (!btnText || /^[?i!]$/i.test(btnText) || /^info$/i.test(btnText)) {
            btn.remove?.();
          }
        });
      }
    }
    return (target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function extractTextBySelectors(doc, selectors) {
    for (const sel of selectors) {
      const el = doc.querySelector(sel);
      if (el) {
        const txt = extractCleanElementText(el);
        if (txt) return txt;
      }
    }
    return null;
  }

  /**
   * Resolve the distinct (label, value) element pair for a single Vinted attribute row.
   * Handles both legacy `.details-list__item-title` + `.details-list__item-value` rows
   * and 2026 two-column rows where BOTH columns use `class="details-list__item-value"`.
   */
  function resolveAttributeRowElements(row) {
    if (!row) return { labelEl: null, valueEl: null };
    const testId = row.getAttribute?.('data-testid') || '';
    const q = (s) => (typeof row.querySelector === 'function' ? row.querySelector(s) : null);
    const qAll = (s) => (typeof row.querySelectorAll === 'function' ? Array.from(row.querySelectorAll(s) || []) : []);

    const explicitLabel =
      q('.details-list__item-title') ||
      q('[data-testid$="--label"]') ||
      q('[data-testid$="-label"]') ||
      q('dt');

    const specificValEl = testId ? q(`[data-testid="${testId}--val"]`) : null;
    const valueCells = qAll('.details-list__item-value');

    if (explicitLabel) {
      const explicitValue = [
        specificValEl,
        q('[data-testid$="--val"]'),
        q('[data-testid$="-value"]'),
        valueCells.find((el) => el !== explicitLabel),
        q('dd'),
        q('[itemprop]'),
      ].find((el) => el && el !== explicitLabel);
      return { labelEl: explicitLabel, valueEl: explicitValue || null };
    }

    // Two-column `.details-list__item-value` layout: index 0 is the label, index 1+ is the value
    if (valueCells.length >= 2) {
      const labelEl = valueCells[0];
      const valueEl =
        valueCells.slice(1).find((el) => Boolean(el.getAttribute?.('itemprop'))) ||
        valueCells[1];
      return { labelEl, valueEl };
    }

    // Two-column direct children fallback (handles CSS-module / classless rows)
    const directChildren = row.children ? Array.from(row.children).filter(Boolean) : [];
    if (directChildren.length >= 2) {
      const labelEl = directChildren[0];
      const valueEl =
        directChildren.slice(1).find((el) => Boolean(el.getAttribute?.('itemprop'))) ||
        directChildren[1];
      return { labelEl, valueEl };
    }

    if (specificValEl) {
      return { labelEl: null, valueEl: specificValEl };
    }

    return { labelEl: null, valueEl: null };
  }

  function extractRowValueByTestId(doc, testId) {
    if (!doc || typeof doc.querySelector !== 'function') return null;
    const directVal = doc.querySelector(`[data-testid="${testId}--val"]`);
    if (directVal) {
      const txt = extractCleanElementText(directVal);
      if (txt) return txt;
    }
    const row = doc.querySelector(`[data-testid="${testId}"]`);
    if (!row) return null;
    const { labelEl, valueEl } = resolveAttributeRowElements(row);
    if (!valueEl) return null;
    const valTxt = extractCleanElementText(valueEl);
    if (!valTxt) return null;
    if (labelEl) {
      const lblTxt = extractCleanElementText(labelEl);
      if (lblTxt && normalizeAttrKey(lblTxt) === normalizeAttrKey(valTxt)) return null;
    }
    return valTxt;
  }

  /**
   * Dynamically parse all key-value rows in Vinted's item attributes list.
   * Always resolves distinct label and value elements so the label is never
   * duplicated as the value (preventing bugs like `Condition: Condition`).
   */
  function extractDomAttributeRows(doc) {
    const coreOverrides = {
      brand: null,
      size: null,
      condition: null,
      location: null,
      category: null,
    };
    const attributes = [];
    if (!doc || typeof doc.querySelectorAll !== 'function') {
      return { coreOverrides, attributes };
    }

    const rowSelectors = [
      '[data-testid^="item-attributes-"]',
      '.details-list--details .details-list__item',
      '[data-testid="item-details"] .details-list__item',
      '.details-list__item',
    ];

    const visitedRows = new Set();
    const rows = [];
    const nonRowTags = new Set(['A', 'BUTTON', 'SPAN', 'SVG', 'PATH']);
    for (const sel of rowSelectors) {
      const matched = doc.querySelectorAll(sel) || [];
      for (const el of matched) {
        if (!el || visitedRows.has(el)) continue;
        if (nonRowTags.has((el.tagName || '').toUpperCase())) continue;
        const testId = el.getAttribute?.('data-testid') || '';
        if (/(--val|--label|-value|-label|-link|-faq-link|-btn|-button|-icon)$/i.test(testId)) continue;
        visitedRows.add(el);
        rows.push(el);
      }
    }

    const processPair = (rawKey, rawVal, testId = '') => {
      const key = (rawKey || '').replace(/:+$/, '').trim();
      const value = (rawVal || '').trim();
      if (!key || !value) return;

      const normKey = normalizeAttrKey(key);
      const normVal = normalizeAttrKey(value);
      if (!normKey || normKey === normVal) return;

      const canonical = getCanonicalField(key, testId);
      if (canonical && Object.prototype.hasOwnProperty.call(coreOverrides, canonical)) {
        if (!coreOverrides[canonical]) {
          coreOverrides[canonical] = canonical === 'condition' ? formatConditionValue(value) : value;
        }
        return;
      }
      if (isCoreField(canonical)) return;

      attributes.push({ key, value, canonical, testId });
    };

    for (const row of rows) {
      const testId = row.getAttribute?.('data-testid') || '';
      const { labelEl, valueEl } = resolveAttributeRowElements(row);
      if (!valueEl || valueEl === labelEl) continue;

      const keyText = labelEl ? extractCleanElementText(labelEl) : formatCodeAsTitle(testId);
      const valText = extractCleanElementText(valueEl);
      processPair(keyText, valText, testId);
    }

    // Definition list (<dl>) fallback for alternate category templates
    const dts = doc.querySelectorAll('dl dt') || [];
    for (const dt of dts) {
      const dd = dt?.nextElementSibling;
      if (dd && dd.tagName === 'DD') {
        processPair(extractCleanElementText(dt), extractCleanElementText(dd));
      }
    }

    return { coreOverrides, attributes: mergeDynamicAttributes([attributes]) };
  }

  function extractDomBreadcrumbs(doc) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    const selectors = [
      'nav[aria-label*="breadcrumb" i] a',
      '[data-testid="breadcrumbs"] a',
      '.breadcrumbs a',
      '[itemtype*="BreadcrumbList"] [itemprop="name"]',
    ];

    for (const sel of selectors) {
      const nodes = doc.querySelectorAll(sel) || [];
      if (nodes.length === 0) continue;
      const parts = [];
      for (const node of nodes) {
        const txt = extractCleanElementText(node);
        if (txt && parts[parts.length - 1] !== txt) {
          parts.push(txt);
        }
      }
      const filtered = filterRootBreadcrumbs(parts);
      if (filtered.length > 0) return filtered.join(' > ');
    }
    return null;
  }

  function extractFromDom(doc, win) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;

    const origin = win?.location?.origin || 'https://www.vinted.com';
    const photos = [];
    const domNodes = doc.querySelectorAll(
      '.item-photos img, [data-testid="item-photos"] img, [data-testid*="item-photo"] img, [class*="item-photos"] img, [class*="ItemPhotos"] img, figure img, a[href*="vinted.net/t/"], a[href*="vinted.net/tc/"]'
    );

    for (const el of domNodes) {
      const srcset = el.getAttribute?.('srcset');
      if (srcset) {
        photos.push(...parseSrcsetUrls(srcset));
      }
      const raw = el.getAttribute?.('href') || el.currentSrc || el.src || el.getAttribute?.('data-src');
      const decoded = decodeEscapedUrl(raw || '');
      if (isVintedCdnImageUrl(decoded)) {
        const score = getResolutionScore(decoded);
        photos.push({ url: decoded, score, isFullSize: score >= 9000 });
      }
    }

    const { coreOverrides, attributes } = extractDomAttributeRows(doc);

    const title = extractTextBySelectors(doc, [
      '.details-list--main-info h1',
      '[data-testid="item-title"]',
      'h1',
    ]);

    const price = extractTextBySelectors(doc, [
      '[data-testid="total-combined-price"]',
      '[data-testid="item-price"]',
      '.item-price',
    ]);

    const brand =
      coreOverrides.brand ||
      extractRowValueByTestId(doc, 'item-attributes-brand') ||
      extractTextBySelectors(doc, [
        '[data-testid="item-attributes-brand"] [itemprop="name"]',
        '[itemprop="brand"]',
      ]);

    const size =
      coreOverrides.size ||
      extractRowValueByTestId(doc, 'item-attributes-size') ||
      extractTextBySelectors(doc, [
        '[itemprop="size"]',
      ]);

    const condition =
      coreOverrides.condition ||
      formatConditionValue(
        extractRowValueByTestId(doc, 'item-attributes-status') ||
        extractRowValueByTestId(doc, 'item-attributes-condition') ||
        extractTextBySelectors(doc, [
          '[itemprop="status"]',
          '[itemprop="itemCondition"]',
        ])
      );

    const location =
      coreOverrides.location ||
      extractRowValueByTestId(doc, 'item-attributes-location') ||
      extractTextBySelectors(doc, [
        '[data-testid="seller-location"]',
        '.seller-location',
        '[data-testid="item-details-location"]',
        '[data-testid="user-location"]',
      ]);

    const category = coreOverrides.category || extractDomBreadcrumbs(doc);

    let description = null;
    for (const sel of [
      '[itemprop="description"]',
      '[data-testid="item-description"]',
      '.u-text-wrap',
      '.web_ui__Text__format',
    ]) {
      const el = doc.querySelector(sel);
      if (el) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll?.('button').forEach((btn) => btn.remove());
        const txt = (clone.innerText || clone.textContent || '').trim();
        if (txt && txt.length >= 5) {
          description = txt.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
          break;
        }
      }
    }

    return {
      title,
      price,
      brand,
      size,
      condition,
      category,
      location,
      description,
      attributes,
      user: extractSellerFromDom(doc, origin),
      photos,
      source: 'dom',
    };
  }

  /**
   * Multi-stage item & photo orchestrator:
   * 1. Next.js RSC Flight (`__next_f`) and `#__NEXT_DATA__`
   * 2. Seller public wardrobe API fallback (if missing or low-res only)
   * 3. JSON-LD + rendered DOM fallback
   */
  async function extractItemPayload({
    doc = typeof document !== 'undefined' ? document : null,
    win = typeof window !== 'undefined' ? window : null,
    itemId,
    includeAvatar = INCLUDE_AVATAR,
    fetchImpl,
  } = {}) {
    const resolvedItemId = itemId || extractItemIdFromUrl(win?.location?.pathname || '');
    const origin = win?.location?.origin || '';

    const flightChunks = extractFlightTextChunks(doc, win);
    let primary = parseItemFromFlightChunks(flightChunks, resolvedItemId);
    if (!primary) {
      primary = parseItemFromNextData(doc, resolvedItemId);
    }

    const domData = extractFromDom(doc, win) || { user: {}, photos: [] };
    const jsonLdData = extractFromJsonLd(doc, resolvedItemId) || { photos: [] };

    const sellerId = primary?.user?.id || domData.user?.id || null;
    const hasFullSizePrimary = primary?.photos?.some((p) => p.isFullSize) || false;

    let wardrobeData = null;
    if (sellerId && (!primary || primary.photos.length === 0 || !hasFullSizePrimary)) {
      wardrobeData = await fetchItemFromWardrobeApi(sellerId, resolvedItemId, origin, fetchImpl);
    }

    const avatarUrl =
      wardrobeData?.user?.photoUrl ||
      primary?.user?.photoUrl ||
      domData.user?.photoUrl ||
      null;
    const avatarToken = extractImageToken(avatarUrl);

    // Combine structured sources in priority order; only mix in JSON-LD/DOM photos if structured sources returned none
    const structuredCandidates = [
      ...(wardrobeData?.photos || []),
      ...(primary?.photos || []),
    ];
    const allCandidates = structuredCandidates.length > 0
      ? structuredCandidates
      : [...jsonLdData.photos, ...(domData.photos || [])];

    if (structuredCandidates.length === 0) {
      console.info(`${LOG_PREFIX} Using JSON-LD/DOM photo fallback for item ${resolvedItemId}.`);
    }

    let mergedPhotos = mergePhotoCandidates(allCandidates, { includeAvatar, avatarToken });
    if (includeAvatar && avatarUrl && isVintedCdnImageUrl(avatarUrl)) {
      const hasAvatar = avatarToken && mergedPhotos.some((p) => extractImageToken(p.url) === avatarToken);
      if (!hasAvatar) {
        mergedPhotos = [
          ...mergedPhotos,
          { url: avatarUrl, score: getResolutionScore(avatarUrl), isFullSize: getResolutionScore(avatarUrl) >= 9000 },
        ];
      }
    }

    const pickField = (...vals) => vals.find((v) => typeof v === 'string' && v.trim()) || null;
    const mergedAttributes = mergeDynamicAttributes([
      primary?.attributes,
      wardrobeData?.attributes,
      domData.attributes,
    ]);

    return {
      itemId: resolvedItemId,
      title: pickField(primary?.title, wardrobeData?.title, jsonLdData.title, domData.title) || 'No title',
      price: pickField(primary?.price, wardrobeData?.price, jsonLdData.price, domData.price) || 'N/A',
      brand: pickField(primary?.brand, wardrobeData?.brand, jsonLdData.brand, domData.brand) || 'N/A',
      size: pickField(primary?.size, wardrobeData?.size, domData.size) || 'N/A',
      condition: pickField(primary?.condition, wardrobeData?.condition, domData.condition, jsonLdData.condition) || 'N/A',
      category: pickField(primary?.category, wardrobeData?.category, jsonLdData.category, domData.category) || null,
      description: pickField(primary?.description, wardrobeData?.description, jsonLdData.description, domData.description) || 'No description',
      location: pickField(primary?.location, wardrobeData?.location, domData.location) || 'Unknown',
      attributes: mergedAttributes,
      user: {
        id: pickField(primary?.user?.id, wardrobeData?.user?.id, domData.user?.id) || 'Unknown',
        name: pickField(primary?.user?.name, wardrobeData?.user?.name, domData.user?.name) || 'Unknown',
        photoUrl: avatarUrl,
      },
      photos: mergedPhotos,
      sourcesUsed: [
        primary?.source,
        wardrobeData?.source,
        structuredCandidates.length === 0 ? (jsonLdData.photos.length ? 'json_ld' : 'dom') : null,
      ].filter(Boolean),
    };
  }

  /**
   * Build the `info.txt` content string from normalized item metadata, including
   * Category (when available) and all deduplicated dynamic custom attributes.
   */
  function buildInfoTxt(itemData, pageUrl = '') {
    const data = itemData && typeof itemData === 'object' ? itemData : {};
    const sellerId = data?.user?.id || 'Unknown';
    let sellerUrl = 'Unknown';
    if (sellerId !== 'Unknown' && pageUrl) {
      try {
        sellerUrl = `${new URL(pageUrl).origin}/member/${sellerId}`;
      } catch {
        sellerUrl = `/member/${sellerId}`;
      }
    }

    const lines = [
      `Title: ${data.title || 'No title'}`,
      `Price: ${data.price || 'N/A'}`,
      `Brand: ${data.brand || 'N/A'}`,
      `Size: ${data.size || 'N/A'}`,
      `Condition: ${data.condition || 'N/A'}`,
      `Location: ${data.location || 'Unknown'}`,
    ];

    if (typeof data.category === 'string' && data.category.trim()) {
      lines.push(`Category: ${data.category.trim()}`);
    }

    const safeAttributes = mergeDynamicAttributes([data.attributes]);
    for (const attr of safeAttributes) {
      lines.push(`${attr.key}: ${attr.value}`);
    }

    lines.push(
      `URL Seller: ${sellerUrl}`,
      `URL: ${pageUrl || 'Unknown'}`,
      ``,
      `Description:`,
      `${data.description || 'No description'}`,
      ``,
      `User Name: ${data?.user?.name || 'Unknown'}`,
      `User ID: ${sellerId}`,
      `Item ID: ${data.itemId || 'item'}`
    );

    return lines.join('\n');
  }

  function extractItemIdFromUrl(pathname) {
    const path = pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '');
    const m = String(path).match(/\/items\/(\d+)/);
    return m ? m[1] : 'item';
  }

  // ====== FETCH, CONVERSION & SAVE PIPELINE ======

  function parseHeaderContentType(responseHeaders) {
    if (!responseHeaders || typeof responseHeaders !== 'string') return '';
    const match = responseHeaders.match(/^content-type:\s*([^\r\n;]+)/im);
    return match ? match[1].trim().toLowerCase() : '';
  }

  /**
   * Fetch image binary blob via `GM_xmlhttpRequest` (bypassing CDN CORS tainting)
   * with exponential backoff and proper timeout handling.
   */
  async function fetchBlobWithRetries(url, retries = 3, timeout = 60000) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const result = await new Promise((resolve, reject) => {
          GM_xmlhttpRequest({
            method: 'GET',
            url,
            responseType: 'blob',
            timeout,
            onload: (r) => {
              if (r.status >= 200 && r.status < 300 && r.response && r.response.size > 0) {
                resolve({
                  blob: r.response,
                  headerMime: parseHeaderContentType(r.responseHeaders),
                });
              } else {
                reject(new Error(`HTTP ${r.status || 'empty response'}`));
              }
            },
            onerror: () => reject(new Error('Network error')),
            ontimeout: () => reject(new Error('Request timed out')),
          });
        });
        return result;
      } catch (err) {
        if (attempt === retries) throw err;
        const backoffMs = 500 * Math.pow(2, attempt);
        console.warn(`${LOG_PREFIX} Retry ${attempt + 1}/${retries} for ${url} after error: ${err.message}`);
        await new Promise((res) => setTimeout(res, backoffMs));
      }
    }
  }

  /**
   * Convert an image blob to `jpg`, `png`, or `webp` using an offscreen `<canvas>`.
   */
  function blobToDesiredFormat(blob, format = 'jpg', quality = 0.92) {
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          const ctx = canvas.getContext('2d');
          const mime = normalizeTargetMime(format);
          if (mime === 'image/jpeg') {
            // Paint white backdrop so transparent PNG/WEBP images do not turn black in JPEG
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          canvas.toBlob(
            (converted) => {
              URL.revokeObjectURL(objUrl);
              if (converted) resolve(converted);
              else reject(new Error('Canvas toBlob returned null'));
            },
            mime,
            mime === 'image/png' ? undefined : quality
          );
        } catch (e) {
          URL.revokeObjectURL(objUrl);
          reject(e);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Image decode error'));
      };
      img.src = objUrl;
    });
  }

  /**
   * Detect actual downloaded binary MIME type and convert if needed, guaranteeing
   * the returned file extension matches the final blob's actual format.
   */
  async function prepareImageBlob(blob, headerMime = '', desiredFormat = IMAGE_SAVE_FORMAT) {
    let headBytes = null;
    try {
      const slice = blob.slice(0, 16);
      headBytes = new Uint8Array(await slice.arrayBuffer());
    } catch {
      headBytes = null;
    }

    const actualMime = sniffImageMime(headBytes, blob.type || headerMime);
    const targetMime = normalizeTargetMime(desiredFormat);

    if (actualMime === targetMime) {
      return { blob, mime: actualMime, ext: mimeToExtension(actualMime) };
    }

    try {
      const converted = await blobToDesiredFormat(blob, desiredFormat, 0.92);
      return { blob: converted, mime: targetMime, ext: mimeToExtension(targetMime) };
    } catch (err) {
      console.warn(`${LOG_PREFIX} Format conversion (${actualMime} -> ${targetMime}) failed, keeping original:`, err);
      return { blob, mime: actualMime, ext: mimeToExtension(actualMime) };
    }
  }

  function triggerBrowserDownload(blob, filename) {
    const urlObj = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = urlObj;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(urlObj);
      a.remove();
    }, 5000);
  }

  async function processAndSave(itemData, btn) {
    const urls = (itemData.photos || []).map((p) => p.url);
    const baseName = formatName(NAMING_FORMAT, itemData.user, itemData.itemId, itemData.title);
    const infoText = CREATE_INFO_TXT ? buildInfoTxt(itemData, window.location.href) : null;

    const zipWriter = USE_ZIP ? new zip.ZipWriter(new zip.BlobWriter('application/zip')) : null;
    if (CREATE_INFO_TXT) {
      if (USE_ZIP) {
        await zipWriter.add(`${baseName}.txt`, new zip.TextReader(infoText));
      } else {
        triggerBrowserDownload(new Blob([infoText], { type: 'text/plain;charset=utf-8' }), `${baseName}.txt`);
      }
    }

    let downloaded = 0;
    for (let i = 0; i < urls.length; i++) {
      if (btn) {
        btn.classList.add('vdl-btn-progress');
        btn.innerHTML = `${VDL_SPINNER_SVG}<span>${i + 1}/${urls.length}</span>`;
      }
      try {
        const { blob, headerMime } = await fetchBlobWithRetries(urls[i], 3, 60000);
        const prepared = await prepareImageBlob(blob, headerMime, IMAGE_SAVE_FORMAT);
        const index = String(downloaded + 1).padStart(2, '0');
        const filename = `${baseName}_${index}.${prepared.ext}`;

        if (USE_ZIP) {
          await zipWriter.add(filename, new zip.BlobReader(prepared.blob));
        } else {
          triggerBrowserDownload(prepared.blob, filename);
        }
        downloaded++;
      } catch (err) {
        console.warn(`${LOG_PREFIX} Failed photo ${i + 1}/${urls.length}:`, err);
      }
    }

    if (downloaded === 0) {
      if (zipWriter) {
        try { await zipWriter.close(); } catch { /* ignore */ }
      }
      return 0;
    }

    if (USE_ZIP) {
      if (btn) btn.innerHTML = `${VDL_SPINNER_SVG}<span>ZIP...</span>`;
      const finalBlob = await zipWriter.close();
      triggerBrowserDownload(finalBlob, `${baseName}.zip`);
    }

    return downloaded;
  }

  // ====== UI & SPA ROUTING ======

  function findPhotoContainer(doc) {
    return (
      doc.querySelector('.item-photos') ||
      doc.querySelector('[data-testid="item-photos"]') ||
      doc.querySelector('[class*="item-photos"]') ||
      doc.querySelector('[class*="ItemPhotos"]') ||
      doc.querySelector('.item-description') ||
      doc.querySelector('[data-testid="item-description"]')
    );
  }

  function mountOrUpgradeButton() {
    const currentItemId = extractItemIdFromUrl(window.location.pathname);
    const container = findPhotoContainer(document);
    let btn = document.getElementById('vdl-item-btn');

    if (btn && btn.getAttribute('data-item-id') === currentItemId) {
      // Upgrade fallback fixed button into photo container once React mounts it
      if (container && btn.classList.contains('vdl-btn-fixed')) {
        container.style.setProperty('position', 'relative', 'important');
        btn.classList.remove('vdl-btn-fixed');
        btn.classList.add('vdl-btn-float');
        container.prepend(btn);
      }
      return;
    }

    if (btn) btn.remove();

    btn = document.createElement('button');
    btn.id = 'vdl-item-btn';
    btn.type = 'button';
    btn.title = 'Download Vinted images';
    btn.setAttribute('data-item-id', currentItemId);
    btn.innerHTML = VDL_ICON_IMG;

    if (container) {
      container.style.setProperty('position', 'relative', 'important');
      btn.className = 'vdl-btn vdl-btn-float';
      btn.style.setProperty('border', '2px solid #63b3be', 'important');
      container.prepend(btn);
    } else {
      btn.className = 'vdl-btn vdl-btn-fixed';
      btn.style.setProperty('border', '2px solid #63b3be', 'important');
      document.body.appendChild(btn);
    }

    btn.onclick = async (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      btn.disabled = true;
      btn.classList.add('vdl-btn-progress');
      btn.innerHTML = `${VDL_SPINNER_SVG}<span>...</span>`;

      try {
        const itemData = await extractItemPayload({
          doc: document,
          win: window,
          itemId: extractItemIdFromUrl(window.location.pathname),
          includeAvatar: INCLUDE_AVATAR,
        });

        if (!itemData.photos || itemData.photos.length === 0) {
          console.error(`${LOG_PREFIX} No images found for item ${itemData.itemId}. Sources checked:`, itemData.sourcesUsed);
          alert('No images found on this listing.');
          btn.classList.remove('vdl-btn-progress');
          btn.innerHTML = VDL_ICON_IMG;
          btn.disabled = false;
          return;
        }

        const count = await processAndSave(itemData, btn);
        if (count > 0) {
          btn.classList.add('vdl-btn-progress');
          btn.innerHTML = `${VDL_TICK_SVG}<span>Done! (${count})</span>`;
        } else {
          btn.classList.add('vdl-btn-progress');
          btn.innerHTML = `<span>Failed (0/${itemData.photos.length})</span>`;
          console.error(`${LOG_PREFIX} All ${itemData.photos.length} image downloads failed.`);
        }
      } catch (err) {
        console.error(`${LOG_PREFIX} Unexpected error during download:`, err);
        btn.classList.add('vdl-btn-progress');
        btn.innerHTML = `<span>Error</span>`;
      }

      setTimeout(() => {
        if (!document.body.contains(btn)) return;
        btn.innerHTML = VDL_ICON_IMG;
        btn.classList.remove('vdl-btn-progress');
        btn.disabled = false;
      }, DONE_TIMEOUT);
    };
  }

  let lastPathname = '';

  function route() {
    const pathname = window.location.pathname || '';
    const isItemPage = /\/items\/\d+/.test(pathname);
    const existingBtn = document.getElementById('vdl-item-btn');

    if (!isItemPage) {
      if (existingBtn) existingBtn.remove();
      lastPathname = pathname;
      return;
    }

    const currentItemId = extractItemIdFromUrl(pathname);
    if (existingBtn && existingBtn.getAttribute('data-item-id') !== currentItemId) {
      existingBtn.remove();
    }

    lastPathname = pathname;
    mountOrUpgradeButton();
  }

  function installSpaHooks() {
    if (window.__imagintedSpaHooked) return;
    window.__imagintedSpaHooked = true;

    const notifyRoute = () => window.dispatchEvent(new Event('imaginted:locationchange'));

    const origPushState = history.pushState;
    history.pushState = function (...args) {
      const ret = origPushState.apply(this, args);
      notifyRoute();
      return ret;
    };

    const origReplaceState = history.replaceState;
    history.replaceState = function (...args) {
      const ret = origReplaceState.apply(this, args);
      notifyRoute();
      return ret;
    };

    window.addEventListener('popstate', notifyRoute);
    window.addEventListener('hashchange', notifyRoute);
    window.addEventListener('imaginted:locationchange', () => {
      if (window.location.pathname !== lastPathname) {
        route();
      }
    });
  }

  function bootstrapBrowserUi() {
    const style = document.createElement('style');
    style.innerHTML = `
      @keyframes vdl-spin{100%{transform:rotate(360deg)}}
      .vdl-btn{background-color:rgba(136,201,209,0.9)!important;color:white!important;padding:0!important;border-radius:6px!important;cursor:pointer!important;z-index:99999!important;display:flex!important;align-items:center!important;justify-content:center!important;width:36px!important;height:36px!important;min-width:36px!important;max-width:36px!important;box-sizing:border-box!important;transition:background-color 0.18s ease,border-color 0.18s ease,box-shadow 0.18s ease,transform 0.12s ease;border:2px solid rgba(99,179,190,0.6)!important;-webkit-appearance:none!important;outline:none!important;will-change:background-color,border-color,box-shadow}
      .vdl-btn:hover{background-color:rgba(136,201,209,1)!important;border-color:rgba(99,179,190,1)!important;box-shadow:0 6px 14px rgba(99,179,190,0.12)!important;transform:translateY(-1px)}
      .vdl-btn-progress{background-color:rgba(136,201,209,1)!important;border-color:rgba(99,179,190,1)!important;box-shadow:0 6px 14px rgba(99,179,190,0.12)!important;padding:0 12px!important;gap:8px!important;width:auto!important;min-width:110px!important;max-width:none!important}
      .vdl-btn:disabled{background-color:rgba(136,201,209,1)!important;cursor:not-allowed!important;border-color:rgba(99,179,190,1)!important;box-shadow:none!important}
      .vdl-btn-float{position:absolute!important;top:10px!important;left:10px!important}
      .vdl-btn-fixed{position:fixed!important;bottom:24px!important;right:24px!important;box-shadow:0 4px 12px rgba(0,0,0,0.25)!important}
      .item-photos{position:relative!important}
    `;
    document.head.appendChild(style);

    installSpaHooks();

    let routeTimer = null;
    const observer = new MutationObserver(() => {
      if (routeTimer) return;
      routeTimer = setTimeout(() => {
        routeTimer = null;
        route();
      }, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    route();
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.head && document.body) {
    bootstrapBrowserUi();
  }

  // Export pure helpers when loaded in Node.js for unit testing
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      decodeEscapedUrl,
      isVintedCdnImageUrl,
      extractImageToken,
      getResolutionScore,
      selectBestPhotoUrl,
      mergePhotoCandidates,
      sanitizeFilename,
      formatName,
      sniffImageMime,
      mimeToExtension,
      extractFlightTextChunks,
      extractBalancedJsonObject,
      parseItemFromFlightChunks,
      parseItemFromNextData,
      normalizeVintedItem,
      formatAttributeValue,
      formatTimestampValue,
      formatConditionValue,
      mergeDynamicAttributes,
      extractDomAttributeRows,
      extractDomBreadcrumbs,
      fetchItemFromWardrobeApi,
      extractFromJsonLd,
      parseSrcsetUrls,
      extractFromDom,
      extractItemPayload,
      buildInfoTxt,
      extractItemIdFromUrl,
    };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
