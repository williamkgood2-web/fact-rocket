import type { ScreenFn } from '../app';
import { h } from '../dom';

export const profilesScreen: ScreenFn<unknown> = (root, app) => {
  root.append(
    h(
      'div',
      { class: 'screen narrow' },
      h('div', { class: 'hero' }, h('h1', null, "Who's practicing?")),
      h(
        'div',
        { class: 'player-grid' },
        app.data.profiles.map((p) =>
          h(
            'button',
            {
              class: 'player',
              type: 'button',
              onclick: () => {
                app.data.activeId = p.id;
                app.save();
                app.go({ name: 'home' });
              },
            },
            h('span', { class: 'player-avatar', 'aria-hidden': 'true' }, p.avatar),
            h('span', { class: 'player-name' }, p.name),
          ),
        ),
      ),
      h(
        'button',
        { class: 'link-btn center-block', type: 'button', onclick: () => app.go({ name: 'gate', then: { name: 'parent' } }) },
        '🔒 Grown-ups',
      ),
    ),
  );
};
