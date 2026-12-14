'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Imaginted = require('../Imaginted-Vinted_Image_Grabber-1.0.user.js');

function createMockElement(opts = {}) {
  const attrs = opts.attrs || {};
  return {
    tagName: (opts.tagName || 'DIV').toUpperCase(),
    textContent: opts.textContent || '',
    innerText: opts.innerText ?? opts.textContent ?? '',
    src: opts.src || attrs.src || '',
    currentSrc: opts.currentSrc || '',
    href: opts.href || attrs.href || '',
    parentElement: opts.parentElement || null,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
    },
    querySelector(sel) {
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
