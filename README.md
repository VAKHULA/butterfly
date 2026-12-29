**English** · [Українська](README.uk.md)

# Butterfly

A 3D butterfly flaps its wings in the jungle and flies to a new spot each time you scroll to the next section.

Plain HTML, CSS and one JavaScript module. [three.js](https://threejs.org) comes from a CDN and there is no build step: Yarn is only used for the local dev server.

<p align="center">
  <a href="https://vakhula.github.io/butterfly/">
    <img src="butterfly.webp" alt="A blue butterfly flies between sections of a jungle page as it scrolls: open the live version" width="100%">
  </a>
</p>

**Live preview:** https://vakhula.github.io/butterfly/

**Inspired by:** [this pen](https://codepen.io/vakhula/pen/dPGPVKe) on CodePen

```
index.html     page and the import map with the three.js version
css/style.css  all styles
js/main.js     3D scene, wing animation and flights
assets/        butterfly model, jungle picture, font
butterfly.webp looped animation for this README
preview.jpg    picture for link previews
404.html       "page not found" page
package.json   dev server (five-server)
.nvmrc         Node.js version (26)
.nojekyll      tells GitHub to publish the files as they are
```

## Settings

They are constants at the start of `js/main.js`:

| Constant | Value | What it changes |
| --- | --- | --- |
| `POSES` | | where the butterfly is and how it is turned in each section |
| `FLIGHT_TIME` | `3` | how long a flight between sections takes, in seconds |
| `FLAP_SPEED` | `0.6` | how fast the wings flap, `1` is the speed recorded in the model |

To add a section, add a `<section id="section5" class="section">` to `index.html` and a `section5` entry to `POSES`.

To update three.js, change the version in both lines of the import map in `index.html`.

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

- Model: [Animated Butterfly](https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6) by [Artistic_side](https://sketchfab.com/leorehman333), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Font: [Departure Mono](https://departuremono.com) by Helena Zhang, SIL Open Font License 1.1.
- Project structure: [github-pages-starter](https://github.com/VAKHULA/github-pages-starter).
