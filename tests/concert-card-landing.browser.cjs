const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

test('a shared link reveals the whole cancelled card below the sticky header', async (t) => {
  const browser = await chromium.launch({channel: 'chrome'});
  t.after(() => browser.close());

  for (const viewport of [{width: 1820, height: 980}, {width: 390, height: 844}]) {
    await t.test(`${viewport.width} × ${viewport.height}`, async () => {
      const page = await browser.newPage({viewport});
      try {
        await page.route(/^https:\/\//, route => route.abort());
        const fragment = '#konzert-demo-matinee-im-foyer';
        await page.goto('http://127.0.0.1:8000/konzerte.html' + fragment);
        const card = page.locator('article' + fragment);
        await card.waitFor();
        await page.evaluate(() => document.fonts.ready.then(() => {}));
        const bounds = await card.evaluate(element => {
          const {top, bottom, height} = element.getBoundingClientRect();
          const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
          const banner = document.querySelector('.consent-banner:not([hidden])');
          const visibleBottom = banner ? banner.getBoundingClientRect().top : window.innerHeight;
          return {top, bottom, height, headerBottom, visibleBottom, focused: element === document.activeElement};
        });
        const position = JSON.stringify(bounds);
        assert.equal(bounds.focused, true, position);
        assert.ok(bounds.top > bounds.headerBottom, position);
        assert.ok(bounds.bottom <= viewport.height, position);
        if (bounds.height + 12 <= bounds.visibleBottom - bounds.headerBottom) {
          assert.ok(bounds.bottom <= bounds.visibleBottom + 1, position);
        }
      } finally {
        await page.close();
      }
    });
  }
});
