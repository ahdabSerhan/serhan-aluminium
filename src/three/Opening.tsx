import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { COLOURS, GLASS, type Config } from '../config/options';
import { motion, resetMotion, useStore, type PanelMotion } from '../store';
import { computeLayout, dragGain, panelPose, type OpeningLayout, type PanelLayout } from './layout';
import { FRAME_PROFILE, GLASS_BITE, SASH_PROFILE } from '../config/profiles';
import { RectFrame } from './ProfileBar';
import { Handle } from './Hardware';

const SASH_DEPTH = 0.03;
const RAIL = { height: 0.008, width: 0.006 }; // sliding track under each panel
const EXPLODE_PANEL = 0.3; // metres each panel moves out per step
const EXPLODE_GLASS = 0.16;
const WALL_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const hit = new THREE.Vector3();

// World X where the pointer ray crosses the wall plane.
const pointerX = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(WALL_PLANE, hit)?.x ?? 0;

interface BoxProps {
  size: [number, number, number];
  position: [number, number, number];
  material: THREE.Material;
}

function Bar({ size, position, material }: BoxProps) {
  return (
    <mesh position={position} material={material} castShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

// Horizontal and vertical glazing bars for the chosen division style.
function Divisions({ cfg, width, height, material }: { cfg: Config; width: number; height: number; material: THREE.Material }) {
  if (cfg.division === 'none') return null;
  const t = 0.018;
  return (
    <>
      {[1, 2].map((i) => (
        <Bar key={i} size={[width, t, SASH_DEPTH]} position={[0, -height / 2 + (height * i) / 3, 0]} material={material} />
      ))}
      {cfg.division === 'grid' && <Bar size={[t, height, SASH_DEPTH]} position={[0, 0, 0]} material={material} />}
    </>
  );
}

interface PanelProps {
  index: number;
  cfg: Config;
  panel: PanelLayout;
  height: number;
  sash: number;
  frameMaterial: THREE.Material;
  glassMaterial: THREE.Material;
  hardwareMaterial: THREE.Material;
  state: PanelMotion;
}

function Panel({ index, cfg, panel, height, sash: SASH, frameMaterial, glassMaterial, hardwareMaterial, state }: PanelProps) {
  const pivot = useRef<THREE.Group>(null);
  const glassRef = useRef<THREE.Mesh>(null);
  const drag = useRef<{ x: number; open: number } | null>(null);
  const dismissHint = useStore((s) => s.dismissHint);
  const { width } = panel;
  const glassW = width - 2 * SASH;
  const glassH = height - 2 * SASH;
  const bite = 2 * GLASS_BITE * SASH; // glass runs into the rebate on both sides
  const handleX = panel.hinge === 0 ? -width / 2 + SASH / 2 : (-panel.hinge * width) / 2 + (panel.hinge * SASH) / 2;

  // Ease toward the target openness, then place the panel.
  useFrame((_, dt) => {
    const current = state.current[index] ?? 0;
    const next = THREE.MathUtils.damp(current, state.target[index] ?? 0, 7, dt);
    const explode = state === motion ? motion.explode : 0;
    state.current[index] = next;
    const pose = panelPose(panel, next);
    pivot.current!.position.x = pose.x;
    pivot.current!.position.z = panel.z + explode * (index + 1) * EXPLODE_PANEL;
    pivot.current!.rotation.y = pose.angle;
    glassRef.current!.position.z = explode * EXPLODE_GLASS;
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!panel.draggable) return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { x: pointerX(e), open: state.target[index] ?? 0 };
    motion.dragging = true;
    dismissHint();
  };

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    const open = drag.current.open + (pointerX(e) - drag.current.x) * dragGain(panel);
    state.target[index] = state.current[index] = THREE.MathUtils.clamp(open, 0, 1);
  };

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    (e.target as Element).releasePointerCapture(e.pointerId);
    drag.current = null;
    motion.dragging = false;
  };

  const setCursor = (cursor: string) => () => {
    if (panel.draggable) document.body.style.cursor = cursor;
  };

  return (
    <group ref={pivot} position={[panel.closedX, 0, panel.z]}>
      <group
        position={[panelPose(panel, 0).offset, 0, 0]}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerOver={setCursor('grab')}
        onPointerOut={setCursor('auto')}
      >
        <RectFrame points={SASH_PROFILE} width={width} height={height} face={SASH} depth={SASH_DEPTH} material={frameMaterial} />
        <mesh ref={glassRef} material={glassMaterial} renderOrder={2}>
          <boxGeometry args={[glassW + bite, glassH + bite, 0.008]} />
        </mesh>
        <Divisions cfg={cfg} width={glassW} height={glassH} material={frameMaterial} />
        {panel.draggable && (
          <Handle
            kind={panel.hinge === 0 ? 'pull' : 'lever'}
            mirror={panel.hinge === 1}
            position={[handleX, 0, SASH_DEPTH / 2]}
            material={hardwareMaterial}
          />
        )}
      </group>
    </group>
  );
}

// Outer frame profile, plus a track rail under each sliding panel.
function OuterFrame({ layout, sliding, material }: { layout: OpeningLayout; sliding: boolean; material: THREE.Material }) {
  const { W, H, depth, panels, frameFace: FRAME } = layout;
  return (
    <>
      <RectFrame points={FRAME_PROFILE} width={W} height={H} face={FRAME} depth={depth} material={material} />
      {sliding &&
        panels.map((p, i) => (
          <Bar
            key={i}
            size={[W - 2 * FRAME, RAIL.height, RAIL.width]}
            position={[0, -H / 2 + FRAME + RAIL.height / 2, p.z]}
            material={material}
          />
        ))}
    </>
  );
}

// The configurable door or window: outer frame plus draggable panels.
// The main viewer shares the global motion; showroom exhibits bring their own.
export function Opening({ cfg, state = motion }: { cfg: Config; state?: PanelMotion }) {
  const layout = useMemo(() => computeLayout(cfg), [cfg]);
  const colour = COLOURS.find((c) => c.id === cfg.colour)!;
  const glass = GLASS[cfg.glass];

  // Powder-coated aluminium: the chosen colour with a light clear coat.
  const frameMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: colour.hex,
        metalness: colour.metal,
        roughness: colour.rough,
        clearcoat: 0.35,
        clearcoatRoughness: 0.45,
      }),
    [colour],
  );
  // Glass reflects the room through a clear coat while staying see-through.
  const glassMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: glass.hex,
        transparent: true,
        opacity: glass.opacity,
        roughness: glass.rough,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: glass.rough,
        envMapIntensity: 1.8,
        depthWrite: false,
      }),
    [glass],
  );
  // Handles in satin metal, dark on dark frames and light on light ones.
  const hardwareMaterial = useMemo(() => {
    const light = new THREE.Color(colour.hex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6;
    return new THREE.MeshStandardMaterial({ color: light ? '#d9d9d6' : '#2b2b2d', metalness: 0.85, roughness: 0.32 });
  }, [colour]);

  useEffect(
    () => () => [frameMaterial, glassMaterial, hardwareMaterial].forEach((m) => m.dispose()),
    [frameMaterial, glassMaterial, hardwareMaterial],
  );
  const sliding = cfg.type === 'slidingDoor' || cfg.type === 'slidingWindow';

  // New panel count or type starts closed.
  useEffect(() => resetMotion(state, cfg.panels), [state, cfg.panels, cfg.type]);

  // One place eases the exploded view; every panel reads the result.
  useFrame((_, dt) => {
    if (state === motion) motion.explode = THREE.MathUtils.damp(motion.explode, motion.explodeTarget, 5, dt);
  });

  return (
    <group position={[0, layout.sill + layout.H / 2, 0]}>
      <OuterFrame layout={layout} sliding={sliding} material={frameMaterial} />
      {layout.panels.map((panel, i) => (
        <Panel
          key={`${cfg.type}-${cfg.series}-${cfg.panels}-${i}`}
          index={i}
          cfg={cfg}
          panel={panel}
          height={layout.panelHeight}
          sash={layout.sashFace}
          frameMaterial={frameMaterial}
          glassMaterial={glassMaterial}
          hardwareMaterial={hardwareMaterial}
          state={state}
        />
      ))}
    </group>
  );
}
