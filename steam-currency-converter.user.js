// ==UserScript==
// @name         Steam Currency Converter
// @name:ru      Конвертер валют Steam
// @namespace    https://github.com/IffyChan/steam-currency-userscript
// @version      1.0.0
// @description  Convert Steam store and community prices between two currencies (default UAH → RUB).
// @description:ru Переводит цены в магазине и сообществе Steam между двумя валютами (по умолчанию ₴ → руб.).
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
// @connect      open.er-api.com
// @connect      api.frankfurter.dev
// @run-at       document-idle
// ==/UserScript==

(function (root) {
  'use strict';

  const STORAGE_KEY = 'scc-simple-settings';
  const RATES_KEY = 'scc-simple-rates';
  const ATTR_ORIGINAL = 'data-scc-original';
  const ATTR_WRITTEN = 'data-scc-written';
  const PLUGIN_NAME = 'steam-currency-converter';
  const RATE_URLS = [
    'https://open.er-api.com/v6/latest/USD',
    'https://api.frankfurter.dev/v1/latest?base=USD',
  ];

  const CURRENCIES = {
    UAH: { symbols: ['₴', 'UAH', 'грн'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: '₴' },
    RUB: { symbols: ['₽', 'руб.', 'pуб.', 'руб', 'pуб', 'RUB'], places: 2, thousand: ' ', decimal: ',', right: true, symbol: ' pуб.' },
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
    enabled: true,
    from: 'UAH',
    to: 'RUB',
    tax: 0,
    manualRate: '',
  };

  const STRINGS = {
    en: {
      title: 'Currency',
      from: 'From',
      to: 'To',
      tax: 'Fee %',
      rate: 'Rate (1 from = ? to)',
      rateHint: 'Leave empty to use the live rate',
      on: 'On',
      statusWait: 'Loading rates…',
      statusOk: '1 {from} = {rate} {to}',
      statusManual: 'Manual rate',
      statusFail: 'No rate. Type one above or retry later.',
    },
    ru: {
      title: 'Валюта',
      from: 'Из',
      to: 'В',
      tax: 'Комиссия %',
      rate: 'Курс (1 из = ? в)',
      rateHint: 'Пустое поле — брать курс из сети',
      on: 'Вкл',
      statusWait: 'Загрузка курса…',
      statusOk: '1 {from} = {rate} {to}',
      statusManual: 'Ручной курс',
      statusFail: 'Нет курса. Введите его выше или попробуйте позже.',
    },
  };

  const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, CODE: 1 };

  function escapeRegExp(text) {
    return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  }

  function detectLang() {
    const htmlLang = (root.document && root.document.documentElement.lang) || '';
    if (/^ru/i.test(htmlLang)) return 'ru';
    try {
      const cookie = root.document && root.document.cookie;
      if (cookie && /Steam_Language=russian/.test(cookie)) return 'ru';
    } catch (_e) {}
    return 'en';
  }

  function t(key, vars) {
    const table = STRINGS[detectLang()] || STRINGS.en;
    let s = table[key] || STRINGS.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.replace('{' + k + '}', vars[k]);
      });
    }
    return s;
  }

  function loadSettings() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SETTINGS);
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_SETTINGS, parsed);
    } catch (_e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function saveSettings(settings) {
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (_e) {}
  }

  function loadCachedRates() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(RATES_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.rates) return parsed.rates;
    } catch (_e) {}
    return null;
  }

  function saveCachedRates(rates) {
    try {
      root.localStorage.setItem(
        RATES_KEY,
        JSON.stringify({ rates: rates, at: Date.now() })
      );
    } catch (_e) {}
  }

  function parseAmount(raw) {
    if (raw == null) return null;
    let s = String(raw).replace(/[\s\u00a0]/g, '');
    if (!s) return null;
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma !== -1 && lastDot !== -1) {
      if (lastComma > lastDot) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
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
    const sorted = cur.symbols.slice().sort((a, b) => b.length - a.length);
    return sorted.map(escapeRegExp).join('|');
  }

  function priceRegex(currencyKey) {
    const sym = symbolPattern(currencyKey);
    if (!sym) return null;
    const num = '\\d[\\d\\s\\u00a0]*(?:[.,]\\d{1,2})?';
    return new RegExp(
      '(?:(?:' +
        sym +
        ')\\s*(' +
        num +
        ')|(' +
        num +
        ')\\s*(?:' +
        sym +
        '))',
      'i'
    );
  }

  function rewritePriceText(text, from, to, rates, tax, manualRate) {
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
    const one = convertAmount(1, from, to, rates, 0, '');
    return one;
  }

  function httpGetJson(url) {
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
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

  function milleniumRates() {
    const M = root.Millennium;
    if (!M || typeof M.callServerMethod !== 'function') return Promise.resolve(null);
    return M.callServerMethod(PLUGIN_NAME, 'get_rates')
      .then(function (body) {
        const data = typeof body === 'string' ? JSON.parse(body) : body;
        return data && data.rates ? data.rates : null;
      })
      .catch(function () {
        return null;
      });
  }

  function fetchRates() {
    return milleniumRates().then(function (fromPlugin) {
      if (fromPlugin) return fromPlugin;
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
    });
  }

  const exportedApi = {
    CURRENCIES: CURRENCIES,
    parseAmount: parseAmount,
    formatMoney: formatMoney,
    convertAmount: convertAmount,
    rewritePriceText: rewritePriceText,
    pairRate: pairRate,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportedApi;
    return;
  }

  if (!root.document) return;

  let settings = loadSettings();
  let rates = loadCachedRates();
  const written = new WeakMap();

  function skipUrl() {
    const href = root.location && root.location.href;
    if (!href) return false;
    return /\/login\/|\/join\/|\/logout\/|checkout\.steampowered\.com/.test(href);
  }

  function isChip(el) {
    return el && el.closest && el.closest('#scc-chip');
  }

  function convertNode(textNode) {
    if (!settings.enabled) return;
    const parent = textNode.parentElement;
    if (!parent || SKIP_TAGS[parent.tagName] || isChip(parent)) return;
    if (written.get(textNode) === textNode.nodeValue) return;
    const original = parent.getAttribute(ATTR_ORIGINAL);
    const source = original != null ? original : textNode.nodeValue;
    const next = rewritePriceText(
      source,
      settings.from,
      settings.to,
      rates,
      settings.tax,
      settings.manualRate
    );
    if (next == null) return;
    if (original == null) parent.setAttribute(ATTR_ORIGINAL, source);
    textNode.nodeValue = next;
    parent.setAttribute(ATTR_WRITTEN, next);
    written.set(textNode, next);
  }

  function restoreAll() {
    root.document.querySelectorAll('[' + ATTR_ORIGINAL + ']').forEach(function (el) {
      const original = el.getAttribute(ATTR_ORIGINAL);
      for (let child = el.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3 && child.nodeValue && child.nodeValue.trim()) {
          child.nodeValue = original;
          written.delete(child);
          break;
        }
      }
      el.removeAttribute(ATTR_ORIGINAL);
      el.removeAttribute(ATTR_WRITTEN);
    });
  }

  function scan(rootNode) {
    if (!settings.enabled || !rootNode) return;
    const walker = root.document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) convertNode(node);
  }

  function applyAll() {
    restoreAll();
    if (settings.enabled) scan(root.document.body);
  }

  function injectChip() {
    if (root.document.getElementById('scc-chip')) return;
    const style = root.document.createElement('style');
    style.textContent =
      '#scc-chip{position:fixed;right:12px;bottom:12px;z-index:99999;width:220px;font:12px/1.4 Arial,Helvetica,sans-serif;color:#c7d5e0;background:#171a21;border:1px solid #4c6c8c;box-shadow:0 4px 16px rgba(0,0,0,.45)}' +
      '#scc-chip header{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#1b2838;cursor:pointer;user-select:none}' +
      '#scc-chip header strong{color:#66c0f4;font-size:12px}' +
      '#scc-chip .scc-body{padding:8px 10px 10px;display:none}' +
      '#scc-chip.open .scc-body{display:block}' +
      '#scc-chip label{display:block;margin:6px 0 2px;color:#8f98a0}' +
      '#scc-chip select,#scc-chip input{width:100%;box-sizing:border-box;background:#0e1419;color:#c7d5e0;border:1px solid #2a475e;padding:4px}' +
      '#scc-chip .scc-row{display:flex;align-items:center;gap:6px;margin-bottom:6px}' +
      '#scc-chip .scc-status{margin-top:8px;color:#8f98a0;word-break:break-word}';
    root.document.head.appendChild(style);

    const chip = root.document.createElement('div');
    chip.id = 'scc-chip';
    chip.innerHTML =
      '<header><strong></strong><label class="scc-row" style="margin:0"><input type="checkbox" id="scc-enabled"> <span></span></label></header>' +
      '<div class="scc-body">' +
      '<label></label><select id="scc-from"></select>' +
      '<label></label><select id="scc-to"></select>' +
      '<label></label><input id="scc-tax" type="number" min="0" step="0.1">' +
      '<label></label><input id="scc-rate" type="text" inputmode="decimal">' +
      '<div class="scc-status" id="scc-status"></div>' +
      '</div>';
    root.document.body.appendChild(chip);

    const labels = chip.querySelectorAll('.scc-body > label');
    chip.querySelector('header strong').textContent = t('title');
    chip.querySelector('header span').textContent = t('on');
    labels[0].textContent = t('from');
    labels[1].textContent = t('to');
    labels[2].textContent = t('tax');
    labels[3].textContent = t('rate');
    chip.querySelector('#scc-rate').placeholder = t('rateHint');

    const fromSel = chip.querySelector('#scc-from');
    const toSel = chip.querySelector('#scc-to');
    Object.keys(CURRENCIES).forEach(function (code) {
      fromSel.appendChild(new Option(code, code));
      toSel.appendChild(new Option(code, code));
    });

    const enabled = chip.querySelector('#scc-enabled');
    const tax = chip.querySelector('#scc-tax');
    const rate = chip.querySelector('#scc-rate');
    enabled.checked = settings.enabled;
    fromSel.value = settings.from;
    toSel.value = settings.to;
    tax.value = settings.tax;
    rate.value = settings.manualRate;

    chip.querySelector('header').addEventListener('click', function (e) {
      if (e.target.closest('#scc-enabled')) return;
      chip.classList.toggle('open');
    });

    function persist() {
      settings = {
        enabled: enabled.checked,
        from: fromSel.value,
        to: toSel.value,
        tax: Number(tax.value) || 0,
        manualRate: rate.value.trim(),
      };
      saveSettings(settings);
      updateStatus();
      applyAll();
    }

    enabled.addEventListener('change', persist);
    fromSel.addEventListener('change', persist);
    toSel.addEventListener('change', persist);
    tax.addEventListener('change', persist);
    rate.addEventListener('change', persist);
    updateStatus();
  }

  function updateStatus() {
    const el = root.document.getElementById('scc-status');
    if (!el) return;
    const manual = Number(settings.manualRate);
    if (settings.manualRate !== '' && Number.isFinite(manual) && manual > 0) {
      el.textContent = t('statusManual') + ': ' + settings.manualRate;
      return;
    }
    const r = pairRate(settings.from, settings.to, rates, '');
    if (r == null) {
      el.textContent = t('statusFail');
      return;
    }
    el.textContent = t('statusOk', {
      from: settings.from,
      to: settings.to,
      rate: formatMoney(r, settings.to),
    });
  }

  function startObserver() {
    const obs = new MutationObserver(function (records) {
      if (!settings.enabled) return;
      records.forEach(function (rec) {
        if (rec.type === 'characterData') {
          convertNode(rec.target);
        } else if (rec.addedNodes) {
          rec.addedNodes.forEach(function (n) {
            if (n.nodeType === 3) convertNode(n);
            else if (n.nodeType === 1 && !isChip(n)) scan(n);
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

  function boot() {
    if (skipUrl()) return;
    injectChip();
    const status = root.document.getElementById('scc-status');
    if (status && !rates) status.textContent = t('statusWait');
    fetchRates()
      .then(function (got) {
        if (got) {
          rates = got;
          saveCachedRates(got);
        }
        updateStatus();
        applyAll();
      })
      .catch(function () {
        updateStatus();
        applyAll();
      });
    startObserver();
    if (rates) applyAll();
  }

  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : this);
