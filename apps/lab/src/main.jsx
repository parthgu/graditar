import { GradientAvatar } from "@outpacelabs/avatars";
import { graditar, graditarDataUri, graditarSpec } from "graditar";
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./lab.css";

const NAMES = [
  "ada@example.com", "grace.hopper", "linus", "Margaret Hamilton", "user_1042", "7f3c9a1e-22b4-4c0d-9a51-0e6f1c2d3b4a",
  "alan", "katherine@example.org", "dennis", "barbara", "ken", "radia", "tim", "hedy", "42", "1337",
];
const seedAt = (prefix, i) => (i < NAMES.length && !prefix ? NAMES[i] : `${prefix || "seed"}-${i}`);

const TRAITS = ["hue", "harmony", "tone", "spots", "spread", "softness", "highlight", "layout"];
const SIZES = [20, 32, 48, 96, 160];

function Ours({ seed, size, radius, pins, mode }) {
  const style = { width: size, height: size, borderRadius: radius, display: "block" };
  if (mode === "svg") return <img alt="" src={graditarDataUri(seed, pins)} style={style} />;
  return <div style={{ ...style, ...graditar(seed, pins) }} />;
}

function Theirs({ seed, size, radius }) {
  return <GradientAvatar seed={seed} size={size} radius={radius} />;
}

function App() {
  const [size, setSize] = useState(64);
  const [round, setRound] = useState(true);
  const [dark, setDark] = useState(true);
  const [prefix, setPrefix] = useState("");
  const [engine, setEngine] = useState("css");
  const [pins, setPins] = useState({});
  const [picked, setPicked] = useState("ada");
  const radius = round ? "9999px" : "22%";

  const wall = useMemo(() => Array.from({ length: 200 }, (_, i) => seedAt(prefix, i)), [prefix]);
  const rows = wall.slice(0, 12);
  const model = picked ? graditarSpec(picked, pins) : null;

  return (
    <div className={dark ? "page dark" : "page"}>
      <header>
        <h1>Graditar lab</h1>
        <p>Same seeds, three renderers. Outpace draws on a canvas in the browser; Graditar is plain CSS or an SVG image.</p>
        <div className="controls">
          <label>Wall size <input type="range" min="16" max="160" value={size} onChange={(e) => setSize(+e.target.value)} /> {size}px</label>
          <label><input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} /> Circle</label>
          <label><input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /> Dark page</label>
          <label>Seed prefix <input value={prefix} placeholder="(names)" onChange={(e) => setPrefix(e.target.value)} /></label>
        </div>
        <div className="controls traits">
          {TRAITS.map((t) => (
            <label key={t} className={t in pins ? "on" : ""}>
              <input
                type="checkbox"
                checked={t in pins}
                onChange={(e) => {
                  const next = { ...pins };
                  if (e.target.checked) next[t] = 0.5;
                  else delete next[t];
                  setPins(next);
                }}
              />
              {t}
              <input
                type="range" min="0" max="1" step="0.01" disabled={!(t in pins)}
                value={pins[t] ?? 0.5}
                onChange={(e) => setPins({ ...pins, [t]: +e.target.value })}
              />
              <span>{t in pins ? pins[t].toFixed(2) : "seed"}</span>
            </label>
          ))}
        </div>
      </header>

      <h2>Side by side</h2>
      <table className="sbs">
        <thead>
          <tr><th>Seed</th><th>Outpace (canvas)</th><th>Graditar CSS</th><th>Graditar SVG</th></tr>
        </thead>
        <tbody>
          {rows.map((seed) => (
            <tr key={seed}>
              <td className="seed">{seed}</td>
              <td><div className="sizes">{SIZES.map((s) => <Theirs key={s} seed={seed} size={s} radius={radius} />)}</div></td>
              <td><div className="sizes">{SIZES.map((s) => <Ours key={s} seed={seed} size={s} radius={radius} pins={pins} mode="css" />)}</div></td>
              <td><div className="sizes">{SIZES.map((s) => <Ours key={s} seed={seed} size={s} radius={radius} pins={pins} mode="svg" />)}</div></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>
        Wall of 200{" "}
        <span className="tabs">
          {[["css", "Graditar CSS"], ["svg", "Graditar SVG"], ["outpace", "Outpace"]].map(([k, label]) => (
            <button key={k} className={engine === k ? "active" : ""} onClick={() => setEngine(k)}>{label}</button>
          ))}
        </span>
      </h2>
      {picked && (
        <div className="sizes" style={{ gap: 24, marginBottom: 12 }}>
          <Theirs seed={picked} size={300} radius={radius} />
          <Ours seed={picked} size={300} radius={radius} pins={pins} mode="css" />
          <Ours seed={picked} size={300} radius={radius} pins={pins} mode="svg" />
        </div>
      )}
      {model && (
        <pre className="readout">
          {picked}  {model.colors.join(" ")}{"\n"}
          {TRAITS.map((t) => `${t} ${model.traits[t].toFixed(2)}`).join("   ")}
        </pre>
      )}
      <div className="wall">
        {wall.map((seed) => (
          <button key={seed} title={seed} className={picked === seed ? "tile picked" : "tile"} onClick={() => setPicked(seed)}>
            {engine === "outpace"
              ? <Theirs seed={seed} size={size} radius={radius} />
              : <Ours seed={seed} size={size} radius={radius} pins={pins} mode={engine} />}
          </button>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
