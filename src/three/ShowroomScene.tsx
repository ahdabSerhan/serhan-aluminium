import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { TYPES, normalise, type Config, type OpeningType } from '../config/options';
import { createPanelMotion, motion, useStore } from '../store';
import { useT, type Key } from '../i18n';
import { computeLayout } from './layout';
import { Opening } from './Opening';
import { DPR } from './quality';

const FOV = 36;
const GAP = 0.8;
const STAND_DEPTH = 0.34;
const NARROW_VIEW = 3.2; // metres of showroom a phone shows at once
const MIN_DISTANCE = 5.8; // close enough to drag, far enough to see the tallest exhibit
const MAX_FULL_DISTANCE = 14;
const VIEW_ANGLE = 0.42; // radians off straight-on, so frame depth is visible
const SWAY = 0.07; // gentle left-right drift of the camera
const AJAR = { slide: 0.2, swing: 0.32 }; // how far exhibits stand open at rest // beyond this the exhibits get too small, so pan instead

// Showroom sizes are fixed so the four exhibits sit neatly side by side.
const SIZES: Record<OpeningType, Pick<Config, 'width' | 'height' | 'panels'>> = {
  slidingDoor: { width: 200, height: 220, panels: 2 },
  slidingWindow: { width: 160, height: 120, panels: 2 },
  casement: { width: 120, height: 120, panels: 2 },
  fixed: { width: 80, height: 180, panels: 1 },
};

const TOTAL = TYPES.reduce((sum, t) => sum + SIZES[t.id].width / 100, 0) + GAP * (TYPES.length - 1);

// X centre of every exhibit, laid out left to right.
export const EXHIBIT_X = TYPES.reduce<Record<string, number>>((acc, t, i) => {
  const before = TYPES.slice(0, i).reduce((sum, p) => sum + SIZES[p.id].width / 100 + GAP, 0);
  acc[t.id] = -TOTAL / 2 + before + SIZES[t.id].width / 200;
  return acc;
}, {});

// Camera pan along the room, shared by the drag handler and the render loop.
export const showroom = { x: 0, targetX: 0, canPan: false };

// The exhibit closest to where a swipe along the room ended.
const nearestExhibit = (x: number) =>
  TYPES.reduce((best, t) => (Math.abs(EXHIBIT_X[t.id] - x) < Math.abs(EXHIBIT_X[best.id] - x) ? t : best)).id;

// How each product opens, which decides the hand's demonstration.
const GESTURE: Record<OpeningType, 'slide' | 'swing' | null> = {
  slidingDoor: 'slide',
  slidingWindow: 'slide',
  casement: 'swing',
  fixed: null,
};

// A hand that acts out the drag: sideways for sliding, an arc for hinged.
function DragHand({ gesture }: { gesture: 'slide' | 'swing' }) {
  return (
    <svg className={`hand ${gesture}`} width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 11V5a2 2 0 0 1 4 0v6M13 10.5a2 2 0 0 1 4 0V12M17 11.5a2 2 0 0 1 4 0V15a7 7 0 0 1-7 7h-2a7 7 0 0 1-5.6-2.8L4 16a2 2 0 0 1 3-2.6L9 15"
        fill="#fff"
        stroke="#111"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Exhibit({ cfg, selected }: { cfg: Config; selected: boolean }) {
  const t = useT();
  const state = useMemo(createPanelMotion, []);
  const { W, H, sill, panels } = useMemo(() => computeLayout(cfg), [cfg]);
  const [tried, setTried] = useState(false);
  const gesture = GESTURE[cfg.type];
  const rest = useMemo(() => panels.map((p) => (p.draggable && gesture ? AJAR[gesture] : 0)), [panels, gesture]);

  // Exhibits stand slightly open so their depth reads at a glance.
  useEffect(() => {
    state.target = [...rest];
  }, [state, rest]);
  const grip = panels.find((p) => p.draggable);
  // Sliding panels are grabbed in the middle; hinged sashes at their free edge.
  const handX = grip ? (grip.hinge === 0 ? grip.closedX : grip.closedX - (grip.hinge * grip.width) / 2) : 0;

  // Once a visitor has moved a panel, the demonstration has done its job.
  useFrame(() => {
    if (!tried && state.target.some((open, i) => Math.abs(open - rest[i]) > 0.05)) setTried(true);
  });

  return (
    <group position={[EXHIBIT_X[cfg.type], 0, 0]}>
      <Html center position={[0, sill + H + 0.3, 0]} pointerEvents="none" zIndexRange={[2, 0]}>
        <span className={selected ? 'exhibit-label selected' : 'exhibit-label'}>{t(`type_${cfg.type}` as Key)}</span>
      </Html>
      {gesture && selected && !tried && (
        <Html center position={[handX, sill + H / 2, 0.1]} pointerEvents="none" zIndexRange={[2, 0]}>
          <DragHand gesture={gesture} />
        </Html>
      )}
      {sill > 0 && (
        <mesh position={[0, sill / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[W, sill, STAND_DEPTH]} />
          <meshStandardMaterial color="#dedede" roughness={0.9} />
        </mesh>
      )}
      <Opening cfg={cfg} state={state} />
    </group>
  );
}

// Shows the whole row on wide screens; on phones it frames one exhibit and pans.
function ShowroomRig() {
  const size = useThree((s) => s.size);
  useFrame(({ camera, clock }, dt) => {
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = size.width / size.height;
    const fullRow = (TOTAL + 3.4) / 2 / (half * aspect);
    const showAll = fullRow <= MAX_FULL_DISTANCE;
    const distance = Math.max(MIN_DISTANCE, showAll ? fullRow : NARROW_VIEW / 2 / (half * aspect));
    const range = showAll ? 0 : TOTAL / 2;
    showroom.canPan = !showAll;
    showroom.targetX = THREE.MathUtils.clamp(showroom.targetX, -range, range);
    showroom.x = THREE.MathUtils.damp(showroom.x, showroom.targetX, 5, dt);
    const angle = VIEW_ANGLE + Math.sin(clock.elapsedTime * 0.45) * SWAY;
    camera.position.set(showroom.x + Math.sin(angle) * distance, 2.0, Math.cos(angle) * distance);
    camera.lookAt(showroom.x, 1.3, 0);
  });
  return null;
}

interface ShowroomProps {
  selected: OpeningType;
  onSelect: (type: OpeningType) => void;
}

// A neutral display room with one of each product, all draggable.
export function ShowroomScene({ selected, onSelect }: ShowroomProps) {
  const { colour, glass, division } = useStore((s) => s.config);
  const last = useRef<number | null>(null);

  // On a phone the camera frames the chosen exhibit.
  useEffect(() => {
    showroom.targetX = EXHIBIT_X[selected];
  }, [selected]);

  // A swipe along the room settles on the nearest exhibit.
  const endPan = () => {
    if (last.current != null && showroom.canPan && !motion.dragging) {
      const type = nearestExhibit(showroom.targetX);
      showroom.targetX = EXHIBIT_X[type];
      onSelect(type);
    }
    last.current = null;
  };

  // Dragging the background pans along the row; dragging a panel moves the panel.
  const onMove = (e: React.PointerEvent) => {
    if (last.current == null || motion.dragging) return;
    showroom.targetX -= (e.clientX - last.current) * 0.012;
    last.current = e.clientX;
  };

  return (
    <Canvas
      shadows
      dpr={DPR}
      camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 1.45, 9] }}
      onPointerDown={(e) => (last.current = e.clientX)}
      onPointerMove={onMove}
      onPointerUp={endPan}
      onPointerLeave={endPan}
    >
      <color attach="background" args={['#f4f4f4']} />
      <hemisphereLight args={['#ffffff', '#cfcfcf', 1.1]} />
      <directionalLight
        castShadow
        position={[-5, 7, 6]}
        intensity={2.2}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={6}
        shadow-camera-bottom={-2}
        shadow-bias={-0.0005}
      />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 6]} scale={[14, 5, 1]} color="#ffffff" />
      </Environment>
      <mesh position={[0, 2, -0.9]} receiveShadow>
        <planeGeometry args={[40, 4]} />
        <meshStandardMaterial color="#e9e9e9" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[40, 12]} />
        <meshStandardMaterial color="#d9d9d9" roughness={0.6} />
      </mesh>
      {TYPES.map((t) => (
        <Exhibit key={t.id} selected={t.id === selected} cfg={normalise({ type: t.id, ...SIZES[t.id], colour, glass, division })} />
      ))}
      <ShowroomRig />
    </Canvas>
  );
}
