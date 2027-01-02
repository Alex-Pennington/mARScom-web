// Each binding belongs to one group. Its first page owns coverage, the
// others also bind it (for example, Undo on selected message screens).
import groups from './guide-features.json' with { type: 'json' };

// The name on the keycap. A browser's name for an arrow or a page key is not on the keyboard.
const keycap = name => name.replace(/^Arrow(?=.)/, '').replace(/^Page(?=Up$|Down$)/, 'Page ');
const bare = words => words.toLowerCase().replace(/\.$/, '');

function keyLines(ids, { keys, text }, slots) {
  const rows = [];
  function add(entry, action) {
    const { key, show, label, help } = entry;
    if (!key) return;
    // No live service selection on a reference page.
    const detail = help?.replace('{help}', () =>
      text['radio.trim.help.' + (action === 'trim-off' ? 'off' : 'on')].replace('{names}', text['settings-services-title']));
    const words = [label, detail?.replace(/\{(\w+)\}/g, (_, name) => slots[name])];
    // Help that only repeats the label says nothing more.
    if (words[0] && words[1] && bare(words[0]) === bare(words[1])) words.pop();
    rows.push([keycap(show || key), words.filter(Boolean).join(' — ')]);
  }
  for (const { pages, table, actions } of groups) {
    // The box table's keys have no words of their own: no row in a key list.
    if (table !== 'box' && pages.some(page => ids.has(page))) {
      for (const action of actions) add(keys[table][action], action);
    }
  }
  // The frame's tables follow the profile, including changes in F-key targets.
  if (ids.has('FKEYS')) Object.values(keys.fkeys).forEach(add);
  if (ids.has('MAIN')) {
    for (const [id, entry] of Object.entries(keys.screens)) {
      add({ ...entry, label: text[`screen-${id}`], help: text[`screen-${id}.help`] });
    }
  }
  if (!rows.length) return [];
  const width = Math.max(...rows.map(([key]) => key.length));
  return ['', text['rail-head-operate'] + ':', ...rows.map(([key, words]) => '  ' + key.padEnd(width + 2) + words)];
}

// Never splice the old core Keys block into the new one. Only the training
// warning is supplied solely in lines. Generated form/type pages stay intact.
export function guideLines(page, sheet, slots) {
  const lines = Array.isArray(page.lines) ? page.lines.map(l => String(l).replace(/\r$/, '')) : [];
  const body = String(page.text ?? '').split('\n');
  const id = String(page.id ?? '').toUpperCase();
  if (/^(FORM|TYPE)-/.test(id)) return lines.length ? lines : body;
  const ids = new Set([id]);
  if (Array.isArray(page.screens)) for (const screen of page.screens) ids.add(String(screen).toUpperCase());
  const title = String(page.title ?? '');
  const out = lines[0]?.startsWith('TRAINING:') ? [lines[0]] : [];
  out.push(title, '='.repeat(Math.min(title.length, 78)), '', ...body, ...keyLines(ids, sheet, slots));
  if (page.example) out.push('', 'Example:', ...String(page.example).split('\n'));
  if (Array.isArray(page.see) && page.see.length) out.push('', 'See also: ' + page.see.join(', '));
  return out;
}
