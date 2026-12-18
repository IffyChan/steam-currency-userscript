const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  parseAmount,
  formatMoney,
  convertAmount,
  rewritePriceText,
  pairRate,
} = require('../steam-currency-converter.user.js');

test('parseAmount reads UAH with space thousands and comma decimals', () => {
  assert.equal(parseAmount('1 234,50'), 1234.5);
  assert.equal(parseAmount('499,00'), 499);
});

test('parseAmount reads US-style thousands', () => {
  assert.equal(parseAmount('1,234.50'), 1234.5);
});

test('convertAmount UAH to RUB via USD rates', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(convertAmount(100, 'UAH', 'RUB', rates, 0, ''), 200);
});

test('convertAmount applies fee percent', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(convertAmount(100, 'UAH', 'RUB', rates, 10, ''), 220);
});

test('convertAmount prefers manual rate', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(convertAmount(10, 'UAH', 'RUB', rates, 0, '2.5'), 25);
});

test('formatMoney RUB uses suffix and comma decimal', () => {
  assert.equal(formatMoney(214.29, 'RUB'), '214,29 руб.');
});

test('formatMoney UAH puts hryvnia on the right', () => {
  assert.equal(formatMoney(199.5, 'UAH'), '199,50₴');
});

test('rewritePriceText converts a UAH store snippet', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  const out = rewritePriceText('Starting at: 100,00₴', 'UAH', 'RUB', rates, 0, '');
  assert.equal(out, 'Starting at: 200,00 руб.');
});

test('rewritePriceText leaves native RUB alone when converting from UAH', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(rewritePriceText('1 193,74 руб.', 'UAH', 'RUB', rates, 0, ''), null);
});

test('rewritePriceText skips Augmented Steam rows with both UAH and RUB', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(
    rewritePriceText('849,00₴  1564,10 руб.', 'UAH', 'RUB', rates, 0, ''),
    null
  );
});

test('pairRate is 2 RUB per UAH on 40/80 USD rates', () => {
  const rates = { USD: 1, UAH: 40, RUB: 80 };
  assert.equal(pairRate('UAH', 'RUB', rates, ''), 2);
});
