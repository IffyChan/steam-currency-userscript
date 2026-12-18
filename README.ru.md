# Конвертер валют Steam

[![English](https://img.shields.io/badge/lang-English-grey.svg)](README.md)
[![Русский](https://img.shields.io/badge/lang-Русский-blue.svg)](README.ru.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Переводит цены в магазине и сообществе Steam между двумя валютами. Пара по умолчанию: ₴ → руб.**

[![Установить скрипт](https://img.shields.io/badge/Install-Tampermonkey%20%2F%20Violentmonkey%20%2F%20ScriptCat-brightgreen?style=for-the-badge)](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)

---

## Возможности

- **Без оверлея**: на странице магазина ничего не рисуется. Выключатель скрипта в ScriptCat включает и выключает конвертацию. Пара валют, комиссия % и ручной курс — в настройках скрипта ScriptCat (шестерёнка), не через prompt.
- **По умолчанию UAH → RUB**. Переписываются только цены в валюте **Из** (₴, если Из = UAH). Родные цены `руб.` не трогаются.
- **Живой курс** с open.er-api, запасной источник — frankfurter, через `GM_xmlhttpRequest`.
- **Чужие аддоны не трогает**: региональные цены Augmented Steam, SteamDB и ITAD не переписываются.

## Установка

1. Установите [ScriptCat](https://scriptcat.org/), [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/). В клиенте Steam это тот же путь, что у [steam-guide-exporter](https://github.com/IffyChan/steam-guide-exporter): ScriptCat внутри Extendium.
2. Нажмите кнопку **Install Userscript** выше (или откройте [steam-currency-converter.user.js](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)).
3. Откройте [store.steampowered.com](https://store.steampowered.com/) или [steamcommunity.com](https://steamcommunity.com/).
4. Сменить пару валют: ScriptCat → этот скрипт → настройки (или пункт **Settings** в меню скрипта).

## Разработка и тесты

Внешних runtime-зависимостей нет. Нужен Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## Лицензия

[MIT](LICENSE)
