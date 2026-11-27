import { Suspense } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { HANDLE_MODELS } from '../config/hardware';

export type HandleKind = 'pull' | 'lever';

interface HandleProps {
  kind: HandleKind;
  position: [number, number, number];
  material: THREE.Material;
  mirror?: boolean;
}

// Vertical pull bar on two standoffs, as on a sliding panel.
function PullHandle({ material }: { material: THREE.Material }) {
  return (
    <group>
      <mesh material={material} position={[0, 0, 0.032]} castShadow>
        <capsuleGeometry args={[0.009, 0.24, 6, 12]} />
      </mesh>
      {[-0.1, 0.1].map((y) => (
        <mesh key={y} material={material} position={[0, y, 0.016]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.032, 12]} />
        </mesh>
      ))}
    </group>
  );
}

// Lever on a rose plate, as on a casement sash.
function LeverHandle({ material, mirror }: { material: THREE.Material; mirror?: boolean }) {
  const side = mirror ? -1 : 1;
  return (
    <group>
      <mesh material={material} position={[0, 0, 0.004]} castShadow>
        <boxGeometry args={[0.03, 0.1, 0.008]} />
      </mesh>
      <mesh material={material} position={[0, 0.02, 0.02]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.03, 16]} />
      </mesh>
      <mesh material={material} position={[side * 0.05, 0.02, 0.035]} castShadow>
        <capsuleGeometry args={[0.007, 0.09, 6, 12]} />
      </mesh>
    </group>
  );
}

function ModelHandle({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene.clone()} />;
}

// A handle from public/models when one is configured, otherwise the built-in one.
export function Handle({ kind, position, material, mirror }: HandleProps) {
  const url = HANDLE_MODELS[kind];
  const builtIn = kind === 'pull' ? <PullHandle material={material} /> : <LeverHandle material={material} mirror={mirror} />;
  return (
    <group position={position}>
      {url ? <Suspense fallback={builtIn}>{<ModelHandle url={url} />}</Suspense> : builtIn}
    </group>
  );
}
