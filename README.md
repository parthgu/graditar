<a href="https://graditar.dev">
  <img src="./.github/readme-avatars.svg" alt="Seven Graditar avatars, each a different soft gradient" width="100%" />
</a>

<h1 align="center">graditar</h1>

<p align="center">
  Deterministic gradient avatars as plain CSS or SVG. Give it a seed and it returns a gradient for any element, with nothing stored and nothing fetched.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/graditar"><img src="https://img.shields.io/npm/v/graditar?color=111&labelColor=111" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/gzipped-2.3_kB-111?labelColor=111" alt="2.3 kB gzipped" />
  <img src="https://img.shields.io/badge/dependencies-0-111?labelColor=111" alt="no dependencies" />
  <img src="https://img.shields.io/badge/types-included-111?labelColor=111" alt="TypeScript types included" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-111?labelColor=111" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://graditar.dev/editor"><b>Editor →</b></a> &nbsp;·&nbsp;
  <a href="https://graditar.dev/docs"><b>Docs →</b></a> &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/graditar"><b>npm →</b></a>
</p>

---

Graditar turns any seed, such as a user id, an email or a name, into a soft mesh-gradient avatar. The same seed always gives the same gradient, so a person looks the same everywhere they appear and there is **no image to store or load**.

It is a plain function, not a component. It returns a CSS background, so it goes on the element you already have: the fallback slot of your avatar component, a `<span>`, or a server-rendered string. It does not need React, and it runs on the server as well as in the browser. When you need an image, the same seed gives the same picture as an SVG.

## Quick start

```bash
npm i graditar   # or: pnpm add / yarn add / bun add
```

```tsx
import { graditar } from "graditar";

function UserAvatar({ user }) {
  return <span className="avatar" style={graditar(user.id)} />;
}
```

`graditar(seed)` returns `{ backgroundColor, backgroundImage }`. The gradient fills whatever element it is on, so the size and the `border-radius` stay in your CSS. With an avatar component, pass it to the fallback: `<AvatarFallback style={graditar(user.id)} />`.

To give every avatar a shared look, pin a trait and let the seed choose the rest:

```ts
graditar(user.id, { hue: [0.05, 0.58, 0.72] }); // the seed picks one of your brand hues
graditar(user.id, { tone: 0.2, highlight: 0 }); // paler colours, no glossy highlight
```

The other functions, the eight traits and the SVG output are in the **[package README](./packages/graditar/README.md)** and the **[docs](https://graditar.dev/docs)**. The **[editor](https://graditar.dev/editor)** lets you tune an avatar by eye and copies the code for your framework.

## What's in this repo

| Path | What |
| --- | --- |
| [`packages/graditar`](./packages/graditar) | **`graditar`**, the published library. One source file, no dependencies. |
| [`apps/site`](./apps/site) | The Next.js site at [graditar.dev](https://graditar.dev): the home page, the editor and the docs. |
| [`apps/lab`](./apps/lab) | A scratch page for tuning the engine: many seeds at once, at several sizes, as CSS and as SVG. |

## Local development

The repo is a **pnpm** workspace (see `packageManager` in `package.json`).

```bash
pnpm install
pnpm build                            # the library, then the site
pnpm --filter @graditar/site dev      # the site → http://localhost:3200
pnpm lab                              # the lab → http://localhost:5199
pnpm lint
pnpm typecheck
pnpm test
```

Build before `typecheck` or `test` on a fresh checkout: the site imports the library's built output.

A snapshot test in [`packages/graditar/test`](./packages/graditar/test) locks what each seed draws. If a change alters the output, the test fails, and the new snapshot is only accepted together with a higher `ALGORITHM_VERSION` and a new major version.

## License

[MIT](./LICENSE), free to use. By [Parth Gupta](https://github.com/parthgu).
