import type { ScreenFn } from '../app';
import { h, starsView } from '../dom';
import { activeLevel, trackOf, unlockedIndex } from '../store';

export const levelsScreen: ScreenFn<unknown> = (root, app) => {
  const p = app.profile;
  const t = trackOf(p);
  const maxIndex = unlockedIndex(p);
  const current = activeLevel(p).level.id;
  const groups = [...new Set(t.levels.map((l) => l.group))];

  root.append(
    h(
      'div',
      { class: 'screen' },
      h(
        'header',
        { class: 'page-top' },
        h('button', { class: 'link-btn', type: 'button', onclick: () => app.go({ name: 'home' }) }, '← Home'),
        h('h1', null, 'Levels'),
      ),
      groups.map((g) =>
        h(
          'section',
          { class: 'level-group' },
          h('h2', null, g),
          h(
            'div',
            { class: 'level-grid' },
            t.levels.map((l, i) => {
              if (l.group !== g) return null;
              const locked = i > maxIndex;
              return h(
                'button',
                {
                  class: `level-tile ${locked ? 'locked' : ''} ${l.id === current ? 'current' : ''}`,
                  type: 'button',
                  disabled: locked,
                  onclick: () => {
                    p.selectedLevelId = l.id;
                    app.save();
                    app.go({ name: 'home' });
                  },
                },
                h('span', { class: 'level-num' }, locked ? '🔒' : String(i + 1)),
                h('span', { class: 'level-tile-name' }, l.name),
                locked
                  ? h('span', { class: 'muted small' }, 'Locked')
                  : !p.stars[l.id] && p.skipped[l.id]
                    ? h('span', { class: 'skipped-tag' }, '⏩ Skipped ahead')
                    : starsView(p.stars[l.id] ?? 0),
              );
            }),
          ),
        ),
      ),
    ),
  );
};
