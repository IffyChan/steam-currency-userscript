# Конвертер валют Steam

[![English](https://img.shields.io/badge/lang-English-grey.svg)](README.md)
[![Русский](https://img.shields.io/badge/lang-Русский-blue.svg)](README.ru.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Переводит цены в магазине и сообществе Steam между двумя валютами. Пара по умолчанию: ₴ → руб.**

[![Установить скрипт](https://img.shields.io/badge/Install-Tampermonkey%20%2F%20Violentmonkey%20%2F%20ScriptCat-brightgreen?style=for-the-badge)](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)

---

## Возможности

- **Без оверлея**: на странице ничего нет, пока не открыть **Settings** в меню скрипта. Один и тот же диалог в Tampermonkey, Violentmonkey и ScriptCat. В ScriptCat пара также есть в конфиге скрипта (те же ключи `converter.*`).
- **По умолчанию UAH → RUB**. Переписываются только цены в валюте **Из** (₴, если Из = UAH). Родные цены `руб.` не трогаются.
- **Живой курс** с open.er-api, запасной источник — frankfurter, через `GM_xmlhttpRequest`.
- **Чужие аддоны не трогает**: региональные цены Augmented Steam, SteamDB и ITAD не переписываются.

## Установка

1. Установите [ScriptCat](https://scriptcat.org/), [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/). В клиенте Steam это тот же путь, что у [steam-guide-exporter](https://github.com/IffyChan/steam-guide-exporter): ScriptCat внутри Extendium.
2. Нажмите кнопку **Install Userscript** выше (или откройте [steam-currency-converter.user.js](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)).
3. Откройте [store.steampowered.com](https://store.steampowered.com/) или [steamcommunity.com](https://steamcommunity.com/).
4. Сменить пару валют: меню скрипта → **Settings**.

## Augmented Steam

Этот скрипт можно использовать вместе с [Augmented Steam](https://store.steampowered.com/app/1814570/Augmented%20Steam/). Они делают разное.

Augmented Steam подтягивает **настоящие цены Steam по регионам** (например 849,00₴ в Украине), переводит их **своим курсом** и показывает сравнение **0% / 33%** между странами. Цена **Add to Cart** в вашем регионе (например 1 561,61 руб. в России) — это **тариф Valve для RU**, а не «цена Украины × курс сегодня». Небольшое расхождение между строкой AS и кнопкой покупки нормально; это не значит, что наш скрипт накрутил неверный процент.

Скрипт берёт курс с **open.er-api / frankfurter** (кросс-курс через USD, кэш около суток). Он меняет только текст в валюте **Из**. Таблицу регионов Augmented Steam не трогает. **Fee %** в **Settings** действует только на переписанные им цены (по умолчанию 0). Если магазин уже в валюте **В** (всё в `руб.` при Из = UAH), на этой странице конвертация не включается, чтобы не мешать аддонам.

Если на странице в **₴** наша сумма и подсказка AS в рублях чуть расходятся — чаще всего другой источник курса и округление, а не ошибка в процентах AS.

## Разработка и тесты

Внешних runtime-зависимостей нет. Нужен Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## Лицензия

[MIT](LICENSE)
