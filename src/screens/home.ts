import type { ScreenFn } from '../app';
import { creature } from '../creatures';
import { confetti, fmtTime, h, popup, pulse, starsView } from '../dom';
import { currentStreak, dayKey, weakFacts } from '../engine';
import { countUp, flyGems } from '../fx';
import { allQuestsDone, chestCoins, type Quest } from '../rewards';
import { DEFAULT_TRACK, getTrack, isAddSheet } from '../skills';
import { sfx } from '../sound';
import { awardStickers } from '../stickers';
import { activeLevel, activePower, battleOpen, ensureDaily, giftWaiting, openBattle, openFacts, openGift, trackOf } from '../store';
import { foesFor, heroFig, questIcon, questText, theme, words } from '../theme';
import { gemsView, newStickersView, tabBar } from '../widgets';

export const homeScreen: ScreenFn<unknown> = (root, app) => {
  const p = app.profile;
  const today = dayKey();
  const firstVisitToday = p.daily?.day !== today;
  const daily = ensureDaily(p, today);
  if (firstVisitToday) app.save();

  const { level, index } = activeLevel(p);
  const total = trackOf(p).levels.length;
  const streak = currentStreak(p.streak, today);
  const st = p.settings;
  const best = p.bestSeconds[level.id];
  const many = app.data.profiles.length > 1;
  const weak = weakFacts(openFacts(p), p.facts, st.slowSeconds * 1000);
  const w = words();
  const power = activePower(p);
  const full = power.need > 0 && power.have >= power.need;
  const passed = (p.stars[level.id] ?? 0) >= 2;
  const cast = foesFor(level, index);
  // The battle is earned: it opens when the shield is charged, and then stays open.
  const open = battleOpen(p, level);
  const noted = !!p.battles[level.id];
  const justOpened = openBattle(p, level);
  if (!noted && p.battles[level.id]) app.save();
  const sprintBest = p.sprintBest[level.id] ?? null;
  const rushBest = p.rushBest[level.id] ?? null;

  // ---------- what her hero says ----------
  const hellos = w.hello(p.name);
  const line = giftWaiting(p, today)
    ? `All done for today, ${p.name}! Open your gift!`
    : weak.length
      ? w.fixLine(p.name)
      : full && open && !passed
        ? w.fullLine(p.name)
        : streak >= 2
          ? `${streak} days in a row, ${p.name}! You're on fire!`
          : hellos[new Date().getDate() % hellos.length];

  // ---------- gems ----------
  const gemPill = h(
    'button',
    { class: 'gem-pill', type: 'button', 'aria-label': `${p.coins} gems. Open the shop`, onclick: () => app.go({ name: 'shop' }) },
    gemsView(p.coins),
  );
  const gemNumber = gemPill.querySelector('b') as HTMLElement;

  // ---------- today's quests and the gift ----------
  const questRow = (q: Quest) =>
    h(
      'li',
      { class: `quest ${q.done ? 'done' : ''}` },
      h('span', { class: 'quest-icon', 'aria-hidden': 'true' }, q.done ? '✅' : questIcon(q)),
      h(
        'div',
        { class: 'quest-body' },
        h('span', { class: 'quest-text' }, questText(q)),
        h('div', { class: 'meter slim' }, h('div', { class: 'meter-fill', style: `width: ${(q.progress / q.goal) * 100}%` })),
      ),
      h('span', { class: 'quest-count' }, `${q.progress}/${q.goal}`),
      gemsView(q.reward, { plus: true }),
    );
  const questList = h('ul', { class: 'quest-list' }, daily.quests.map(questRow));

  // The gift she'll get today: her streak counts today once she has played.
  const giftSize = chestCoins(p.streak.lastDay === today ? streak : streak + 1);
  const giftBox = h('span', { class: 'gift-box', 'aria-hidden': 'true' });
  const giftNote = h('span', { class: 'gift-note' });
  const giftHint = h('p', { class: 'gift-hint' });
  const giftBtn = h('button', { class: 'gift', type: 'button', onclick: onGift }, giftBox, giftNote);
  function drawGift() {
    const ready = giftWaiting(p, today) > 0;
    giftBtn.className = `gift ${daily.opened ? 'opened' : ready ? 'ready' : 'locked'}`;
    giftBtn.setAttribute('aria-label', daily.opened ? "Today's gift: opened" : ready ? "Open today's gift" : "Today's gift: finish all 3 to open it");
    giftBox.textContent = daily.opened ? '✨' : '🎁';
    giftNote.replaceChildren(daily.opened ? 'Opened!' : gemsView(giftSize, { plus: true }));
    giftHint.textContent = daily.opened
      ? streak < 8
        ? 'Come back tomorrow for a bigger gift!'
        : 'Come back tomorrow for another gift!'
      : ready
        ? 'Tap your gift to open it!'
        : allQuestsDone(daily)
          ? ''
          : 'Finish all 3 to open your gift.';
  }
  drawGift();

  function onGift() {
    if (daily.opened) return;
    if (!giftWaiting(p, today)) {
      pulse(questList, 'nudge', 600);
      return;
    }
    const before = p.coins;
    openGift(p, today);
    const stickers = awardStickers(p);
    app.save();
    sfx.chest();
    confetti(root);
    flyGems(giftBtn, gemPill, 10);
    countUp(gemNumber, p.coins, { from: before, delay: 450 });
    pulse(gemPill, 'bump', 900);
    drawGift();
    bubble.textContent = `Thanks for playing today, ${p.name}!`;
    if (stickers.length) popup(root, [newStickersView(stickers)], 'Yay!');
  }

  // The last 7 days, today on the right.
  const played = new Set(p.history.map((r) => dayKey(new Date(r.at))));
  const days = Array.from({ length: 7 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - k));
    return d;
  });
  const week = h(
    'div',
    { class: 'week', role: 'img', 'aria-label': `Played ${days.filter((d) => played.has(dayKey(d))).length} of the last 7 days` },
    days.map((d) => {
      const key = dayKey(d);
      return h('span', { class: `day ${played.has(key) ? 'on' : ''} ${key === today ? 'today' : ''}` }, h('i', null, played.has(key) ? '✓' : ''), 'SMTWTFS'[d.getDay()]);
    }),
  );

  const bubble = h('p', { class: 'bubble' }, line);

  root.append(
    h(
      'div',
      { class: 'screen narrow home tabbed' },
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
          h('span', { class: 'who-name' }, p.name),
          many ? h('span', { class: 'muted small' }, '▾') : null,
        ),
        gemPill,
        h('span', { class: `streak ${streak ? '' : 'cold'}`, title: 'Days in a row', 'aria-label': streak ? `${streak} days in a row` : 'No streak yet' }, `🔥 ${streak}`),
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
      // What her hero says has a row of its own above the card, so a long hello pushes the card down.
      h('div', { class: 'hello' }, bubble),
      h(
        'section',
        { class: `card level-card ${open && !passed ? 'charged' : ''}` },
        h('button', { class: 'buddy', type: 'button', 'aria-label': `My ${w.hero}`, onclick: () => app.go({ name: 'shop' }) }, heroFig('cool')),
        h('div', { class: 'peeker', 'aria-hidden': 'true' }, creature(cast.boss)),
        h('p', { class: 'eyebrow' }, `Level ${index + 1} of ${total} · ${level.group}`),
        h('h1', { class: 'level-name' }, level.name),
        h('p', { class: 'tip' }, level.tip),
        h(
          'div',
          { class: 'level-meta' },
          starsView(p.stars[level.id] ?? 0, 3, 'big'),
          best != null ? h('span', { class: 'muted' }, `Best time ${fmtTime(best)}`) : null,
        ),
        h(
          'div',
          { class: `power ${full ? 'full' : ''}` },
          h('div', { class: 'power-top' }, h('span', null, `${w.powerIcon} ${w.powerLabel}`), h('b', null, `${power.have} / ${power.need}`)),
          h(
            'div',
            { class: 'meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(power.need), 'aria-valuenow': String(power.have), 'aria-label': w.powerLabel },
            h('div', { class: 'meter-fill', style: `width: ${power.need ? (power.have / power.need) * 100 : 0}%` }),
          ),
          h('p', { class: 'power-hint' }, full ? w.powerFull : open ? `${w.testLabel} is open. ${w.powerHint}` : w.powerHint),
        ),
      ),
      h(
        'div',
        { class: 'home-actions' },
        open
          ? h(
              'button',
              { class: 'btn btn-primary btn-big battle-btn', type: 'button', onclick: () => app.go({ name: 'test', levelId: level.id }) },
              h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.testIcon),
              h('span', { class: 'btn-text' }, w.testLabel, h('small', null, passed ? 'Play it again for 3 stars' : `Beat ${cast.boss.name} to level up`)),
            )
          : h(
              'div',
              { class: 'battle-locked', role: 'note' },
              h('div', { class: 'locked-boss', 'aria-hidden': 'true' }, creature(cast.boss), h('span', { class: 'zzz' }, '💤')),
              h(
                'div',
                { class: 'locked-text' },
                h('b', null, `🔒 ${w.testLabel}`),
                h('span', null, w.lockedLine(cast.boss.name)),
                h(
                  'div',
                  { class: 'meter slim', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(power.need), 'aria-valuenow': String(power.have), 'aria-label': w.powerLabel },
                  h('div', { class: 'meter-fill', style: `width: ${power.need ? (power.have / power.need) * 100 : 0}%` }),
                ),
              ),
            ),
        h(
          'div',
          { class: 'play-grid' },
          h(
            'button',
            { class: 'play-card practice', type: 'button', onclick: () => app.go({ name: 'practice', levelId: level.id }) },
            h('span', { class: 'play-art', 'aria-hidden': 'true' }, h('span', { class: 'play-emoji' }, w.practiceIcon)),
            h('b', null, 'Practice'),
            h('small', null, '10 problems, with hints'),
          ),
          h(
            'button',
            { class: 'play-card rush', type: 'button', onclick: () => app.go({ name: 'rush', levelId: level.id }) },
            h('span', { class: 'play-art march', 'aria-hidden': 'true' }, cast.foes.slice(0, 3).map((f) => creature(f))),
            h('b', null, w.rushLabel),
            h('small', null, rushBest != null ? `Beat ${rushBest}!` : w.rushPitch),
          ),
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
          'button',
          { class: 'btn sprint-btn', type: 'button', onclick: () => app.go({ name: 'sprint', levelId: level.id }) },
          h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, w.sprintIcon),
          h('span', { class: 'btn-text' }, 'Beat my score', h('small', null, sprintBest != null ? `Best: ${sprintBest} in 60 seconds` : 'How many in 60 seconds?')),
        ),
      ),
      h(
        'section',
        { class: 'card quests' },
        h('div', { class: 'quests-top' }, h('div', null, h('h2', null, w.questsTitle), giftHint), giftBtn),
        questList,
        week,
      ),
      h(
        'p',
        { class: 'muted center small' },
        `${w.testLabel}: ${st.questionCount} problems in ${fmtTime(st.timeSeconds)}. Pass with ${Math.max(0, st.questionCount - st.maxMisses)} right.`,
      ),
      tabBar(app, 'home'),
    ),
  );

  // Players from before gems, quests and the shop: tell them what is new, once, with their welcome gift.
  if (p.welcome) {
    const gift = p.welcome;
    const news = (icon: string, text: string) => h('li', null, h('span', { 'aria-hidden': 'true' }, icon), text);
    popup(
      root,
      [
        h('div', { class: 'popup-art', 'aria-hidden': 'true' }, heroFig('cheer')),
        h('h2', null, 'Fact Hunter leveled up!'),
        h(
          'ul',
          { class: 'news' },
          news('💎', 'Earn gems for right answers, combos and new facts'),
          news(w.shopIcon, theme() === 'hunter' ? 'Dress up your hunter in the shop' : 'Paint your rocket in the workshop'),
          news('🎯', 'New quests every day, and a daily gift'),
          news(w.rushIcon, `${w.rushLabel}: a brand-new game`),
        ),
        h('p', { class: 'badge good welcome-gift' }, 'For all your hard work so far: ', gemsView(gift, { plus: true })),
      ],
      "Let's go!",
      () => {
        p.welcome = undefined;
        app.save();
      },
    );
  }

  // The school's addition sheets joined the map behind her: say so once, and take her there.
  const tellNews = () => {
    if (p.news !== 'add-sheets') return;
    const sheets = getTrack(DEFAULT_TRACK).levels.filter((l) => isAddSheet(l.id));
    popup(
      root,
      [
        h('div', { class: 'popup-art', 'aria-hidden': 'true' }, heroFig('cheer')),
        h('h2', null, 'New on the map!'),
        h('p', { class: 'dialog-text' }, 'The plus sheets from school are here, like the take-away ones:'),
        h('p', { class: 'badge unlock' }, `${sheets[0].name.replace(' Families', '')} up to ${sheets[sheets.length - 1].name}`),
      ],
      'Show me',
      () => {
        p.news = undefined;
        if (!p.tracks.includes(DEFAULT_TRACK)) p.tracks.push(DEFAULT_TRACK);
        app.save();
        app.go({ name: 'levels', trackId: DEFAULT_TRACK, focus: sheets[0].id });
      },
    );
  };

  // She has just charged the shield: the boss wakes up and the battle opens.
  if (justOpened && !p.welcome) {
    sfx.fanfare();
    confetti(root);
    popup(
      root,
      [
        h('div', { class: 'popup-art boss-wakes', 'aria-hidden': 'true' }, creature(cast.boss)),
        h('h2', null, w.openedTitle(cast.boss.name)),
        h('p', { class: 'dialog-text' }, w.openedLine),
      ],
      "Let's go!",
      tellNews,
    );
  } else if (!p.welcome) tellNews();

  // Left open overnight: when she comes back to it, show the new day (new quests, a new gift to earn).
  const onBack = () => {
    if (document.visibilityState === 'visible' && dayKey() !== today && !root.querySelector('.overlay')) app.go({ name: 'home' });
  };
  document.addEventListener('visibilitychange', onBack);
  window.addEventListener('focus', onBack);
  return () => {
    document.removeEventListener('visibilitychange', onBack);
    window.removeEventListener('focus', onBack);
  };
};
