import sys7600 from '../assets/sys7600.jpg';
import slider from '../assets/slider.jpg';
import grid from '../assets/grid.jpg';
import pool from '../assets/poolinstall.jpg';
import tall from '../assets/tall.jpg';
import office from '../assets/office.jpg';
import garden from '../assets/garden.jpg';
import { seriesPhoto } from '../config/gallery';
import type { Config } from '../config/options';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import AnimatedContent from './reactbits/AnimatedContent/AnimatedContent';
import GlareHover from './reactbits/GlareHover/GlareHover';
import ScrollReveal from './reactbits/ScrollReveal/ScrollReveal';

type Preset = Pick<Config, 'type'> & Partial<Config>;

// Each photo opens the product page already set up like that installation.
const PROJECTS: { src: string; name: Key; preset: Preset }[] = [
  { src: seriesPhoto('2600', 0), name: 'p8', preset: { type: 'slidingDoor', series: '2600', width: 420, height: 380, panels: 2 } },
  { src: seriesPhoto('2600', 1), name: 'p9', preset: { type: 'slidingDoor', series: '2600', width: 400, height: 400, panels: 2 } },
  { src: seriesPhoto('2600', 3), name: 'p10', preset: { type: 'slidingDoor', series: '2600', width: 640, height: 290, panels: 3, colour: 'white' } },
  { src: seriesPhoto('7600', 0), name: 'p11', preset: { type: 'slidingDoor', series: '7600', width: 300, height: 250, panels: 2 } },
  { src: seriesPhoto('1600', 0), name: 'p12', preset: { type: 'slidingWindow', series: '1600', width: 240, height: 170, panels: 2, division: 'grid' } },
  { src: seriesPhoto('5600', 4), name: 'p13', preset: { type: 'casement', series: '5600', width: 100, height: 170, panels: 1 } },
  { src: sys7600, name: 'p1', preset: { type: 'slidingDoor', series: '7600', width: 400, height: 240, panels: 3, division: 'bars' } },
  { src: slider, name: 'p2', preset: { type: 'slidingDoor', series: '7600', width: 280, height: 240, panels: 2 } },
  { src: grid, name: 'p3', preset: { type: 'slidingWindow', width: 200, height: 160, panels: 2, division: 'grid' } },
  { src: pool, name: 'p4', preset: { type: 'slidingDoor', series: '7400', width: 420, height: 250, panels: 3 } },
  { src: tall, name: 'p5', preset: { type: 'fixed', width: 100, height: 280, panels: 1 } },
  { src: office, name: 'p6', preset: { type: 'fixed', width: 300, height: 250, panels: 3, division: 'bars' } },
  { src: garden, name: 'p7', preset: { type: 'casement', width: 140, height: 140, panels: 2, colour: 'darkGrey' } },
];

// Tilts a card toward the pointer; CSS reads the two angles.
function tilt(e: React.PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 10}deg`);
  e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 10}deg`);
}

function resetTilt(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--ry', '0deg');
  e.currentTarget.style.setProperty('--rx', '0deg');
}

export function Projects() {
  const t = useT();
  const openProduct = useStore((s) => s.openProduct);
  return (
    <section id="projects" className="projects">
      <ScrollReveal containerClassName="reveal-heading" textClassName="reveal-heading-text" baseRotation={0} blurStrength={6}>
        {t('projects')}
      </ScrollReveal>
      <AnimatedContent className="project-grid" distance={60} duration={0.9} stagger={0.08} once>
        {PROJECTS.map((p) => (
          <button key={p.name} type="button" className="project" onPointerMove={tilt} onPointerLeave={resetTilt} onClick={() => openProduct(p.preset)}>
            <GlareHover width="100%" height="220px" background="transparent" borderRadius="3px" borderColor="transparent" glareColor="#ffffff" glareOpacity={0.35}>
              <img src={p.src} alt="" loading="lazy" />
            </GlareHover>
            <span>{t(p.name)}</span>
            <small>{t('openProduct')}</small>
          </button>
        ))}
      </AnimatedContent>
    </section>
  );
}
