import * as THREE from "three";

export type CardSpec = {
  angle: number;
  radius: number;
  width: number;
  height: number;
  color: string;
  edgeColor: string;
};

export type GroupRot = { x: number; y: number; z: number };

/**
 * Projects each card's front face to 2D and returns an SVG string.
 * Mirrors the scene math in Card.tsx exactly: card built around inner edge,
 * group rotated by `angle` around Y, pushed out by `radius`, then the whole
 * set rotated by the object-rotation euler.
 */
export function buildSVG(
  cards: CardSpec[],
  groupRot: GroupRot,
  camera: THREE.Camera,
  bg: string,
  pxW: number,
  pxH: number
): string {
  const groupEuler = new THREE.Euler(groupRot.x, groupRot.y, groupRot.z);
  const groupMat = new THREE.Matrix4().makeRotationFromEuler(groupEuler);

  // Front face corners in the card's local space (face at +z half-thickness ~0).
  // Card mesh is centered at (width/2,0,0) in the inner-edge group.
  const localCorners = (w: number, h: number) => [
    new THREE.Vector3(0, h / 2, 0),
    new THREE.Vector3(w, h / 2, 0),
    new THREE.Vector3(w, -h / 2, 0),
    new THREE.Vector3(0, -h / 2, 0),
  ];

  type Projected = { pts: { x: number; y: number }[]; depth: number; color: string; edge: string };
  const projected: Projected[] = [];

  for (const card of cards) {
    // local -> inner-edge group (rotate angle around Y, translate radius on X)
    const cardMat = new THREE.Matrix4()
      .makeRotationY(card.angle)
      .multiply(new THREE.Matrix4().makeTranslation(card.radius, 0, 0));
    const full = new THREE.Matrix4().multiplyMatrices(groupMat, cardMat);

    const corners = localCorners(card.width, card.height).map((v) => {
      const world = v.clone().applyMatrix4(full);
      const ndc = world.clone().project(camera); // -1..1
      return {
        x: ((ndc.x + 1) / 2) * pxW,
        y: ((1 - ndc.y) / 2) * pxH,
        z: ndc.z,
      };
    });

    const depth = corners.reduce((s, c) => s + c.z, 0) / corners.length;
    projected.push({
      pts: corners.map((c) => ({ x: c.x, y: c.y })),
      depth,
      color: card.color,
      edge: card.edgeColor,
    });
  }

  // Painter's algorithm: far (larger ndc z) first.
  projected.sort((a, b) => b.depth - a.depth);

  const polys = projected
    .map((p) => {
      const d = p.pts.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(" ");
      return `  <polygon points="${d}" fill="${p.color}" stroke="${p.edge}" stroke-width="1" stroke-linejoin="round"/>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pxW}" height="${pxH}" viewBox="0 0 ${pxW} ${pxH}">
  <rect width="${pxW}" height="${pxH}" fill="${bg}"/>
${polys}
</svg>`;
}

export function downloadSVG(svg: string) {
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "roladex.svg"; a.click();
  URL.revokeObjectURL(url);
}
