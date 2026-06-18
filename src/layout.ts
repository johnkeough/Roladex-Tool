const DEG = Math.PI / 180;

export type LayoutParams = {
  count: number;
  arcDeg: number;
  spacingMul: number;
  radius: number;
  pulledIndex: number;      // -1 = none
  pullAngleDeg: number;     // selected card's own angle (absolute, from fan center)
  pullRadiusExtra: number;  // extra radius (how far it slides out)
  mode: "fill" | "compress";
};

export type CardLayout = {
  index: number;
  angle: number;   // radians
  radius: number;
  pulled: boolean;
};

/**
 * Returns angle + radius for every card.
 * The pulled card gets its own angle/radius. The remaining cards are laid out
 * either filling the original arc (fill) or squeezed across a narrower arc that
 * drops the pulled card's share (compress).
 */
export function layoutCards(p: LayoutParams): CardLayout[] {
  const baseStep = ((p.arcDeg * DEG) / Math.max(p.count, 1)) * p.spacingMul;
  const fullArc = baseStep * Math.max(p.count - 1, 0);
  const fullStart = -fullArc / 2;

  const out: CardLayout[] = [];

  const hasPull = p.pulledIndex >= 0 && p.pulledIndex < p.count;

  if (!hasPull) {
    for (let i = 0; i < p.count; i++) {
      out.push({ index: i, angle: fullStart + i * baseStep, radius: p.radius, pulled: false });
    }
    return out;
  }

  // remaining cards (everything except the pulled one)
  const remaining: number[] = [];
  for (let i = 0; i < p.count; i++) if (i !== p.pulledIndex) remaining.push(i);
  const m = remaining.length;

  if (p.mode === "fill") {
    // keep the same total arc width; distribute the remaining m cards evenly
    // across the full span so the gap left by the pulled card closes up.
    const step = m > 1 ? fullArc / (m - 1) : 0;
    const start = -fullArc / 2;
    remaining.forEach((origIdx, k) => {
      out.push({ index: origIdx, angle: start + k * step, radius: p.radius, pulled: false });
    });
  } else {
    // compress: remaining cards keep the base step but the whole fan is narrower
    // (arc = baseStep * (m-1)), so it visibly tightens.
    const arc = baseStep * Math.max(m - 1, 0);
    const start = -arc / 2;
    remaining.forEach((origIdx, k) => {
      out.push({ index: origIdx, angle: start + k * baseStep, radius: p.radius, pulled: false });
    });
  }

  // the pulled card: its own absolute angle + extended radius
  out.push({
    index: p.pulledIndex,
    angle: p.pullAngleDeg * DEG,
    radius: p.radius + p.pullRadiusExtra,
    pulled: true,
  });

  // keep stable order by original index for predictable per-card coloring
  out.sort((a, b) => a.index - b.index);
  return out;
}
