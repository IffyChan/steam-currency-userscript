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

## Development & Testing

Zero external runtime dependencies. Requires Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## License

[MIT](LICENSE)
