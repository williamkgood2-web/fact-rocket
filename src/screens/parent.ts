import type { ScreenFn } from '../app';
import { fmtTime, h } from '../dom';
import { currentStreak, dayKey, factStatus, SPEED_STEP_MS, weakFacts, type FactStatus } from '../engine';
import { factSolved, makeFact, TRACKS, getTrack, type Fact } from '../skills';
import { clearProgress, openFacts, parseData, switchTrack, trackOf, unlockedIndex, type AppData, type Profile, type TestRecord } from '../store';
import { setSoundEnabled } from '../sound';
import { setTheme, THEMES, type ThemeId } from '../theme';
import { canSpeak, speak } from '../speech';

const STATUS_LABEL: Record<FactStatus, string> = {
  super: 'Super fast',
  fast: 'Knows it fast',
  slow: 'Slow',
  veryslow: 'Very slow',
  missed: 'Missed recently',
  new: 'Not seen yet',
};

const MODE_LABEL: Record<TestRecord['mode'], string> = {
  test: 'Test',
  practice: 'Practice',
  review: 'Fix-it review',
  sprint: 'Beat my score',
  rush: 'Rush',
  placement: 'Warm-up (placed here)',
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Where the speed colors change, in seconds, for a speed setting: purple, green and yellow end here. */
const speedSteps = (speed: number) => [0, 1, 2].map((i) => speed + (i * SPEED_STEP_MS) / 1000);

const TIME_OPTIONS =[30, 45, 60, 90, 120, 150, 180, 240, 300, 600];

export const parentScreen: ScreenFn<{ profileId?: string }> = (root, app, s) => {
  const data = app.data;
  const p: Profile = data.profiles.find((x) => x.id === s.profileId) ?? app.profile;
  const reload = () => app.go({ name: 'parent', profileId: p.id }, { keepScroll: true });
  const st = p.settings;
  const slowMs = () => st.slowSeconds * 1000;
  const speedNote = () => {
    const [purple, green, yellow] = speedSteps(st.slowSeconds);
    return `Answered right: purple in under ${purple} seconds, green up to ${green}, yellow up to ${yellow}, orange slower than that. Yellow and orange facts show up in Needs work.`;
  };
  const save = () => {
    app.save();
    summary.textContent = passRule();
  };
  const passRule = () =>
    `To pass: ${Math.max(0, st.questionCount - st.maxMisses)} of ${st.questionCount} right within ${fmtTime(st.timeSeconds)}. Problems left when time runs out count as mistakes.`;

  // ---------- players ----------
  const players = h(
    'div',
    { class: 'chips' },
    data.profiles.map((x) =>
      h(
        'button',
        {
          class: `chip ${x.id === p.id ? 'on' : ''}`,
          type: 'button',
          onclick: () => app.go({ name: 'parent', profileId: x.id }, { keepScroll: true }),
        },
        `${x.avatar} ${x.name}`,
      ),
    ),
    h('button', { class: 'chip add', type: 'button', onclick: () => app.go({ name: 'welcome', fromParent: true }) }, '+ Add player'),
  );

  // ---------- test rules ----------
  const numberField = (label: string, value: number, min: number, max: number, set: (v: number) => void) => {
    const input = h('input', {
      class: 'input',
      type: 'number',
      inputmode: 'numeric',
      min: String(min),
      max: String(max),
      value: String(value),
      onchange: () => {
        const v = Math.round(Math.min(max, Math.max(min, Number(input.value) || min)));
        input.value = String(v);
        set(v);
        save();
      },
    }) as HTMLInputElement;
    return h('label', { class: 'field' }, h('span', null, label), input);
  };

  const timeSelect = h(
    'select',
    {
      class: 'input',
      onchange: (e: Event) => {
        st.timeSeconds = Number((e.target as HTMLSelectElement).value);
        save();
      },
    },
    [...new Set([...TIME_OPTIONS, st.timeSeconds])]
      .sort((x, y) => x - y)
      .map((t) => h('option', { value: String(t), selected: t === st.timeSeconds }, fmtTime(t))),
  );

  const slowSelect = h(
    'select',
    {
      class: 'input',
      onchange: (e: Event) => {
        st.slowSeconds = Number((e.target as HTMLSelectElement).value);
        save();
        reload();
      },
    },
    [2, 3, 4, 5, 6].map((n) => h('option', { value: String(n), selected: n === st.slowSeconds }, `${n} seconds`)),
  );

  const soundBox = h('input', {
    type: 'checkbox',
    checked: st.sound,
    onchange: (e: Event) => {
      st.sound = (e.target as HTMLInputElement).checked;
      setSoundEnabled(st.sound);
      save();
    },
  });
  const readBox = h('input', {
    type: 'checkbox',
    checked: st.readAloud,
    onchange: (e: Event) => {
      st.readAloud = (e.target as HTMLInputElement).checked;
      save();
      if (st.readAloud) speak('8 plus 5');
    },
  });

  const themeSelect = h(
    'select',
    {
      class: 'input',
      onchange: (e: Event) => {
        st.theme = (e.target as HTMLSelectElement).value as ThemeId;
        save();
        if (p.id === app.profile.id) setTheme(st.theme);
        reload();
      },
    },
    THEMES.map((t) => h('option', { value: t.id, selected: t.id === st.theme }, `${t.icon} ${t.name}`)),
  );

  const summary = h('p', { class: 'note' }, passRule());

  // ---------- level ----------
  const t = trackOf(p);
  const levelSelect = h(
    'select',
    {
      class: 'input',
      onchange: (e: Event) => {
        const i = Number((e.target as HTMLSelectElement).value);
        p.unlocked[t.id] = i;
        p.selectedLevelId = t.levels[i].id;
        app.save();
        reload();
      },
    },
    t.levels.map((l, i) =>
      h('option', { value: String(i), selected: i === unlockedIndex(p) }, `${i + 1}. ${l.name} (${l.group})`),
    ),
  );

  const trackChecks = TRACKS.map((x) =>
    h(
      'label',
      { class: 'check' },
      h('input', {
        type: 'checkbox',
        checked: p.tracks.includes(x.id),
        onchange: (e: Event) => {
          if ((e.target as HTMLInputElement).checked) {
            if (!p.tracks.includes(x.id)) p.tracks.push(x.id);
          } else {
            const rest = p.tracks.filter((id) => id !== x.id);
            if (!rest.length) return reload(); // keep at least one
            p.tracks = rest;
            if (p.trackId === x.id) switchTrack(p, rest[0]);
          }
          app.save();
          reload();
        },
      }),
      h('span', null, x.name),
    ),
  );
  const trackSelect = h(
    'select',
    {
      class: 'input',
      onchange: (e: Event) => {
        switchTrack(p, (e.target as HTMLSelectElement).value);
        app.save();
        reload();
      },
    },
    p.tracks.map((id) => h('option', { value: id, selected: id === p.trackId }, getTrack(id).name)),
  );

  // ---------- fact map ----------
  const info = h('p', { class: 'note fact-info', 'aria-live': 'polite' }, 'Tap a square to see details.');
  const describe = (f: Fact) => {
    const stat = p.facts[f.key];
    const status = STATUS_LABEL[factStatus(stat, slowMs())];
    if (!stat) return `${factSolved(f)} · ${status}`;
    const avg = stat.avgMs != null ? ` · about ${(stat.avgMs / 1000).toFixed(1)}s` : '';
    return `${factSolved(f)} · ${stat.right} of ${stat.tries} right${avg} · ${status}`;
  };
  const counts: Record<FactStatus, number> = { super: 0, fast: 0, slow: 0, veryslow: 0, missed: 0, new: 0 };
  const cell = (f: Fact | null) => {
    if (!f) return h('span', { class: 'fcell blank' });
    const status = factStatus(p.facts[f.key], slowMs());
    counts[status]++;
    return h('button', {
      class: `fcell s-${status}`,
      type: 'button',
      'aria-label': describe(f),
      title: describe(f),
      onclick: () => (info.textContent = describe(f)),
    });
  };
  const grid = (rows: number[], cols: number[], corner: string, make: (r: number, c: number) => Fact | null) =>
    h(
      'div',
      { class: 'fgrid', style: `grid-template-columns: 2.2em repeat(${cols.length}, minmax(0, 1fr))` },
      h('span', { class: 'fhead corner' }, corner),
      cols.map((c) => h('span', { class: 'fhead' }, String(c))),
      rows.map((r) => [h('span', { class: 'fhead' }, String(r)), cols.map((c) => cell(make(r, c)))]),
    );
  const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const on = (id: string) => p.tracks.includes(id);
  const addGrid = on('within-20') ? grid(range(0, 10), range(0, 10), '+', (a, b) => makeFact(a, '+', b)) : null;
  const subGrid = on('within-20')
    ? grid(range(0, 20), range(0, 10), '−', (whole, part) => (part <= whole && whole - part <= 10 ? makeFact(whole, '-', part) : null))
    : null;
  const timesGrid = on('times') ? grid(range(0, 10), range(0, 10), '×', (a, b) => makeFact(a, '×', b)) : null;
  // Bigger skill sets have too many facts for a grid: list the ones that need work instead.
  const weak = weakFacts(openFacts(p), p.facts, slowMs());
  const needsWork = h(
    'div',
    { class: 'chips' },
    weak.length
      ? weak.slice(0, 30).map((f) => {
          const status = factStatus(p.facts[f.key], slowMs());
          return h(
            'button',
            { class: `chip fact-chip s-${status}`, type: 'button', onclick: () => (info.textContent = describe(f)) },
            factSolved(f),
          );
        })
      : h('p', { class: 'note' }, 'Nothing right now. Missed and slow facts show up here.'),
  );

  // ---------- history ----------
  const recent = [...p.history].reverse().slice(0, 20);
  const levelName = (id: string) => {
    for (const x of TRACKS) {
      const i = x.levels.findIndex((l) => l.id === id);
      if (i >= 0) return `${i + 1}. ${x.levels[i].name}`;
    }
    return id;
  };
  const history = recent.length
    ? h(
        'div',
        { class: 'table-wrap' },
        h(
          'table',
          { class: 'table' },
          h('thead', null, h('tr', null, ['Date', 'Level', 'Type', 'Score', 'Time', ''].map((c) => h('th', null, c)))),
          h(
            'tbody',
            null,
            recent.map((r) =>
              h(
                'tr',
                null,
                h('td', null, new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
                h('td', null, levelName(r.levelId)),
                h('td', null, MODE_LABEL[r.mode]),
                h('td', null, `${r.correct}/${r.total}`),
                h('td', null, r.mode === 'test' || r.mode === 'sprint' || r.mode === 'rush' ? fmtTime(r.seconds) : '—'),
                h('td', null, r.mode === 'test' ? (r.passed ? '✅' : '❌') : (r.mode === 'sprint' || r.mode === 'rush') && r.passed ? '📈' : ''),
              ),
            ),
          ),
        ),
      )
    : h('p', { class: 'note' }, 'No tests or practice yet.');

  // ---------- data ----------
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `fact-rocket-backup-${dayKey()}.json` }) as HTMLAnchorElement;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    hidden: true,
    onchange: async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      let next: AppData;
      try {
        next = parseData(await file.text());
      } catch {
        alert('That file isn’t a Fact Rocket backup.');
        return;
      }
      if (!confirm(`Replace everything on this device with the backup (${next.profiles.length} player${next.profiles.length === 1 ? '' : 's'})?`)) return;
      app.data = next;
      app.save();
      app.go({ name: 'parent' });
    },
  }) as HTMLInputElement;

  const rename = () => {
    const n = prompt('New name', p.name)?.trim();
    if (!n) return;
    p.name = n.slice(0, 20);
    app.save();
    reload();
  };
  const remove = () => {
    if (!confirm(`Delete ${p.name} and all of their progress? This can’t be undone.`)) return;
    data.profiles = data.profiles.filter((x) => x.id !== p.id);
    data.activeId = data.profiles[0]?.id ?? null;
    app.save();
    app.go(data.profiles.length ? { name: 'parent' } : { name: 'welcome' });
  };
  const resetProgress = () => {
    if (!confirm(`Clear ${p.name}'s stars, stickers, gems, shop items, scores, history and fact map? Settings stay. This can’t be undone.`)) return;
    clearProgress(p);
    app.save();
    reload();
  };

  // ---------- gems ----------
  const heroName = st.theme === 'hunter' ? 'the hunter' : 'the rocket';
  const bonus = (n: number) =>
    h(
      'button',
      {
        class: 'btn btn-small',
        type: 'button',
        onclick: () => {
          p.coins += n;
          p.earned += n;
          app.save();
          reload();
        },
      },
      `+${n} gems`,
    );
  const gemsCard = h(
    'section',
    { class: 'card' },
    h('h2', null, 'Gems and rewards'),
    h(
      'p',
      { class: 'note' },
      `${p.name} earns gems for right answers, combos, facts known fast for the first time, daily quests and passed tests, and spends them on looks for ${heroName}. Nothing costs real money, and nothing in the shop changes the math. The timed test still shows no right or wrong until the end, like paper.`,
    ),
    h(
      'div',
      { class: 'stat-row' },
      h('div', { class: 'stat' }, h('span', null, 'Gems now'), h('b', null, String(p.coins))),
      h('div', { class: 'stat' }, h('span', null, 'Earned in all'), h('b', null, String(p.earned))),
      h('div', { class: 'stat' }, h('span', null, 'Shop items'), h('b', null, String(Object.keys(p.owned).length))),
    ),
    h('p', { class: 'note' }, 'To reward something away from the screen (homework done, a good try on a hard day), give a bonus:'),
    h('div', { class: 'button-row' }, bonus(25), bonus(50), bonus(100)),
  );

  const done = () => {
    if (!data.profiles.some((x) => x.id === data.activeId)) data.activeId = p.id;
    app.save();
    app.go(data.profiles.length > 1 ? { name: 'profiles' } : { name: 'home' });
  };

  const tested = p.history.filter((r) => r.mode === 'test');
  const passed = tested.filter((r) => r.passed).length;

  // Build the grids first so the counts are filled in.
  const mapCard = h(
    'section',
    { class: 'card' },
    h('h2', null, 'Fact map'),
    h('p', { class: 'note' }, speedNote()),
    h('h3', null, 'Needs work'),
    needsWork,
    addGrid ? [h('h3', null, 'Addition'), addGrid] : null,
    subGrid
      ? [h('h3', null, 'Subtraction'), h('p', { class: 'note' }, 'Rows are the starting number, columns are the number taken away.'), subGrid]
      : null,
    timesGrid ? [h('h3', null, 'Times tables'), timesGrid] : null,
    info,
  );
  const legend = h(
    'div',
    { class: 'legend' },
    (['super', 'fast', 'slow', 'veryslow', 'missed', 'new'] as FactStatus[]).map((k) =>
      h('span', null, h('span', { class: `swatch s-${k}` }), `${STATUS_LABEL[k]} ${counts[k]}`),
    ),
  );
  mapCard.insertBefore(legend, mapCard.children[2]);

  root.append(
    h(
      'div',
      { class: 'screen parent' },
      h(
        'header',
        { class: 'page-top' },
        h('h1', null, 'Grown-ups'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: done }, 'Done'),
      ),
      players,
      h(
        'div',
        { class: 'stat-row' },
        h('div', { class: 'stat' }, h('span', null, `Level · ${t.short}`), h('b', null, `${unlockedIndex(p) + 1} of ${t.levels.length}`)),
        h('div', { class: 'stat' }, h('span', null, 'Tests passed'), h('b', null, `${passed} of ${tested.length}`)),
        h('div', { class: 'stat' }, h('span', null, 'Streak'), h('b', null, plural(currentStreak(p.streak, dayKey()), 'day'))),
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Timed test rules'),
        h('p', { class: 'note' }, 'Match these to the sheets from school.'),
        h(
          'div',
          { class: 'form-grid' },
          numberField('Problems', st.questionCount, 5, 100, (v) => (st.questionCount = v)),
          h('label', { class: 'field' }, h('span', null, 'Time limit'), timeSelect),
          numberField('Mistakes allowed', st.maxMisses, 0, 50, (v) => (st.maxMisses = v)),
          h('label', { class: 'field' }, h('span', null, 'Purple (super fast) under'), slowSelect),
        ),
        summary,
        h('label', { class: 'field' }, h('span', null, 'Look'), themeSelect),
        h('label', { class: 'check' }, soundBox, h('span', null, 'Sound effects')),
        canSpeak()
          ? h('label', { class: 'check' }, readBox, h('span', null, 'Read problems aloud in practice, review and warm-up (word problems are always read). Kids can also tap 🔊 to hear one again.'))
          : null,
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Skills and level'),
        h('p', { class: 'note' }, `Skill sets ${p.name} can choose from on the Map:`),
        h('div', { class: 'track-checks' }, trackChecks),
        h('label', { class: 'field' }, h('span', null, 'Working on'), trackSelect),
        h('p', { class: 'note' }, `Passing a test unlocks the next level. ${p.name} can replay any unlocked level.`),
        h('label', { class: 'field' }, h('span', null, `Highest unlocked level in ${t.short}`), levelSelect),
        h(
          'div',
          { class: 'button-row' },
          h(
            'button',
            {
              class: 'btn btn-small',
              type: 'button',
              onclick: () => {
                data.activeId = p.id;
                app.save();
                app.go({ name: 'placement', then: 'parent' });
              },
            },
            '🚀 Re-check level',
          ),
        ),
        h('p', { class: 'note' }, `A short warm-up that finds where ${p.name} should be now in ${t.short}. Levels already open stay open.`),
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Printable worksheet'),
        h('p', { class: 'note' }, `A paper sheet like the ones from school, made from the facts ${p.name} finds tricky. Comes with an answer key.`),
        h(
          'div',
          { class: 'button-row' },
          h('button', { class: 'btn btn-small', type: 'button', onclick: () => app.go({ name: 'worksheet', profileId: p.id }) }, '🖨️ Make a worksheet'),
        ),
      ),
      gemsCard,
      mapCard,
      h('section', { class: 'card' }, h('h2', null, 'Recent activity'), history),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Player and data'),
        h('p', { class: 'note' }, 'Progress is saved in this browser only. Use a backup to move it to another device.'),
        h(
          'div',
          { class: 'button-row' },
          h('button', { class: 'btn btn-small', type: 'button', onclick: rename }, 'Rename'),
          h('button', { class: 'btn btn-small', type: 'button', onclick: exportData }, 'Download backup'),
          h('button', { class: 'btn btn-small', type: 'button', onclick: () => fileInput.click() }, 'Restore backup'),
          h('button', { class: 'btn btn-small', type: 'button', onclick: resetProgress }, 'Clear progress'),
          h('button', { class: 'btn btn-small btn-danger', type: 'button', onclick: remove }, `Delete ${p.name}`),
        ),
        fileInput,
      ),
    ),
  );
};
