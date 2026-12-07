import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useReducedMotion } from 'framer-motion';
import type { LoginRoleId } from '../loginTokens';
import { SCENE_META, SCENE_MOTION } from './sceneTokens';
import { StageBackdrop } from './StageBackdrop';

interface SceneModuleProps {
  reducedMotion: boolean;
}

type SceneComponent = ComponentType<SceneModuleProps>;

/**
 * Scenes are code-split per role. The active role is fetched immediately, the
 * remaining three are warmed on idle and then stay mounted so switching roles
 * never flashes an empty stage. The promise/module caches survive remounts.
 */
const SCENE_IMPORTERS: Record<LoginRoleId, () => Promise<SceneComponent>> = {
  SCHOOL_ADMIN: () => import('./scenes/SceneAdmin').then((module) => module.SceneAdmin),
  TEACHER: () => import('./scenes/SceneTeacher').then((module) => module.SceneTeacher),
  STUDENT: () => import('./scenes/SceneStudent').then((module) => module.SceneStudent),
  PARENT: () => import('./scenes/SceneParent').then((module) => module.SceneParent),
};

const sceneCache = new Map<LoginRoleId, SceneComponent>();
const scenePromiseCache = new Map<LoginRoleId, Promise<SceneComponent>>();

function loadScene(role: LoginRoleId): Promise<SceneComponent> {
  const cached = sceneCache.get(role);
  if (cached) return Promise.resolve(cached);

  const pending = scenePromiseCache.get(role);
  if (pending) return pending;

  const promise = SCENE_IMPORTERS[role]().then((component) => {
    sceneCache.set(role, component);
    return component;
  });
  scenePromiseCache.set(role, promise);
  return promise;
}

function cachedScenes(): Partial<Record<LoginRoleId, SceneComponent>> {
  const scenes: Partial<Record<LoginRoleId, SceneComponent>> = {};
  sceneCache.forEach((component, role) => {
    scenes[role] = component;
  });
  return scenes;
}

interface TooltipState {
  label: string;
  x: number;
  y: number;
  below: boolean;
}

interface RoleSceneProps {
  role: LoginRoleId;
}

export function RoleScene({ role }: RoleSceneProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion === true;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);

  const [scenes, setScenes] = useState<Partial<Record<LoginRoleId, SceneComponent>>>(cachedScenes);
  const [displayedRole, setDisplayedRole] = useState<LoginRoleId | null>(() =>
    sceneCache.has(role) ? role : null,
  );
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const meta = SCENE_META[role];

  // Load the selected role immediately.
  useEffect(() => {
    let cancelled = false;

    void loadScene(role).then((component) => {
      if (cancelled) return;
      setScenes((previous) => (previous[role] ? previous : { ...previous, [role]: component }));
    });

    return () => {
      cancelled = true;
    };
  }, [role]);

  // Only swap the visible scene once its artwork is available.
  useEffect(() => {
    if (scenes[role]) setDisplayedRole(role);
  }, [role, scenes]);

  // Warm the remaining scenes when the main thread is quiet.
  useEffect(() => {
    let cancelled = false;
    const preload = () => {
      (Object.keys(SCENE_IMPORTERS) as LoginRoleId[]).forEach((sceneRole) => {
        void loadScene(sceneRole).then((component) => {
          if (cancelled) return;
          setScenes((previous) =>
            previous[sceneRole] ? previous : { ...previous, [sceneRole]: component },
          );
        });
      });
    };

    if (typeof window === 'undefined') return;

    type IdleWindow = Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const idleWindow = window as IdleWindow;

    if (typeof idleWindow.requestIdleCallback === 'function') {
      const handle = idleWindow.requestIdleCallback(preload, { timeout: 1400 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(handle);
      };
    }

    const timer = window.setTimeout(preload, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const isDesktopPointer = () =>
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches;

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse' || !isDesktopPointer()) return;
    const stage = stageRef.current;
    if (!stage || frameRef.current !== null) return;

    const { clientX, clientY } = event;
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const py = ((clientY - rect.top) / rect.height - 0.5) * 2;
      stage.style.setProperty('--edv-px', px.toFixed(3));
      stage.style.setProperty('--edv-py', py.toFixed(3));
    });
  };

  const resetStage = () => {
    const stage = stageRef.current;
    if (stage) {
      stage.style.setProperty('--edv-px', '0');
      stage.style.setProperty('--edv-py', '0');
    }
    setTooltip(null);
  };

  const handlePointerOver = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const target = event.target;
    if (!(target instanceof Element)) return;

    const card = target.closest('[data-edv-tooltip]');
    const stage = stageRef.current;
    if (!card || !stage) return;

    const label = card.getAttribute('data-edv-tooltip');
    if (!label) return;

    const rect = stage.getBoundingClientRect();
    const x = Math.min(Math.max(event.clientX - rect.left, 72), Math.max(rect.width - 72, 72));
    const y = event.clientY - rect.top;
    setTooltip({ label, x, y, below: y < 64 });
  };

  const loadedScenes = Object.entries(scenes) as Array<[LoginRoleId, SceneComponent]>;

  return (
    <div
      ref={stageRef}
      className="edv-stage relative h-full w-full"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetStage}
      onPointerOver={handlePointerOver}
    >
      <StageBackdrop accent={meta.accent} />

      <div className="absolute inset-0">
        {loadedScenes.map(([sceneRole, Scene]) => {
          const isActive = sceneRole === displayedRole;
          return (
            <div
              key={sceneRole}
              className="absolute inset-0"
              style={{
                opacity: isActive ? 1 : 0,
                transform: reducedMotion
                  ? 'none'
                  : isActive
                    ? 'scale(1) translateY(0px)'
                    : 'scale(0.98) translateY(12px)',
                transition: reducedMotion
                  ? `opacity ${SCENE_MOTION.reducedFadeMs}ms linear`
                  : `opacity ${SCENE_MOTION.crossfadeMs}ms ${SCENE_MOTION.ease}, transform ${SCENE_MOTION.crossfadeMs}ms ${SCENE_MOTION.ease}`,
                pointerEvents: isActive ? 'auto' : 'none',
              }}
            >
              <Scene reducedMotion={reducedMotion} />
            </div>
          );
        })}
      </div>

      {tooltip ? (
        <div
          aria-hidden="true"
          className="edv-scene-tooltip"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.below ? tooltip.y + 20 : tooltip.y - 12}px`,
            transform: tooltip.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
          }}
        >
          {tooltip.label}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {meta.description}
      </p>
    </div>
  );
}
