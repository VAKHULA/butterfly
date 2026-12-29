[English](README.md) · **Українська**

# Метелик

3D-метелик махає крилами в джунглях і перелітає на нове місце щоразу, коли ви прокручуєте до наступної секції.

Чистий HTML, CSS і один JavaScript-модуль. [three.js](https://threejs.org) підключено з CDN, збирання немає: Yarn потрібен лише для локального dev-сервера.

<p align="center">
  <a href="https://vakhula.github.io/butterfly/">
    <img src="butterfly.webp" alt="Синій метелик перелітає між секціями сторінки з джунглями під час прокручування: відкрити живу версію" width="100%">
  </a>
</p>

**Превʼю:** https://vakhula.github.io/butterfly/

**Натхнення:** [цей пен](https://codepen.io/vakhula/pen/dPGPVKe) на CodePen

```
index.html     сторінка та import map з версією three.js
css/style.css  усі стилі
js/main.js     3D-сцена, помахи крил і перельоти
assets/        модель метелика, картинка джунглів, шрифт
butterfly.webp зациклена анімація для цього README
preview.jpg    картинка для превʼю посилань
404.html       сторінка «не знайдено»
package.json   dev-сервер (five-server)
.nvmrc         версія Node.js (26)
.nojekyll      каже GitHub публікувати файли як є
```

## Налаштування

Це константи на початку `js/main.js`:

| Константа | Значення | Що змінює |
| --- | --- | --- |
| `POSES` | | де метелик і як він повернутий у кожній секції |
| `FLIGHT_TIME` | `3` | скільки секунд триває переліт між секціями |
| `FLAP_SPEED` | `0.6` | швидкість помахів, `1` відповідає швидкості, записаній у моделі |

Щоб додати секцію, додайте `<section id="section5" class="section">` в `index.html` і запис `section5` у `POSES`.

Щоб оновити three.js, змініть версію в обох рядках import map в `index.html`.

## Dev-сервер

Потрібні Node.js 26 і Yarn. Якщо у вас nvm, перемкніться на потрібну версію Node.js у папці проєкту:

```sh
nvm use
```

Один раз встановіть залежності:

```sh
yarn install
```

Потім запускайте:

```sh
yarn dev
```

Відкриється `http://localhost:5500`, і сторінка перезавантажуватиметься щоразу, коли ви зберігаєте файл. Відкрити `index.html` просто з диска не вийде: браузери блокують там модулі.

## Публікація

GitHub Pages публікує гілку `main`: кожен push оновлює сайт приблизно за хвилину.

У копії цього репозиторію ввімкніть це один раз: Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

Якщо репозиторій називається інакше або сайт має власний домен, змініть посилання `/butterfly/` у `404.html` і адреси `og:` в `index.html`.

## Автори

- Модель: [Animated Butterfly](https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6) від [Artistic_side](https://sketchfab.com/leorehman333), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Шрифт: [Departure Mono](https://departuremono.com) від Helena Zhang, SIL Open Font License 1.1.
- Структура проєкту: [github-pages-starter](https://github.com/VAKHULA/github-pages-starter).
