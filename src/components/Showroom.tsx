import { useState } from 'react';
import { TYPES, type OpeningType } from '../config/options';
import { ShowroomScene } from '../three/ShowroomScene';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import Magnet from './reactbits/Magnet/Magnet';

// One of every product in a 3D room, each draggable; the chosen one opens in the designer.
export function Showroom() {
  const t = useT();
  const { config, openProduct } = useStore();
  const [selected, setSelected] = useState<OpeningType>('slidingDoor');

  return (
    <section className="showroom">
      <div className="showroom-head">
        <h2>{t('showroom')}</h2>
        <p className="lead">{t('showroomLead')}</p>
      </div>
      <div className="showroom-canvas">
        <ShowroomScene selected={selected} onSelect={setSelected} />
      </div>
      <div className="showroom-actions">
        {TYPES.map(({ id }) => (
          <button key={id} type="button" className="choice" aria-pressed={id === selected} onClick={() => setSelected(id)}>
            {t(`type_${id}` as Key)}
          </button>
        ))}
      </div>
      <Magnet padding={50} magnetStrength={3} wrapperClassName="magnet-center">
        <button type="button" className="primary showroom-cta" onClick={() => openProduct({ type: selected, colour: config.colour })}>
          {`${t('openProduct')}: ${t(`type_${selected}` as Key)}`}
        </button>
      </Magnet>
    </section>
  );
}
