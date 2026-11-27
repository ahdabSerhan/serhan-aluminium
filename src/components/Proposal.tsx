import { useState } from 'react';
import { ROOMS, seriesSpec, type Config, type RoomId } from '../config/options';
import { whatsappLink } from '../config/business';
import { designCode } from '../designCode';
import { showProposal } from '../navigation';
import { scrollToTop } from '../smoothScroll';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import { areaOf, formatMoney, priceOf } from '../pricing';
import { describe, type Translate } from './describe';
import { Drawing } from './Drawing';

// Label and value pairs shown in the "your design" table.
function specRows(cfg: Config, t: Translate): [string, string][] {
  return [
    [t('specType'), t(`type_${cfg.type}` as Key)],
    [t('series'), `Klil ${seriesSpec(cfg.series).name}`],
    [t('specSize'), `${cfg.width} × ${cfg.height} ${t('cm')}`],
    [t('panels'), String(cfg.panels)],
    [t('step2'), t(`colour_${cfg.colour}` as Key)],
    [t('glass'), t(`glass_${cfg.glass}` as Key)],
    [t('division'), t(`division_${cfg.division}` as Key)],
    [t('area'), `${areaOf(cfg).toFixed(2)} ${t('sqm')}`],
    [t('code'), designCode(cfg)],
  ];
}

// Summary card: drawing, spec table, design code and a copy button.
function DesignCard({ cfg }: { cfg: Config }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const rows = specRows(cfg, t);

  const copySpec = async () => {
    try {
      await navigator.clipboard.writeText(rows.map(([label, value]) => `${label}: ${value}`).join('\n'));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="design-card">
      <h3>{t('yourDesign')}</h3>
      <div className="design-drawing">
        <Drawing cfg={cfg} unit={t('cm')} />
      </div>
      <dl className="spec">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="link" onClick={copySpec}>
        {copied ? t('specCopied') : t('copySpec')}
      </button>
      <p className="muted small">{t('designNote')}</p>
    </div>
  );
}

// Step 04 in the designer: the design summary and the buying actions.
export function AddToProposal() {
  const t = useT();
  const { config, room, items, rates, lang, setRoom, addItem, showOnWall } = useStore();

  // Switches the viewer to the wall photo and brings it into view.
  const seeOnWall = () => {
    showOnWall();
    scrollToTop(true);
  };
  const [qty, setQty] = useState(1);
  const unit = priceOf(config, rates);
  const price = unit == null ? t('onRequest') : formatMoney(unit * qty, lang);

  return (
    <section className="step">
      <h2>
        <span>04</span>
        {t('step4')}
      </h2>
      <DesignCard cfg={config} />
      {unit == null && <p className="note">{t('noRate')}</p>}
      <label className="field">
        {t('room')}
        <select value={room} onChange={(e) => setRoom(e.target.value as RoomId)}>
          {ROOMS.map((r) => (
            <option key={r} value={r}>
              {t(`room_${r}` as Key)}
            </option>
          ))}
        </select>
      </label>

      <div className="buy-row">
        <span className="stepper" role="group" aria-label={t('qty')}>
          <button type="button" className="round" aria-label={`${t('qty')} −`} onClick={() => setQty(Math.max(1, qty - 1))}>
            −
          </button>
          <b>{qty}</b>
          <button type="button" className="round" aria-label={`${t('qty')} +`} onClick={() => setQty(qty + 1)}>
            +
          </button>
        </span>
        <button type="button" className="primary grow" onClick={() => addItem(qty)}>
          {`${t('add')} · ${price}`}
        </button>
      </div>
      <div className="buy-row">
        <a className="whatsapp grow" href={whatsappLink(`${describe(config, t)}\n${t('code')}: ${designCode(config)}`)} target="_blank" rel="noreferrer">
          {t('ask')}
        </a>
        <button type="button" className="outline grow" onClick={seeOnWall}>
          {t('seeOnWall')}
        </button>
      </div>
      {items.length > 0 && (
        <button type="button" className="chip" onClick={showProposal}>
          {`${t('viewProposal')} (${items.length})`}
        </button>
      )}
    </section>
  );
}
