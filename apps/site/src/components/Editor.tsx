"use client";

import { Avatar, Button, Slider } from "@heroui/react";
import { graditar, graditarSpec, graditarSvg, HARMONY_COUNT, SPOT_RANGE, type Traits } from "graditar";
import { useEffect, useState, type ReactNode } from "react";
import {
  FORMAT_LABELS,
  FRAMEWORKS,
  FRAMEWORK_LIBRARIES,
  LIBRARY_LABELS,
  roundPin,
  snippet,
  type Format,
  type Framework,
  type Library,
  type Pins,
} from "@/lib/snippet";
import { Picker, PICKER_PILL } from "./Picker";
import { CheckIcon, CopyIcon, DownloadIcon, LockIcon, ShuffleIcon, UnlockIcon } from "./icons";

type Trait = keyof Traits;

const HARMONY_NAMES = ["close", "neighbours", "fan", "drift", "split", "triad", "opposites"];
const SPOT_STEPS = SPOT_RANGE[1] - SPOT_RANGE[0];

const SLIDERS: { key: Trait; label: string; hint: string }[] = [
  { key: "tone", label: "tone", hint: "pale to vivid" },
  { key: "spread", label: "spread", hint: "how far blobs sit from the centre" },
  { key: "softness", label: "softness", hint: "defined blobs to a smooth wash" },
  { key: "highlight", label: "highlight", hint: "glossy glow, 0 turns it off" },
];

const SAMPLE_SEEDS = ["ada", "grace", "linus", "margaret", "alan", "hedy", "dennis", "radia", "ken", "barbara", "tim", "katherine"];
const OTHER_SEEDS = ["grace", "linus", "margaret", "alan", "hedy", "dennis", "radia", "ken"];

const HUE_TRACK =
  "linear-gradient(to right in oklch longer hue, oklch(0.76 0.17 0), oklch(0.76 0.17 360))";

export function Editor() {
  const [seed, setSeed] = useState("ada");
  const [pins, setPins] = useState<Pins>({});
  const [framework, setFramework] = useState<Framework>("react");
  const [format, setFormat] = useState<Format>("react");
  const [selections, setSelections] = useState<Partial<Record<Framework, Library>>>({});
  const libraries = FRAMEWORK_LIBRARIES[framework];
  const library = selections[framework] ?? libraries[0];
  const [copied, setCopied] = useState(false);

  // A link such as /editor?seed=grace opens the editor on that seed.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("seed");
    if (fromUrl) setSeed(fromUrl);
  }, []);

  const model = graditarSpec(seed, pins);
  const style = graditar(seed, pins);
  const code = snippet(seed, pins, format, library);
  const pinned = Object.keys(pins).length;

  const pin = (key: Trait, value: number) => setPins((p) => ({ ...p, [key]: roundPin(value) }));
  const unpin = (key: Trait) =>
    setPins((p) => {
      const next = { ...p };
      delete next[key];
      return next;
    });
  const toggle = (key: Trait, value: number) => (key in pins ? unpin(key) : pin(key, value));

  const harmonyIndex = Math.min(HARMONY_COUNT - 1, Math.floor(model.traits.harmony * HARMONY_COUNT));
  const harmonyValue = (index: number) => (index + 0.5) / HARMONY_COUNT;
  const spotCount = SPOT_RANGE[0] + Math.round(model.traits.spots * SPOT_STEPS);

  const shuffleSeed = () => {
    const name = SAMPLE_SEEDS[Math.floor(Math.random() * SAMPLE_SEEDS.length)] as string;
    setSeed(`${name}${Math.floor(Math.random() * 100)}`);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const blob = new Blob([graditarSvg(seed, { ...pins, size: 512 })], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `graditar-${seed.replace(/[^a-z0-9_-]+/gi, "_") || "avatar"}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lock = (key: Trait, value: number) => (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={key in pins ? `Unpin ${key}` : `Pin ${key}`}
      className={key in pins ? "text-foreground" : "text-muted/60"}
      onPress={() => toggle(key, value)}
    >
      {key in pins ? <LockIcon /> : <UnlockIcon />}
    </Button>
  );

  const row = (key: Trait, label: string, readout: string, control: ReactNode, value: number, hint?: string) => (
    <div key={key} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-sm">{label}</span>
          {hint && <span className="text-muted/70 text-xs">{hint}</span>}
        </div>
        <div className="flex items-center gap-1">
          <span className={`font-mono text-xs tabular-nums ${key in pins ? "text-foreground" : "text-muted"}`}>{readout}</span>
          {lock(key, value)}
        </div>
      </div>
      {control}
    </div>
  );

  const slider = (key: Trait, track?: string) => (
    <Slider
      aria-label={key}
      minValue={0}
      maxValue={1}
      step={0.01}
      value={model.traits[key]}
      onChange={(v) => pin(key, v as number)}
    >
      <Slider.Track className={track ? "border-x-transparent!" : undefined} style={track ? { backgroundImage: track } : undefined}>
        {!track && <Slider.Fill />}
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );

  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-5 pt-24 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <section className="flex min-w-0 flex-col items-center gap-8">
        <div className="flex items-center gap-2">
          <label htmlFor="seed" className="text-muted text-lg">
            seed
          </label>
          <input
            id="seed"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className="border-border focus:border-foreground w-48 border-b bg-transparent px-1 py-0.5 text-lg outline-none"
          />
          <Button isIconOnly size="sm" variant="ghost" aria-label="Try another seed" onPress={shuffleSeed}>
            <ShuffleIcon />
          </Button>
        </div>

        <div className="size-44 rounded-full" style={style} />

        <div className="flex items-center gap-4">
          {[64, 40, 28, 20].map((size) => (
            <div key={size} className="rounded-full" style={{ width: size, height: size, ...style }} />
          ))}
          <div className="size-10 rounded-xl" style={style} />
        </div>

        <div className="flex flex-col items-center gap-3">
          <span className="text-muted text-xs">other seeds, same pins</span>
          <div className="flex flex-wrap justify-center gap-3">
            {OTHER_SEEDS.map((other) => (
              <Avatar key={other} aria-label={other}>
                <Avatar.Fallback style={graditar(other, pins)} />
              </Avatar>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted text-sm">your code</span>
            <div className="flex flex-wrap items-center gap-1">
              <div className="border-border flex items-center rounded-full border p-0.5 text-sm">
                <Picker
                  label="Framework"
                  value={framework}
                  options={FRAMEWORKS}
                  labels={FORMAT_LABELS}
                  className={segment(format === framework)}
                  onChange={(next) => {
                    setFramework(next);
                    setFormat(next);
                  }}
                />
                {(["css", "img"] as const).map((f) => (
                  <Button key={f} size="sm" variant="ghost" className={segment(format === f)} onPress={() => setFormat(f)}>
                    {FORMAT_LABELS[f].toLowerCase()}
                  </Button>
                ))}
              </div>
              {format === framework && (
                <Picker
                  label="UI library"
                  value={library}
                  options={libraries}
                  labels={LIBRARY_LABELS}
                  className={PICKER_PILL}
                  onChange={(next) => setSelections((prev) => ({ ...prev, [framework]: next }))}
                />
              )}
              <Button isIconOnly size="sm" variant="ghost" aria-label="Download SVG" onPress={download}>
                <DownloadIcon />
              </Button>
            </div>
          </div>
          <div className="bg-surface border-border relative rounded-2xl border">
            <pre className="max-h-80 overflow-auto p-5 pr-12 font-mono text-[13px] leading-6">{code}</pre>
            <Button isIconOnly size="sm" variant="ghost" aria-label="Copy code" className="absolute top-3 right-3" onPress={copy}>
              {copied ? <CheckIcon /> : <CopyIcon />}
            </Button>
          </div>
          <p className="text-muted text-sm">
            {pinned === 0
              ? "Nothing is pinned, so this avatar comes entirely from the seed. That is the default, and usually the right one."
              : `${pinned} ${pinned === 1 ? "trait is" : "traits are"} pinned for every seed. Everything else still comes from the seed.`}
          </p>
        </div>
      </section>

      <aside className="bg-surface border-border flex flex-col gap-6 self-start rounded-3xl border p-6">
        <div className="flex items-center justify-between">
          <span className="text-muted text-sm">{pinned === 0 ? "nothing pinned" : `${pinned} pinned`}</span>
          <Button size="sm" variant="ghost" isDisabled={pinned === 0} onPress={() => setPins({})}>
            unpin all
          </Button>
        </div>

        <Group title="colour">
          {row("hue", "hue", model.traits.hue.toFixed(2), slider("hue", HUE_TRACK), model.traits.hue)}
          {row(
            "harmony",
            "harmony",
            HARMONY_NAMES[harmonyIndex] as string,
            <div className="flex flex-wrap gap-1.5">
              {HARMONY_NAMES.map((name, index) => {
                const colors = graditarSpec(seed, { ...pins, harmony: harmonyValue(index) }).colors;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={index === harmonyIndex}
                    onClick={() => pin("harmony", harmonyValue(index))}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      index === harmonyIndex ? "border-foreground/60 text-foreground" : "border-border text-muted hover:text-foreground"
                    }`}
                  >
                    <span className="flex">
                      {colors.slice(0, 3).map((color, i) => (
                        <span key={i} className="-ml-1 size-3 rounded-full first:ml-0" style={{ background: color }} />
                      ))}
                    </span>
                    {name}
                  </button>
                );
              })}
            </div>,
            harmonyValue(harmonyIndex),
          )}
          {SLIDERS.slice(0, 1).map((s) => row(s.key, s.label, model.traits[s.key].toFixed(2), slider(s.key), model.traits[s.key], s.hint))}
        </Group>

        <Group title="shape">
          {row(
            "spots",
            "blobs",
            String(spotCount),
            <Slider
              aria-label="blobs"
              minValue={SPOT_RANGE[0]}
              maxValue={SPOT_RANGE[1]}
              step={1}
              value={spotCount}
              onChange={(v) => pin("spots", ((v as number) - SPOT_RANGE[0]) / SPOT_STEPS)}
            >
              <Slider.Track>
                <Slider.Fill />
                <Slider.Thumb />
              </Slider.Track>
            </Slider>,
            (spotCount - SPOT_RANGE[0]) / SPOT_STEPS,
          )}
          {SLIDERS.slice(1, 3).map((s) => row(s.key, s.label, model.traits[s.key].toFixed(2), slider(s.key), model.traits[s.key], s.hint))}
          {row(
            "layout",
            "layout",
            model.traits.layout.toFixed(2),
            <Button size="sm" variant="secondary" className="self-start" onPress={() => pin("layout", Math.random())}>
              <ShuffleIcon /> rearrange
            </Button>,
            model.traits.layout,
            "moves the blobs, keeps the colours",
          )}
        </Group>

        <Group title="finish">
          {SLIDERS.slice(3).map((s) => row(s.key, s.label, model.traits[s.key].toFixed(2), slider(s.key), model.traits[s.key], s.hint))}
        </Group>
      </aside>
    </main>
  );
}

const segment = (active: boolean): string =>
  `h-7 rounded-full px-3 ${active ? "bg-foreground text-background hover:bg-foreground" : "text-muted"}`;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="border-border text-muted border-b pb-2 text-xs">{title}</div>
      {children}
    </div>
  );
}
