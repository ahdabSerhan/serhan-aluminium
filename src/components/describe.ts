import { seriesSpec, type Config } from '../config/options';
import type { Key } from '../i18n';

export type Translate = (key: Key) => string;

// One-line description used in lists and in WhatsApp messages.
export function describe(cfg: Config, t: Translate) {
  return [
    `${t(`type_${cfg.type}` as Key)} ${seriesSpec(cfg.series).name}`,
    `${cfg.width} × ${cfg.height} ${t('cm')}`,
    `${cfg.panels} ${t('panels')}`,
    t(`colour_${cfg.colour}` as Key),
    `${t('glass')}: ${t(`glass_${cfg.glass}` as Key)}`,
    `${t('division')}: ${t(`division_${cfg.division}` as Key)}`,
  ].join(' · ');
}
