import { useEffect, useState, type RefObject } from 'react';

// How far the visitor has scrolled through the element, from 0 to 1.
export function useScrollProgress(ref: RefObject<HTMLElement>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const span = Math.max(1, box.height - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, -box.top / span)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ref]);
  return progress;
}
