import { Scene } from '../three/Scene';
import { useStore } from '../store';
import { useT } from '../i18n';
import { WallStage } from './WallStage';

// The designer's viewer: the 3D room, or the customer's wall photo.
export function Stage() {
  const t = useT();
  const { isOpen, setOpen, isExploded, setExploded, hintSeen, config, stageMode, setStageMode } = useStore();
  const is3d = stageMode === '3d';
  const canOpen = is3d && config.type !== 'fixed';

  return (
    <div className={is3d ? 'stage' : 'stage wall'}>
      {is3d ? <Scene /> : <WallStage />}
      <div className="stage-modes" role="group">
        <button type="button" className="chip" aria-pressed={is3d} onClick={() => setStageMode('3d')}>
          {t('mode3d')}
        </button>
        <button type="button" className="chip" aria-pressed={!is3d} onClick={() => setStageMode('wall')}>
          {t('navWall')}
        </button>
      </div>
      {canOpen && !hintSeen && <p className="hint">{t('hint')}</p>}
      {is3d && (
        <div className="stage-toggle">
          {canOpen && (
            <button type="button" className="chip" onClick={() => setOpen(!isOpen)}>
              {isOpen ? t('close') : t('open')}
            </button>
          )}
          <button type="button" className="chip" aria-pressed={isExploded} onClick={() => setExploded(!isExploded)}>
            {isExploded ? t('assemble') : t('explode')}
          </button>
        </div>
      )}
    </div>
  );
}
