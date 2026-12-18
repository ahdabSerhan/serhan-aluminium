import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sizeLimits } from '../config/options';
import { useStore } from '../store';
import { useT, type Key } from '../i18n';
import { Elevation } from './Elevation';
import { findSheet, readPixels } from '../findSheet';
import {
  centredPaper,
  centredQuad,
  measureOpening,
  perspectiveMatrix,
  type Measurement,
  type Pt,
  type Quad,
} from '../wallGeometry';

const LOUPE_ZOOM = 2.5;
const LOUPE_RADIUS = 56; // px
const clampPct = (v: number) => Math.min(100, Math.max(0, v));

type Phase = 'corners' | 'size';
type Shape = 'quad' | 'paper';
type Measure = 'off' | 'locate' | 'adjust';

const SHEET_SHARE = 0.4; // after zooming, the sheet fills this share of the photo frame
const MAX_ZOOM = 6;
const NO_ZOOM = { z: 1, o: { x: 50, y: 50 } };

const NUDGE_PX = 1.5; // how far a finger may miss a paper corner, for the accuracy estimate

const DIM_OFFSET = 26; // px between the window edge and its dimension line
const TICK = 7;

interface P2 {
  x: number;
  y: number;
}

const add = (a: P2, b: P2, k = 1): P2 => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const mid = (a: P2, b: P2): P2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Unit vector at right angles to a→b, turned away from the window's centre.
function outward(a: P2, b: P2, centre: P2): P2 {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  const m = mid(a, b);
  return (m.x - centre.x) * n.x + (m.y - centre.y) * n.y >= 0 ? n : { x: -n.x, y: -n.y };
}

interface DimProps {
  a: P2;
  b: P2;
  centre: P2;
  label: string;
}

// An architect's dimension line beside one edge: extension lines, end ticks and the size.
function Dimension({ a, b, centre, label }: DimProps) {
  const n = outward(a, b, centre);
  const [p, q] = [add(a, n, DIM_OFFSET), add(b, n, DIM_OFFSET)];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const along = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  const tick = (c: P2) => {
    const d = add(along, n);
    return `M${c.x - (d.x * TICK) / 2} ${c.y - (d.y * TICK) / 2}L${c.x + (d.x * TICK) / 2} ${c.y + (d.y * TICK) / 2}`;
  };
  const path = `M${a.x + n.x * 6} ${a.y + n.y * 6}L${p.x + n.x * 6} ${p.y + n.y * 6}M${b.x + n.x * 6} ${b.y + n.y * 6}L${q.x + n.x * 6} ${q.y + n.y * 6}M${p.x} ${p.y}L${q.x} ${q.y}${tick(p)}${tick(q)}`;
  const m = mid(p, q);
  return (
    <>
      <path d={path} className="dim-halo" />
      <path d={path} className="dim-line" />
      <foreignObject x={m.x - 60} y={m.y - 15} width={120} height={30}>
        <div className="dim-label">
          <span>{label}</span>
        </div>
      </foreignObject>
    </>
  );
}

interface SizeStepProps {
  measure: Measure;
  found: boolean; // the sheet's corners were found in the photo, not just guessed
  measured: Measurement | null;
  onMeasure: () => void;
  onFindAgain: () => void;
  onBack: () => void;
  onDone: () => void;
}

// Step 2: the real size, typed from a tape measure or read off an A4 sheet in the photo.
function SizeStep({ measure, found, measured, onMeasure, onFindAgain, onBack, onDone }: SizeStepProps) {
  const t = useT();
  const { config, patch } = useStore();
  const limits = sizeLimits(config);
  const [width, setWidth] = useState(String(config.width));
  const [height, setHeight] = useState(String(config.height));

  // Moving a paper corner updates the fields; the customer can still correct them.
  useEffect(() => {
    if (!measured) return;
    setWidth(String(measured.width));
    setHeight(String(measured.height));
  }, [measured?.width, measured?.height]);

  const inRange = (value: string, [min, max]: [number, number]) => Number(value) >= min && Number(value) <= max;
  const widthOk = inRange(width, limits.width);
  const heightOk = inRange(height, limits.height);

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!widthOk || !heightOk) return;
    patch({ width: Number(width), height: Number(height) });
    onDone();
  };

  return (
    <form className="wall-size" onSubmit={confirm}>
      <div className="wall-measure">
        <button type="button" className="chip" aria-pressed={measure !== 'off'} onClick={onMeasure}>
          {t('measurePhoto')}
        </button>
        {measure === 'locate' && <p>{t('measureLocate')}</p>}
        {measure === 'adjust' && <p>{t(found ? 'paperTip' : 'paperNotFound')}</p>}
        {measure === 'adjust' && !measured && <p className="invalid">{t('paperBad')}</p>}
        {measured && (
          <p className="measure-result">
            {`${t('accuracy')}: `}
            <bdi dir="ltr">{`±${measured.error}`}</bdi>
            {` ${t('cm')} · ${t('onSiteCheck')}`}
          </p>
        )}
        {measure === 'adjust' && (
          <button type="button" className="chip" onClick={onFindAgain}>
            {t('findAgain')}
          </button>
        )}
      </div>
      <label>
        {`${t('width')} (${t('cm')})`}
        <input type="number" inputMode="numeric" aria-invalid={!widthOk} value={width} onChange={(e) => setWidth(e.target.value)} />
        <small className={widthOk ? '' : 'invalid'}>
          {`${t('allowed')} `}
          <bdi dir="ltr">{`${limits.width[0]}–${limits.width[1]}`}</bdi>
        </small>
      </label>
      <label>
        {`${t('height')} (${t('cm')})`}
        <input type="number" inputMode="numeric" aria-invalid={!heightOk} value={height} onChange={(e) => setHeight(e.target.value)} />
        <small className={heightOk ? '' : 'invalid'}>
          {`${t('allowed')} `}
          <bdi dir="ltr">{`${limits.height[0]}–${limits.height[1]}`}</bdi>
        </small>
      </label>
      <div className="wall-actions">
        <button type="button" className="chip" onClick={onBack}>
          {t('back')}
        </button>
        <button type="submit" className="primary" disabled={!widthOk || !heightOk}>
          {t('approveMeasure')}
        </button>
      </div>
    </form>
  );
}

// The customer's own photo: drag four corners onto the opening, type its size, then see the window in it.
export function WallStage() {
  const t = useT();
  const { config, wall, setWall, setStageMode, addItem, room } = useStore();
  const frame = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const pixels = useRef<ImageData | null>(null);
  const dragging = useRef<{ shape: Shape; index: number } | null>(null);
  const [phase, setPhase] = useState<Phase>('corners');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [loupe, setLoupe] = useState<Pt | null>(null);
  const [measure, setMeasure] = useState<Measure>('off');
  const [found, setFound] = useState(false);
  const [zoom, setZoom] = useState(NO_ZOOM);

  // Track the photo's size on screen for the perspective warp.
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, [wall.photo]);

  const stopMeasuring = () => {
    setMeasure('off');
    setZoom(NO_ZOOM);
    setWall({ paper: null });
  };

  const onFile = (file?: File) => {
    if (!file) return;
    if (wall.photo) URL.revokeObjectURL(wall.photo);
    pixels.current = null;
    stopMeasuring();
    setWall({ photo: URL.createObjectURL(file), quad: null, paper: null, approved: false, open: false });
    setPhase('corners');
  };

  // The first time the photo loads, the window starts in its middle.
  const onPhotoLoad = (img: HTMLImageElement) => {
    const ratio = img.naturalWidth / img.naturalHeight;
    setWall({ ratio, quad: wall.quad ?? centredQuad(config.width, config.height, ratio) });
  };

  // Screen position → point on the photo, undoing the zoom.
  const pointAt = (e: React.PointerEvent): Pt => {
    const r = frame.current!.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * 100;
    const sy = ((e.clientY - r.top) / r.height) * 100;
    return { x: clampPct(zoom.o.x + (sx - 50) / zoom.z), y: clampPct(zoom.o.y + (sy - 50) / zoom.z) };
  };

  // Finds the A4 sheet the customer tapped and zooms in on it.
  const locateSheet = (at: Pt) => {
    pixels.current ??= readPixels(photo.current!);
    const sheet = findSheet(pixels.current, at);
    const paper = sheet ?? centredPaper(at, wall.ratio);
    const xs = paper.map((p) => p.x);
    const ys = paper.map((p) => p.y);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const z = Math.min(MAX_ZOOM, Math.max(1, (SHEET_SHARE * 100) / Math.max(spanX, spanY)));
    setZoom({ z, o: { x: xs.reduce((a, b) => a + b) / 4, y: ys.reduce((a, b) => a + b) / 4 } });
    setFound(sheet != null);
    setWall({ paper });
    setMeasure('adjust');
  };

  const onFrameDown = (e: React.PointerEvent) => {
    if (measure === 'locate') locateSheet(pointAt(e));
  };

  const toggleMeasure = () => (measure === 'off' ? setMeasure('locate') : stopMeasuring());

  const findAgain = () => {
    setZoom(NO_ZOOM);
    setWall({ paper: null });
    setMeasure('locate');
  };

  const startCorner = (e: React.PointerEvent, shape: Shape, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    frame.current!.setPointerCapture(e.pointerId);
    dragging.current = { shape, index };
    setLoupe(wall[shape]![index]);
  };

  const onMove = (e: React.PointerEvent) => {
    const drag = dragging.current;
    const corners = drag && wall[drag.shape];
    if (!drag || !corners) return;
    const p = pointAt(e);
    const moved = [...corners] as Quad;
    moved[drag.index] = p;
    setWall({ [drag.shape]: moved });
    setLoupe(p);
  };

  const onUp = () => {
    dragging.current = null;
    setLoupe(null);
  };

  const handles = (shape: Shape, corners: Quad) =>
    corners.map((p, i) => (
      <span
        key={`${shape}${i}`}
        className={shape === 'paper' ? 'quad-handle paper' : 'quad-handle'}
        style={{ left: `${p.x}%`, top: `${p.y}%` }}
        onPointerDown={(e) => startCorner(e, shape, i)}
      />
    ));

  const outline = (corners: Quad, className = 'quad-outline') => (
    <svg className={className} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={corners.map((p) => `${p.x},${p.y}`).join(' ')} />
    </svg>
  );

  const upload = (
    <label className={wall.photo ? 'chip file' : 'primary file'}>
      {wall.photo ? t('changePhoto') : t('upload')}
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
    </label>
  );

  if (!wall.photo) {
    return (
      <div className="wall-empty">
        <p>{t('wallEmpty')}</p>
        {upload}
      </div>
    );
  }

  const editing = !wall.approved;
  const dimsToggle = (
    <button type="button" className="chip" aria-pressed={wall.showDims} onClick={() => setWall({ showDims: !wall.showDims })}>
      {wall.showDims ? t('hideDims') : t('showDims')}
    </button>
  );
  const quadPx = wall.quad && box.w > 0 ? wall.quad.map((p) => ({ x: (p.x / 100) * box.w, y: (p.y / 100) * box.h })) : null;
  const stepNo = phase === 'corners' ? 1 : 2;
  const measuring = editing && phase === 'size' && measure !== 'off';
  const measured =
    measuring && measure === 'adjust' && wall.quad && wall.paper && box.w > 0
      ? measureOpening(wall.quad, wall.paper, wall.ratio, {
          x: (NUDGE_PX / (box.w * zoom.z)) * 100,
          y: (NUDGE_PX / (box.h * zoom.z)) * 100,
        })
      : null;
  const zoomStyle = {
    transform: `translate(${50 - zoom.o.x * zoom.z}%, ${50 - zoom.o.y * zoom.z}%) scale(${zoom.z})`,
    ['--zoom' as string]: zoom.z,
  };

  return (
    <div className="wall-stage">
      {editing && (
        <div className="wall-step">
          <b>{`${t('stepLabel')} ${stepNo}/2 · ${t(phase === 'corners' ? 'wallStep1' : 'wallStep2')}`}</b>
          <span>{t(phase === 'corners' ? 'wallStep1Tip' : 'wallStep2Tip')}</span>
        </div>
      )}

      <div
        ref={frame}
        className={measure === 'locate' && measuring ? 'wall-photo locating' : 'wall-photo'}
        style={{ ['--ratio' as string]: wall.ratio }}
        onPointerDown={onFrameDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="wall-zoom" style={zoomStyle}>
          <img ref={photo} src={wall.photo} alt="" draggable={false} onLoad={(e) => onPhotoLoad(e.currentTarget)} />
          {quadPx && !measuring && (
            <div className="wall-window" style={{ width: box.w, height: box.h, transform: perspectiveMatrix(box.w, box.h, quadPx) }}>
              <Elevation cfg={config} glassBoost={0.25} stretch open={wall.approved && wall.open ? 1 : 0} />
            </div>
          )}
          {quadPx && wall.showDims && !measuring && (
            <svg className="dims" viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true">
              {(() => {
                const [tl, tr, br, bl] = quadPx;
                const centre = { x: (tl.x + tr.x + br.x + bl.x) / 4, y: (tl.y + tr.y + br.y + bl.y) / 4 };
                const widthOnTop = Math.min(tl.y, tr.y) > DIM_OFFSET + 18;
                const heightOnRight = box.w - Math.max(tr.x, br.x) >= Math.min(tl.x, bl.x);
                const panelW = Math.round(config.width / config.panels);
                return (
                  <>
                    <Dimension a={widthOnTop ? tl : bl} b={widthOnTop ? tr : br} centre={centre} label={`${config.width} ${t('cm')}`} />
                    <Dimension
                      a={heightOnRight ? tr : tl}
                      b={heightOnRight ? br : bl}
                      centre={centre}
                      label={`${config.height} ${t('cm')}`}
                    />
                    {config.panels > 1 &&
                      Array.from({ length: config.panels }, (_, i) => {
                        const f = (i + 0.5) / config.panels;
                        const top = { x: tl.x + (tr.x - tl.x) * f, y: tl.y + (tr.y - tl.y) * f };
                        const bottom = { x: bl.x + (br.x - bl.x) * f, y: bl.y + (br.y - bl.y) * f };
                        const at = { x: top.x + (bottom.x - top.x) * 0.82, y: top.y + (bottom.y - top.y) * 0.82 };
                        return (
                          <foreignObject key={i} x={at.x - 45} y={at.y - 12} width={90} height={24}>
                            <div className="dim-panel">
                              <span>{`${panelW} ${t('cm')}`}</span>
                            </div>
                          </foreignObject>
                        );
                      })}
                  </>
                );
              })()}
            </svg>
          )}
          {wall.quad && editing && phase === 'corners' && (
            <>
              {outline(wall.quad)}
              {handles('quad', wall.quad)}
            </>
          )}
          {measuring && wall.quad && outline(wall.quad)}
          {measuring && wall.paper && (
            <>
              {outline(wall.paper, 'quad-outline paper')}
              <span
                className="paper-tag"
                style={{ left: `${wall.paper.reduce((s, p) => s + p.x, 0) / 4}%`, top: `${wall.paper.reduce((s, p) => s + p.y, 0) / 4}%` }}
              >
                A4
              </span>
              {handles('paper', wall.paper)}
            </>
          )}
        </div>
        {loupe && box.w > 0 && zoom.z === 1 && (
          <div
            className={loupe.y < 30 ? 'loupe below' : 'loupe'}
            aria-hidden="true"
            style={{
              left: `${loupe.x}%`,
              top: `${loupe.y}%`,
              backgroundImage: `url(${wall.photo})`,
              backgroundSize: `${box.w * LOUPE_ZOOM}px ${box.h * LOUPE_ZOOM}px`,
              backgroundPosition: `${LOUPE_RADIUS - (loupe.x / 100) * box.w * LOUPE_ZOOM}px ${LOUPE_RADIUS - (loupe.y / 100) * box.h * LOUPE_ZOOM}px`,
            }}
          />
        )}
      </div>

      {editing && phase === 'corners' && (
        <div className="wall-actions">
          {dimsToggle}
          {upload}
          <button type="button" className="primary" onClick={() => setPhase('size')}>
            {t('next')}
          </button>
        </div>
      )}
      {editing && phase === 'size' && (
        <SizeStep
          measure={measure}
          found={found}
          measured={measured}
          onMeasure={toggleMeasure}
          onFindAgain={findAgain}
          onBack={() => {
            stopMeasuring();
            setPhase('corners');
          }}
          onDone={() => {
            stopMeasuring();
            setWall({ approved: true, open: false });
            setPhase('corners');
          }}
        />
      )}
      {wall.approved && (
        <div className="wall-done">
          <p className="approved-size">{`${t('width')} ${config.width} · ${t('height')} ${config.height} ${t('cm')}`}</p>
          <div className="wall-actions">
            {dimsToggle}
            {config.type !== 'fixed' && (
              <button type="button" className="chip" aria-pressed={wall.open} onClick={() => setWall({ open: !wall.open })}>
                {wall.open ? t('close') : t('open')}
              </button>
            )}
            <button type="button" className="chip" onClick={() => setStageMode('3d')}>
              {t('view3d')}
            </button>
            <button type="button" className="chip" onClick={() => setWall({ approved: false, open: false })}>
              {t('editMeasure')}
            </button>
          </div>
          <button type="button" className="primary" onClick={() => addItem(1)}>
            {`${t('add')} · ${t(`room_${room}` as Key)}`}
          </button>
          {upload}
        </div>
      )}
    </div>
  );
}
