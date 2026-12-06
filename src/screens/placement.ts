import type { ScreenFn } from '../app';
import { confetti, confirmBox, h } from '../dom';
import { dayKey, PLACEMENT_MS, placementFacts, placementStep, type AnswerResult } from '../engine';
import type { Fact } from '../skills';
import { sfx } from '../sound';
import { activity } from '../rewards';
import { applyPlacement, grant, trackOf, unlockedIndex } from '../store';
import { answerEntry, autoSpeak, newStickersView, numPad, problemView, rewardsView, speakButton } from '../widgets';
import { awardStickers } from '../stickers';
import { artFor, words } from '../theme';

/**
 * "Find my level" warm-up. Climbs the levels in order, 2 problems each (2 more if she gets
 * one of two), and stops at the first level she hasn't mastered. No timer shown, no red X's.
 */
export const placementScreen: ScreenFn<{ then: 'home' | 'parent' }> = (root, app, s) => {
  const p = app.profile;
  const levels = trackOf(p).levels;
  const done = () => app.go(s.then === 'parent' ? { name: 'parent', profileId: p.id } : { name: 'home' });

  const used = new Set<string>();
  const answers: AnswerResult[] = [];
  let li = 0;
  let ok: boolean[] = [];
  let queue: Fact[] = [];
  let current: Fact | null = null;
  let shownAt = 0;
  let locked = false;
  let pad: ReturnType<typeof numPad> | null = null;
  const timeouts: number[] = [];

  const take = (n: number) => {
    const fs = placementFacts(levels, li, used, n);
    fs.forEach((f) => used.add(f.key));
    queue.push(...fs);
  };

  const w = words();
  const screen = h('div', { class: 'screen narrow' });
  root.append(screen);

  // ---------- intro ----------
  screen.append(
      h(
        'section',
        { class: 'card results' },
        h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('warmup')),
        h('h1', null, 'Warm-up time!'),
        h('p', { class: 'results-line' }, w.warmupLine(p.name)),
        h('p', { class: 'muted' }, "Answer each one as quick as you can. If you don't know one, tap Skip."),
        h('div', { class: 'stack' }, h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: start }, 'Start')),
      ),
      h('button', { class: 'link-btn center-link', type: 'button', onclick: done }, s.then === 'parent' ? '← Back' : 'Not now'),
  );

  // ---------- play ----------
  const levelLabel = h('span', { class: 'pill' });
  const rocket = h('span', { class: 'climb-rocket', 'aria-hidden': 'true' }, w.climbIcon);
  const climb = h(
    'div',
    { class: 'climb', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(levels.length) },
    h('div', { class: 'climb-fill' }),
    rocket,
  );
  const prob = problemView();
  const entry = answerEntry(3, (v) => prob.setAnswer(v));
  const speakBtn = speakButton(() => current);
  const skipBtn = h('button', { class: 'btn btn-small', type: 'button', onclick: () => answer(null) }, 'Skip ➜');

  function start() {
    pad = numPad({
      onDigit: (d) => !locked && entry.digit(d),
      onBack: () => !locked && entry.back(),
      onGo: () => {
        if (locked) return;
        if (entry.value === '') return prob.flash('shake');
        answer(Number(entry.value));
      },
    });
    screen.className = 'screen play';
    screen.replaceChildren(
      h(
        'header',
        { class: 'play-top' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop the warm-up', onclick: askStop }, '✕'),
        h('div', { class: 'play-title' }, 'Warm-up'),
        levelLabel,
      ),
      climb,
      h('main', { class: 'play-body' }, h('div', { class: 'problem-wrap' }, h('div', { class: 'problem-row' }, prob.el, speakBtn), skipBtn), pad.el),
    );
    take(2);
    show();
  }

  function show() {
    current = queue.shift()!;
    prob.setFact(current);
    entry.clear();
    levelLabel.textContent = `Level ${li + 1}`;
    const pct = levels.length > 1 ? (li / (levels.length - 1)) * 100 : 0;
    climb.style.setProperty('--climb', `${pct}%`);
    climb.setAttribute('aria-valuenow', String(li + 1));
    climb.setAttribute('aria-valuetext', `Level ${li + 1} of ${levels.length}`);
    shownAt = performance.now();
    autoSpeak(p.settings.readAloud, current);
  }

  function answer(given: number | null) {
    if (locked || !current) return;
    const ms = performance.now() - shownAt;
    const correct = given === current.answer;
    answers.push({ fact: current, given, correct, ms });
    ok.push(correct && ms <= PLACEMENT_MS);
    // Gentle feedback only: a happy sound when right, nothing scary when not.
    if (correct) {
      sfx.good();
      prob.flash('good');
    } else sfx.tick();
    locked = true;
    timeouts.push(window.setTimeout(() => ((locked = false), advance()), correct ? 450 : 300));
  }

  function advance() {
    const step = placementStep(ok);
    if (step === 'stop') return finish(li, false);
    if (step === 'pass') {
      li++;
      ok = [];
      if (li >= levels.length) return finish(levels.length - 1, true);
      take(2);
    } else if (step === 'more') take(2);
    // A level with too few facts to ask more: judge on what she answered.
    if (!queue.length) {
      const right = ok.filter(Boolean).length;
      if (right * 4 >= ok.length * 3) {
        ok = [true, true];
        return advance();
      }
      return finish(li, false);
    }
    show();
  }

  function askStop() {
    confirmBox(root, `Stop the warm-up? ${p.name} will start at level ${li + 1}: ${levels[li].name}.`, 'Stop here', 'Keep going', () =>
      finish(li, false),
    );
  }

  function finish(index: number, all: boolean) {
    pad?.destroy();
    pad = null;
    current = null;
    const today = dayKey();
    const mastered = applyPlacement(p, index, answers, today);
    const right = answers.filter((r) => r.correct).length;
    // Her first gems: she starts with something to spend.
    const reward = grant(p, activity('placement', { right, total: answers.length, mastered }), today);
    const stickers = awardStickers(p);
    app.save();
    const level = levels[index];
    screen.className = 'screen narrow';
    screen.replaceChildren(
        h(
          'section',
          { class: 'card results' },
          h('div', { class: 'results-icon', 'aria-hidden': 'true' }, artFor('warmup')),
          h('h1', null, all ? 'Wow, you know them all!' : w.placedTitle),
          h('p', { class: 'placed-level' }, `Level ${index + 1}: ${level.name}`),
          h('p', { class: 'muted' }, level.tip),
          right > 0 ? h('p', { class: 'results-line' }, `${right} of ${answers.length} warm-up problems right`) : null,
          unlockedIndex(p) > 0 ? h('p', { class: 'badge unlock' }, `🔓 Levels 1–${unlockedIndex(p) + 1} are open`) : null,
          rewardsView(reward),
          newStickersView(stickers),
          h(
            'div',
            { class: 'stack' },
            h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: done }, s.then === 'parent' ? 'Back to Grown-ups' : "Let's go!"),
          ),
        ),
    );
    sfx.fanfare();
    confetti(root);
  }

  return () => {
    timeouts.forEach((t) => window.clearTimeout(t));
    pad?.destroy();
  };
};
