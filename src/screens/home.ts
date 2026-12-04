import type { ScreenFn } from '../app';
import { fmtTime, h, starsView } from '../dom';
import { currentStreak, dayKey, weakFacts } from '../engine';
import { STICKERS } from '../stickers';
import { activeLevel, openFacts, trackOf } from '../store';
import { demon } from '../art';
import { theme, words } from '../theme';

export const homeScreen: ScreenFn<unknown> = (root, app) => {
  const p = app.profile;
  const { level, index } = activeLevel(p);
  const total = trackOf(p).levels.length;
  const streak = currentStreak(p.streak, dayKey());
  const st = p.settings;
  const best = p.bestSeconds[level.id];
  const many = app.data.profiles.length > 1;
  const weak = weakFacts(openFacts(p), p.facts, st.slowSeconds * 1000);
  const sprintBest = p.sprintBest[level.id] ?? null;
  const stickerCount = STICKERS.filter((x) => p.stickers[x.id]).length;
  const w = words();
  // Demon Hunter look: a little demon peeks over the level card.
  const peeker = theme() === 'hunter' ? h('div', { class: 'peeker', 'aria-hidden': 'true' }, h('div', { class: 'demon v0' }, demon())) : null;

  root.append(
    h(
      'div',
      { class: 'screen narrow home' },
      h(
        'header',
        { class: 'home-top' },
        h(
          'button',
          {
            class: 'who',
            type: 'button',
            disabled: !many,
            'aria-label': many ? 'Switch player' : undefined,
            onclick: () => app.go({ name: 'profiles' }),
          },
          h('span', { class: 'who-avatar', 'aria-hidden': 'true' }, p.avatar),
          h('span', null, `Hi, ${p.name}`),
          many ? h('span', { class: 'muted small' }, '▾') : null,
        ),
        h(
          'span',
          { class: `streak ${streak ? '' : 'cold'}`, title: 'Days in a row' },
          streak ? `🔥 ${streak} day${streak === 1 ? '' : 's'}` : '🔥 Start a streak',
        ),
        h(
          'button',
          {
            class: 'icon-btn',
            type: 'button',
            'aria-label': 'Grown-ups',
            onclick: () => app.go({ name: 'gate', then: { name: 'parent' } }),
          },
          '🔒',
        ),
      ),
      h(
        'section',
        { class: 'card level-card' },
        peeker,
        h('p', { class: 'eyebrow' }, `Level ${index + 1} of ${total} · ${level.group}`),
        h('h1', { class: 'level-name' }, level.name),
        h('p', { class: 'tip' }, level.tip),
        h(
          'div',
          { class: 'level-meta' },
          starsView(p.stars[level.id] ?? 0, 3, 'big'),
          best != null ? h('span', { class: 'muted' }, `Best time ${fmtTime(best)}`) : null,
        ),
      ),
      h(
        'div',
        { class: 'home-actions' },
        h(
          'button',
          { class: 'btn btn-primary btn-big', type: 'button', onclick: () => app.go({ name: 'test', levelId: level.id }) },
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.testIcon),
          w.testLabel,
        ),
        h(
          'button',
          { class: 'btn btn-accent btn-big', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id }) },
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.practiceIcon),
          'Practice',
        ),
        weak.length
          ? h(
              'button',
              { class: 'btn btn-fix', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id, review: true }) },
              h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.fixIcon),
              `${w.fixLabel} · ${weak.length} fact${weak.length === 1 ? '' : 's'}`,
            )
          : null,
        h(
          'div',
          { class: 'home-grid' },
          h(
            'button',
            { class: 'btn', type: 'button', onclick: () => app.go({ name: 'sprint', levelId: level.id }) },
            h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.sprintIcon),
            h('span', { class: 'btn-text' }, 'Beat my score', sprintBest != null ? h('small', null, `Best: ${sprintBest}`) : null),
          ),
          h(
            'button',
            { class: 'btn', type: 'button', onclick: () => app.go({ name: 'stickers' }) },
            h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.stickersIcon),
            h('span', { class: 'btn-text' }, `My ${w.stickers}`, h('small', null, `${stickerCount} of ${STICKERS.length}`)),
          ),
          h(
            'button',
            { class: 'btn', type: 'button', onclick: () => app.go({ name: 'levels' }) },
            h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.levelsIcon),
            h('span', { class: 'btn-text' }, 'All levels'),
          ),
        ),
      ),
      h(
        'p',
        { class: 'muted center small' },
        `Test: ${st.questionCount} problems in ${fmtTime(st.timeSeconds)}. Pass with ${Math.max(0, st.questionCount - st.maxMisses)} right.`,
      ),
    ),
  );
};
