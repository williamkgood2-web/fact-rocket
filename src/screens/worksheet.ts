import type { ScreenFn } from '../app';
import { h } from '../dom';
import { weakFacts, worksheetFacts } from '../engine';
import { factText, getTrack, type Fact } from '../skills';
import { activeLevel, openFacts, openLevels, type Profile } from '../store';

const COUNTS = [20, 30, 40, 50, 60];

/**
 * Printable paper worksheet in the style of the school's timed sheets, made from what she finds
 * tricky (or any level she has open), with an answer key on its own page.
 */
export const worksheetScreen: ScreenFn<{ profileId: string }> = (root, app, s) => {
  const p: Profile = app.data.profiles.find((x) => x.id === s.profileId) ?? app.profile;
  const slowMs = p.settings.slowSeconds * 1000;
  const tricky = weakFacts(openFacts(p), p.facts, slowMs);
  const current = activeLevel(p).level;

  let source = tricky.length ? 'tricky' : current.id;
  let count = COUNTS.includes(p.settings.questionCount) ? p.settings.questionCount : 30;
  let stacked = false;
  let withKey = true;

  const sheetWrap = h('div', { class: 'sheets' });
  const note = h('p', { class: 'note' });
  const noteText = () =>
    (source === 'tricky'
      ? `${tricky.length} tricky fact${tricky.length === 1 ? '' : 's'} each show up twice; the rest come from ${current.name}.`
      : tricky.length
        ? `Problems from ${levelFor(source).name}, leaning toward the ones ${p.name} misses.`
        : `No tricky facts yet, so this uses ${levelFor(source).name}. Play a few rounds and the sheet will focus on what ${p.name} misses.`) +
    ' On iPad, Print also lets you save a PDF.';

  const levelFor = (id: string) => p.tracks.flatMap((t) => openLevels(p, t)).find((l) => l.id === id) ?? current;
  const title = () => (source === 'tricky' ? `Tricky facts + ${current.name}` : levelFor(source).name);

  function build() {
    const facts =
      source === 'tricky'
        ? worksheetFacts(tricky, current.facts, p.facts, count, slowMs)
        : worksheetFacts([], levelFor(source).facts, p.facts, count, slowMs);
    sheetWrap.replaceChildren(sheet(facts, false), ...(withKey ? [sheet(facts, true)] : []));
    note.textContent = noteText();
  }

  function sheet(facts: Fact[], key: boolean): HTMLElement {
    return h(
      'section',
      { class: `sheet ${key ? 'key' : ''}` },
      h(
        'header',
        { class: 'sheet-top' },
        h('div', null, h('b', { class: 'sheet-title' }, key ? 'Answer key' : 'Fact Hunter'), h('span', { class: 'sheet-sub' }, title())),
        key
          ? null
          : h(
              'div',
              { class: 'sheet-fields' },
              h('span', null, 'Name ', h('i')),
              h('span', null, 'Date ', h('i')),
              h('span', null, 'Time ', h('i', { class: 'short' })),
              h('span', null, 'Score ', h('i', { class: 'short' }), ` / ${facts.length}`),
            ),
      ),
      h(
        'ol',
        { class: `sheet-grid ${stacked ? 'stacked' : 'across'}` },
        facts.map((f) => h('li', { class: f.story ? 'story' : null }, problem(f, key))),
      ),
    );
  }

  function problem(f: Fact, key: boolean): HTMLElement {
    const blank = h('span', { class: `blank ${key ? 'filled' : ''}` }, key ? String(f.answer) : '');
    if (f.story) return h('span', { class: 'wprob' }, `${f.story} `, blank);
    if (stacked && !f.form && f.op !== '÷') {
      return h(
        'span',
        { class: 'vprob' },
        h('span', null, String(f.a)),
        h('span', { class: 'vline' }, factText(f).replace(String(f.a), '').trim()),
        h('span', { class: 'vans' }, key ? String(f.answer) : ''),
      );
    }
    if (f.form) return h('span', { class: 'hprob' }, `${f.form.before} `, blank, f.form.after ? ` ${f.form.after}` : '');
    return h('span', { class: 'hprob' }, `${factText(f)} = `, blank);
  }

  // ---------- controls (not printed) ----------
  const sourceSelect = h(
    'select',
    { class: 'input', onchange: (e: Event) => ((source = (e.target as HTMLSelectElement).value), build()) },
    tricky.length ? h('option', { value: 'tricky', selected: source === 'tricky' }, `Tricky facts (${tricky.length}) + current level`) : null,
    p.tracks.map((tid) =>
      h(
        'optgroup',
        { label: getTrack(tid).name },
        openLevels(p, tid).map((l, i) => h('option', { value: l.id, selected: source === l.id }, `${i + 1}. ${l.name}`)),
      ),
    ),
  );
  const countSelect = h(
    'select',
    { class: 'input', onchange: (e: Event) => ((count = Number((e.target as HTMLSelectElement).value)), build()) },
    COUNTS.map((n) => h('option', { value: String(n), selected: n === count }, `${n} problems`)),
  );
  const layoutSelect = h(
    'select',
    { class: 'input', onchange: (e: Event) => ((stacked = (e.target as HTMLSelectElement).value === 'stacked'), build()) },
    h('option', { value: 'across' }, 'Across (8 + 5 = __)'),
    h('option', { value: 'stacked' }, 'Stacked (one number on top)'),
  );
  const keyBox = h('input', {
    type: 'checkbox',
    checked: withKey,
    onchange: (e: Event) => ((withKey = (e.target as HTMLInputElement).checked), build()),
  });

  root.append(
    h(
      'div',
      { class: 'screen worksheet' },
      h(
        'div',
        { class: 'no-print' },
        h(
          'header',
          { class: 'page-top' },
          h('button', { class: 'link-btn', type: 'button', onclick: () => app.go({ name: 'parent', profileId: p.id }) }, '← Grown-ups'),
          h('h1', null, 'Worksheet'),
        ),
        h(
          'section',
          { class: 'card' },
          h(
            'div',
            { class: 'form-grid' },
            h('label', { class: 'field' }, h('span', null, 'Problems from'), sourceSelect),
            h('label', { class: 'field' }, h('span', null, 'How many'), countSelect),
            h('label', { class: 'field' }, h('span', null, 'Layout'), layoutSelect),
          ),
          h('label', { class: 'check' }, keyBox, h('span', null, 'Add an answer key page')),
          h(
            'div',
            { class: 'button-row' },
            h('button', { class: 'btn btn-primary', type: 'button', onclick: () => window.print() }, '🖨️ Print'),
            h('button', { class: 'btn btn-small', type: 'button', onclick: build }, '🔀 New problems'),
          ),
          note,
        ),
      ),
      sheetWrap,
    ),
  );
  build();
};
