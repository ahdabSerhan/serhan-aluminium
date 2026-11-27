import type { Config } from '../config/options';

const MAX_W = 250;
const MAX_H = 130;

// Front elevation with dimension lines, drawn to scale.
export function Drawing({ cfg, unit }: { cfg: Config; unit: string }) {
  const k = Math.min(MAX_W / cfg.width, MAX_H / cfg.height);
  const w = cfg.width * k;
  const h = cfg.height * k;
  const x = (320 - w) / 2;
  const y = 34 + (MAX_H - h) / 2;
  const panel = w / cfg.panels;
  return (
    <svg className="drawing" viewBox="0 0 320 190" role="img" aria-label={`${cfg.width} × ${cfg.height} ${unit}`}>
      <g fill="none" stroke="#111111" strokeWidth="1.5">
        <rect x={x} y={y} width={w} height={h} />
        {Array.from({ length: cfg.panels - 1 }, (_, i) => (
          <line key={i} x1={x + panel * (i + 1)} y1={y} x2={x + panel * (i + 1)} y2={y + h} />
        ))}
      </g>
      <g stroke="#666666" strokeWidth="1">
        <line x1={x} y1={y - 12} x2={x + w} y2={y - 12} />
        <line x1={x} y1={y - 17} x2={x} y2={y - 7} />
        <line x1={x + w} y1={y - 17} x2={x + w} y2={y - 7} />
        <line x1={x - 12} y1={y} x2={x - 12} y2={y + h} />
        <line x1={x - 17} y1={y} x2={x - 7} y2={y} />
        <line x1={x - 17} y1={y + h} x2={x - 7} y2={y + h} />
      </g>
      <g fill="#111111" fontSize="12" textAnchor="middle" direction="ltr">
        <text x={160} y={y - 18}>{`${cfg.width} ${unit}`}</text>
        <text transform={`translate(${x - 20} ${y + h / 2}) rotate(-90)`}>{`${cfg.height} ${unit}`}</text>
      </g>
    </svg>
  );
}
