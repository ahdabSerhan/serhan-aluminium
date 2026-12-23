import type { ReactNode } from 'react';
import { COLOURS, DIVISIONS, GLASS, TYPES, seriesFor, seriesSpec, sizeLimits, typeSpec, type GlassId } from '../config/options';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import { Drawing } from './Drawing';
import AnimatedContent from './reactbits/AnimatedContent/AnimatedContent';
import { SeriesGallery } from './SeriesGallery';

function Step({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <AnimatedContent className="step" distance={36} duration={0.7} once>
      <h2>
        <span>{index}</span>
        {title}
      </h2>
      {children}
    </AnimatedContent>
  );
}

interface ChoiceProps<T> {
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  onPick: (option: T) => void;
}

function Choices<T extends string | number>({ options, value, label, onPick }: ChoiceProps<T>) {
  return (
    <div className="choices">
      {options.map((o) => (
        <button key={o} type="button" className="choice" aria-pressed={o === value} onClick={() => onPick(o)}>
          {label(o)}
        </button>
      ))}
    </div>
  );
}

interface SizeProps {
  label: string;
  unit: string;
  value: number;
  range: [number, number];
  onChange: (value: number) => void;
}

// Slider with plus and minus buttons for exact 10 cm steps.
function SizeControl({ label, unit, value, range: [min, max], onChange }: SizeProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <label className="size">
      <span className="size-head">
        {label}
        <b>{`${value} ${unit}`}</b>
      </span>
      <span className="size-row">
        <button type="button" className="round" aria-label={`${label} −`} onClick={() => onChange(clamp(value - 10))}>
          −
        </button>
        <input type="range" min={min} max={max} step={10} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <button type="button" className="round" aria-label={`${label} +`} onClick={() => onChange(clamp(value + 10))}>
          +
        </button>
      </span>
    </label>
  );
}

export function Configurator() {
  const t = useT();
  const { config, setType, patch } = useStore();
  const spec = typeSpec(config.type);
  const limits = sizeLimits(config);
  const sash = seriesSpec(config.series).sashMax[config.type];

  return (
    <>
      <Step index="01" title={t('step1')}>
        <Choices options={TYPES.map((x) => x.id)} value={config.type} label={(o) => t(`type_${o}` as Key)} onPick={setType} />
        <h3>{t('series')}</h3>
        <Choices
          options={seriesFor(config.type).map((s) => s.id)}
          value={config.series}
          label={(o) => `Klil ${seriesSpec(o).name}`}
          onPick={(series) => patch({ series })}
        />
        <p className="muted small-start">{t(`series_${config.series}` as Key)}</p>
        <SeriesGallery series={config.series} />
        <Drawing cfg={config} unit={t('cm')} />
        <SizeControl label={t('width')} unit={t('cm')} value={config.width} range={limits.width} onChange={(width) => patch({ width })} />
        <SizeControl label={t('height')} unit={t('cm')} value={config.height} range={limits.height} onChange={(height) => patch({ height })} />
        {sash && <p className="muted small-start">{`${t('sashLimit')}: ${sash.width} × ${sash.height} ${t('cm')}. ${t('sashLimitNote')}`}</p>}
        <h3>{t('panels')}</h3>
        <Choices options={spec.panelChoices} value={config.panels} label={String} onPick={(panels) => patch({ panels })} />
      </Step>

      <Step index="02" title={t('step2')}>
        <div className="swatches">
          {COLOURS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="swatch"
              style={{ background: c.hex }}
              aria-label={`${t(`colour_${c.id}` as Key)} ${c.code}`}
              aria-pressed={c.id === config.colour}
              onClick={() => patch({ colour: c.id })}
            />
          ))}
        </div>
        <p className="muted">{`${t(`colour_${config.colour}` as Key)} · Klil ${COLOURS.find((c) => c.id === config.colour)!.code}`}</p>
      </Step>

      <Step index="03" title={t('step3')}>
        <h3>{t('glass')}</h3>
        <Choices
          options={Object.keys(GLASS) as GlassId[]}
          value={config.glass}
          label={(o) => t(`glass_${o}` as Key)}
          onPick={(glass) => patch({ glass })}
        />
        <h3>{t('division')}</h3>
        <Choices options={DIVISIONS} value={config.division} label={(o) => t(`division_${o}` as Key)} onPick={(division) => patch({ division })} />
      </Step>
    </>
  );
}
