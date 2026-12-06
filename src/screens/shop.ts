import type { ScreenFn } from '../app';
import { hunterFig, petArt, rocketFig } from '../art';
import { askBox, confetti, h, popup } from '../dom';
import { countUp } from '../fx';
import type { PetId } from '../hero';
import { buy, itemId, itemsIn, looksOf, offer, SLOTS, wear, worn, type Item, type Slot } from '../shop';
import { sfx } from '../sound';
import { awardStickers } from '../stickers';
import { heroFig, theme, words } from '../theme';
import { gemsView, newStickersView, tabBar } from '../widgets';

/** Which part of the hunter a shelf's pictures zoom in on (an SVG viewBox). */
const CROP: Partial<Record<Slot, string>> = {
  hair: '14 -16 112 112',
  style: '-2 -16 144 144',
  hat: '14 -16 112 112',
  skin: '14 -4 112 112',
  eyes: '26 28 88 88',
  outfit: '22 74 96 100',
  weapon: '62 -14 80 80',
};

/** The light stick is held lower than the rest of her gear. */
const CROP_ITEM: Record<string, string> = { 'weapon:stick': '74 36 76 76' };

/**
 * "My hunter" (or "My rocket"): the shop and the wardrobe in one. Tapping something she owns
 * puts it on; tapping something she doesn't own tries it on, with a button to buy it.
 */
export const shopScreen: ScreenFn<{ slot?: Slot }> = (root, app, s) => {
  const p = app.profile;
  const w = words();
  const shelves = SLOTS[theme()];
  let slot: Slot = shelves.some((x) => x.slot === s.slot) ? (s.slot as Slot) : shelves[0].slot;
  /** Something she doesn't own, shown on her hero until she buys it or picks something else. */
  let trying: Item | null = null;
  let cheerTimer: number | undefined;

  const gemPill = gemsView(p.coins, { cls: 'gem-pill' });
  const gemNumber = gemPill.querySelector('b') as HTMLElement;
  const preview = h('div', { class: 'shop-hero', 'aria-hidden': 'true' });
  const action = h('div', { class: 'shop-action', 'aria-live': 'polite' });
  const tabs = h('div', { class: 'chips shop-tabs', role: 'tablist' });
  const grid = h('div', { class: 'shop-grid' });

  /** The picture on a shelf: her own hero with just this one thing swapped in. */
  function picture(item: Item): Node {
    const looks = looksOf(p, item);
    if (item.slot === 'buddy') return h('span', { class: 'tile-emoji' }, item.value);
    if (item.slot === 'pet') return petArt(item.value as PetId) ?? h('span', { class: 'tile-emoji' }, '🚫');
    if (theme() === 'rocket') return rocketFig({}, looks).firstElementChild!;
    const art = hunterFig('cool', { ...looks, pet: 'none' }).firstElementChild!;
    const crop = CROP_ITEM[itemId(item)] ?? CROP[item.slot];
    if (crop) art.setAttribute('viewBox', crop);
    return art;
  }

  function drawHero(pose: 'cool' | 'cheer' = 'cool') {
    preview.replaceChildren(heroFig(pose, { looks: looksOf(p, trying ?? undefined) }));
  }

  function drawAction() {
    const shelf = shelves.find((x) => x.slot === slot)!;
    if (!trying) {
      const on = itemsIn(slot).find((i) => i.value === worn(p, slot));
      action.replaceChildren(h('p', { class: 'shop-wearing' }, `${shelf.label}: `, h('b', null, on?.name ?? '')));
      return;
    }
    const item = trying;
    const o = offer(p, item);
    const name = h('b', { class: 'shop-item-name' }, item.name);
    if (o.kind === 'buy') {
      action.replaceChildren(name, h('button', { class: 'btn btn-primary shop-buy', type: 'button', onclick: () => askBuy(item) }, 'Buy ', gemsView(o.price)));
    } else if (o.kind === 'short') {
      action.replaceChildren(name, h('p', { class: 'shop-short' }, 'You need ', gemsView(o.more), ' more'));
    } else if (o.kind === 'prize') {
      action.replaceChildren(name, h('button', { class: 'btn btn-primary shop-buy', type: 'button', onclick: () => get(item) }, '🎁 Take your prize!'));
    } else if (o.kind === 'locked') {
      action.replaceChildren(name, h('p', { class: 'shop-short' }, `🔒 A prize! ${o.how} to win it.`));
    }
  }

  function drawTabs() {
    tabs.replaceChildren(
      ...shelves.map((x) =>
        h(
          'button',
          {
            class: `chip ${x.slot === slot ? 'on' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(x.slot === slot),
            onclick: () => {
              slot = x.slot;
              trying = null;
              draw();
            },
          },
          h('span', { 'aria-hidden': 'true' }, x.icon),
          ` ${x.label}`,
          itemsIn(x.slot).some((i) => offer(p, i).kind === 'prize') ? h('i', { class: 'tab-dot' }) : null,
        ),
      ),
    );
  }

  function drawGrid() {
    const on = worn(p, slot);
    grid.replaceChildren(
      ...itemsIn(slot).map((item) => {
        const o = offer(p, item);
        const wearing = o.kind === 'owned' && item.value === on;
        const tag =
          o.kind === 'owned'
            ? h('span', { class: 'tile-tag' }, wearing ? '✓ On' : 'Mine')
            : o.kind === 'prize'
              ? h('span', { class: 'tile-tag prize' }, '🎁 Prize!')
              : o.kind === 'locked'
                ? h('span', { class: 'tile-tag' }, '🔒 Prize')
                : gemsView(item.price, { cls: `tile-tag ${o.kind === 'short' ? 'short' : ''}` });
        return h(
          'button',
          {
            class: `tile ${o.kind} ${wearing ? 'on' : ''} ${trying === item ? 'trying' : ''}`,
            type: 'button',
            'aria-pressed': String(wearing),
            'aria-label': `${item.name}${o.kind === 'owned' ? (wearing ? ', on' : ', yours') : o.kind === 'buy' || o.kind === 'short' ? `, ${item.price} gems` : ', a prize'}`,
            onclick: () => pick(item),
          },
          h('span', { class: `tile-art slot-${item.slot}`, 'aria-hidden': 'true' }, picture(item)),
          h('span', { class: 'tile-name' }, item.name),
          tag,
        );
      }),
    );
  }

  function draw(pose: 'cool' | 'cheer' = 'cool') {
    drawHero(pose);
    drawAction();
    drawTabs();
    drawGrid();
  }

  function pick(item: Item) {
    if (offer(p, item).kind === 'owned') {
      wear(p, item);
      app.save();
      trying = null;
      sfx.tick();
    } else {
      trying = item;
    }
    draw();
  }

  function askBuy(item: Item) {
    askBox(
      root,
      [h('div', { class: 'tile-art big', 'aria-hidden': 'true' }, picture(item)), h('p', { class: 'dialog-text' }, `Get ${item.name}?`), h('p', { class: 'ask-price' }, gemsView(item.price))],
      'Buy it!',
      'Not now',
      () => get(item),
    );
  }

  /** Buys it (or takes the prize), puts it on, and celebrates. */
  function get(item: Item) {
    const before = p.coins;
    if (!buy(p, item)) return;
    const stickers = awardStickers(p);
    app.save();
    trying = null;
    sfx.buy();
    confetti(root);
    countUp(gemNumber, p.coins, { from: before });
    draw('cheer');
    window.clearTimeout(cheerTimer);
    cheerTimer = window.setTimeout(() => drawHero(), 1800);
    if (stickers.length) popup(root, [newStickersView(stickers)], 'Yay!');
  }

  root.append(
    h(
      'div',
      { class: 'screen narrow shop tabbed' },
      h('header', { class: 'page-top' }, h('h1', null, `My ${w.hero}`), gemPill),
      h('section', { class: 'card shop-stage' }, preview, action),
      tabs,
      grid,
      tabBar(app, 'shop'),
    ),
  );
  draw();

  return () => window.clearTimeout(cheerTimer);
};
