import '@fontsource-variable/nunito';
import './style.css';
import './game.css';
import './theme-hunter.css';
import type { App, Screen } from './app';
import { setLooks } from './art';
import { looksOf } from './shop';
import { loadData, saveData, type Profile } from './store';
import { setSoundEnabled } from './sound';
import { DEFAULT_THEME, setTheme } from './theme';
import { welcomeScreen } from './screens/welcome';
import { profilesScreen } from './screens/profiles';
import { homeScreen } from './screens/home';
import { levelsScreen } from './screens/levels';
import { testScreen } from './screens/test';
import { resultsScreen } from './screens/results';
import { fixScreen } from './screens/fix';
import { practiceScreen } from './screens/practice';
import { gateScreen } from './screens/gate';
import { parentScreen } from './screens/parent';
import { placementScreen } from './screens/placement';
import { rushScreen } from './screens/rush';
import { shopScreen } from './screens/shop';
import { sprintScreen } from './screens/sprint';
import { stickersScreen } from './screens/stickers';
import { worksheetScreen } from './screens/worksheet';

const root = document.getElementById('app')!;
let cleanup: void | (() => void);

const app: App = {
  data: loadData(),
  get profile(): Profile {
    const p = this.data.profiles.find((x) => x.id === this.data.activeId) ?? this.data.profiles[0];
    if (!p) throw new Error('No player yet');
    return p;
  },
  save() {
    saveData(this.data);
  },
  go(s, opts) {
    const scrollY = window.scrollY;
    if (cleanup) cleanup();
    cleanup = undefined;
    root.replaceChildren();
    if (this.data.profiles.length) setSoundEnabled(this.profile.settings.sound);
    setTheme(this.data.profiles.length ? this.profile.settings.theme : DEFAULT_THEME);
    // Every screen draws "the hero": tell the art whose it is.
    setLooks(this.data.profiles.length ? looksOf(this.profile) : null);
    cleanup = render(s);
    window.scrollTo(0, opts?.keepScroll ? scrollY : 0);
  },
};

function render(s: Screen): void | (() => void) {
  if (!app.data.profiles.length && s.name !== 'welcome') return welcomeScreen(root, app, {});
  switch (s.name) {
    case 'welcome':
      return welcomeScreen(root, app, s);
    case 'profiles':
      return profilesScreen(root, app, s);
    case 'home':
      return homeScreen(root, app, s);
    case 'levels':
      return levelsScreen(root, app, s);
    case 'test':
      return testScreen(root, app, s);
    case 'results':
      return resultsScreen(root, app, s);
    case 'fix':
      return fixScreen(root, app, s);
    case 'practice':
      return practiceScreen(root, app, s);
    case 'gate':
      return gateScreen(root, app, s);
    case 'parent':
      return parentScreen(root, app, s);
    case 'sprint':
      return sprintScreen(root, app, s);
    case 'rush':
      return rushScreen(root, app, s);
    case 'shop':
      return shopScreen(root, app, s);
    case 'worksheet':
      return worksheetScreen(root, app, s);
    case 'stickers':
      return stickersScreen(root, app, s);
    case 'placement':
      return placementScreen(root, app, s);
  }
}

const d = app.data;
app.go(!d.profiles.length ? { name: 'welcome' } : d.profiles.length > 1 ? { name: 'profiles' } : { name: 'home' });

// Ask the browser not to clear saved progress when space runs low.
void navigator.storage?.persist?.();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`./sw.js?v=${__BUILD_ID__}`).catch(() => {});
  });
}
