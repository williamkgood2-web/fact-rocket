import type { ScreenFn } from '../app';
import { creature, type Species } from '../creatures';
import { h, popup } from '../dom';
import { STICKERS, stickerLook, type Sticker } from '../stickers';
import { allFoes, theme, words } from '../theme';
import { tabBar } from '../widgets';

/**
 * Her collection: the sticker book (photocards in the Demon Hunter look), and the book of foes,
 * which fills in as she zaps each kind. Empty spots say how to earn the rest.
 */
export const stickersScreen: ScreenFn<{ tab?: 'cards' | 'foes' }> = (root, app, s) => {
  const p = app.profile;
  const w = words();
  const foes = allFoes();
  const zapped = (x: Species) => p.counts[`z:${x.id}`] ?? 0;
  const have = STICKERS.filter((x) => p.stickers[x.id]).length;
  const found = foes.filter((x) => zapped(x) > 0).length;
  let tab: 'cards' | 'foes' = s.tab === 'foes' ? 'foes' : 'cards';

  const cap = (text: string) => text[0].toUpperCase() + text.slice(1);
  const chips = h('div', { class: 'chips', role: 'tablist' });
  const body = h('div', { class: 'collection' });

  function showSticker(x: Sticker) {
    const got = p.stickers[x.id];
    const look = stickerLook(x);
    popup(
      root,
      [
        h(
          'div',
          { class: `sticker big ${got ? 'earned' : 'empty'}` },
          h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, got ? look.emoji : '?'),
          h('span', { class: 'sticker-name' }, got ? look.name : 'Not yet!'),
        ),
        h('p', { class: 'dialog-text' }, got ? x.how : `${x.how} to get this ${w.sticker}.`),
        got ? h('p', { class: 'muted' }, `You got it on ${new Date(got).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}.`) : null,
      ],
      got ? 'Yay!' : 'OK',
    );
  }

  function showFoe(x: Species) {
    const n = zapped(x);
    popup(
      root,
      [
        h('div', { class: `foe-big ${n ? '' : 'unseen'}`, 'aria-hidden': 'true' }, creature(x)),
        h('p', { class: 'dialog-text' }, n ? x.name : '???'),
        h(
          'p',
          { class: 'muted' },
          n
            ? `You zapped ${x.name} ${n === 1 ? 'once' : `${n} times`}.`
            : x.boss
              ? `A boss! Look for it at the end of a zone on the map, or at the end of a wave in ${w.rushLabel}.`
              : `You haven't met this ${w.foe} yet. Keep going along the map!`,
        ),
      ],
      'OK',
    );
  }

  const cards = () =>
    h(
      'div',
      { class: `sticker-book ${theme() === 'hunter' ? 'photocards' : ''}` },
      STICKERS.map((x) => {
        const got = p.stickers[x.id];
        const look = stickerLook(x);
        return h(
          'button',
          {
            class: `sticker ${got ? 'earned' : 'empty'}`,
            type: 'button',
            'aria-label': got ? `${look.name}, earned` : `Not earned yet. ${x.how}`,
            onclick: () => showSticker(x),
          },
          h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, got ? look.emoji : '?'),
          h('span', { class: 'sticker-name' }, got ? look.name : x.how),
        );
      }),
    );

  const book = () =>
    h(
      'div',
      { class: 'foe-grid' },
      foes.map((x) => {
        const n = zapped(x);
        return h(
          'button',
          {
            class: `foe-card ${n ? 'seen' : 'unseen'} ${x.boss ? 'boss' : ''}`,
            type: 'button',
            'aria-label': n ? `${x.name}, zapped ${n} times` : x.boss ? 'A boss you have not met yet' : `A ${w.foe} you have not met yet`,
            onclick: () => showFoe(x),
          },
          h('span', { class: 'foe-pic', 'aria-hidden': 'true' }, creature(x)),
          h('b', null, n ? x.name : '???'),
          h('span', { class: 'foe-count' }, n ? `×${n}` : x.boss ? 'Boss' : ''),
        );
      }),
    );

  function draw() {
    const tabs: [typeof tab, string][] = [
      ['cards', `${w.stickersIcon} ${cap(w.stickers)} ${have}/${STICKERS.length}`],
      ['foes', `${w.rushIcon} ${cap(w.foes)} ${found}/${foes.length}`],
    ];
    chips.replaceChildren(
      ...tabs.map(([id, label]) =>
        h(
          'button',
          {
            class: `chip ${id === tab ? 'on' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(id === tab),
            onclick: () => {
              tab = id;
              draw();
            },
          },
          label,
        ),
      ),
    );
    body.replaceChildren(
      h(
        'p',
        { class: 'muted center' },
        tab === 'cards' ? `${p.name} has ${have} of ${STICKERS.length} ${w.stickers}. Tap one to see it.` : `${w.bookTitle}: ${found} of ${foes.length} found.`,
      ),
      tab === 'cards' ? cards() : book(),
    );
  }

  root.append(h('div', { class: 'screen tabbed' }, h('header', { class: 'page-top' }, h('h1', null, 'My collection')), chips, body, tabBar(app, 'cards')));
  draw();
};
