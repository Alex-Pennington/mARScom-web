import { describe, expect, it } from 'vitest';
import { buildOfHtml, newBuild } from './build';

const page = (js: string) => `<!doctype html><head><script type="module" crossorigin src="./assets/${js}"></script>
<link rel="stylesheet" crossorigin href="./assets/index-CssHash1.css"></head><body></body>`;

describe('the build of a page (web#69)', () => {
  it('is the names of its built files', () => {
    expect(buildOfHtml(page('index-AbCd_12-.js'))).toBe('index-AbCd_12-.js index-CssHash1.css');
  });
  it('is empty for the dev server\'s page and for a page that is no app', () => {
    expect(buildOfHtml('<script type="module" src="/src/main.tsx"></script>')).toBe('');
    expect(buildOfHtml('not found')).toBe('');
  });
});

describe('what an old page does', () => {
  const of = { mine: 'a', served: 'b', busy: false, loadedFor: null };
  it('nothing for its own build, or when either build is not known', () => {
    expect(newBuild({ ...of, served: 'a' })).toBe('none');
    expect(newBuild({ ...of, served: '' })).toBe('none');
    expect(newBuild({ ...of, mine: '' })).toBe('none');
  });
  it('loads once for a new build', () => {
    expect(newBuild(of)).toBe('load');
    expect(newBuild({ ...of, loadedFor: 'b' })).toBe('say');
    expect(newBuild({ ...of, loadedFor: 'a' })).toBe('load');
  });
  it('only says so when busy, or when the tab cannot keep the mark', () => {
    expect(newBuild({ ...of, busy: true })).toBe('say');
    expect(newBuild({ ...of, loadedFor: undefined })).toBe('say');
  });
});
