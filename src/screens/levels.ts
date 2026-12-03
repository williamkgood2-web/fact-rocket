import type { ScreenFn } from '../app';
import { h, starsView } from '../dom';
import { getTrack } from '../skills';
import { activeLevel, switchTrack, unlockedIn } from '../store';

/** Every level of a skill set, with tabs to switch between the skill sets a grown-up turned on. */
export const levelsScreen: ScreenFn<{ trackId?: string }> = (root, app, s) => {
  const p = app.profile;
  const t = getTrack(s.trackId && p.tracks.includes(s.trackId) ? s.trackId : p.trackId);
  const maxIndex = unlockedIn(p, t.id);
  const current = p.trackId === t.id ? activeLevel(p).level.id : null;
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
      p.tracks.length > 1
        ? h(
            'div',
            { class: 'chips track-tabs', role: 'tablist' },
            p.tracks.map((id) =>
              h(
                'button',
                {
                  class: `chip ${id === t.id ? 'on' : ''}`,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': String(id === t.id),
                  onclick: () => app.go({ name: 'levels', trackId: id }),
                },
                getTrack(id).short,
              ),
            ),
          )
        : null,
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
                    switchTrack(p, t.id, l.id);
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
