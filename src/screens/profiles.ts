import type { ScreenFn } from '../app';
import { hunterFig, rocketFig } from '../art';
import { h } from '../dom';
import { currentStreak, dayKey } from '../engine';
import { looksOf } from '../shop';
import { gemsView } from '../widgets';

/** Who's playing: every player is there as their own hero, dressed the way they left it. */
export const profilesScreen: ScreenFn<unknown> = (root, app) => {
  const today = dayKey();
  root.append(
    h(
      'div',
      { class: 'screen narrow' },
      h('div', { class: 'hero' }, h('h1', null, "Who's practicing?")),
      h(
        'div',
        { class: 'player-grid' },
        app.data.profiles.map((p) => {
          const looks = looksOf(p);
          const streak = currentStreak(p.streak, today);
          return h(
            'button',
            {
              class: 'player',
              type: 'button',
              'aria-label': `${p.name}, ${p.coins} gems${streak >= 2 ? `, ${streak} days in a row` : ''}`,
              onclick: () => {
                app.data.activeId = p.id;
                app.save();
                app.go({ name: 'home' });
              },
            },
            // Each player keeps their own look, whichever one is on screen right now.
            h('span', { class: 'player-hero', 'aria-hidden': 'true' }, p.settings.theme === 'hunter' ? hunterFig('cool', looks) : rocketFig({}, looks)),
            h('span', { class: 'player-name' }, h('span', { 'aria-hidden': 'true' }, `${p.avatar} `), p.name),
            h('span', { class: 'player-stats', 'aria-hidden': 'true' }, gemsView(p.coins), streak >= 2 ? h('span', null, `🔥 ${streak}`) : null),
          );
        }),
      ),
      h(
        'button',
        { class: 'link-btn center-block', type: 'button', onclick: () => app.go({ name: 'gate', then: { name: 'parent' } }) },
        '🔒 Grown-ups',
      ),
    ),
  );
};
