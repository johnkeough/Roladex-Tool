type CardProps = {
  angle: number;
  radius: number;
  width: number;
  height: number;
  thickness: number;
  color: string;
  edgeColor: string;
};

export function Card({ angle, radius, width, height, thickness, color, edgeColor }: CardProps) {
  return (
    <group rotation={[0, angle, 0]}>
      <group position={[radius, 0, 0]}>
        <mesh position={[width / 2, 0, 0]}>
          <boxGeometry args={[width, height, thickness]} />
          <meshBasicMaterial attach="material-0" color={edgeColor} />
          <meshBasicMaterial attach="material-1" color={edgeColor} />
          <meshBasicMaterial attach="material-2" color={edgeColor} />
          <meshBasicMaterial attach="material-3" color={edgeColor} />
          <meshBasicMaterial attach="material-4" color={color} />
          <meshBasicMaterial attach="material-5" color={color} />
        </mesh>
      </group>
    </group>
  );
}
