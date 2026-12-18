# Конвертер валют Steam

[![English](https://img.shields.io/badge/lang-English-grey.svg)](README.md)
[![Русский](https://img.shields.io/badge/lang-Русский-blue.svg)](README.ru.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Переводит цены в магазине и сообществе Steam между двумя валютами. Пара по умолчанию: ₴ → руб.**

[![Установить скрипт](https://img.shields.io/badge/Install-Tampermonkey%20%2F%20Violentmonkey-brightgreen?style=for-the-badge)](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)

---

## Возможности

- **Чип на странице**: валюта «из» / «в», комиссия %, ручной курс. Настройки лежат в `localStorage` на странице Steam и не сбрасываются после перезагрузки.
- **По умолчанию UAH → RUB**: другую пару можно выбрать в чипе.
- **Живой курс** с open.er-api, запасной источник — frankfurter. В обычном браузере скрипт ходит через `GM_xmlhttpRequest` / `fetch`.
- **Клиент Steam (Millennium)**: Lua-бэкенд качает курс вне CSP страницы магазина — сам магазин эти API не пускает.
- **Подписи чипа** на английском или русском, по языку страницы Steam.

## Установка

1. Установите [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/).
2. Нажмите кнопку **Install Userscript** выше (или откройте [steam-currency-converter.user.js](https://raw.githubusercontent.com/IffyChan/steam-currency-userscript/main/steam-currency-converter.user.js)).
3. Откройте [store.steampowered.com](https://store.steampowered.com/) или [steamcommunity.com](https://steamcommunity.com/).
4. Чип **Валюта** — в правом нижнем углу.

## Millennium (Steam Homebrew)

Страницы магазина и сообщества режут скрипты темы с `millennium.host` и `fetch` к курсовым API. В репозитории есть плагин: тот же userscript как webkit preload и курс через Lua `http.get`.

1. Скопируйте папку `millennium` в каталог плагинов Millennium.
2. Скопируйте `steam-currency-converter.user.js` в `millennium/webkit/steam-currency-converter.user.js` (в этом репозитории файл уже лежит там).
3. Включите **Steam Currency Converter** в Millennium и перезапустите Steam.

## Разработка и тесты

Внешних runtime-зависимостей нет. Нужен Node.js 18+.

```bash
node --check steam-currency-converter.user.js
node --test test/converter.test.js
```

## Лицензия

[MIT](LICENSE)
