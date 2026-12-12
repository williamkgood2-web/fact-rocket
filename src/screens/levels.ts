import type { ScreenFn } from '../app';
import { creature } from '../creatures';
import { h, starsView } from '../dom';
import { levelPower } from '../rewards';
import { getTrack, isAddSheet, type Level } from '../skills';
import { activeLevel, battleOpen, switchTrack, unlockedIn } from '../store';
import { foesFor, heroFig, isBossLevel, words } from '../theme';
import { tabBar } from '../widgets';

/** Space between stops on the path, and room for each zone's banner, in px. */
const STEP = 118;
const BANNER = 64;

interface Stop {
  level: Level;
  index: number;
  /** Across the map, in percent. */
  x: number;
  /** Down the map, in px. */
  y: number;
}

/**
 * The journey map: every level of a skill set as a stop on a winding path, zone by zone, with a
 * boss waiting at the end of each zone. Tabs switch between the skill sets a grown-up turned on.
 */
export const levelsScreen: ScreenFn<{ trackId?: string; focus?: string }> = (root, app, s) => {
  const p = app.profile;
  const t = getTrack(s.trackId && p.tracks.includes(s.trackId) ? s.trackId : p.trackId);
  const maxIndex = unlockedIn(p, t.id);
  const current = p.trackId === t.id ? activeLevel(p).level.id : null;
  const speedMs = p.settings.slowSeconds * 1000;
  const played = new Set(p.history.map((r) => r.levelId));

  // Lay the stops out, left and right in turn, with a banner where each zone starts.
  const stops: Stop[] = [];
  const zones: { name: string; y: number }[] = [];
  let y = 0;
  let zone = '';
  t.levels.forEach((level, index) => {
    if (level.group !== zone) {
      zone = level.group;
      zones.push({ name: zone, y });
      y += BANNER;
    }
    stops.push({ level, index, x: 50 + (index % 2 ? 1 : -1) * (19 + ((index * 7) % 5)), y: y + STEP / 2 });
    y += STEP;
  });
  const height = y + 8;

  const curve = (list: Stop[]) =>
    list
      .map((st, i) => {
        if (!i) return `M${st.x} ${st.y}`;
        const from = list[i - 1];
        const mid = (from.y + st.y) / 2;
        return `C${from.x} ${mid} ${st.x} ${mid} ${st.x} ${st.y}`;
      })
      .join(' ');
  const road = h('div', { class: 'map-road', 'aria-hidden': 'true' });
  road.innerHTML = `<svg viewBox="0 0 100 ${height}" preserveAspectRatio="none"><path class="road" d="${curve(stops)}"/><path class="road done" d="${curve(stops.slice(0, maxIndex + 1))}"/></svg>`;

  let here: HTMLElement | null = null;
  let focus: HTMLElement | null = null;
  const stopView = (st: Stop) => {
    const { level, index } = st;
    const locked = index > maxIndex;
    const stars = p.stars[level.id] ?? 0;
    // A school sheet that joined the path behind her, which she has not tried yet.
    const isNew = isAddSheet(level.id) && index < maxIndex && !stars && !p.skipped[level.id] && !played.has(level.id);
    const power = levelPower(level.facts, p.facts, speedMs);
    const boss = isBossLevel(level) ? foesFor(level, index).boss : null;
    const isHere = level.id === current;
    const btn = h(
      'button',
      {
        class: `stop ${locked ? 'locked' : ''} ${isHere ? 'here' : ''} ${boss ? 'boss' : ''} ${stars >= 2 ? 'passed' : ''} ${!locked && index === maxIndex ? 'newest' : ''}`,
        type: 'button',
        disabled: locked,
        style: `left: ${st.x}%; top: ${st.y}px; --pct: ${power.need ? Math.round((power.have / power.need) * 100) : 0}%`,
        'aria-label': `Level ${index + 1}: ${level.name}${locked ? ', locked' : isNew ? ', new' : `, ${stars} of 3 stars`}`,
        onclick: () => {
          switchTrack(p, t.id, level.id);
          app.save();
          app.go({ name: 'home' });
        },
      },
      h('span', { class: 'stop-disc' }, boss ? creature(boss) : locked ? '🔒' : String(index + 1)),
      locked
        ? null
        : isNew
          ? h('span', { class: 'new-tag' }, '✨ New')
          : !stars && p.skipped[level.id]
            ? h('span', { class: 'skipped-tag' }, '⏩ Skipped')
            : starsView(stars),
    );
    if (isHere) here = btn;
    if (level.id === s.focus) focus = btn;
    const side = st.x < 50 ? 'right' : 'left';
    return [
      btn,
      h(
        'div',
        { class: `stop-label ${side} ${locked ? 'locked' : ''}`, style: `top: ${st.y}px; --x: ${st.x}%`, 'aria-hidden': 'true' },
        h('b', null, level.name),
        boss ? h('small', null, locked ? 'Boss level' : `Boss: ${boss.name}`) : null,
        // The level she has to beat next: is its battle open yet?
        !locked && index === maxIndex && stars < 2
          ? h('small', { class: 'gate-note' }, battleOpen(p, level) ? `${words().testIcon} ${words().testLabel} open!` : `🔒 ${words().powerLabel} ${power.have}/${power.need}`)
          : null,
      ),
      isHere ? h('div', { class: `map-hero ${st.x < 50 ? 'out-left' : 'out-right'}`, style: `left: ${st.x}%; top: ${st.y}px`, 'aria-hidden': 'true' }, heroFig('cool')) : null,
    ];
  };

  const passed = t.levels.filter((l) => (p.stars[l.id] ?? 0) >= 2).length;
  const starTotal = t.levels.reduce((n, l) => n + (p.stars[l.id] ?? 0), 0);

  root.append(
    h(
      'div',
      { class: 'screen narrow map tabbed' },
      h('header', { class: 'page-top' }, h('h1', null, 'Map'), h('span', { class: 'pill' }, `⭐ ${starTotal} / ${t.levels.length * 3}`)),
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
      h('p', { class: 'muted center small' }, `${t.name} · ${passed} of ${t.levels.length} levels passed`),
      h(
        'div',
        { class: 'map-path', style: `height: ${height}px` },
        road,
        zones.map((z) => h('h2', { class: 'zone', style: `top: ${z.y}px` }, h('span', null, z.name))),
        stops.map(stopView),
      ),
      tabBar(app, 'map'),
    ),
  );

  // Open the map where she is. (Navigation scrolls to the top right after this screen is drawn.)
  const raf = requestAnimationFrame(() => ((focus ?? here) as HTMLElement | null)?.scrollIntoView({ block: 'center' }));
  return () => cancelAnimationFrame(raf);
};
