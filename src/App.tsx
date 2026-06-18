import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useControls, button, folder } from "leva";
import * as THREE from "three";
import { Card } from "./Card";
import { buildSVG, downloadSVG, type CardSpec } from "./svgExport";
import { layoutCards } from "./layout";

const DEG = Math.PI / 180;

type ExportPayload = {
  png: () => void;
  svg: () => void;
};

function Capture({
  cards, groupRot, bg, register,
}: {
  cards: CardSpec[];
  groupRot: { x: number; y: number; z: number };
  bg: string;
  register: (p: ExportPayload) => void;
}) {
  const { gl, scene, camera, size } = useThree();
  useEffect(() => {
    register({
      png: () => {
        gl.render(scene, camera);
        const a = document.createElement("a");
        a.href = gl.domElement.toDataURL("image/png");
        a.download = "roladex.png"; a.click();
      },
      svg: () => {
        const svg = buildSVG(cards, groupRot, camera, bg,
          Math.round(size.width), Math.round(size.height));
        downloadSVG(svg);
      },
    });
  }, [gl, scene, camera, size, cards, groupRot, bg, register]);
  return null;
}

export default function App() {
  const exportRef = useRef<ExportPayload | null>(null);
  const [colors, setColors] = useState<Record<number, string>>({});

  const setColorsExternal = useCallback(
    (fn: (prev: Record<number, string>) => Record<number, string>) =>
      setColors((prev) => fn(prev)),
    []
  );

  const c = useControls({
    Geometry: folder({
      count: { value: 16, min: 1, max: 60, step: 1 },
      radius: { value: 0.2, min: 0, max: 5, step: 0.05 },
      arcDeg: { value: 360, min: 0, max: 360, step: 1, label: "arc sweep" },
      spacingMul: { value: 1, min: 0.1, max: 3, step: 0.05, label: "spacing x" },
      cardW: { value: 2, min: 0.2, max: 6, step: 0.1, label: "card width" },
      cardH: { value: 1.3, min: 0.2, max: 6, step: 0.1, label: "card height" },
      thickness: { value: 0.02, min: 0.005, max: 0.3, step: 0.005 },
    }),
    Appearance: folder({
      bg: { value: "#e8e6e1", label: "background" },
      cardColor: { value: "#cccccc", label: "default card" },
      edgeColor: { value: "#999999", label: "edge color" },
    }),
    "Per-Card Color": folder({
      selected: { value: 0, min: 0, max: 59, step: 1, label: "card index" },
      pick: { value: "#ff6b6b", label: "color" },
      "set this card": button((get) => {
        const idx = get("Per-Card Color.selected");
        const col = get("Per-Card Color.pick");
        setColorsExternal((prev) => ({ ...prev, [idx]: col }));
      }),
      "clear this card": button((get) => {
        const idx = get("Per-Card Color.selected");
        setColorsExternal((prev) => {
          const n = { ...prev }; delete n[idx]; return n;
        });
      }),
      "clear all": button(() => setColorsExternal({})),
    }),
    "Pull-Out Card": folder({
      pullEnabled: { value: false, label: "enable pull" },
      pulledIndex: { value: 0, min: 0, max: 59, step: 1, label: "which card" },
      pullAngle: { value: 0, min: -180, max: 180, step: 1, label: "its angle" },
      pullRadiusExtra: { value: 1.5, min: 0, max: 6, step: 0.1, label: "pull distance" },
      redistribute: { value: "fill", options: ["fill", "compress"], label: "others" },
    }),
    "Object Rotation": folder({
      rotX: { value: 0, min: -180, max: 180, step: 1, label: "rotate X" },
      rotY: { value: 0, min: -180, max: 180, step: 1, label: "rotate Y" },
      rotZ: { value: 0, min: -180, max: 180, step: 1, label: "rotate Z" },
    }),
    Export: folder({
      aspect: { value: "16:9", options: ["1:1", "16:9", "4:5", "9:16"] },
      "save PNG": button(() => exportRef.current?.png()),
      "save SVG": button(() => exportRef.current?.svg()),
    }),
  });

  const aspectVal = useMemo(() => {
    const [w, h] = (c.aspect as string).split(":").map(Number);
    return w / h;
  }, [c.aspect]);

  const layout = useMemo(
    () => layoutCards({
      count: c.count,
      arcDeg: c.arcDeg,
      spacingMul: c.spacingMul,
      radius: c.radius,
      pulledIndex: c.pullEnabled ? c.pulledIndex : -1,
      pullAngleDeg: c.pullAngle,
      pullRadiusExtra: c.pullRadiusExtra,
      mode: c.redistribute as "fill" | "compress",
    }),
    [c.count, c.arcDeg, c.spacingMul, c.radius, c.pullEnabled,
     c.pulledIndex, c.pullAngle, c.pullRadiusExtra, c.redistribute]
  );

  const cardSpecs: CardSpec[] = useMemo(
    () => layout.map((l) => ({
      angle: l.angle,
      radius: l.radius,
      width: c.cardW,
      height: c.cardH,
      color: colors[l.index] ?? c.cardColor,
      edgeColor: c.edgeColor,
    })),
    [layout, c.cardW, c.cardH, c.cardColor, c.edgeColor, colors]
  );

  const groupRot = { x: c.rotX * DEG, y: c.rotY * DEG, z: c.rotZ * DEG };

  return (
    <div className="app" style={{ background: c.bg }}>
      <div className="viewer" style={{ aspectRatio: String(aspectVal) }}>
        <Canvas gl={{ preserveDrawingBuffer: true }}
          camera={{ position: [0, 1.5, 7], fov: 45 }}>
          <color attach="background" args={[c.bg]} />
          <group rotation={[groupRot.x, groupRot.y, groupRot.z]}>
            {cardSpecs.map((s, i) => (
              <Card key={i} angle={s.angle} radius={s.radius}
                width={s.width} height={s.height} thickness={c.thickness}
                color={s.color} edgeColor={s.edgeColor} />
            ))}
          </group>
          <OrbitControls makeDefault enableDamping />
          <Capture cards={cardSpecs} groupRot={groupRot} bg={c.bg}
            register={(p) => (exportRef.current = p)} />
        </Canvas>
      </div>
      <div className="hint">
        Per-card color: set the <b>card index</b>, pick a <b>color</b>, click
        <b> set this card</b>. SVG export is a clean flat vector of the current view.
      </div>
    </div>
  );
}
