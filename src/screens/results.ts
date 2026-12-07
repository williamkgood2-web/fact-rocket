import type { App, Screen, ScreenFn } from '../app';
import { confetti, fmtTime, h } from '../dom';
import { factText, type Fact } from '../skills';
import { worn } from '../shop';
import { sfx } from '../sound';
import { stickerById } from '../stickers';
import { levelById } from '../store';
import { finalStrike, wantsStrike } from '../strike';
import { newStickersView, rewardsView, starsReveal } from '../widgets';
import { artFor, foesFor, words } from '../theme';

type ResultsScreen = Extract<Screen, { name: 'results' }>;

export const resultsScreen: ScreenFn<ResultsScreen> = (root, app: App, s) => {
  const p = app.profile;
  const { level, index } = levelById(p, s.levelId);
  const o = s.outcome;
  const wrong = s.results.filter((r) => !r.correct);
  const next = s.unlockedNext ? levelById(p, s.unlockedNext) : null;
  const timers: number[] = [];

  const w = words();
  const perfect = o.correct === o.total;
  const title = o.passed ? (perfect ? w.perfectTitle : w.passTitle(index + 1)) : w.tryTitle;
  const line = o.passed
    ? `${o.correct} of ${o.total} right in ${fmtTime(s.seconds)}`
    : `${o.correct} of ${o.total} right. You need ${o.needed} to pass.`;

  const uniqueWrong: Fact[] = [];
  for (const r of wrong) if (!uniqueWrong.some((f) => f.key === r.fact.key)) uniqueWrong.push(r.fact);

  function showCard() {
    const stars = starsReveal(o.stars);
    timers.push(...stars.timers);
    root.append(
      h(
        'div',
        { class: 'screen narrow' },
        h(
          'section',
          { class: 'card results' },
          h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor(o.passed ? 'pass' : 'try')),
          h('h1', null, title),
          h('p', { class: 'results-line' }, line),
          o.unanswered ? h('p', { class: 'muted' }, `${o.unanswered} left when time ran out.`) : null,
          s.newBest ? h('p', { class: 'badge good' }, '⚡ New best time!') : null,
          stars.el,
          next ? h('p', { class: 'badge unlock' }, `🔓 Unlocked level ${next.index + 1}: ${next.level.name}`) : null,
          rewardsView(s.reward),
          newStickersView((s.stickers ?? []).map(stickerById).filter((x) => x != null)),
          wrong.length
            ? h(
                'div',
                { class: 'missed' },
                h('h2', null, "Let's fix these"),
                h(
                  'ul',
                  null,
                  wrong.map((r) =>
                    h(
                      'li',
                      null,
                      `${r.fact.form ? r.fact.form.before : `${factText(r.fact)} =`} `,
                      h('s', { class: 'bad-text' }, String(r.given ?? '')),
                      ' ',
                      h('b', { class: 'good-text' }, String(r.fact.answer)),
                      r.fact.form?.after ? ` ${r.fact.form.after}` : '',
                    ),
                  ),
                ),
              )
            : null,
        ),
        h(
          'div',
          { class: 'stack' },
          uniqueWrong.length
            ? h(
                'button',
                {
                  class: 'btn btn-primary btn-big',
                  type: 'button',
                  onclick: () => app.go({ name: 'fix', facts: uniqueWrong, then: { name: 'home' } }),
                },
                w.fixMistakes,
              )
            : null,
          next
            ? h(
                'button',
                {
                  class: `btn ${uniqueWrong.length ? '' : 'btn-primary btn-big'}`,
                  type: 'button',
                  onclick: () => app.go({ name: 'home' }),
                },
                `${w.nextIcon} On to the next level`,
              )
            : h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'test', levelId: s.levelId }) }, '🔁 Try again'),
          h('button', { class: 'btn', type: 'button', onclick: () => app.go({ name: 'home' }) }, '🏠 Home'),
        ),
      ),
    );
    if (o.passed) sfx.fanfare();
    if (o.passed || s.stickers?.length) confetti(root);
  }

  let stopStrike: (() => void) | undefined;
  if (s.reveal && wantsStrike(s.results.length)) {
    stopStrike = finalStrike(root, {
      answers: s.results.map((r) => r.correct),
      outcome: o,
      boss: foesFor(level, index).boss,
      weapon: worn(p, 'weapon'),
      next: next ? { number: next.index + 1, name: next.level.name, boss: foesFor(next.level, next.index).boss } : null,
      onDone: showCard,
    });
  } else showCard();

  return () => {
    stopStrike?.();
    timers.forEach((t) => window.clearTimeout(t));
  };
};
