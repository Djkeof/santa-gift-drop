import './style.css';
import { AssetLoader } from './assets/AssetLoader';
import { AudioManager } from './audio/AudioManager';
import { GameEngine } from './core/GameEngine';
import { LevelProgressStore } from './core/LevelProgressStore';
import { InputController } from './input/InputController';
import { GameRenderer } from './render/GameRenderer';
import { UIManager } from './ui/UIManager';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('找不到 #game-canvas 画布节点');
  }

  const assets = new AssetLoader();
  const audio = new AudioManager();
  const progressStore = new LevelProgressStore();

  let ui: UIManager;

  const engine = new GameEngine(audio, progressStore, (summary) => {
    ui.showEndModal(summary);
  });

  // Support quick one-link reset via http://localhost:5173/?reset=1
  const params = new URLSearchParams(window.location.search);
  if (params.get('reset') === '1') {
    engine.resetAllProgress();
    window.history.replaceState({}, '', window.location.pathname);
  }

  const renderer = new GameRenderer(canvas, assets);

  const handleTogglePause = (): void => {
    const phase = engine.getPhase();
    if (phase !== 'playing' && phase !== 'paused') return;
    const nextPhase = engine.togglePause();
    ui.setPausedModalVisible(nextPhase === 'paused');
  };

  const handleToggleMute = (): boolean => {
    const muted = audio.toggleMute();
    ui.syncMuteIcon(muted);
    return muted;
  };

  const input = new InputController(canvas, {
    onTogglePause: handleTogglePause,
    onToggleMute: handleToggleMute
  });

  const launchLevel = (levelId?: string): void => {
    input.resetState();
    engine.startNewGame(levelId);
    ui.setPausedModalVisible(false);
    ui.showGameplayUI(engine.getCurrentLevel(), engine.getCurrentSkin());
  };

  ui = new UIManager(
    {
      onSelectLevel: (levelId) => engine.selectLevel(levelId),
      onSelectSkin: (skinId) => engine.selectSkin(skinId),
      onRedeemCheatCode: (code) => engine.redeemCheatCode(code),
      onStartLevel: (levelId) => launchLevel(levelId),
      onResumeGame: () => {
        if (engine.getPhase() === 'paused') {
          engine.togglePause();
          ui.setPausedModalVisible(false);
        }
      },
      onRestartCurrentLevel: () => launchLevel(engine.getCurrentLevel().id),
      onReturnToLevelSelect: () => {
        input.resetState();
        engine.returnToMenu();
        ui.showStartModal(
          engine.getSnapshot().highScore,
          progressStore.getRecommendedLevelId()
        );
      },
      onResetProgress: () => {
        input.resetState();
        engine.resetAllProgress();
        ui.showStartModal(0, engine.getCurrentLevel().id);
      },
      onTogglePause: handleTogglePause,
      onToggleMute: () => audio.toggleMute()
    },
    input,
    progressStore,
    assets,
    engine.getCurrentLevel()
  );

  const syncViewport = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.resize(width, height);
    engine.setViewport(width, height);
  };

  window.addEventListener('resize', syncViewport);
  syncViewport();

  await assets.loadAll((loaded, total) => {
    ui.setLoadingProgress(loaded, total);
  });

  engine.prepareMenuScene();
  ui.markReady(engine.getSnapshot().highScore);

  let lastTime = performance.now();
  const frameLoop = (now: number): void => {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    const controlInput = input.poll();
    engine.update(dt, controlInput);
    renderer.render(engine);
    ui.syncHUD(engine.getSnapshot());

    window.requestAnimationFrame(frameLoop);
  };

  window.requestAnimationFrame(frameLoop);
}

void bootstrap();
