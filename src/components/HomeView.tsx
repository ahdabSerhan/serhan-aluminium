import { useRef, type CSSProperties } from 'react';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useInView } from '../hooks/useInView';
import heroClosed from '../assets/hero-closed.jpg';
import heroOpen from '../assets/hero-open.jpg';
import heroInside from '../assets/hero-inside.jpg';
import heroTall1 from '../assets/hero-m1.jpg';
import heroTall2 from '../assets/hero-m2.jpg';
import heroTall3 from '../assets/hero-m3.jpg';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import { CONTACT, whatsappLink } from '../config/business';
import { showProposal } from '../navigation';
import { Projects } from './Projects';
import AnimatedContent from './reactbits/AnimatedContent/AnimatedContent';
import SplitText from './reactbits/SplitText/SplitText';
import ScrollReveal from './reactbits/ScrollReveal/ScrollReveal';
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard';
import Magnet from './reactbits/Magnet/Magnet';
import { Showroom } from './Showroom';
import { AnatomyScene, anatomy } from '../three/AnatomyScene';

const FEATURES: { title: Key; text: Key; target: 'designer' | 'wall' | 'proposal' }[] = [
  { title: 'f1Title', text: 'f1Text', target: 'designer' },
  { title: 'f2Title', text: 'f2Text', target: 'wall' },
  { title: 'f3Title', text: 'f3Text', target: 'proposal' },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// Fades a caption in and out around its slice of the scroll.
const band = (p: number, from: number, to: number, edge = 0.08) => clamp01(Math.min((p - from) / edge, (to - p) / edge));

interface HeroPhotoProps {
  wide: string;
  tall: string;
  style: CSSProperties;
}

// Phones get photos that still show the windows when cropped to a tall screen.
function HeroPhoto({ wide, tall, style }: HeroPhotoProps) {
  return (
    <picture>
      <source media="(max-width: 699px)" srcSet={tall} />
      <img src={wide} alt="" style={style} />
    </picture>
  );
}

const SHOWROOM_MOUNT = 0.5; // start the 3D only once the visitor is nearly there

// Scrolling slides the door open, steps back into the room, then enters the showroom.
function Intro() {
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(track);
  const zoom = { transform: `scale(${1 + p * 0.1})` };
  const showroomOpacity = clamp01((p - 0.72) / 0.12);

  return (
    <div ref={track} className="intro">
      <div className="intro-sticky">
        <HeroPhoto wide={heroClosed} tall={heroTall1} style={zoom} />
        <HeroPhoto wide={heroOpen} tall={heroTall2} style={{ ...zoom, opacity: clamp01((p - 0.18) / 0.22) }} />
        <HeroPhoto wide={heroInside} tall={heroTall3} style={{ opacity: clamp01((p - 0.5) / 0.18) }} />
        <div className="intro-caption" style={{ opacity: band(p, -1, 0.24) }}>
          <p className="eyebrow">{t('dealer')}</p>
          <SplitText
            key={t('introTitle')}
            text={t('introTitle')}
            tag="h1"
            splitType="words"
            trigger="load"
            textAlign="start"
            delay={120}
            duration={1.1}
            effect="blur"
          />
          <AnimatedContent trigger="mount" delay={0.5} distance={24} blur={6} duration={0.9}>
            <p>{t('introLead')}</p>
          </AnimatedContent>
          <p className="intro-scroll">{t('introScroll')}</p>
        </div>
        <div className="intro-caption" style={{ opacity: band(p, 0.34, 0.7) }} aria-hidden={p < 0.34 || p > 0.7}>
          <h2>{t('introMid')}</h2>
        </div>
        {p > SHOWROOM_MOUNT && (
          <div className="intro-showroom" style={{ opacity: showroomOpacity, pointerEvents: showroomOpacity > 0.5 ? 'auto' : 'none' }}>
            <Showroom />
          </div>
        )}
      </div>
    </div>
  );
}

const PARTS: Key[] = ['partFrame', 'partPanels', 'partGlass'];

// Scrolling turns one door around and separates its frame, panels and glass.
function Anatomy() {
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const p = useScrollProgress(track);
  const inView = useInView(track);
  anatomy.progress = p;

  return (
    <div ref={track} className="anatomy">
      <div className="anatomy-sticky">
        <div className="anatomy-canvas">
          <AnatomyScene active={inView} />
        </div>
        <div className="anatomy-text">
          <h2>{t('anatomyTitle')}</h2>
          <ol>
            {PARTS.map((part, i) => (
              <li key={part} style={{ opacity: clamp01((p - 0.2 - i * 0.16) / 0.12) }}>
                <span>{`0${i + 1}`}</span>
                {t(part)}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export function HomeView() {
  const t = useT();
  const { setView, showOnWall } = useStore();
  const ACTIONS = { designer: () => setView('designer'), wall: showOnWall, proposal: showProposal };
  return (
    <main>
      <Intro />
      <AnimatedContent className="features" distance={48} duration={0.9} stagger={0.12} blur={4} once>
        {FEATURES.map((f, i) => (
          <SpotlightCard key={f.title} className="feature-card" theme="light" spotlightColor="rgba(17, 17, 17, 0.1)">
            <button type="button" className="feature" onClick={ACTIONS[f.target]}>
              <span>{`0${i + 1}`}</span>
              <b>{t(f.title)}</b>
              {t(f.text)}
            </button>
          </SpotlightCard>
        ))}
      </AnimatedContent>
      <Anatomy />
      <Projects />
      <section className="contact">
        <ScrollReveal containerClassName="reveal-heading" textClassName="reveal-heading-text" baseRotation={0} blurStrength={6}>
          {t('contact')}
        </ScrollReveal>
        <p className="lead">{t('contactLead')}</p>
        <Magnet padding={60} magnetStrength={4} wrapperClassName="magnet-block">
          <a className="whatsapp" href={whatsappLink(t('brand'))} target="_blank" rel="noreferrer">
            {t('send')}
          </a>
        </Magnet>
        <address className="contact-details">
          <a href={CONTACT.tel}>
            <bdi dir="ltr">{CONTACT.phone}</bdi>
          </a>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          <a href={CONTACT.mapLink} target="_blank" rel="noreferrer">
            {t('address')}
          </a>
          <span>{t('hours')}</span>
        </address>
      </section>
    </main>
  );
}
