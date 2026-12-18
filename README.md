# Steam Currency Converter

[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.md)
[![Русский](https://img.shields.io/badge/lang-Русский-grey.svg)](README.ru.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Convert Steam store and community prices between two currencies. Default pair: UAH → RUB.**

[![Install Userscript](https://img.shields.io/badge/Install-Tampermonkey%20%2F%20Violentmonkey-brightgreen?style=for-the-badge)](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)

---

## Features

- **On-page chip**: from/to currencies, optional fee %, optional manual rate. Settings stay in `localStorage` on the Steam page, so they survive reloads.
- **UAH → RUB by default**: change the pair in the chip if your store is in another currency.
- **Live rates** from open.er-api, with frankfurter as fallback. In a normal browser the script uses `GM_xmlhttpRequest` / `fetch`.
- **Steam client (Millennium)**: a Lua backend fetches rates outside the store page CSP, which blocks those APIs.
- **English / Russian chip labels** follow the Steam page language.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Click the **Install Userscript** button above (or open [steam-currency-converter.user.js](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js) directly).
3. Open [store.steampowered.com](https://store.steampowered.com/) or [steamcommunity.com](https://steamcommunity.com/).
4. Use the **Currency** chip in the bottom-right corner.

## Millennium (Steam Homebrew)

Steam store/community pages refuse theme scripts from `millennium.host` and refuse `fetch` to exchange-rate hosts. This repo includes a plugin that injects the same userscript as a webkit preload and loads rates from Lua `http.get`.

1. Copy the `millennium` folder into your Millennium plugins directory.
2. Copy `steam-currency-converter.user.js` to `millennium/webkit/steam-currency-converter.user.js` (already done in this repo).
3. Enable **Steam Currency Converter** in Millennium and restart Steam.

## Development & Testing

Zero external runtime dependencies. Requires Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## License

[MIT](LICENSE)
