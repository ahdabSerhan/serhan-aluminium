import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ProfilePoints } from '../config/profiles';

interface ProfileBarProps {
  points: ProfilePoints;
  face: number; // visible width, metres
  depth: number; // front-to-back, metres
  length: number;
  inward: [x: number, y: number]; // direction from the outer edge toward the glass
  position: [number, number, number];
  material: THREE.Material;
}

// Extrudes a profile cross-section along one side of a frame.
export function ProfileBar({ points, face, depth, length, inward, position, material }: ProfileBarProps) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2((u - 0.5) * face, (v - 0.5) * depth)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    geo.translate(0, 0, -length / 2);
    // Shape x points inward, shape y points out of the wall, the extrusion runs along the bar.
    const x = new THREE.Vector3(inward[0], inward[1], 0);
    const y = new THREE.Vector3(0, 0, 1);
    geo.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
    return geo;
  }, [points, face, depth, length, inward[0], inward[1]]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <mesh geometry={geometry} material={material} position={position} castShadow receiveShadow />;
}

interface RectFrameProps {
  points: ProfilePoints;
  width: number;
  height: number;
  face: number;
  depth: number;
  material: THREE.Material;
}

// Four profile bars around a rectangle: full-width rails, stiles between them.
export function RectFrame({ points, width, height, face, depth, material }: RectFrameProps) {
  const stile = height - 2 * face;
  const common = { points, face, depth, material };
  return (
    <>
      <ProfileBar {...common} length={width} inward={[0, -1]} position={[0, height / 2 - face / 2, 0]} />
      <ProfileBar {...common} length={width} inward={[0, 1]} position={[0, -height / 2 + face / 2, 0]} />
      <ProfileBar {...common} length={stile} inward={[1, 0]} position={[-width / 2 + face / 2, 0, 0]} />
      <ProfileBar {...common} length={stile} inward={[-1, 0]} position={[width / 2 - face / 2, 0, 0]} />
    </>
  );
}
