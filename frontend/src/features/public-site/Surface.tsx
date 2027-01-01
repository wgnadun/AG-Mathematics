import { memo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const plots = [
  { label: "sin(x) cos(y)", height: (x: number, y: number) => Math.sin(x) * Math.cos(y) },
  { label: "(x² − y²) / 8", height: (x: number, y: number) => (x*x - y*y) / 8 },
  { label: "cos(2√(x² + y²))", height: (x: number, y: number) => Math.cos(2 * Math.hypot(x, y)) },
];

const project = (x: number, y: number, z: number) =>
  [310 + 52*x - 38*y, 238 + 17*x + 25*y - 90*z].map(n => n.toFixed(1)).join(",");

// Draw strips from back to front so the surface hides the grid behind each crest.
const Mesh = memo(function Mesh({ index }: { index: number }) {
  const plot = plots[index];
  const steps = 52;
  const coord = (n: number) => (n / steps * 2 - 1) * Math.PI;
  const rows = Array.from({ length: steps + 1 }, (_, j) => {
    const y = coord(j);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const x = coord(i);
      return project(x, y, plot.height(x, y));
    });
  });
  return (
    <g stroke="#ef202b" strokeWidth="1" strokeLinejoin="round" fill="url(#tint)">
      {rows.slice(1).map((front, i) => {
        const back = rows[i];
        const outline = "M" + back.join(" ") + " " + [...front].reverse().join(" ") + "Z";
        const lines = front.slice(1,-1).map((point, k) => "M" + point + "L" + back[k+1]).join("");
        return <path key={i} d={outline + lines} />;
      })}
    </g>
  );
});

export default function Surface() {
  const [index, select] = useState(0);
  const plot = plots[index];
  return (
    <figure className="surface" aria-label="Explore mathematical surfaces">
      <svg role="img" aria-label={"Graph of z = " + plot.label} viewBox="0 0 620 470">
        <defs>
          <linearGradient id="tint" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="420">
            <stop stopColor="#fffafa" />
            <stop offset=".55" stopColor="#ffe9e8" />
            <stop offset="1" stopColor="#ffb5b4" />
          </linearGradient>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0 0 10 5 0 10 3 5Z" fill="#292b30" />
          </marker>
        </defs>
        <g stroke="#6e7177" strokeWidth="1.2">
          <path d="M27 146 589 329" markerEnd="url(#arrow)" />
          <path d="M560 74 50 409" markerEnd="url(#arrow)" />
          <path d="M310 458V5" markerEnd="url(#arrow)" />
          <path d="M310 238 594 213M310 238 26 263" strokeDasharray="4 6" opacity=".55"/>
        </g>
        <g fontFamily="Georgia,serif" fontStyle="italic" fontSize="23">
          <text x="599" y="338">x</text>
          <text x="31" y="418">y</text>
          <text x="322" y="12">z</text>
        </g>
        <g key={index} className="pop-in">
          <Mesh index={index} />
          {[[1.6, 0], [-1.6, 2.1]].map(([x,y]) => (
            <g key={x} transform={"translate(" + project(x,y,plot.height(x,y)) + ")"}>
              <path d="M0 0V115" stroke="#625d61" strokeDasharray="4 5" />
              <circle r="5.5" fill="#df1221" stroke="white" strokeWidth="2" />
            </g>
          ))}
          <text x="585" y="48" fontFamily="Georgia,serif" fontStyle="italic" fontSize="22" textAnchor="end">
            z = {plot.label}
          </text>
        </g>
      </svg>
      <figcaption className="flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous graph" onClick={() => select((index + plots.length - 1) % plots.length)}><ArrowLeft size={18} /></button>
        <span className="flex items-center gap-2" aria-live="polite">
          <span className="sr-only">Graph {index + 1} of {plots.length}, z = {plot.label}</span>
          {plots.map(({label}, i) => <span key={label} className={i === index ? "indicator current" : "indicator"} />)}
        </span>
        <button type="button" aria-label="Next graph" onClick={() => select((index + 1) % plots.length)}><ArrowRight size={18} /></button>
      </figcaption>
    </figure>
  );
}
