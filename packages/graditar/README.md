# graditar

Deterministic gradient avatars as plain CSS or SVG.

Graditar turns a seed, such as a user id, an email or a name, into a soft gradient avatar. The same seed always gives the same gradient, with nothing stored and nothing fetched. It is a handful of pure functions with no dependencies, about 2 KB, and it does not need React.

- Docs: https://graditar.dev/docs
- Editor, to tune an avatar by eye and copy the code: https://graditar.dev/editor

## Install

```sh
npm i graditar
```

Or `pnpm add graditar`, `yarn add graditar`, `bun add graditar`.

## Use

`graditar(seed)` returns a style object with `backgroundColor` and `backgroundImage`. Put it on any element.

```tsx
import { graditar } from "graditar";

export function UserAvatar({ userId }: { userId: string }) {
  return (
    <span style={{ display: "inline-block", width: 40, height: 40, borderRadius: "50%", ...graditar(userId) }} />
  );
}
```

If you already have an avatar component with a fallback slot, pass the object as that slot's `style`, for example `<AvatarFallback style={graditar(user.id)} />`.

Outside JSX, `graditarCss(seed)` returns the same gradient as one string for the CSS `background` property.

```ts
import { graditarCss } from "graditar";

element.style.background = graditarCss(userId);
```

The gradient fills the element it is on. Set the size and the `border-radius` with ordinary CSS.

Every function is synchronous and uses no browser API, so it also runs on the server and the avatar is already in server-rendered HTML.

## Functions

| Function | Returns |
| --- | --- |
| `graditar(seed, options?)` | `{ backgroundColor, backgroundImage }`, a style object for any element |
| `graditarCss(seed, options?)` | The same gradient as one CSS `background` string |
| `graditarSvg(seed, options?)` | A standalone SVG document. Also takes `size` and `title` |
| `graditarDataUri(seed, options?)` | The SVG as a data URI, for an `<img src>` |
| `graditarSpec(seed, options?)` | The resolved traits, colours and blob positions, to draw it yourself |

A seed is a string or a number, used exactly as given: `"Ada"` and `"ada"` are different avatars. Prefer a value that never changes for a user, such as their id.

The package ships as an ES module and as CommonJS, with TypeScript types.

## Pinning traits

Every visual decision is a trait: a number from 0 to 1 that Graditar derives from the seed. Pass a trait in the options to pin it. Anything you leave out still comes from the seed, so avatars stay distinct while sharing a look.

```ts
// Every avatar starts from the same blue. The seed still chooses the rest.
graditar(user.id, { hue: 0.72 });

// The seed chooses one of your brand hues.
graditar(user.id, { hue: [0.05, 0.58, 0.72] });

// Paler colours and no glossy highlight.
graditar(user.id, { tone: 0.2, highlight: 0 });
```

| Trait | What it does |
| --- | --- |
| `hue` | The base colour, as a position around the colour wheel |
| `harmony` | How far the other colours sit from the base: neighbours at 0, opposites at 1 |
| `tone` | Pale and soft at 0, deep and vivid at 1 |
| `spots` | How many blobs of colour, from 1 to 9 |
| `spread` | How far the blobs sit from the centre |
| `softness` | Defined blobs at 0, a smooth wash at 1 |
| `highlight` | The strength of the glossy glow in the upper left. 0 turns it off |
| `layout` | Rearranges the blobs without changing the colours |

Options change the picture, so keep one options object and pass it everywhere a user's avatar is drawn.

## Images

```tsx
import { graditarDataUri, graditarSvg } from "graditar";

// As an image source.
<img src={graditarDataUri(user.id)} width={40} height={40} alt="" />;

// As markup, to save as a file or send from a server route.
const svg = graditarSvg(user.id, { size: 512, title: user.name });
```

Most email clients and social cards do not display SVG. For those, convert the SVG to a PNG on your server.

## Stability

A seed draws the same avatar for as long as you stay on the same major version. A snapshot test in the repository locks the output, and any change to it ships as a new major version with a higher `ALGORITHM_VERSION`, which the package exports.

## License

MIT
