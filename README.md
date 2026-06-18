# Roladex Tool — v4: Pull-Out Card (SVG export + per-card colors)

Built on v2. Adds the ability to break one card out of the fan to its own angle
while the rest redistribute. Keeps SVG/PNG export and per-card colors.

## Run
```bash
npm install
npm run dev
```

## Pull-Out Card folder
- **enable pull** — toggle the feature on.
- **which card** — index of the card to pull out.
- **its angle** — the pulled card's own absolute angle, independent of the fan.
- **pull distance** — how far it slides out along its radius.
- **others** — how the remaining cards behave:
  - **fill**: keep the same total arc width; the gap closes and the others
    spread to fill it.
  - **compress**: the remaining fan tightens into a narrower arc (keeps the
    original per-card spacing, just fewer cards).

Per-card color still tracks the original card index, so a card keeps its color
whether or not it's the one pulled out.

## How it stays correct
All positioning runs through one `layoutCards()` function used by both the live
scene and the SVG export, so what you see is what exports. Verified headless:
exactly one card pulls, it takes the chosen angle + extended radius, and the
remaining cards redistribute differently in fill vs compress.
