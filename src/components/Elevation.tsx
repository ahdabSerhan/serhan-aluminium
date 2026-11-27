import type { CSSProperties } from 'react';
import { COLOURS, GLASS, type Config } from '../config/options';

const FRAME = 5; // cm
const SASH = 4;
const BAR = 2;
const SWING_SQUEEZE = 0.72; // how narrow a casement sash looks when fully open

interface ElevationProps {
  cfg: Config;
  glassBoost?: number;
  stretch?: boolean;
  open?: number; // 0 closed, 1 fully open
}

interface Sash {
  x: number;
  width: number;
  style: CSSProperties;
}

// Where each sash sits, and how it moves as the opening opens.
function sashes(cfg: Config, open: number): Sash[] {
  const n = cfg.panels;
  const inner = cfg.width - 2 * FRAME;
  const sliding = cfg.type === 'slidingDoor' || cfg.type === 'slidingWindow';
  const overlap = sliding ? SASH : 0;
  const width = (inner + (n - 1) * overlap) / n;
  return Array.from({ length: n }, (_, i) => {
    const x = FRAME + i * (width - overlap);
    const motion = 'transform 0.9s cubic-bezier(0.4, 0, 0.2, 1)';
    if (sliding) {
      // Every panel but the first slides over to stack on it.
      return { x, width, style: { transform: `translateX(${(FRAME - x) * open}px)`, transition: motion } };
    }
    if (cfg.type === 'casement') {
      // A sash swinging out reads as narrowing toward its hinge.
      const hingeLeft = i === 0;
      return {
        x,
        width,
        style: {
          transform: `scaleX(${1 - SWING_SQUEEZE * open})`,
          transformBox: 'fill-box',
          transformOrigin: hingeLeft ? 'left center' : 'right center',
          transition: motion,
        },
      };
    }
    return { x, width, style: {} };
  });
}

// Coloured front view of the design, in centimetres, for photos and lists.
export function Elevation({ cfg, glassBoost = 0, stretch = false, open = 0 }: ElevationProps) {
  const { width: W, height: H } = cfg;
  const frame = COLOURS.find((c) => c.id === cfg.colour)!.hex;
  const glass = GLASS[cfg.glass];
  const sashH = H - 2 * FRAME;
  const pane = { h: sashH - 2 * SASH };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height={stretch ? '100%' : undefined}
      preserveAspectRatio={stretch ? 'none' : undefined}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path d={`M0 0H${W}V${H}H0Z M${FRAME} ${FRAME}v${sashH}h${W - 2 * FRAME}v${-sashH}Z`} fill={frame} fillRule="evenodd" />
      {sashes(cfg, open).map((s, i) => {
        const paneW = s.width - 2 * SASH;
        return (
          <g key={i} style={s.style}>
            <g transform={`translate(${s.x} ${FRAME})`}>
              <rect x={SASH} y={SASH} width={paneW} height={pane.h} fill={glass.hex} opacity={Math.min(1, glass.opacity + glassBoost)} />
              <path
                d={`M0 0H${s.width}V${sashH}H0Z M${SASH} ${SASH}v${pane.h}h${paneW}v${-pane.h}Z`}
                fill={frame}
                fillRule="evenodd"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth={0.6}
              />
              {cfg.division !== 'none' && (
                <g fill={frame}>
                  <rect x={SASH} y={SASH + pane.h / 3 - BAR / 2} width={paneW} height={BAR} />
                  <rect x={SASH} y={SASH + (2 * pane.h) / 3 - BAR / 2} width={paneW} height={BAR} />
                  {cfg.division === 'grid' && <rect x={SASH + paneW / 2 - BAR / 2} y={SASH} width={BAR} height={pane.h} />}
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
