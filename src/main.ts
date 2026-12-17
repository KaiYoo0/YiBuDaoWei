/**
 * 应用入口（H5）
 * 组装 view + platform；不在此实现玩法算法。
 */
import { RULESET } from './config/ruleset';
import { ensureLevelsReady } from './config/levels';
import {
  createDetectedPlatform,
  createNoopAuth,
  createNoopCloudSave,
  getPlatform,
  getSaveStore,
  initSaveStore,
  setPlatform,
  setSettingsProvider,
} from './platform';
import {
  BootPage,
  HomePage,
  MapPage,
  MatchPage,
  Navigator,
  ThemePreviewPage,
} from './view';
import { mountPortraitHint } from './view/ui/PortraitHint';
import { THEME } from './view/themeSystem';

function bootstrap(): void {
  ensureLevelsReady();

  setPlatform(createDetectedPlatform());
  const platform = getPlatform();

  const save = initSaveStore(platform.storage);
  setSettingsProvider(() => getSaveStore().data.settings);

  // P1 预留：云存档 / 登录（本期空实现）
  void createNoopCloudSave();
  void createNoopAuth();
  void platform.getLaunchQuery();

  const root = document.querySelector<HTMLElement>('#app');
  if (!root) {
    throw new Error('[main] 缺少 #app 容器');
  }

  // 同步文档主题色
  document.documentElement.style.setProperty('--app-bg', THEME.color.bg);
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', THEME.color.bg);
  }

  if (save.corruptedOnLoad) {
    console.warn('[save] 存档损坏，已重置进度并尽量保留设置');
  }

  const nav = new Navigator(root);

  const openMatch = (levelId: string) => {
    match.open(levelId);
    getSaveStore().setCurrentLevelId(levelId);
    nav.go('match', { force: true });
  };

  const home = new HomePage({
    onContinue: (levelId) => openMatch(levelId),
    onOpenLevels: () => {
      map.refresh();
      nav.go('map', { force: true });
    },
    onOpenThemePreview: () => {
      nav.go('themePreview', { force: true });
    },
  });

  const map = new MapPage({
    onSelectLevel: (levelId) => openMatch(levelId),
    onBack: () => {
      home.refresh();
      nav.go('home', { force: true });
    },
  });

  const match = new MatchPage({
    levelId: save.data.currentLevelId || '1',
    onBackToMap: () => {
      home.refresh();
      nav.go('home', { force: true });
    },
  });

  const themePreview = new ThemePreviewPage({
    onBack: () => {
      home.refresh();
      nav.go('home', { force: true });
    },
  });

  nav.register(
    new BootPage({
      onReady: () => {
        if (nav.current === 'boot') {
          home.refresh();
          nav.go('home');
        }
      },
    }),
  );
  nav.register(home);
  nav.register(map);
  nav.register(match);
  nav.register(themePreview);

  nav.go('boot');
  mountPortraitHint(document.body);

  // 退出 / 隐藏时再落盘一次（浏览器）
  const flush = () => {
    try {
      getSaveStore().persist();
    } catch {
      // ignore
    }
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  void RULESET.ruleset_id;
}

bootstrap();
