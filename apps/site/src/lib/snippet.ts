import { graditarCss, TRAITS, type Traits } from "graditar";

export type Pins = Partial<Record<keyof Traits, number>>;

export const FRAMEWORKS = ["react", "react-native", "vue", "svelte", "solid", "astro"] as const;
export type Framework = (typeof FRAMEWORKS)[number];

export const FORMATS = [...FRAMEWORKS, "css", "img"] as const;
export type Format = (typeof FORMATS)[number];

export const FORMAT_LABELS: Record<Format, string> = {
  react: "React",
  "react-native": "React Native",
  vue: "Vue",
  svelte: "Svelte",
  solid: "Solid",
  astro: "Astro",
  css: "CSS",
  img: "Image",
};

/** React UI libraries, each with its own way of filling an avatar's fallback. */
export const LIBRARIES = ["shadcn", "heroui", "mui", "chakra", "mantine", "antd", "radix", "base", "none"] as const;
export const FRAMEWORK_LIBRARIES = {
  react: LIBRARIES,
  "react-native": ["paper", "nativebase", "none"],
  vue: ["shadcn-vue", "nuxt", "primevue", "none"],
  svelte: ["shadcn-svelte", "skeleton", "none"],
  solid: ["kobalte", "hope", "none"],
  astro: ["daisy", "flowbite", "none"],
} as const satisfies Record<Framework, readonly string[]>;

export type Library = (typeof FRAMEWORK_LIBRARIES)[Framework][number];

export const LIBRARY_LABELS: Record<Library, string> = {
  shadcn: "shadcn/ui",
  heroui: "HeroUI",
  mui: "MUI",
  chakra: "Chakra UI",
  mantine: "Mantine",
  antd: "Ant Design",
  radix: "Radix UI",
  base: "Base UI",
  paper: "React Native Paper",
  nativebase: "NativeBase",
  "shadcn-vue": "shadcn-vue",
  nuxt: "Nuxt UI",
  primevue: "PrimeVue",
  "shadcn-svelte": "shadcn-svelte",
  skeleton: "Skeleton",
  kobalte: "Kobalte",
  hope: "Hope UI",
  daisy: "daisyUI",
  flowbite: "Flowbite",
  none: "No library",
};

/** Editor values are kept at two decimals so the snippet is exactly what is on screen. */
export const roundPin = (value: number): number => Math.round(value * 100) / 100;

/** The options argument, or an empty string when nothing is pinned. */
export function formatPins(pins: Pins): string {
  const parts = TRAITS.filter((key) => pins[key] !== undefined).map((key) => `${key}: ${roundPin(pins[key] as number)}`);
  return parts.length ? `{ ${parts.join(", ")} }` : "";
}

/** A single-quoted JavaScript string that is safe inside a double-quoted HTML attribute. */
const attributeString = (value: string): string =>
  `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/&/g, "&amp;").replace(/"/g, "&quot;")}'`;

/** The React snippet for one UI library. `call` is the graditar(...) expression. */
function reactSnippet(call: string, library: Library): string {
  const slots = (source: string, root: string, image: string, fallback: string, fallbackFirst = false): string[] => {
    const img = `  <${image} src={user.image} />`;
    const fb = `  <${fallback} style={${call}} />`;
    return [source, ``, `<${root}>`, ...(fallbackFirst ? [fb, img] : [img, fb]), `</${root}>`];
  };
  const lines = ((): string[] => {
    switch (library) {
      case "shadcn":
        return slots(
          `import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";`,
          "Avatar",
          "AvatarImage",
          "AvatarFallback",
        );
      case "heroui":
        return slots(`import { Avatar } from "@heroui/react";`, "Avatar", "Avatar.Image", "Avatar.Fallback");
      case "chakra":
        return slots(`import { Avatar } from "@chakra-ui/react";`, "Avatar.Root", "Avatar.Image", "Avatar.Fallback", true);
      case "radix":
        return slots(`import { Avatar } from "radix-ui";`, "Avatar.Root", "Avatar.Image", "Avatar.Fallback");
      case "base":
        return slots(`import { Avatar } from "@base-ui/react/avatar";`, "Avatar.Root", "Avatar.Image", "Avatar.Fallback");
      case "mui":
        return [
          `import Avatar from "@mui/material/Avatar";`,
          ``,
          `// The space takes the place of MUI's default person icon.`,
          `<Avatar src={user.image} style={${call}}>`,
          `  {" "}`,
          `</Avatar>`,
        ];
      case "mantine":
        return [
          `import { Avatar } from "@mantine/core";`,
          ``,
          `// The space takes the place of Mantine's default placeholder icon.`,
          `<Avatar src={user.image} styles={{ placeholder: ${call} }}>`,
          `  {" "}`,
          `</Avatar>`,
        ];
      case "antd":
        return [`import { Avatar } from "antd";`, ``, `<Avatar src={user.image} style={${call}} />`];
      default:
        return [
          ``,
          `<span`,
          `  style={{ display: "inline-block", width: 40, height: 40, borderRadius: "50%", ...${call} }}`,
          `/>`,
        ];
    }
  })();
  return [`import { graditar } from "graditar";`, ...lines].join("\n");
}

/** Code that reproduces the avatar on screen: this seed, with these pins. */
export function snippet(seed: string, pins: Pins, format: Format, library: Library = "shadcn"): string {
  const options = formatPins(pins);
  const tail = options ? `, ${options}` : "";
  const args = JSON.stringify(seed) + tail;
  switch (format) {
    case "react":
      return reactSnippet(`graditar(${args})`, library);
    case "react-native": {
      const imports = `import { graditar } from "graditar";`;
      if (library === "paper") {
        return [
          imports,
          `import { Avatar } from "react-native-paper";`,
          ``,
          `<Avatar.Text size={40} label="" style={graditar(${args})} />`,
        ].join("\n");
      }
      const [tag, source] = library === "nativebase" ? ["Box", "native-base"] : ["View", "react-native"];
      return [
        imports,
        `import { ${tag} } from "${source}";`,
        ``,
        `<${tag} style={{ width: 40, height: 40, borderRadius: 20, ...graditar(${args}) }} />`,
      ].join("\n");
    }
    case "vue": {
      const style = `:style="graditar(${attributeString(seed)}${tail})"`;
      const imports = [`<script setup>`, `import { graditar } from "graditar";`];
      let template = `  <span class="avatar" ${style} />`;
      if (library === "shadcn-vue") {
        imports.push(`import { Avatar, AvatarFallback } from "@/components/ui/avatar";`);
        template = `  <Avatar>\n    <AvatarFallback ${style} />\n  </Avatar>`;
      } else if (library === "nuxt") {
        template = `  <UAvatar ${style} />`;
      } else if (library === "primevue") {
        imports.push(`import Avatar from "primevue/avatar";`);
        template = `  <Avatar shape="circle" ${style} />`;
      }
      return [...imports, `</script>`, ``, `<template>`, template, `</template>`].join("\n");
    }
    case "svelte": {
      const imports = [`<script>`, `  import { graditarCss } from "graditar";`];
      let markup = `<span class="avatar" style:background={graditarCss(${args})} />`;
      if (library === "shadcn-svelte" || library === "skeleton") {
        const shadcn = library === "shadcn-svelte";
        imports.push(shadcn
          ? `  import * as Avatar from "$lib/components/ui/avatar/index.js";`
          : `  import { Avatar } from "@skeletonlabs/skeleton-svelte";`);
        const root = shadcn ? "Avatar.Root" : "Avatar";
        markup = [
          `<${root}>`,
          `  <Avatar.Fallback style={"background: " + graditarCss(${args})} />`,
          `</${root}>`,
        ].join("\n");
      }
      return [...imports, `</script>`, ``, markup].join("\n");
    }
    case "solid": {
      const imports = [`import { graditarCss } from "graditar";`];
      const style = `style={{ display: "inline-block", width: "40px", height: "40px", "border-radius": "50%", background: graditarCss(${args}) }}`;
      if (library === "kobalte") {
        return [...imports, `import { Image } from "@kobalte/core/image";`, ``,
          `<Image>`, `  <Image.Fallback ${style} />`, `</Image>`].join("\n");
      }
      if (library === "hope") {
        return [...imports, `import { Box } from "@hope-ui/solid";`, ``, `<Box ${style} />`].join("\n");
      }
      return [...imports, ``, `<span class="avatar" style={{ background: graditarCss(${args}) }} />`].join("\n");
    }
    case "astro": {
      const style = `style={{ background: graditarCss(${args}) }}`;
      let markup = `<span class="avatar" ${style} />`;
      if (library === "daisy") {
        markup = `<div class="avatar avatar-placeholder">\n  <div class="w-10 rounded-full" ${style}></div>\n</div>`;
      } else if (library === "flowbite") {
        markup = `<div class="relative w-10 h-10 overflow-hidden rounded-full" ${style}></div>`;
      }
      return [`---`, `import { graditarCss } from "graditar";`, `---`, ``, markup].join("\n");
    }
    case "css":
      return [`.avatar {`, `  background: ${graditarCss(seed, pins).replace(/\),(?=radial-gradient|#)/g, "),\n    ")};`, `}`].join("\n");
    case "img":
      return [
        `import { graditarDataUri } from "graditar";`,
        ``,
        `<img src={graditarDataUri(${args})} width={40} height={40} alt="" />`,
      ].join("\n");
  }
}
