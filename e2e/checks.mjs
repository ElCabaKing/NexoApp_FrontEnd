// Layout checks and screenshots shared by the end-to-end flow.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const SHOTS = process.env.SHOTS_DIR ?? 'test-results';
const WIDTHS = [340, 375, 768, 1200];
const SCHEMES = ['light', 'dark'];

/** Elements wider than the screen, and controls too small to tap. */
function inspect() {
  const width = document.documentElement.clientWidth;
  const name = (element) =>
    `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''} "${element.textContent.trim().slice(0, 30)}"`;
  const visible = (element) => element.checkVisibility() && element.getBoundingClientRect().width;
  const wide = [...document.querySelectorAll('body *')]
    .filter((element) => visible(element) && !element.closest('svg *, pre'))
    .filter((element) => {
      const box = element.getBoundingClientRect();
      return box.right > width + 0.5 || box.left < -0.5;
    })
    .map(name);
  // Text that spills out of its box does not move the box itself.
  if (document.documentElement.scrollWidth > width) wide.push('the page scrolls sideways');
  const small = [...document.querySelectorAll('a, button, input, select, textarea, summary')]
    .filter((element) => visible(element) && !element.closest('.break'))
    .filter((element) => {
      // Tapping the label toggles its input, so the label is the target.
      const target = ['checkbox', 'radio'].includes(element.type)
        ? element.closest('label')
        : element;
      const box = target.getBoundingClientRect();
      return box.height < 43.5 || box.width < 43.5;
    })
    .map(name);
  return { wide, small };
}

export const problems = [];
let shots = 0;

export async function review(page, screen) {
  await mkdir(SHOTS, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  for (const scheme of SCHEMES) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 900 ? 760 : 850 });
      const { wide, small } = await page.evaluate(inspect);
      const where = `${screen} ${width}px ${scheme}`;
      if (wide.length) problems.push(`${where}: overflows: ${wide.slice(0, 4).join('; ')}`);
      if (small.length) problems.push(`${where}: small targets: ${small.slice(0, 4).join('; ')}`);
      if (width === 375 || width === 1200) {
        const device = width === 375 ? 'phone' : 'desktop';
        const path = join(SHOTS, `${screen}-${device}-${scheme}.png`);
        await page.screenshot({ path, fullPage: true });
        shots++;
      }
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1200, height: 850 });
}

export const report = () => {
  console.log(`Screenshots: ${shots} in ${SHOTS}`);
  assert.deepEqual(problems, [], 'layout problems');
};
