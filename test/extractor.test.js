'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Imaginted = require('../Imaginted-Vinted_Image_Grabber-1.0.user.js');

function createMockElement(opts = {}) {
  const attrs = opts.attrs || {};
  const selectorMap = opts.selectorMap || {};
  return {
    tagName: (opts.tagName || 'DIV').toUpperCase(),
    textContent: opts.textContent || '',
    innerText: opts.innerText ?? opts.textContent ?? '',
    src: opts.src || attrs.src || '',
    currentSrc: opts.currentSrc || '',
    href: opts.href || attrs.href || '',
    parentElement: opts.parentElement || null,
    children: opts.children || [],
    nextElementSibling: opts.nextElementSibling || null,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
    },
    querySelector(sel) {
      if (Object.prototype.hasOwnProperty.call(selectorMap, sel)) {
        return selectorMap[sel];
      }
      return opts.querySelector ? opts.querySelector(sel) : null;
    },
    querySelectorAll(sel) {
      return opts.querySelectorAll ? opts.querySelectorAll(sel) : [];
    },
    closest() {
      return opts.closestEl || null;
    },
    cloneNode() {
      return createMockElement(opts);
    },
  };
}

function createDomAttrRow({ testId = '', label, value, useChildrenOnly = false }) {
  const labelEl = createMockElement({ tagName: 'DIV', textContent: label });
  const valueEl = createMockElement({
    tagName: 'DIV',
    textContent: value,
    attrs: testId ? { 'data-testid': `${testId}--val` } : {},
  });
  const selectorMap = useChildrenOnly
    ? {}
    : {
        '.details-list__item-title': labelEl,
        '.details-list__item-value': valueEl,
        ...(testId ? { [`[data-testid="${testId}--val"]`]: valueEl, '[data-testid$="--val"]': valueEl } : {}),
      };
  return createMockElement({
    tagName: 'DIV',
    attrs: testId ? { 'data-testid': testId } : {},
    children: [labelEl, valueEl],
    selectorMap,
  });
}

function createMockDocument({ scripts = [], ldJsonScripts = [], nextData = null, selectors = {}, selectorAllMap = {} } = {}) {
  return {
    body: createMockElement({ tagName: 'BODY' }),
    getElementById(id) {
      if (id === '__NEXT_DATA__' && nextData) {
        return createMockElement({ tagName: 'SCRIPT', textContent: JSON.stringify(nextData) });
      }
      return null;
    },
    querySelector(sel) {
      return selectors[sel] || null;
    },
    querySelectorAll(sel) {
      if (sel === 'script') {
        return scripts.map((textContent) => createMockElement({ tagName: 'SCRIPT', textContent }));
      }
      if (sel === 'script[type="application/ld+json"]') {
        return ldJsonScripts.map((obj) =>
          createMockElement({
            tagName: 'SCRIPT',
            textContent: typeof obj === 'string' ? obj : JSON.stringify(obj),
          })
        );
      }
      if (selectorAllMap[sel]) {
        return selectorAllMap[sel];
      }
      // Support composite gallery selector lookup
      for (const [key, val] of Object.entries(selectorAllMap)) {
        if (sel.includes(key)) return val;
      }
      return [];
    },
  };
}

test('1. Parses Next.js RSC Flight self.__next_f.push payloads for targetItemId only', () => {
  const targetId = '5589012345';
  const unrelatedId = '9999999999';

  const flightPayloadObj = [
    '$',
    '$L18',
    null,
    {
      recommendedItems: [
        {
          id: Number(unrelatedId),
          title: 'Unrelated Jacket',
          photos: [
            {
              full_size_url: 'https://images1.vinted.net/t/03_unrelated_tok/1700000001.jpeg?s=dead0001',
            },
          ],
        },
      ],
      item: {
        id: Number(targetId),
        title: 'Vintage Wool Coat',
        description: 'Warm wool coat in great shape.\nNo stains.',
        price: { amount: '45.00', currency_code: 'EUR' },
        brand_title: 'Cos',
        size_title: 'M / 38',
        status: 'Very good',
        city: 'Bucharest',
        country: 'Romania',
        user: {
          id: 1234567,
          login: 'ana_vintage',
          photo: {
            url: 'https://images1.vinted.net/t/01_avatar_tok/f800/1700000000.jpeg?s=av112233',
          },
        },
        photos: [
          {
            id: 1,
            url: 'https://images1.vinted.net/t/03_item_tok1/f800/1700000010.jpeg?s=aa11bb22',
            full_size_url: 'https://images1.vinted.net/t/03_item_tok1/1700000010.jpeg?s=ff99ee88&x=1',
            thumbnails: [
              {
                type: 'thumb310',
                url: 'https://images1.vinted.net/tc/03_item_tok1/310x430/1700000010.jpeg?s=310sig',
                width: 310,
                height: 430,
              },
            ],
          },
          {
            id: 2,
            url: 'https://images1.vinted.net/t/03_item_tok2/f800/1700000020.jpeg?s=cc33dd44',
            full_size_url: 'https://images1.vinted.net/t/03_item_tok2/1700000020.jpeg?s=ee77ff66',
          },
        ],
      },
    },
  ];

  // Encode as Next.js Flight row inside self.__next_f.push([1, "..."]) with \u0026 escaping
  const flightRow = `1a:${JSON.stringify(flightPayloadObj).replace(/&/g, '\\u0026')}\n`;
  const scriptTag = `self.__next_f.push([1,${JSON.stringify(flightRow)}])`;

  const doc = createMockDocument({ scripts: [scriptTag] });
  const chunks = Imaginted.extractFlightTextChunks(doc, {});
  assert.equal(chunks.length, 1);

  const parsed = Imaginted.parseItemFromFlightChunks(chunks, targetId);
  assert.ok(parsed);
  assert.equal(parsed.itemId, targetId);
  assert.equal(parsed.title, 'Vintage Wool Coat');
  assert.equal(parsed.price, '45.00 EUR');
  assert.equal(parsed.brand, 'Cos');
  assert.equal(parsed.size, 'M / 38');
  assert.equal(parsed.condition, 'Very good');
  assert.equal(parsed.location, 'Bucharest, Romania');
  assert.equal(parsed.user.id, '1234567');
  assert.equal(parsed.user.name, 'ana_vintage');
  assert.equal(parsed.photos.length, 2);
  assert.equal(
    parsed.photos[0].url,
    'https://images1.vinted.net/t/03_item_tok1/1700000010.jpeg?s=ff99ee88&x=1'
  );
  assert.equal(
    parsed.photos[1].url,
    'https://images1.vinted.net/t/03_item_tok2/1700000020.jpeg?s=ee77ff66'
  );
});

test('2. Preserves signed /t/ and /tc/ CDN URLs and ?s= signatures verbatim', () => {
  const signedT = 'https://images1.vinted.net/t/03_00a1b_xyz/f1600/1710000000.jpeg?s=a1b2c3d4e5f6';
  const signedTc = 'https://images2.vinted.net/tc/03_00a1b_xyz/310x430/1710000000.jpeg?s=9988776655';

  assert.equal(Imaginted.isVintedCdnImageUrl(signedT), true);
  assert.equal(Imaginted.isVintedCdnImageUrl(signedTc), true);
  assert.equal(Imaginted.extractImageToken(signedT), '03_00a1b_xyz');
  assert.equal(Imaginted.extractImageToken(signedTc), '03_00a1b_xyz');

  const decoded = Imaginted.decodeEscapedUrl(
    'https:\\/\\/images1.vinted.net\\/t\\/03_00a1b_xyz\\/1710000000.jpeg?s=a1b2c3d4\\u0026v=2'
  );
  assert.equal(
    decoded,
    'https://images1.vinted.net/t/03_00a1b_xyz/1710000000.jpeg?s=a1b2c3d4&v=2'
  );
});

test('3. Resolution ranking never downgrades full_size_url to /f800/ or /310x430/', () => {
  const full = 'https://images1.vinted.net/t/03_tokA/1710000000.jpeg?s=fullsig';
  const f1600 = 'https://images1.vinted.net/t/03_tokA/f1600/1710000000.jpeg?s=1600sig';
  const f800 = 'https://images1.vinted.net/t/03_tokA/f800/1710000000.jpeg?s=800sig';
  const tc310 = 'https://images1.vinted.net/tc/03_tokA/310x430/1710000000.jpeg?s=310sig';

  assert.ok(Imaginted.getResolutionScore(full) > Imaginted.getResolutionScore(f1600));
  assert.ok(Imaginted.getResolutionScore(f1600) > Imaginted.getResolutionScore(f800));
  assert.ok(Imaginted.getResolutionScore(f800) > Imaginted.getResolutionScore(tc310));

  // Even when /f800/ appears AFTER full_size_url, full_size_url must win!
  const merged = Imaginted.mergePhotoCandidates([full, f800, tc310]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].url, full);

  // And when /f1600/ appears after /f800/, /f1600/ wins!
  const merged2 = Imaginted.mergePhotoCandidates([tc310, f800, f1600]);
  assert.equal(merged2.length, 1);
  assert.equal(merged2[0].url, f1600);
});

test('4. Seller Wardrobe API fallback upgrades f800 photos and rescues SPA items, handles 403', async () => {
  const targetId = '77112233';
  const flightF800Only = `self.__next_f.push([1,${JSON.stringify(
    `2:${JSON.stringify({
      id: Number(targetId),
      title: 'Linen Shirt',
      user: { id: 889900, login: 'mario' },
      photos: [
        {
          url: 'https://images1.vinted.net/t/04_shirt_tok/f800/1720000000.jpeg?s=lowsig',
        },
      ],
    })}\n`
  )}])`;

  const doc = createMockDocument({ scripts: [flightF800Only] });
  const win = {
    location: {
      origin: 'https://www.vinted.it',
      pathname: `/items/${targetId}-linen-shirt`,
    },
  };

  let requestedUrl = null;
  let requestedOpts = null;
  const mockFetch = async (url, opts) => {
    requestedUrl = url;
    requestedOpts = opts;
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          items: [
            {
              id: Number(targetId),
              title: 'Linen Shirt',
              brand_title: 'Zara',
              size_title: 'L',
              status: 'New with tags',
              photos: [
                {
                  url: 'https://images1.vinted.net/t/04_shirt_tok/f800/1720000000.jpeg?s=lowsig',
                  full_size_url: 'https://images1.vinted.net/t/04_shirt_tok/1720000000.jpeg?s=highsig',
                },
              ],
            },
          ],
          pagination: { total_pages: 1 },
        };
      },
    };
  };

  const result = await Imaginted.extractItemPayload({
    doc,
    win,
    itemId: targetId,
    includeAvatar: false,
    fetchImpl: mockFetch,
  });

  assert.equal(requestedUrl, 'https://www.vinted.it/api/v2/users/889900/items?page=1&per_page=20');
  assert.equal(requestedOpts.credentials, 'include');
  assert.equal(result.photos.length, 1);
  assert.equal(
    result.photos[0].url,
    'https://images1.vinted.net/t/04_shirt_tok/1720000000.jpeg?s=highsig'
  );
  assert.equal(result.brand, 'Zara');
  assert.equal(result.size, 'L');
  assert.equal(result.condition, 'New with tags');

  // Graceful handling of 403 / DataDome block
  const blocked = await Imaginted.fetchItemFromWardrobeApi(
    '889900',
    targetId,
    'https://www.vinted.it',
    async () => ({ ok: false, status: 403 })
  );
  assert.equal(blocked, null);
});

test('5. JSON-LD + srcset parsing preserves ?s= and respects INCLUDE_AVATAR toggle', async () => {
  const itemId = '445566';
  const avatarUrl = 'https://images1.vinted.net/t/01_seller_av/f800/1700000001.jpeg?s=avsig';
  const srcsetStr =
    'https://images1.vinted.net/tc/03_dom_tok1/310x430/1700000002.jpeg?s=s1 310w, ' +
    'https://images1.vinted.net/t/03_dom_tok1/f1600/1700000002.jpeg?s=s2 1600w';

  const imgEl = createMockElement({
    tagName: 'IMG',
    src: 'https://images1.vinted.net/t/03_dom_tok1/f800/1700000002.jpeg?s=s0',
    attrs: { srcset: srcsetStr },
  });
  const avatarImg = createMockElement({ tagName: 'IMG', src: avatarUrl });
  const memberLink = createMockElement({
    tagName: 'A',
    attrs: { href: '/member/987654-seller' },
  });
  const profileNameEl = createMockElement({
    tagName: 'SPAN',
    textContent: 'seller_ro',
    parentElement: memberLink,
    closestEl: createMockElement({
      querySelector: () => avatarImg,
    }),
  });

  const doc = createMockDocument({
    ldJsonScripts: [
      {
        '@type': 'Product',
        name: 'Leather Boots',
        description: 'Classic black leather boots',
        url: `https://www.vinted.ro/items/${itemId}-leather-boots`,
        image: ['https://images1.vinted.net/t/03_dom_tok1/f800/1700000002.jpeg?s=s0'],
        offers: { price: '120.00', priceCurrency: 'RON' },
      },
    ],
    selectors: {
      '[data-testid="profile-username"]': profileNameEl,
      'a[href*="/member/"], a[href*="/members/"]': memberLink,
    },
    selectorAllMap: {
      '.item-photos img': [imgEl],
    },
  });

  const win = { location: { origin: 'https://www.vinted.ro', pathname: `/items/${itemId}` } };

  const withoutAvatar = await Imaginted.extractItemPayload({
    doc,
    win,
    itemId,
    includeAvatar: false,
    fetchImpl: async () => ({ ok: false, status: 403 }),
  });
  assert.equal(withoutAvatar.photos.length, 1);
  assert.equal(
    withoutAvatar.photos[0].url,
    'https://images1.vinted.net/t/03_dom_tok1/f1600/1700000002.jpeg?s=s2'
  );
  assert.equal(withoutAvatar.price, '120.00 RON');

  const withAvatar = await Imaginted.extractItemPayload({
    doc,
    win,
    itemId,
    includeAvatar: true,
    fetchImpl: async () => ({ ok: false, status: 403 }),
  });
  assert.equal(withAvatar.photos.length, 2);
  assert.equal(withAvatar.photos[1].url, avatarUrl);
});

test('6. Filename sanitization and magic-byte MIME sniffing match output extensions', () => {
  assert.equal(
    Imaginted.sanitizeFilename('  Coat: "Zara" / Size <M>? *  '),
    'Coat_Zara_Size_M'
  );
  assert.equal(
    Imaginted.sanitizeFilename('Șapcă neagră 100%'),
    'Șapcă_neagră_100%'
  );
  assert.equal(
    Imaginted.formatName('Vinted/{seller}:{itemId}*{title}', { name: 'ana/1' }, '123', 'Hat?'),
    'Vintedana1123Hat'
  );

  // Magic byte detection
  const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);

  assert.equal(Imaginted.sniffImageMime(webpBytes, ''), 'image/webp');
  assert.equal(Imaginted.mimeToExtension('image/webp'), 'webp');
  assert.equal(Imaginted.sniffImageMime(pngBytes, ''), 'image/png');
  assert.equal(Imaginted.mimeToExtension('image/png'), 'png');
  assert.equal(Imaginted.sniffImageMime(jpgBytes, ''), 'image/jpeg');
  assert.equal(Imaginted.mimeToExtension('image/jpeg'), 'jpg');
});

test('7. Category-specific listing (book/school supply) extracts dynamic attributes, multi-values, and category without Size', async () => {
  const itemId = '88442211';
  const flightItem = {
    id: Number(itemId),
    title: 'Clean Code Study Bundle & Binder',
    description: 'Includes hardcover book plus plastic-coated study dividers.',
    price: { amount: '18.50', currency_code: 'EUR' },
    brand_title: 'Prentice Hall',
    size_title: '',
    status_id: 2,
    status: 'Very good',
    catalog_branch_title: 'Entertainment > Books > Non-fiction',
    created_at_ts: '2026-12-10T14:22:00Z',
    city: 'Cluj-Napoca',
    country_title: 'Romania',
    item_attributes: [
      { code: 'material', title: 'Material', values: ['Plastic', 'Paper'] },
      { code: 'color', title: 'Colour', values: [{ title: 'Blue' }, { title: 'White' }] },
      { code: 'isbn', title: 'ISBN', value: '978-0132350884' },
      { code: 'author', title: 'Author', value: 'Robert C. Martin' },
      { code: 'language', title: 'Language', value: 'English' },
      // Duplicate core field inside item_attributes must NOT be repeated
      { code: 'brand', title: 'Brand', value: 'Prentice Hall' },
    ],
    user: { id: 551122, login: 'bookworm_ro' },
    photos: [
      {
        full_size_url: 'https://images1.vinted.net/t/03_book_tok1/1730000001.jpeg?s=booksig1',
      },
    ],
  };

  const scriptTag = `self.__next_f.push([1,${JSON.stringify(`9:${JSON.stringify({ item: flightItem })}\n`)}])`;
  const domRows = [
    createDomAttrRow({ testId: 'item-attributes-brand', label: 'Brand', value: 'Prentice Hall' }),
    createDomAttrRow({ testId: 'item-attributes-status', label: 'Condition', value: 'Very good' }),
    createDomAttrRow({ testId: 'item-attributes-material', label: 'Material', value: 'Plastic, Paper' }),
    createDomAttrRow({ testId: 'item-attributes-publisher', label: 'Publisher', value: 'Pearson' }),
    createDomAttrRow({ testId: 'item-attributes-upload_date', label: 'Uploaded', value: '4 days ago' }),
  ];

  const doc = createMockDocument({
    scripts: [scriptTag],
    selectorAllMap: {
      '[data-testid^="item-attributes-"]': domRows,
    },
  });
  const win = { location: { origin: 'https://www.vinted.ro', pathname: `/items/${itemId}` } };

  const data = await Imaginted.extractItemPayload({ doc, win, itemId, includeAvatar: false });
  const txt = Imaginted.buildInfoTxt(data, `https://www.vinted.ro/items/${itemId}`);

  assert.equal(data.brand, 'Prentice Hall');
  assert.equal(data.size, 'N/A');
  assert.equal(data.condition, 'Very good');
  assert.equal(data.location, 'Cluj-Napoca, Romania');
  assert.equal(data.category, 'Entertainment > Books > Non-fiction');

  assert.match(txt, /^Brand: Prentice Hall$/m);
  assert.match(txt, /^Size: N\/A$/m);
  assert.match(txt, /^Condition: Very good$/m);
  assert.match(txt, /^Location: Cluj-Napoca, Romania$/m);
  assert.match(txt, /^Category: Entertainment > Books > Non-fiction$/m);
  assert.match(txt, /^Material: Plastic, Paper$/m);
  assert.match(txt, /^Colour: Blue, White$/m);
  assert.match(txt, /^ISBN: 978-0132350884$/m);
  assert.match(txt, /^Author: Robert C\. Martin$/m);
  assert.match(txt, /^Language: English$/m);
  assert.match(txt, /^Uploaded: 2026-12-10 14:22 UTC$/m);
  assert.match(txt, /^Publisher: Pearson$/m);

  // Ensure Brand, Condition, Material, and Uploaded each appear only once
  assert.equal((txt.match(/^Brand:/gm) || []).length, 1);
  assert.equal((txt.match(/^Condition:/gm) || []).length, 1);
  assert.equal((txt.match(/^Material:/gm) || []).length, 1);
  assert.equal((txt.match(/^Uploaded:/gm) || []).length, 1);
  assert.equal(txt.includes('undefined'), false);
});

test('8. Standard clothing listing fixes Condition: Condition bug and deduplicates localized DOM attributes', async () => {
  const itemId = '66229900';
  // Simulate a listing where Flight has status_id only (no status text) and DOM renders localized details rows
  const flightItem = {
    id: Number(itemId),
    title: 'Merino Wool Sweater',
    description: 'Soft 100% merino wool knit.',
    price: { amount: '35.00', currency_code: 'EUR' },
    brand_title: 'Uniqlo',
    size_title: 'L',
    status_id: 2,
    color1: 'Navy',
    color2: 'Cream',
    materials: [{ title: 'Wool' }],
    user: { id: 334455, login: 'alex_fr', city: 'Lyon', country_title: 'France' },
    photos: [
      { full_size_url: 'https://images1.vinted.net/t/03_knit_tok1/1730000010.jpeg?s=knitsig' },
    ],
  };

  const scriptTag = `self.__next_f.push([1,${JSON.stringify(`5:${JSON.stringify({ item: flightItem })}\n`)}])`;
  const domRows = [
    createDomAttrRow({ testId: 'item-attributes-brand', label: 'Marque', value: 'Uniqlo', useChildrenOnly: true }),
    createDomAttrRow({ testId: 'item-attributes-size', label: 'Taille', value: 'L', useChildrenOnly: true }),
    createDomAttrRow({ testId: 'item-attributes-status', label: 'État', value: 'Très bon état', useChildrenOnly: true }),
    // Bogus row where label === value must be ignored
    createDomAttrRow({ testId: 'item-attributes-broken', label: 'Condition', value: 'Condition', useChildrenOnly: true }),
    // Localized Colour & Material must deduplicate against Flight's Colour & Material
    createDomAttrRow({ testId: 'item-attributes-color', label: 'Couleur', value: 'Bleu marine', useChildrenOnly: true }),
    createDomAttrRow({ testId: 'item-attributes-material', label: 'Matière', value: 'Laine', useChildrenOnly: true }),
    // Extra custom measurement attribute from DOM
    createDomAttrRow({ testId: 'item-attributes-measurements', label: 'Measurements', value: 'Chest 56 cm, Length 70 cm', useChildrenOnly: true }),
  ];

  const crumbs = [
    createMockElement({ tagName: 'A', textContent: 'Accueil' }),
    createMockElement({ tagName: 'A', textContent: 'Hommes' }),
    createMockElement({ tagName: 'A', textContent: 'Pulls' }),
  ];

  const doc = createMockDocument({
    scripts: [scriptTag],
    ldJsonScripts: [
      {
        '@type': 'Product',
        name: 'Merino Wool Sweater',
        url: `https://www.vinted.fr/items/${itemId}`,
        itemCondition: 'https://schema.org/UsedCondition',
      },
    ],
    selectorAllMap: {
      '[data-testid^="item-attributes-"]': domRows,
      '.breadcrumbs a': crumbs,
    },
  });
  const win = { location: { origin: 'https://www.vinted.fr', pathname: `/items/${itemId}` } };

  const data = await Imaginted.extractItemPayload({ doc, win, itemId, includeAvatar: false });
  const txt = Imaginted.buildInfoTxt(data, `https://www.vinted.fr/items/${itemId}`);

  // Must extract actual localized condition, NEVER "Condition" or raw schema.org URL
  assert.equal(data.condition, 'Très bon état');
  assert.equal(data.location, 'Lyon, France');
  assert.equal(data.category, 'Hommes > Pulls');

  assert.match(txt, /^Condition: Très bon état$/m);
  assert.doesNotMatch(txt, /^Condition: Condition$/m);
  assert.match(txt, /^Material: Wool$/m);
  assert.match(txt, /^Colour: Navy, Cream$/m);
  assert.match(txt, /^Measurements: Chest 56 cm, Length 70 cm$/m);
  assert.equal((txt.match(/^Brand:/gm) || []).length, 1);
  assert.equal((txt.match(/^Size:/gm) || []).length, 1);
  assert.equal((txt.match(/^Condition:/gm) || []).length, 1);
  assert.equal(txt.includes('Couleur:'), false);
  assert.equal(txt.includes('Matière:'), false);
  assert.equal(txt.includes('Marque:'), false);
});

test('9. Minimal listing with zero custom attributes produces clean txt with no undefined or broken lines', async () => {
  const itemId = '11223344';
  const flightItem = {
    id: Number(itemId),
    title: 'Mystery Box',
    description: 'Assorted small items.',
    price: '10.00 EUR',
    user: { id: 998877, login: 'minimal_seller' },
    photos: [
      { full_size_url: 'https://images1.vinted.net/t/03_min_tok/1730000099.jpeg?s=minsig' },
    ],
  };

  const scriptTag = `self.__next_f.push([1,${JSON.stringify(`3:${JSON.stringify({ item: flightItem })}\n`)}])`;
  const doc = createMockDocument({ scripts: [scriptTag] });
  const win = { location: { origin: 'https://www.vinted.com', pathname: `/items/${itemId}` } };

  const data = await Imaginted.extractItemPayload({ doc, win, itemId, includeAvatar: false });
  const txt = Imaginted.buildInfoTxt(data, `https://www.vinted.com/items/${itemId}`);

  assert.deepEqual(data.attributes, []);
  assert.equal(data.category, null);
  assert.equal(txt.includes('undefined'), false);
  assert.equal(txt.includes('Category:'), false);

  const expected = [
    'Title: Mystery Box',
    'Price: 10.00 EUR',
    'Brand: N/A',
    'Size: N/A',
    'Condition: N/A',
    'Location: Unknown',
    'URL Seller: https://www.vinted.com/member/998877',
    `URL: https://www.vinted.com/items/${itemId}`,
    '',
    'Description:',
    'Assorted small items.',
    '',
    'User Name: minimal_seller',
    'User ID: 998877',
    `Item ID: ${itemId}`,
  ].join('\n');

  assert.equal(txt, expected);
});

test('10. Real 2026 Vinted two-.details-list__item-value DOM rows extract Condition, ISBN, Language, and Uploaded accurately', async () => {
  const itemId = '9792484247';

  function makeVintedTwoValueRow(testId, itemprop, labelText, valueText, extraSubEl = null) {
    const labelDiv = createMockElement({
      tagName: 'DIV',
      textContent: labelText,
      attrs: { class: 'details-list__item-value' },
    });
    const valueDiv = createMockElement({
      tagName: 'DIV',
      textContent: valueText,
      attrs: { class: 'details-list__item-value', itemprop },
    });
    const row = createMockElement({
      tagName: 'DIV',
      attrs: { 'data-testid': testId, class: 'details-list__item u-flexbox' },
      children: [labelDiv, valueDiv],
      selectorMap: {
        // Exact browser querySelector behavior: first .details-list__item-value is labelDiv!
        '.details-list__item-value': labelDiv,
        [`[itemprop="${itemprop}"]`]: valueDiv,
      },
      querySelectorAll(sel) {
        if (sel === '.details-list__item-value') return [labelDiv, valueDiv];
        if (sel === '[itemprop]') return [valueDiv];
        return [];
      },
    });
    return extraSubEl ? [row, extraSubEl] : [row];
  }

  const faqBtn = createMockElement({
    tagName: 'BUTTON',
    textContent: '',
    attrs: { 'data-testid': 'item-attributes-status-faq-link' },
  });
  const isbnLink = createMockElement({
    tagName: 'A',
    textContent: '9786065390171',
    attrs: { 'data-testid': 'item-attributes-isbn_nav-link', itemprop: 'url' },
  });

  const domRowsAndSubEls = [
    ...makeVintedTwoValueRow('item-attributes-status', 'status', 'Condition', 'Very good', faqBtn),
    ...makeVintedTwoValueRow('item-attributes-language_book', 'language_book', 'Language', 'Romanian'),
    ...makeVintedTwoValueRow('item-attributes-isbn_nav', 'isbn_nav', 'ISBN', '9786065390171', isbnLink),
    ...makeVintedTwoValueRow('item-attributes-upload_date', 'upload_date', 'Uploaded', '3 months ago'),
  ];

  const doc = createMockDocument({
    selectorAllMap: {
      '[data-testid^="item-attributes-"]': domRowsAndSubEls,
    },
  });

  const win = { location: { origin: 'https://www.vinted.ro', pathname: `/items/${itemId}` } };
  const data = await Imaginted.extractItemPayload({ doc, win, itemId, includeAvatar: false });
  const txt = Imaginted.buildInfoTxt(data, `https://www.vinted.ro/items/${itemId}`);

  assert.equal(data.condition, 'Very good');
  assert.doesNotMatch(txt, /^Condition: Condition$/m);
  assert.match(txt, /^Condition: Very good$/m);
  assert.match(txt, /^Language: Romanian$/m);
  assert.match(txt, /^ISBN: 9786065390171$/m);
  assert.match(txt, /^Uploaded: 3 months ago$/m);
  assert.equal(txt.includes('Language Book:'), false);
  assert.equal(txt.includes('Isbn Nav:'), false);
});

test('11. Real 2026 Vinted RSC Flight item_id plugins extract attributes, description, price, breadcrumbs, and user', () => {
  const itemId = '9792484247';

  const chunk164 = `164:${JSON.stringify([
    '$',
    '$L166',
    null,
    {
      value: {
        id: itemId,
        seller_id: '229118734',
        title: 'Cărți Disney Clasic',
        photos: [
          {
            url: 'https://images1.vinted.net/t/04_01b89_xe/f800/a7a98b34.webp?s=sig1',
          },
        ],
      },
    },
  ])}\n`;

  const chunk94 = `94:${JSON.stringify([
    '$',
    '$L163',
    null,
    {
      plugins: [
        {
          name: 'attributes',
          section: 'sidebar',
          type: 'attributes',
          data: {
            item_id: itemId,
            section_title: 'Details',
            attributes: [
              { code: 'status', data: { id: 50, title: 'Condition', value: 'Very good' }, type: 'faq' },
              { code: 'language_book', data: { title: 'Language', value: 'Romanian' }, type: 'text' },
              {
                code: 'isbn_nav',
                data: {
                  id: '0',
                  title: 'ISBN',
                  url: '/catalog?search_start_type=item_page_isbn&search_text=9786065390171',
                  value: '9786065390171',
                },
                type: 'navigational',
              },
              { code: 'upload_date', data: { title: 'Uploaded', value: '3 months ago' }, type: 'text' },
            ],
          },
        },
        {
          name: 'description',
          section: 'sidebar',
          type: 'description',
          data: {
            item_id: itemId,
            description: 'Două volume de colecție',
          },
        },
        {
          name: 'make_offer',
          section: 'sidebar',
          type: 'make_offer',
          data: {
            item_id: itemId,
            price: { amount: '45', currency_code: 'RON' },
            seller_id: '229118734',
            title: 'Cărți Disney Clasic',
          },
        },
        {
          name: 'user_info_header',
          section: 'sidebar',
          type: 'user_info_header',
          data: {
            item_id: itemId,
            name: 'razban96',
            seller_id: '229118734',
            photo: {
              url: 'https://images1.vinted.net/t/02_av/f800/46e13021.webp?s=avsig',
            },
            user_info: [
              { icon: 'Pin16', key: 'location', text: 'Cluj-Napoca, Romania' },
              { icon: 'Clock16', key: 'last-logged-in', text: 'Last seen 29 min ago' },
            ],
          },
        },
      ],
    },
  ])}\n`;

  const chunk88 = `88:${JSON.stringify([
    '$',
    '$L156',
    null,
    {
      data: {
        name: 'breadcrumbs',
        section: 'content',
        type: 'breadcrumbs',
        data: {
          item_id: itemId,
          breadcrumbs: [
            { title: 'Home', url: '/' },
            { title: 'Books & Media', url: '/catalog/2309' },
            { title: 'Books', url: '/catalog/2310' },
            { title: 'Kids & young adults', url: '/catalog/2318' },
            { title: 'Kids', url: '/catalog/2364' },
          ],
        },
      },
    },
  ])}\n`;

  const chunkItemDto = `165:${JSON.stringify([
    '$',
    '$L169',
    null,
    {
      item: {
        id: itemId,
        brand_dto: {
          id: '1',
          is_favourite: false,
          path: '/brand/1-emptybrand',
          slug: 'emptybrand',
          title: '',
        },
        price: { amount: '45', currency_code: 'RON' },
      },
    },
  ])}\n`;

  const parsed = Imaginted.parseItemFromFlightChunks([chunk164, chunk94, chunk88, chunkItemDto], itemId);
  assert.ok(parsed);
  assert.equal(parsed.brand, null);
  assert.equal(parsed.price, '45 RON');
  assert.equal(parsed.condition, 'Very good');
  assert.equal(parsed.description, 'Două volume de colecție');
  assert.equal(parsed.category, 'Books & Media > Books > Kids & young adults > Kids');
  assert.equal(parsed.location, 'Cluj-Napoca, Romania');
  assert.equal(parsed.user.name, 'razban96');
  assert.equal(parsed.user.id, '229118734');
  assert.equal(parsed.photos.length, 1);

  const attrMap = Object.fromEntries(parsed.attributes.map((a) => [a.key, a.value]));
  assert.equal(attrMap.Language, 'Romanian');
  assert.equal(attrMap.ISBN, '9786065390171');
  assert.equal(attrMap.Uploaded, '3 months ago');
});
