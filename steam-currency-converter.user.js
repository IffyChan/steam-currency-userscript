// ==UserScript==
// @name         Steam Currency Converter
// @name:ru      Конвертер валют Steam
// @namespace    https://github.com/IffyChan/steam-currency-userscript
// @version      1.2.0
// @description  Convert Steam store and community prices between two currencies (default UAH → RUB). Configure the pair in ScriptCat script settings.
// @description:ru Переводит цены в магазине и сообществе Steam между двумя валютами (по умолчанию ₴ → руб.). Пара настраивается в настройках скрипта ScriptCat.
// @author       IffyChan
// @homepageURL  https://github.com/IffyChan/steam-currency-userscript
// @supportURL   https://github.com/IffyChan/steam-currency-userscript/issues
// @downloadURL  https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js
// @updateURL    https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/*
// @exclude      https://store.steampowered.com/login/*
// @exclude      https://store.steampowered.com/join/*
// @exclude      https://store.steampowered.com/logout/*
// @exclude      https://steamcommunity.com/login/*
// @exclude      https://steamcommunity.com/logout/*
// @exclude      https://checkout.steampowered.com/*
// @icon         https://store.steampowered.com/favicon.ico
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        CAT_userConfig
// @connect      open.er-api.com
// @connect      api.frankfurter.dev
// @run-at       document-idle
// ==/UserScript==

/* ==UserConfig==
converter:
  from:
    title: From
    description: Currency shown on Steam (the one to convert from)
    type: select
    default: UAH
    values: [UAH, RUB, USD, EUR, GBP, KZT, TRY, BRL, PLN, JPY, CNY, KRW, INR, CAD, AUD]
  to:
    title: To
    description: Currency to display
    type: select
    default: RUB
    values: [UAH, RUB, USD, EUR, GBP, KZT, TRY, BRL, PLN, JPY, CNY, KRW, INR, CAD, AUD]
  tax:
    title: Fee
    description: Extra percent on top of the converted price
    type: number
    default: 0
    min: 0
    max: 100
    unit: "%"
  manualRate:
    title: Manual rate
    description: "1 From = this many To. Leave empty to use the live rate."
    type: text
    default: ""
==/UserConfig== */

(function (root) {
  'use strict';

  const RATES_KEY = 'scc-simple-rates';
  const RATE_URLS = [
    'https://open.er-api.com/v6/latest/USD',
    'https://api.frankfurter.dev/v1/latest?base=USD',
  ];

  const CURRENCIES = {
    UAH: { symbols: ['₴', 'UAH', 'грн'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: '₴' },
    RUB: { symbols: ['₽', 'руб.', 'руб', 'pуб.', 'pуб', 'RUB'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: ' руб.' },
    USD: { symbols: ['US$', 'USD', '$'], places: 2, thousand: ',', decimal: '.', right: false, symbol: '$' },
    EUR: { symbols: ['€', 'EUR'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: '€' },
    GBP: { symbols: ['£', 'GBP'], places: 2, thousand: ',', decimal: '.', right: false, symbol: '£' },
    KZT: { symbols: ['₸', 'KZT'], places: 0, thousand: ' ', decimal: ',', right: true, symbol: '₸' },
    TRY: { symbols: ['₺', 'TL', 'TRY'], places: 2, thousand: '.', decimal: ',', right: true, symbol: ' TL' },
    BRL: { symbols: ['R$', 'BRL'], places: 2, thousand: '.', decimal: ',', right: false, symbol: 'R$ ' },
    PLN: { symbols: ['zł', 'PLN'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: ' zł' },
    JPY: { symbols: ['JP¥', 'JPY', '¥'], places: 0, thousand: ',', decimal: '.', right: false, symbol: '¥' },
    CNY: { symbols: ['CN¥', 'CNY'], places: 2, thousand: ',', decimal: '.', right: false, symbol: '¥' },
    KRW: { symbols: ['₩', 'KRW'], places: 0, thousand: ',', decimal: '.', right: false, symbol: '₩' },
    INR: { symbols: ['₹', 'INR'], places: 0, thousand: ',', decimal: '.', right: false, symbol: '₹' },
    CAD: { symbols: ['CDN$', 'CAD'], places: 2, thousand: ',', decimal: '.', right: false, symbol: 'CDN$ ' },
    AUD: { symbols: ['A$', 'AUD'], places: 2, thousand: ',', decimal: '.', right: false, symbol: 'A$ ' },
  };

  const DEFAULT_SETTINGS = {
    from: 'UAH',
    to: 'RUB',
    tax: 0,
    manualRate: '',
  };

  // Only nodes those addons create. Do not use [class^="es_"]: Augmented Steam
  // also tags Steam's own purchase box, which would skip every game price.
  const THIRD_PARTY = [
    '[class*="svelte-"]',
    '[class^="steamdb_"]',
    '[class*=" steamdb_"]',
    '[class^="itad-"]',
    '[class*=" itad-"]',
    '.es_regional',
    '.es_regional_container',
    '.es_each_box',
    '.es_each_price',
    '.es_qsell_ctn',
    '[id^="as-"]',
    '[id^="as_"]',
  ].join(',');

  const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, CODE: 1 };

  function escapeRegExp(text) {
    return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  }

  function gmGet(key, fallback) {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(key, fallback);
    } catch (_e) {}
    return fallback;
  }

  function gmSet(key, value) {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(key, value);
    } catch (_e) {}
  }

  function loadSettings() {
    return {
      from: String(gmGet('converter.from', DEFAULT_SETTINGS.from)).toUpperCase(),
      to: String(gmGet('converter.to', DEFAULT_SETTINGS.to)).toUpperCase(),
      tax: Number(gmGet('converter.tax', DEFAULT_SETTINGS.tax)) || 0,
      manualRate: String(gmGet('converter.manualRate', DEFAULT_SETTINGS.manualRate) || ''),
    };
  }

  function loadCachedRates() {
    try {
      const raw = gmGet(RATES_KEY, '');
      if (!raw) return null;
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (parsed && parsed.rates) return parsed.rates;
    } catch (_e) {}
    return null;
  }

  function saveCachedRates(rates) {
    gmSet(RATES_KEY, JSON.stringify({ rates: rates, at: Date.now() }));
  }

  function parseAmount(raw) {
    if (raw == null) return null;
    let s = String(raw).replace(/[\s\u00a0]/g, '');
    if (!s) return null;
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma !== -1 && lastDot !== -1) {
      if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastComma !== -1) {
      const frac = s.length - lastComma - 1;
      if (frac === 2 || frac === 1) s = s.replace(',', '.');
      else s = s.replace(/,/g, '');
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function formatMoney(amount, currencyKey) {
    const fmt = CURRENCIES[currencyKey] || CURRENCIES.USD;
    const places = fmt.places;
    const rounded = places === 0 ? Math.round(amount) : amount;
    const fixed = rounded.toFixed(places);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, fmt.thousand);
    const number = parts.length > 1 && places > 0 ? parts.join(fmt.decimal) : parts[0];
    if (fmt.right) return number + fmt.symbol;
    return fmt.symbol + number;
  }

  function convertAmount(amount, from, to, rates, tax, manualRate) {
    if (!Number.isFinite(amount)) return null;
    const fee = Number(tax) || 0;
    let target;
    const manual = Number(manualRate);
    if (manualRate !== '' && Number.isFinite(manual) && manual > 0) {
      target = amount * manual;
    } else {
      if (!rates) return null;
      if (from === to) target = amount;
      else {
        const rf = rates[from];
        const rt = rates[to];
        if (!Number.isFinite(rf) || !Number.isFinite(rt) || rf <= 0) return null;
        target = (amount / rf) * rt;
      }
    }
    if (fee > 0) target += target * (fee / 100);
    return target;
  }

  function symbolPattern(currencyKey) {
    const cur = CURRENCIES[currencyKey];
    if (!cur) return null;
    return cur.symbols
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|');
  }

  function hasCurrency(text, currencyKey) {
    const sym = symbolPattern(currencyKey);
    if (!sym || text == null) return false;
    return new RegExp(sym, 'i').test(String(text));
  }

  function priceRegex(currencyKey) {
    const sym = symbolPattern(currencyKey);
    if (!sym) return null;
    const num = '\\d[\\d\\s\\u00a0]*(?:[.,]\\d{1,2})?';
    return new RegExp(
      '(?:(?:' + sym + ')\\s*(' + num + ')|(' + num + ')\\s*(?:' + sym + '))',
      'i'
    );
  }

  function rewritePriceText(text, from, to, rates, tax, manualRate) {
    if (from === to) return null;
    if (hasCurrency(text, to) && !hasCurrency(text, from)) return null;
    const re = priceRegex(from);
    if (!re || !re.test(text)) return null;
    const global = new RegExp(re.source, 'gi');
    let changed = false;
    const next = text.replace(global, (match, leftNum, rightNum) => {
      const raw = leftNum || rightNum;
      const amount = parseAmount(raw);
      if (amount == null) return match;
      const converted = convertAmount(amount, from, to, rates, tax, manualRate);
      if (converted == null) return match;
      changed = true;
      return formatMoney(converted, to);
    });
    return changed ? next : null;
  }

  function pairRate(from, to, rates, manualRate) {
    const manual = Number(manualRate);
    if (manualRate !== '' && Number.isFinite(manual) && manual > 0) return manual;
    return convertAmount(1, from, to, rates, 0, '');
  }

  function isThirdPartyElement(el) {
    return !!(el && el.closest && el.closest(THIRD_PARTY));
  }

  function httpGetJson(url) {
    const xhr =
      typeof GM_xmlhttpRequest === 'function'
        ? GM_xmlhttpRequest
        : typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function'
          ? GM.xmlHttpRequest.bind(GM)
          : null;
    if (xhr) {
      return new Promise((resolve, reject) => {
        xhr({
          method: 'GET',
          url: url,
          onload: function (r) {
            if (r.status < 200 || r.status >= 300) {
              reject(new Error('HTTP ' + r.status));
              return;
            }
            try {
              resolve(JSON.parse(r.responseText));
            } catch (err) {
              reject(err);
            }
          },
          onerror: function () {
            reject(new Error('network'));
          },
        });
      });
    }
    if (typeof fetch === 'function') {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    }
    return Promise.reject(new Error('no http'));
  }

  function fetchRates() {
    function next(i) {
      if (i >= RATE_URLS.length) return Promise.resolve(loadCachedRates());
      return httpGetJson(RATE_URLS[i])
        .then(function (data) {
          if (data && data.rates) return data.rates;
          throw new Error('empty');
        })
        .catch(function () {
          return next(i + 1);
        });
    }
    return next(0);
  }

  const exportedApi = {
    CURRENCIES: CURRENCIES,
    parseAmount: parseAmount,
    formatMoney: formatMoney,
    convertAmount: convertAmount,
    rewritePriceText: rewritePriceText,
    pairRate: pairRate,
    hasCurrency: hasCurrency,
    isThirdPartySelector: THIRD_PARTY,
  };

  const isNode = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  if (isNode) {
    module.exports = exportedApi;
    return;
  }

  if (!root.document) return;

  let settings = loadSettings();
  let rates = loadCachedRates();
  const originals = new WeakMap();
  const written = new WeakMap();

  function skipUrl() {
    const href = root.location && root.location.href;
    if (!href) return false;
    return /\/login\/|\/join\/|\/logout\/|checkout\.steampowered\.com/.test(href);
  }

  function convertNode(textNode) {
    if (!textNode || textNode.nodeType !== 3) return;
    const parent = textNode.parentElement;
    if (!parent || SKIP_TAGS[parent.tagName] || isThirdPartyElement(parent)) return;
    if (written.get(textNode) === textNode.nodeValue) return;
    const source = originals.has(textNode) ? originals.get(textNode) : textNode.nodeValue;
    const next = rewritePriceText(
      source,
      settings.from,
      settings.to,
      rates,
      settings.tax,
      settings.manualRate
    );
    if (next == null) return;
    if (!originals.has(textNode)) originals.set(textNode, source);
    textNode.nodeValue = next;
    written.set(textNode, next);
  }

  function scan(rootNode) {
    if (!rootNode) return;
    if (rootNode.nodeType === 3) {
      convertNode(rootNode);
      return;
    }
    if (rootNode.nodeType === 1 && isThirdPartyElement(rootNode)) return;
    const walker = root.document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) convertNode(node);
  }

  function startObserver() {
    const obs = new MutationObserver(function (records) {
      records.forEach(function (rec) {
        if (rec.type === 'characterData') convertNode(rec.target);
        else if (rec.addedNodes) {
          rec.addedNodes.forEach(function (n) {
            scan(n);
          });
        }
      });
    });
    obs.observe(root.document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  function registerMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    if (typeof CAT_userConfig === 'function') {
      GM_registerMenuCommand('Settings', function () {
        CAT_userConfig();
      });
    }
    if (typeof GM_addValueChangeListener === 'function') {
      ['converter.from', 'converter.to', 'converter.tax', 'converter.manualRate'].forEach(
        function (key) {
          GM_addValueChangeListener(key, function () {
            root.location.reload();
          });
        }
      );
    }
  }

  function boot() {
    if (skipUrl()) return;
    registerMenu();
    fetchRates()
      .then(function (got) {
        if (got) {
          rates = got;
          saveCachedRates(got);
        }
        scan(root.document.body);
      })
      .catch(function () {
        scan(root.document.body);
      });
    startObserver();
    if (rates) scan(root.document.body);
  }

  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : this);
