import type { ScreenFn } from '../app';
import { h } from '../dom';
import { TRACKS } from '../skills';
import { AVATARS, newProfile } from '../store';
import { artFor, DEFAULT_THEME, setTheme, theme, THEMES, words, type ThemeId } from '../theme';

/** First-run setup (for a grown-up), also used to add another player. */
export const welcomeScreen: ScreenFn<{ fromParent?: boolean }> = (root, app, s) => {
  let avatar = AVATARS[0];
  const error = h('p', { class: 'field-error', role: 'alert' });
  const name = h('input', {
    class: 'input',
    type: 'text',
    placeholder: 'Ava',
    maxlength: '20',
    autocomplete: 'off',
    oninput: () => (error.textContent = ''),
  }) as HTMLInputElement;

  const avatarButtons = AVATARS.map((a) =>
    h(
      'button',
      {
        class: `avatar-pick ${a === avatar ? 'on' : ''}`,
        type: 'button',
        'aria-label': `Pick ${a}`,
        onclick: (e: Event) => {
          avatar = a;
          avatarButtons.forEach((b) => b.classList.remove('on'));
          (e.currentTarget as HTMLElement).classList.add('on');
        },
      },
      a,
    ),
  );

  // Look: tapping one previews it right away on this screen.
  const startTheme = theme();
  let look: ThemeId = s.fromParent ? DEFAULT_THEME : startTheme;
  setTheme(look);
  const hero = h('div', { class: 'hero-icon', 'aria-hidden': 'true' }, artFor('welcome'));
  const lookButtons = THEMES.map((t) =>
    h(
      'button',
      {
        class: `choice ${t.id === look ? 'on' : ''}`,
        type: 'button',
        'aria-pressed': String(t.id === look),
        onclick: () => {
          look = t.id;
          setTheme(look);
          hero.replaceChildren(artFor('welcome'));
          choices[0].querySelector('b')!.textContent = `${words().climbIcon} Find my level`;
          lookButtons.forEach((b, i) => {
            const on = THEMES[i].id === look;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
          });
        },
      },
      h('b', null, `${t.icon} ${t.name}`),
      h('small', null, t.blurb),
    ),
  );

  const levels = TRACKS[0].levels;
  const start = h(
    'select',
    { class: 'input' },
    levels.map((l, i) => h('option', { value: String(i) }, `${i + 1}. ${l.name}`)),
  ) as HTMLSelectElement;

  let findLevel = true;
  const pickField = h(
    'label',
    { class: 'field', hidden: true },
    h('span', null, 'Start at level'),
    start,
    h('small', { class: 'muted' }, 'Earlier levels stay open for review. You can change this later.'),
  );
  const choice = (find: boolean, title: string, sub: string) =>
    h(
      'button',
      {
        class: `choice ${find === findLevel ? 'on' : ''}`,
        type: 'button',
        'aria-pressed': String(find === findLevel),
        onclick: () => {
          findLevel = find;
          choices.forEach((b, i) => {
            const on = (i === 0) === find;
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', String(on));
          });
          pickField.hidden = find;
        },
      },
      h('b', null, title),
      h('small', null, sub),
    );
  const choices = [
    choice(true, `${words().climbIcon} Find my level`, 'A short warm-up, about 3 minutes'),
    choice(false, '🔢 I’ll pick a level', 'Choose where to start yourself'),
  ];

  const create = () => {
    const n = name.value.trim();
    if (!n) {
      error.textContent = 'Type a name first.';
      name.focus();
      return;
    }
    const p = newProfile(n, avatar, findLevel ? 0 : Number(start.value), look);
    app.data.profiles.push(p);
    app.data.activeId = p.id;
    app.save();
    const then = s.fromParent ? 'parent' : 'home';
    if (findLevel) app.go({ name: 'placement', then });
    else app.go(s.fromParent ? { name: 'parent', profileId: p.id } : { name: 'home' });
  };

  root.append(
    h(
      'div',
      { class: 'screen narrow' },
      s.fromParent
        ? h('button', { class: 'link-btn', type: 'button', onclick: () => app.go({ name: 'parent' }) }, '← Back')
        : null,
      h('div', { class: 'hero' }, hero, h('h1', null, s.fromParent ? 'Add a player' : 'Welcome to Fact Rocket')),
      s.fromParent ? null : h('p', { class: 'muted center' }, 'Grown-up setup: who will be practicing?'),
      h(
        'div',
        { class: 'card form' },
        h('label', { class: 'field' }, h('span', null, 'Name'), name),
        error,
        h('div', { class: 'field' }, h('span', null, 'Pick a buddy'), h('div', { class: 'avatar-grid' }, avatarButtons)),
        h('div', { class: 'field' }, h('span', null, 'Look'), h('div', { class: 'choices' }, lookButtons)),
        h('div', { class: 'field' }, h('span', null, 'Starting level'), h('div', { class: 'choices' }, choices)),
        pickField,
        h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: create }, s.fromParent ? 'Add player' : "Let's go"),
      ),
    ),
  );
  if (!s.fromParent) name.focus();
};
