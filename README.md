**English** · [Українська](README.uk.md)

# Butterfly

A blue morpho flies through a rainforest: each time you scroll to the next section it finds a new spot, while the view goes from the crowns of the trees down to the ferns.

Plain HTML, CSS and JavaScript modules. [three.js](https://threejs.org) comes from a CDN and there is no build step: Yarn is only used for the local dev server. There are no picture or model files on the page either: the butterfly and the forest are made in code.

<p align="center">
  <a href="https://vakhula.github.io/butterfly/">
    <img src="butterfly.webp" alt="A blue butterfly flies through a rainforest while the page scrolls: open the live version" width="100%">
  </a>
</p>

**Live preview:** https://vakhula.github.io/butterfly/

**Inspired by:** [this pen](https://codepen.io/vakhula/pen/dPGPVKe) on CodePen

```
index.html       page and the import map with the three.js version
css/style.css    all styles, sun rays and mist
js/main.js       3D scene, scrolling and flights between sections
js/butterfly.js  butterfly model: wings, body, flapping
js/jungle.js     rainforest in three layers
js/leaves.js     plants: banana, monstera, ferns, palms, lianas
js/pollen.js     pollen that floats in the light
js/paint.js      helpers for painting
assets/          font
butterfly.webp   looped animation for this README
preview.jpg      picture for link previews
404.html         "page not found" page
package.json     dev server (five-server)
.nvmrc           Node.js version (26)
.nojekyll        tells GitHub to publish the files as they are
```

## How it works

- **Butterfly.** The wings are meshes cut along their outline. Their colours, veins and eyespots are painted on canvases when the page opens: blue scales on top, brown with eyespots below, like a real morpho. While a wing flaps, its tip and back edge repeat the movement of the front a moment later, so the wing bends.
- **Rainforest.** Three canvases: misty trees far away, plants along the sides, and dark blurred leaves right in front of you. Near layers move faster than far ones when you scroll. The same seed always grows the same forest, and it is painted again only when the size of the window changes.
- **Reduced motion.** If it is turned on in the system, the layers, rays and mist stay still.

## Settings

| Constant | File | Value | What it changes |
| --- | --- | --- | --- |
| `POSES` | `js/main.js` | | where the butterfly is and how it is turned in each section |
| `AGILITY` | `js/main.js` | `2.1` | how fast it gets to the next section |
| `BEATS`, `FLIGHT_LOOP` | `js/butterfly.js` | `8`, `10` | wing beats in one loop (a whole number) and the length of the loop in seconds |
| `TIP_LAG`, `TAIL_LAG` | `js/butterfly.js` | `0.85`, `0.55` | how much the wings bend |
| `BORDER`, `FRONT`, `FLOWERS` | `js/jungle.js` | | which plants grow where |
| `TONES` | `js/jungle.js` | | colours of the leaves |

To add a section, add a `<section id="section5" class="section">` to `index.html` and a `section5` entry to `POSES`.

To update three.js, change the version in the import map in `index.html`.

## Dev server

Requires Node.js 26 and Yarn. With nvm, switch to the right Node.js version in the project folder:

```sh
nvm use
```

Install once:

```sh
yarn install
```

Then start it:

```sh
yarn dev
```

It opens `http://localhost:5500` and reloads the page every time you save a file. Opening `index.html` directly from the disk doesn't work: browsers block modules there.

## Publish

GitHub Pages publishes the `main` branch: every push updates the site in about a minute.

In a copy of this repository, turn it on once: Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.

If the repository has a different name or the site gets its own domain, change the `/butterfly/` links in `404.html` and the `og:` addresses in `index.html`.

## Credits

- Font: [Fraunces](https://github.com/undercasetype/Fraunces) by The Fraunces Project Authors, SIL Open Font License 1.1.
- Project structure: [github-pages-starter](https://github.com/VAKHULA/github-pages-starter).
