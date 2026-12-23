import { useEffect, useState } from 'react';
import { SERIES_PHOTOS } from '../config/gallery';
import type { SeriesId } from '../config/options';
import { useT } from '../i18n';

// Installation photos of the chosen series; a tap opens one full size.
export function SeriesGallery({ series }: { series: SeriesId }) {
  const t = useT();
  const photos = SERIES_PHOTOS[series] ?? [];
  const [open, setOpen] = useState<number | null>(null);

  // Escape closes the photo and the arrow keys step through the set.
  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const step = e.key === 'ArrowRight' ? 1 : -1;
        setOpen((i) => (i == null ? i : (i + step + photos.length) % photos.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, photos.length]);

  if (photos.length === 0) return null;
  return (
    <div className="series-gallery">
      <h3>{t('seriesGallery')}</h3>
      <div className="series-thumbs">
        {photos.map((src, i) => (
          <button key={src} type="button" onClick={() => setOpen(i)}>
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {open != null && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={photos[open]} alt="" />
          <button type="button" className="lightbox-close" aria-label={t('closePhoto')}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
