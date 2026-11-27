import { memo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type { Config } from '../config/options';
import { motion } from '../store';
import { Opening } from './Opening';
import { DPR } from './quality';

const DOOR: Config = { type: 'slidingDoor', series: '7600', width: 240, height: 220, panels: 2, colour: 'black', glass: 'grey', division: 'none' };
const CENTRE_Y = 1.1;
const DISTANCE = 6.4;
const FOV = 34;
const VIEW_HALF_WIDTH = 1.9; // metres needed either side of the exploded door

// Scroll position for the section, written by the page and read every frame.
export const anatomy = { progress: 0 };

const { lerp, smoothstep, damp } = THREE.MathUtils;

// Orbits the door and pulls its layers apart as the visitor scrolls.
function AnatomyRig() {
  const size = useThree((s) => s.size);
  useEffect(
    () => () => {
      motion.explodeTarget = 0;
      motion.explode = 0;
    },
    [],
  );

  useFrame(({ camera }, dt) => {
    const p = anatomy.progress;
    motion.explodeTarget = smoothstep(p, 0.12, 0.6);
    motion.azimuth = damp(motion.azimuth, lerp(-0.45, 0.85, p), 4, dt);
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(DISTANCE, VIEW_HALF_WIDTH / (half * (size.width / size.height)));
    camera.position.set(Math.sin(motion.azimuth) * distance, CENTRE_Y + 0.5, Math.cos(motion.azimuth) * distance);
    camera.lookAt(0, CENTRE_Y, 0.2);
  });
  return null;
}

// Studio view of one door; memoised so scrolling never re-renders the canvas,
// and paused while it is off screen.
export const AnatomyScene = memo(function AnatomyScene({ active }: { active: boolean }) {
  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={DPR} camera={{ fov: FOV, near: 0.1, far: 60, position: [-2.8, 1.6, 5.8] }}>
      <hemisphereLight args={['#ffffff', '#cfcfcf', 1.1]} />
      <directionalLight position={[4, 6, 5]} intensity={2} />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 5]} scale={[10, 5, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.5} position={[-5, 2, -3]} scale={[6, 4, 1]} color="#ffffff" />
      </Environment>
      <Opening cfg={DOOR} />
      <ContactShadows position={[0, 0, 0]} opacity={0.3} scale={9} blur={2.6} far={3} />
      <AnatomyRig />
    </Canvas>
  );
});
