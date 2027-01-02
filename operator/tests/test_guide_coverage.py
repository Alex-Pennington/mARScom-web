#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""T0 guide-coverage (#196). Check shipped pages, independent of a core checkout.

Only copied pages count. A MAIN fallback or a generated form page does not
supply a dedicated page for a screen. Alex owns the wording.
"""
from hashlib import sha256
import json
from pathlib import Path
import re
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
WEB = HERE.parent / 'apps/gale-web'


def translation_gaps(paths):
    for path in paths:
        ste = path.parent / 'ste' / path.name
        if not ste.is_file():
            yield f'missing ste/{path.name}'
        elif not ste.read_bytes().startswith(b'; EN_SHA256 ' + sha256(path.read_bytes()).hexdigest().encode() + b'\n'):
            yield f'stale ste/{path.name}'


def screen_ids(source, pattern):
    source = re.sub(r'//[^\n]*|/\*.*?\*/', '', source, flags=re.S)
    ids = set(re.findall(pattern + r"""\s*['"]([^'"]+)['"]""", source))
    if not ids:
        raise ValueError(f'no screen IDs matched {pattern}')
    return ids


def inventory(web, groups):
    src = web / 'src'
    screens = screen_ids((src / 'screens/index.tsx').read_text(), r'\bid\s*===')
    screens |= screen_ids((src / 'screens.ts').read_text(), r'\bid\s*:')
    features = set()
    bindings = set()
    for path in sorted((web / 'sheets').glob('*/*.json')):
        sheet = json.loads(path.read_text())
        screens.update(sheet.get('layout', {}).get('rail', []))
        for table, actions in sheet.get('keys', {}).items():
            if table == 'screens':
                screens.update(actions)
            elif table == 'fkeys':
                if actions:
                    features.add('FKEYS')
            elif table != 'placeholder':
                bindings.update((table, action) for action in actions)

    # Assign each binding exactly once, even when shared by several pages.
    for group in groups:
        table, actions = group['table'], group['actions']
        features.update(group['pages'])
        for action in actions:
            if (table, action) not in bindings:
                raise ValueError(f'stale or repeated guide-features.json binding: {table}.{action}')
            bindings.remove((table, action))
    if bindings:
        raise ValueError(f'assign new key actions in guide-features.json: {sorted(bindings)}')
    return {s.upper() for s in screens}, features


def page_index(paths):
    # Like the core's guide, resolve SCREENS aliases (including GW-* pages)
    # and PAGE ids. Ignore examples and prose that look like directives.
    pages, lookup = set(), {}
    for path in paths:
        source = path.read_text()
        header = re.sub(r'(?ms)^BEGIN_(?:TEXT|EXAMPLE)\s*$.*?^END\s*$', '', source)
        page = re.findall(r'(?m)^PAGE[ \t]+([A-Z0-9_-]+)\s*$', header)
        if len(page) != 1 or page[0] in pages or not re.search(r'(?m)^TITLE[ \t]+\S', header):
            raise ValueError(f'invalid or duplicate guide page: {path.name}')
        pages.add(page[0])
        for names in re.findall(r'(?m)^SCREENS[ \t]+(.+)$', header):
            for name in names.upper().split():
                lookup[name] = page[0]
    for name in pages:
        lookup.setdefault(name, name)
    return pages, lookup


def generated_pages():
    # The core's built-in forms (the page's own table of them) and the message types the page names.
    forms = (WEB / 'src/screens/forms/gates.ts').read_text().split('const BUILT_IN_ACTION:', 1)[1].split('};', 1)[0]
    ids = {'FORM-' + name for name in re.findall(r'\b([A-Z][A-Z0-9_]*)\s*:', forms)}
    compose = (WEB / 'src/screens/Compose.tsx').read_text()
    types = re.findall(r"export const (?:TEMPLATE|FREE_TEXT) = '([A-Z0-9_]+)'", compose)
    if len(types) != 2:
        raise ValueError('Compose.tsx names no message type: TEMPLATE and FREE_TEXT')
    ids.update('TYPE-' + name for name in types)
    return ids


def page_keys(groups):
    tables = {}
    for path in (WEB / 'sheets/new').glob('*.json'):
        tables.update(json.loads(path.read_text())['keys'])
    result = {}
    for group in [*groups, dict(pages=['FKEYS'], table='fkeys', actions=tables['fkeys']),
                  dict(pages=['MAIN'], table='screens', actions=tables['screens'])]:
        for action in group['actions']:
            entry = tables[group['table']][action]
            for page in group['pages']:
                result.setdefault(page, set()).update(entry[k] for k in ('key', 'show') if k in entry)
    return result


PROSE_KEY = re.compile(
    r'\b(?:F\d+|(?:Ctrl|Alt|Shift|Meta)(?:\+[\w]+)+|Enter|Esc(?:ape)?|Tab|Backspace|'
    r'Home|End|Delete|PageUp|PageDown|(?:Arrow)?(?:Up|Down|Left|Right))\b'
    r'|(?i:\bpress\s+)([a-zA-Z0-9]\b|[/?+\-])'
)


def check_page(source, shipped, targets, keys):
    errors, names, prose = [], set(), set()
    block = None
    page = None
    for number, line in enumerate(source.splitlines(), 1):
        words = line.split()
        if block:
            if words == ['END']:
                block = None
            elif block == 'BEGIN_TEXT':
                prose.update(m[1] or m[0] for m in PROSE_KEY.finditer(line))
        elif words:
            tag, *args = words
            if tag in ('BEGIN_TEXT', 'BEGIN_EXAMPLE'):
                block = tag
            elif tag in ('KEY', 'HELP'):
                errors.append(f'remove {tag} at line {number}')
            elif tag == 'PAGE':
                page = args[0].upper()
                names.add(page)
            elif tag in ('SCREENS', 'SEE'):
                for name in map(str.upper, args):
                    if tag == 'SCREENS':
                        names.add(name)
                        if name in shipped or (name == page and name.startswith('GW-') and name[3:] in shipped):
                            continue
                    elif name in targets:
                        continue
                    errors.append(f'unknown {tag} id {name}')
    bound = set().union(*(keys.get(name, set()) for name in names))
    bound.update(key.removeprefix('Arrow') for key in list(bound))
    if '1-9' in bound:
        bound.update('123456789')
    return errors, prose - bound


def problems(shipped, lookup, pending):
    missing = shipped - lookup.keys()
    for name in sorted(missing - pending.keys()):
        yield f'{name} needs a guide page or a tracked entry in guide_pending.json'
    for name, target in pending.items():
        if name not in missing:
            yield f'{name}: remove stale pending entry'
        if not re.fullmatch(r'(?:[\w.-]+/)?[\w.-]*#[1-9]\d*|ROADMAP stage [1-9]', target):
            yield f'{name}: pending needs an issue or ROADMAP stage'


class GuideCoverage(unittest.TestCase):
    def test_shipped(self):
        groups = json.loads((WEB / 'src/guide-features.json').read_text())
        screens, features = inventory(WEB, groups)
        root = WEB / 'src/core/core-guide'
        paths = sorted(root.glob('*.page'))
        pages, lookup = page_index(paths)
        pending = json.loads((HERE / 'guide_pending.json').read_text())
        for label, ids in [('Screens', screens), ('Features', features), ('Pages', pages)]:
            print(f'{label} ({len(ids)}):', ' '.join(sorted(ids)))
        for name in sorted(screens | features):
            print(name, '->', lookup.get(name) or f'pending {pending.get(name, "UNTRACKED")}')
        errors = list(problems(screens | features, lookup, pending))
        keys = page_keys(groups)
        targets = pages | generated_pages()
        for gap in translation_gaps(paths):
            print('Report only:', gap)
        for path in [*paths, *sorted((root / 'ste').glob('*.page'))]:
            issues, prose = check_page(path.read_text(), screens | features, targets, keys)
            name = path.relative_to(root)
            errors.extend(f'{name}: {issue}' for issue in issues)
            if prose:
                print(f'Report only: {name}: check prose keys {sorted(prose)}')
        self.assertFalse(errors, '\n'.join(errors))

    def test_missing_and_stale_translations(self):
        with tempfile.TemporaryDirectory() as tmp:
            page = Path(tmp) / 'MAIN.page'
            page.write_text('PAGE MAIN\nTITLE Main\n')
            ste = page.parent / 'ste' / page.name
            self.assertEqual(list(translation_gaps([page])), ['missing ste/MAIN.page'])
            ste.parent.mkdir()
            ste.write_text(f'; EN_SHA256 {sha256(page.read_bytes()).hexdigest()}\n' + page.read_text())
            self.assertEqual(list(translation_gaps([page])), [])
            page.write_text('PAGE MAIN\nTITLE Updated\n')
            self.assertEqual(list(translation_gaps([page])), ['stale ste/MAIN.page'])

    def test_directives_and_prose(self):
        source = '''PAGE GW-A
SCREENS GW-A A B UNKNOWN
SEE OTHER FORM-SAMPLE FORM-UNKNOWN
KEY x Old action
 HELP Old hint
BEGIN_TEXT
Press x, then Ctrl+Enter or F12. Press z.
KEY is prose
END
BEGIN_EXAMPLE
SEE MISSING
HELP sample
Press w
END'''
        errors, prose = check_page(source, {'A', 'B'}, {'OTHER', 'FORM-SAMPLE'},
                                   {'A': {'x'}, 'B': {'Ctrl+Enter'}})
        self.assertEqual(errors, ['unknown SCREENS id UNKNOWN', 'unknown SEE id FORM-UNKNOWN',
                                  'remove KEY at line 4', 'remove HELP at line 5'])
        self.assertEqual(prose, {'F12', 'z'})

    def test_pending_is_exact_and_tracked(self):
        self.assertEqual(list(problems({'A'}, {}, {'A': '#123'})), [])
        self.assertTrue(list(problems({'A'}, {}, {})))
        self.assertTrue(list(problems({'A'}, {}, {'A': 'later'})))
        self.assertTrue(list(problems({'A'}, {'A': 'GW-A'}, {'A': '#123'})))
        self.assertTrue(list(problems(set(), {}, {'A': '#123'})))

    def test_independent_sources_and_unassigned_action(self):
        with tempfile.TemporaryDirectory() as tmp:
            web = Path(tmp)
            (web / 'src/screens').mkdir(parents=True)
            (web / 'src/screens/index.tsx').write_text("if (id === 'ONLY-REGISTRY') return <X />")
            (web / 'src/screens.ts').write_text("{ id: 'ONLY-DEF' } // id: 'OLD'")
            for profile in ('classic', 'new'):
                path = web / 'sheets' / profile / 'frame.json'
                path.parent.mkdir(parents=True)
                path.write_text(json.dumps({'keys': {'screens': {profile: {}}, 'guide': {'ask': {}}},
                                            'layout': {'rail': ['ONLY-RAIL']}}))
            screens, features = inventory(web, [dict(pages=['GUIDE-ASK'], table='guide', actions=['ask'])])
            self.assertEqual(screens, {'ONLY-REGISTRY', 'ONLY-DEF', 'CLASSIC', 'NEW', 'ONLY-RAIL'})
            self.assertEqual(features, {'GUIDE-ASK'})
            with self.assertRaisesRegex(ValueError, 'assign new key actions'):
                inventory(web, [])

    def test_fkey_target_can_move(self):
        with tempfile.TemporaryDirectory() as tmp:
            web = Path(tmp)
            (web / 'src/screens').mkdir(parents=True)
            (web / 'src/screens/index.tsx').write_text("if (id === 'RESENDS') return <X />")
            (web / 'src/screens.ts').write_text("{ id: 'RESENDS' }")
            frame = web / 'sheets/new/frame.json'
            frame.parent.mkdir(parents=True)
            keys = {'screens': {'RESENDS': {'key': 'e'}}}
            for target in ('resends', 'emcon'):
                keys['fkeys'] = {target: {'key': 'F11'}}
                frame.write_text(json.dumps({'keys': keys}))
                self.assertEqual(inventory(web, []), ({'RESENDS'}, {'FKEYS'}))
            keys['fkeys'] = {}
            frame.write_text(json.dumps({'keys': keys}))
            self.assertEqual(inventory(web, []), ({'RESENDS'}, set()))

    def test_alias_and_topic(self):
        root = WEB / 'src/core/core-guide'
        _, lookup = page_index([root / 'GW-BOOK.page', root / 'GUIDE-ASK.page'])
        self.assertEqual(lookup['BOOK'], 'GW-BOOK')
        self.assertEqual(lookup['GUIDE-ASK'], 'GUIDE-ASK')
        self.assertNotIn('GUIDE', lookup)


if __name__ == '__main__':
    unittest.main()
