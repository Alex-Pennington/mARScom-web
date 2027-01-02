import type { Locator } from '@playwright/test';

/** Every drawn line of the element lies in the window and in each ancestor that clips: nothing is cut. */
export async function cut(l: Locator) {
  return l.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = [...range.getClientRects()];
    const bad: string[] = [];
    const right = Math.max(...lines.map((r) => r.right));
    const bottom = Math.max(...lines.map((r) => r.bottom));
    if (right > window.innerWidth || bottom > window.innerHeight) bad.push(`window ${right}x${bottom}`);
    for (let a: Element | null = el; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflow === 'visible' && s.textOverflow !== 'ellipsis') continue;
      const box = a.getBoundingClientRect();
      if (lines.some((r) => r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1)) bad.push(`${a.tagName}.${a.className} right=${box.right} text=${right}`);
    }
    return { bad, right };
  });
}
