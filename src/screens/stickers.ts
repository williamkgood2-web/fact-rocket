import type { ScreenFn } from '../app';
import { h } from '../dom';
import { STICKERS, stickerLook } from '../stickers';
import { theme, words } from '../theme';

/** The sticker book: earned stickers in color, empty spots say how to earn the rest. */
export const stickersScreen: ScreenFn<unknown> = (root, app) => {
  const p = app.profile;
  const have = STICKERS.filter((s) => p.stickers[s.id]).length;
  const w = words();

  root.append(
    h(
      'div',
      { class: 'screen' },
      h(
        'header',
        { class: 'page-top' },
        h('button', { class: 'link-btn', type: 'button', onclick: () => app.go({ name: 'home' }) }, '← Home'),
        h('h1', null, `My ${w.stickers}`),
      ),
      h('p', { class: 'muted center' }, `${p.name} has ${have} of ${STICKERS.length} ${w.stickers}.`),
      h(
        'div',
        { class: `sticker-book ${theme() === 'hunter' ? 'photocards' : ''}` },
        STICKERS.map((x) => {
          const got = p.stickers[x.id];
          const s = { ...x, ...stickerLook(x) };
          return h(
            'div',
            {
              class: `sticker ${got ? 'earned' : 'empty'}`,
              'aria-label': got ? `${s.name}, earned` : `Not earned yet. ${s.how}`,
              role: 'img',
            },
            h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, got ? s.emoji : '?'),
            h('span', { class: 'sticker-name' }, got ? s.name : s.how),
          );
        }),
      ),
    ),
  );
};
