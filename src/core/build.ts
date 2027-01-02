// After an update a browser can still run the old page (web#69). A page's build is the names of the built files
// its index.html asks for; the station serves the index.html it has now (core/client.ts servedBuild). The dev
// server names no built file: there the build is '', and nothing is done.

const BUILT = /(?:^|\/)assets\/[^/?#]+-[A-Za-z0-9_-]{8,}\.(?:js|css)$/;

export function buildOf(page: ParentNode): string {
  return [...page.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
    .map((e) => e.getAttribute('src') ?? e.getAttribute('href') ?? '')
    .filter((n) => BUILT.test(n))
    .map((n) => n.slice(n.lastIndexOf('/') + 1))
    .sort()
    .join(' ');
}

export const buildOfHtml = (html: string): string => buildOf(new DOMParser().parseFromString(html, 'text/html'));

/** An open page looks for a new build this often: a page-only update restarts nothing that it would notice. */
export const BUILD_LOOK_MS = 3 * 60_000;

/** This page's build, read as the app starts, before a later part of it adds files to the page. */
export const MINE = typeof document === 'undefined' ? '' : buildOf(document);

/**
 * What a page of build `mine` does when the station serves `served`. `busy`: a load now would lose or disturb
 * something. `loadedFor`: the build this tab has already loaded itself for, null for none, undefined when the tab
 * cannot keep that, so that it could load for ever.
 */
export function newBuild(of: { mine: string; served: string; busy: boolean; loadedFor: string | null | undefined }): 'none' | 'say' | 'load' {
  if (!of.mine || !of.served || of.mine === of.served) return 'none';
  return of.busy || of.loadedFor === undefined || of.loadedFor === of.served ? 'say' : 'load';
}

// Session storage lives over a load of the same tab.
const LOADED_FOR = 'gale-loaded-for';

export function loadedFor(): string | null | undefined {
  try {
    return window.sessionStorage.getItem(LOADED_FOR);
  } catch {
    return undefined;
  }
}

/** Keeps the mark, then loads the page again. False, and no load, when the mark cannot be kept. */
export function loadOnce(served: string): boolean {
  try {
    window.sessionStorage.setItem(LOADED_FOR, served);
    if (window.sessionStorage.getItem(LOADED_FOR) !== served) return false;
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
