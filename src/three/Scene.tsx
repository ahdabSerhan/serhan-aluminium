import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { motion, useStore } from '../store';
import { computeLayout } from './layout';
import { Opening } from './Opening';
import { Room } from './Room';
import { DPR } from './quality';

const FOV = 38;
const lookAt = new THREE.Vector3();

// Orbits gently around the opening and keeps it framed on any screen.
function CameraRig() {
  const cfg = useStore((s) => s.config);
  const layout = useMemo(() => computeLayout(cfg), [cfg]);
  const size = useThree((s) => s.size);

  useFrame(({ camera }, dt) => {
    motion.azimuth = THREE.MathUtils.damp(motion.azimuth, motion.azimuthTarget, 4, dt);
    motion.elevation = THREE.MathUtils.damp(motion.elevation, motion.elevationTarget, 4, dt);

    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const fitWidth = (layout.W + 1.1) / 2 / (half * (size.width / size.height));
    const fitHeight = (layout.H + 1.0) / 2 / half;
    const distance = Math.min(Math.max(fitWidth, fitHeight), 16);
    const centreY = layout.sill + layout.H / 2;

    const { azimuth, elevation } = motion;
    const y = centreY + Math.sin(elevation) * distance;
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      THREE.MathUtils.clamp(y, 0.35, Math.max(2.9, centreY + 1)),
      Math.max(Math.cos(azimuth) * Math.cos(elevation) * distance, 0.6),
    );
    camera.lookAt(lookAt.set(0, centreY, 0));
  });
  return null;
}

// Plays a short "it opens" demo so visitors see the panels move.
function useIntroDemo() {
  useEffect(() => {
    const open = setTimeout(() => motion.target.fill(0.75, 1), 1100);
    const close = setTimeout(() => !motion.dragging && motion.target.fill(0), 2700);
    return () => {
      clearTimeout(open);
      clearTimeout(close);
    };
  }, []);
}

export function Scene() {
  const cfg = useStore((s) => s.config);
  const last = useRef<{ x: number; y: number } | null>(null);
  useIntroDemo();

  // Dragging empty space turns the room; dragging a panel moves the panel.
  const onMove = (e: React.PointerEvent) => {
    if (!last.current || motion.dragging) return;
    motion.azimuthTarget = THREE.MathUtils.clamp(motion.azimuthTarget - (e.clientX - last.current.x) * 0.006, -0.75, 0.75);
    motion.elevationTarget = THREE.MathUtils.clamp(motion.elevationTarget + (e.clientY - last.current.y) * 0.003, -0.1, 0.22);
    last.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <Canvas
      shadows
      dpr={DPR}
      camera={{ fov: FOV, near: 0.1, far: 80, position: [3, 1.6, 7] }}
      gl={{ antialias: true }}
      onPointerDown={(e) => (last.current = { x: e.clientX, y: e.clientY })}
      onPointerMove={onMove}
      onPointerUp={() => (last.current = null)}
      onPointerLeave={() => (last.current = null)}
    >
      <color attach="background" args={['#e9e9e9']} />
      <hemisphereLight args={['#ffffff', '#d4d4d4', 0.95]} />
      <directionalLight
        castShadow
        position={[-4, 7, -6]}
        intensity={2.4}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[2, 4, 8]} intensity={1.5} />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={3} position={[0, 4, -6]} scale={[14, 6, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.2} position={[0, 3, 6]} scale={[10, 4, 1]} color="#f2f2f2" />
      </Environment>
      <Room cfg={cfg} />
      <Opening cfg={cfg} />
      <CameraRig />
    </Canvas>
  );
}
