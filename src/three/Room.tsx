import { useMemo } from 'react';
import type { Config } from '../config/options';
import { computeLayout, roomHeight } from './layout';

const WALL_WIDTH = 16;
const WALL_DEPTH = 0.24;
const WALL_COLOUR = '#f2f2f2';

function WallPiece({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  if (w <= 0 || h <= 0) return null;
  return (
    <mesh position={[x, y, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, WALL_DEPTH]} />
      <meshStandardMaterial color={WALL_COLOUR} roughness={0.95} />
    </mesh>
  );
}

// Four wall pieces leave a hole exactly the size of the opening.
function Wall({ cfg }: { cfg: Config }) {
  const { W, H, sill } = useMemo(() => computeLayout(cfg), [cfg]);
  const wallH = roomHeight({ sill, H });
  const side = (WALL_WIDTH - W) / 2;
  const top = wallH - sill - H;
  return (
    <>
      <WallPiece x={-W / 2 - side / 2} y={wallH / 2} w={side} h={wallH} />
      <WallPiece x={W / 2 + side / 2} y={wallH / 2} w={side} h={wallH} />
      <WallPiece x={0} y={wallH - top / 2} w={W} h={top} />
      <WallPiece x={0} y={sill / 2} w={W} h={sill} />
    </>
  );
}

const PAVERS = [-2.2, -3.9, -5.6, -7.3];

// A plain terrace with pavers and a garden wall, kept neutral like a studio model.
function Terrace() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, -15]} receiveShadow>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#e6e6e6" roughness={1} />
      </mesh>
      {PAVERS.map((z) => (
        <mesh key={z} position={[0.7, 0.02, z]} receiveShadow>
          <boxGeometry args={[2.4, 0.04, 1.1]} />
          <meshStandardMaterial color="#bdbdbd" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, -10]}>
        <boxGeometry args={[40, 1.8, 0.3]} />
        <meshStandardMaterial color="#d6d6d6" roughness={1} />
      </mesh>
    </group>
  );
}

export function Room({ cfg }: { cfg: Config }) {
  const height = roomHeight(useMemo(() => computeLayout(cfg), [cfg]));
  return (
    <>
      <Wall cfg={cfg} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 6]} receiveShadow>
        <planeGeometry args={[WALL_WIDTH, 12]} />
        <meshStandardMaterial color="#cfcfcf" roughness={0.55} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, height, 6]}>
        <planeGeometry args={[WALL_WIDTH, 12]} />
        <meshBasicMaterial color="#fafafa" />
      </mesh>
      <mesh position={[0, height / 2, 12]} rotation-y={Math.PI}>
        <planeGeometry args={[WALL_WIDTH, height]} />
        <meshStandardMaterial color={WALL_COLOUR} roughness={0.95} />
      </mesh>
      <Terrace />
    </>
  );
}
