import type { ScreenFn } from '../app';
import { fmtTime, h, starsView } from '../dom';
import { currentStreak, dayKey } from '../engine';
import { activeLevel, trackOf } from '../store';

export const homeScreen: ScreenFn<unknown> = (root, app) => {
  const p = app.profile;
  const { level, index } = activeLevel(p);
  const total = trackOf(p).levels.length;
  const streak = currentStreak(p.streak, dayKey());
  const st = p.settings;
  const best = p.bestSeconds[level.id];
  const many = app.data.profiles.length > 1;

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
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, '⏱️'),
          'Timed test',
        ),
        h(
          'button',
          { class: 'btn btn-accent btn-big', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id }) },
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, '💡'),
          'Practice',
        ),
        h(
          'button',
          { class: 'btn', type: 'button', onclick: () => app.go({ name: 'levels' }) },
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, '🗺️'),
          'All levels',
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
