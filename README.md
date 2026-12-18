# Steam Currency Converter

[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.md)
[![Русский](https://img.shields.io/badge/lang-Русский-grey.svg)](README.ru.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Convert Steam store and community prices between two currencies. Default pair: UAH → RUB.**

[![Install Userscript](https://img.shields.io/badge/Install-Tampermonkey%20%2F%20Violentmonkey%20%2F%20ScriptCat-brightgreen?style=for-the-badge)](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)

---

## Features

- **No overlay**: nothing is drawn on the store page until you open **Settings** from the userscript menu. That same dialog works in Tampermonkey, Violentmonkey, and ScriptCat. ScriptCat still also shows the pair in its script config (same `converter.*` keys).
- **UAH → RUB by default**. Only prices in the **From** currency are rewritten (₴ when From is UAH). Native `руб.` store prices are left alone.
- **Live rates** from open.er-api, with frankfurter as fallback, via `GM_xmlhttpRequest`.
- **Leaves other Steam addons alone**: Augmented Steam regional prices, SteamDB, and ITAD nodes are not rewritten.

## Installation

1. Install [ScriptCat](https://scriptcat.org/), [Tampermonkey](https://www.tampermonkey.net/), or [Violentmonkey](https://violentmonkey.github.io/). In the Steam client this is the same path as [steam-guide-exporter](https://github.com/IffyChan/steam-guide-exporter): ScriptCat inside Extendium.
2. Click the **Install Userscript** button above (or open [steam-currency-converter.user.js](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js) directly).
3. Open [store.steampowered.com](https://store.steampowered.com/) or [steamcommunity.com](https://steamcommunity.com/).
4. To change the pair, open the userscript menu → **Settings**.

## Augmented Steam

This userscript and [Augmented Steam](https://store.steampowered.com/app/1814570/Augmented%20Steam/) can run together. They do different jobs.

Augmented Steam loads **each region’s real Steam price** (for example 849,00₴ in Ukraine), converts it with **its own exchange rates**, and shows **0% / 33%** style comparisons between regions. The **Add to Cart** price in your store region (for example 1 561,61 руб. in Russia) comes from **Valve’s price for that region**, not from “Ukraine price × today’s rate.” A few rubles difference between AS’s converted line and the buy button is normal; it is not this script applying a wrong fee percent.

This userscript uses **open.er-api / frankfurter** (cross-rates via USD, cached for about a day). It only rewrites text that is still in your **From** currency. It does not edit Augmented Steam’s regional table. **Fee %** in **Settings** applies only to this script’s rewrites (default 0). If the store page is already in your **To** currency (for example everything is `руб.` while From is UAH), conversion stays off on that page so it does not fight regional addons.

If a rewritten **₴** price and AS’s ruble hint look slightly different on a UAH store page, that is usually different rate sources and rounding, not a bug in AS’s regional percent labels.

## Development & Testing

Zero external runtime dependencies. Requires Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## License

[MIT](LICENSE)
