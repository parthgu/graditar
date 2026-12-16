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
export type Library = (typeof LIBRARIES)[number];

export const LIBRARY_LABELS: Record<Library, string> = {
  shadcn: "shadcn/ui",
  heroui: "HeroUI",
  mui: "MUI",
  chakra: "Chakra UI",
  mantine: "Mantine",
  antd: "Ant Design",
  radix: "Radix UI",
  base: "Base UI",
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
      case "none":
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
    case "react-native":
      // React Native reads the same radial-gradient syntax in backgroundImage.
      return [
        `import { graditar } from "graditar";`,
        `import { View } from "react-native";`,
        ``,
        `<View style={{ width: 40, height: 40, borderRadius: 20, ...graditar(${args}) }} />`,
      ].join("\n");
    case "vue":
      return [
        `<script setup>`,
        `import { graditar } from "graditar";`,
        `</script>`,
        ``,
        `<template>`,
        `  <span class="avatar" :style="graditar(${attributeString(seed)}${tail})" />`,
        `</template>`,
      ].join("\n");
    case "svelte":
      return [
        `<script>`,
        `  import { graditarCss } from "graditar";`,
        `</script>`,
        ``,
        `<span class="avatar" style:background={graditarCss(${args})} />`,
      ].join("\n");
    case "solid":
      // Solid sets styles by their CSS names, so it takes the background string.
      return [
        `import { graditarCss } from "graditar";`,
        ``,
        `<span class="avatar" style={{ background: graditarCss(${args}) }} />`,
      ].join("\n");
    case "astro":
      return [
        `---`,
        `import { graditarCss } from "graditar";`,
        `---`,
        ``,
        `<span class="avatar" style={{ background: graditarCss(${args}) }} />`,
      ].join("\n");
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
