import { useState } from 'react';
import { ROOMS, TYPES } from '../config/options';
import { useStore, type ProposalItem } from '../store';
import { useT, type Key } from '../i18n';
import { areaOf, formatMoney, priceOf, type Rates } from '../pricing';
import { encodeProposal } from '../share';
import { whatsappLink } from '../config/business';
import { describe } from './describe';
import { scrollToTop } from '../smoothScroll';
import { Elevation } from './Elevation';

const toRate = (value: string) => (value === '' ? null : Math.max(0, Number(value)));

function RateInput({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <label className="field inline">
      {label}
      <input type="number" min={0} inputMode="decimal" value={value ?? ''} onChange={(e) => onChange(toRate(e.target.value))} />
    </label>
  );
}

// The workshop's own numbers; nothing is priced until these are filled in.
function PriceList() {
  const t = useT();
  const { rates, setRates } = useStore();
  const set = (part: Partial<Rates>) => setRates({ ...rates, ...part });
  return (
    <details className="step">
      <summary>{t('rates')}</summary>
      <p className="muted">{t('ratesLead')}</p>
      {TYPES.map(({ id }) => (
        <RateInput
          key={id}
          label={`${t(`type_${id}` as Key)} · ${t('ratePerSqm')} (₪)`}
          value={rates.perSqm[id]}
          onChange={(v) => set({ perSqm: { ...rates.perSqm, [id]: v } })}
        />
      ))}
      <RateInput label={`${t('tinted')} (₪)`} value={rates.tintedGlassPerSqm} onChange={(v) => set({ tintedGlassPerSqm: v })} />
      <RateInput label={t('special')} value={rates.specialColourPct} onChange={(v) => set({ specialColourPct: v })} />
    </details>
  );
}

function ItemRow({ item }: { item: ProposalItem }) {
  const t = useT();
  const { rates, lang, setQty, editItem, removeItem } = useStore();
  const unit = priceOf(item, rates);
  return (
    <li className="item">
      <div className="item-thumb">
        <Elevation cfg={item} />
      </div>
      <div className="item-body">
        <p>{describe(item, t)}</p>
        <p className="row">
          <span className="muted">{`${(areaOf(item) * item.qty).toFixed(2)} ${t('sqm')}`}</span>
          <b>{unit == null ? t('onRequest') : formatMoney(unit * item.qty, lang)}</b>
        </p>
        <div className="item-actions">
          <span className="stepper" role="group" aria-label={t('qty')}>
            <button type="button" className="round" aria-label={`${t('qty')} −`} onClick={() => setQty(item.id, item.qty - 1)}>
              −
            </button>
            <b>{item.qty}</b>
            <button type="button" className="round" aria-label={`${t('qty')} +`} onClick={() => setQty(item.id, item.qty + 1)}>
              +
            </button>
          </span>
          <button
            type="button"
            className="link"
            onClick={() => {
              editItem(item.id);
              scrollToTop(true);
            }}
          >
            {t('open3d')}
          </button>
          <button type="button" className="link" onClick={() => removeItem(item.id)}>
            {t('remove')}
          </button>
        </div>
      </div>
    </li>
  );
}

// Sums area and price; flags when some items still have no rate.
function totals(items: ProposalItem[], rates: Rates) {
  return items.reduce(
    (sum, item) => {
      const unit = priceOf(item, rates);
      return {
        area: sum.area + areaOf(item) * item.qty,
        price: sum.price + (unit ?? 0) * item.qty,
        unpriced: sum.unpriced + (unit == null ? 1 : 0),
      };
    },
    { area: 0, price: 0, unpriced: 0 },
  );
}

export function ProposalView() {
  const t = useT();
  const { items, rates, lang, customer, approved, isShared, setCustomer, approve } = useStore();
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const sum = totals(items, rates);
  const date = new Date().toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB');

  const message = [
    `${t('step4')} · ${t('brand')}`,
    customer && `${t('customer')}: ${customer}`,
    ...items.map((item, i) => `${i + 1}. ${t(`room_${item.room}` as Key)}: ${describe(item, t)} × ${item.qty}`),
    link && `${t('linkLabel')}: ${link}`,
  ]
    .filter(Boolean)
    .join('\n');

  // Puts the proposal in the address so the same link reopens it anywhere.
  const createLink = async () => {
    window.location.hash = encodeProposal(items);
    const url = window.location.href;
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="proposal" className="page proposal">
      <h2 className="page-title">{`${t('proposal')} (${items.length})`}</h2>
      {isShared && <p className="note">{t('shared')}</p>}
      <div className="proposal-head">
        <label className="field">
          {t('customer')}
          <input type="text" value={customer} onChange={(e) => setCustomer(e.target.value)} />
        </label>
        <p className="muted">{`${t('date')}: ${date}`}</p>
      </div>

      {items.length === 0 && <p className="note">{t('empty')}</p>}
      {ROOMS.map((room) => {
        const inRoom = items.filter((i) => i.room === room);
        if (inRoom.length === 0) return null;
        return (
          <section key={room} className="step">
            <h2>{t(`room_${room}` as Key)}</h2>
            <ul className="items">
              {inRoom.map((item) => (
                <ItemRow key={item.id} item={item} />
              ))}
            </ul>
          </section>
        );
      })}

      {items.length > 0 && (
        <section className="step totals">
          <p className="row">
            <span>{t('totalArea')}</span>
            <b>{`${sum.area.toFixed(2)} ${t('sqm')}`}</b>
          </p>
          <p className="row">
            <span>{t('total')}</span>
            <b className="price">{sum.unpriced === items.length ? t('onRequest') : formatMoney(sum.price, lang)}</b>
          </p>
          {sum.unpriced > 0 && sum.unpriced < items.length && <p className="muted">{t('partial')}</p>}

          <button type="button" className="primary" onClick={createLink}>
            {t('copyLink')}
          </button>
          {link && (
            <label className="field">
              {copied ? t('copied') : t('linkLabel')}
              <input type="text" readOnly dir="ltr" value={link} onFocus={(e) => e.currentTarget.select()} />
            </label>
          )}
          <a className="whatsapp" href={whatsappLink(message)} target="_blank" rel="noreferrer">
            {t('send')}
          </a>
          <button type="button" className="chip" onClick={() => window.print()}>
            {t('print')}
          </button>
          {approved ? (
            <p className="note approved">{t('approved')}</p>
          ) : (
            <button type="button" className="chip" onClick={approve}>
              {t('approve')}
            </button>
          )}
        </section>
      )}

      <PriceList />
    </section>
  );
}
