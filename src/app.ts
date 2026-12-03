import type { AnswerResult, TestOutcome } from './engine';
import type { Fact } from './skills';
import type { AppData, Profile } from './store';

export type Screen =
  | { name: 'welcome'; fromParent?: boolean }
  | { name: 'profiles' }
  | { name: 'home' }
  | { name: 'levels'; trackId?: string }
  | { name: 'worksheet'; profileId: string }
  | { name: 'test'; levelId: string }
  | {
      name: 'results';
      levelId: string;
      results: AnswerResult[];
      outcome: TestOutcome;
      seconds: number;
      unlockedNext: string | null;
      newBest: boolean;
      stickers: string[];
    }
  | { name: 'fix'; facts: Fact[]; then: Screen }
  | { name: 'practice'; levelId: string; review?: boolean }
  | { name: 'sprint'; levelId: string }
  | { name: 'stickers' }
  | { name: 'gate'; then: Screen }
  | { name: 'parent'; profileId?: string }
  | { name: 'placement'; then: 'home' | 'parent' };

export interface App {
  data: AppData;
  readonly profile: Profile;
  save(): void;
  go(s: Screen, opts?: { keepScroll?: boolean }): void;
}

/** A screen draws into root and may return a cleanup function (timers, key listeners). */
export type ScreenFn<S> = (root: HTMLElement, app: App, s: S) => void | (() => void);
