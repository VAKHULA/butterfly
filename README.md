**English** · [Українська](README.uk.md)

# Butterfly

A 3D butterfly flaps its wings in the jungle and flies to a new spot each time you scroll to the next section.

Plain HTML, CSS and one JavaScript module. [three.js](https://threejs.org) comes from a CDN and there is no build step: Yarn is only used for the local dev server.

**Inspired by:** [this pen](https://codepen.io/vakhula/pen/dPGPVKe) on CodePen

```
index.html     page and the import map with the three.js version
css/style.css  all styles
js/main.js     3D scene, wing animation and flights
assets/        butterfly model, jungle picture, font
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

Once: on GitHub, open Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save. On the free plan the repository has to be public.

The site goes live at `https://vakhula.github.io/butterfly/` in about a minute. After that, every push to `main` updates it.

If the repository has a different name or the site gets its own domain, change the `/butterfly/` links in `404.html`.

## Credits

- Model: [Animated Butterfly](https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6) by [Artistic_side](https://sketchfab.com/leorehman333), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Font: [Departure Mono](https://departuremono.com) by Helena Zhang, SIL Open Font License 1.1.
- Project structure: [github-pages-starter](https://github.com/VAKHULA/github-pages-starter).
