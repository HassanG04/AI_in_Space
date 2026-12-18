import { expect, test } from '@playwright/test';

async function holdResponse(page, url, json) {
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  await page.route(url, async route => {
    await ready;
    await route.fulfill({ json });
  });
  return release;
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ json: {} }));
});

for (const [width, colorScheme] of [[320, 'dark'], [1440, 'light']]) {
  test('Light Curve Lab transitions from session to records at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ colorScheme });
    const session = await holdResponse(page, '**/api/web/auth/me', {
      user: { name: 'Test Researcher', role: 'researcher', user_id: 'test' },
    });
    const records = await holdResponse(page, '**/api/science/signals**', {
      results: [{ signal_id: 'Test signal', mission: 'TESS', star_id: '123' }],
    });
    try {
      await page.goto('/exoplanets/light-curves', { waitUntil: 'domcontentloaded' });
      const pending = page.locator('[data-route-pending]');
      await expect(pending).toContainText('Checking session');
      await expect(pending.locator('[aria-hidden="true"] .sk-table')).toBeVisible();
      await expect(pending.locator('a, button, input, [tabindex]')).toHaveCount(0);
      expect((await pending.locator('.sk-table').boundingBox()).width).toBeGreaterThan(width * 0.6);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(page.getByText('Test Researcher')).toHaveCount(0);
      session();
      const signals = page.locator('section[aria-label="Signal metadata"]');
      await expect(signals.locator('.sk-table')).toBeVisible();
      await expect(pending).toHaveCount(0);
      records();
      await expect(signals.getByText('Test signal')).toBeVisible();
      await expect(signals.locator('.sk')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 320) {
        const table = signals.getByRole('region', { name: 'Signal metadata' });
        await table.focus();
        await page.keyboard.press('ArrowRight');
        await expect.poll(() => table.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
      }
    } finally {
      session();
      records();
    }
  });
}

for (const [path, shape, destination] of [['/hub', '.sk-hero', '/login'], ['/register', '.sk-form', '/register']]) {
  test('Signed-out session clears the placeholder on ' + path, async ({ page }) => {
    const release = await holdResponse(page, '**/api/web/auth/me', { user: null });
    try {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const pending = page.locator('[data-route-pending]');
      await expect(pending).toContainText('Checking session');
      await expect(pending.locator(shape)).toBeVisible();
      await expect(page.locator('input[type="password"]')).toHaveCount(0);
    } finally {
      release();
    }
    await expect(page).toHaveURL(destination);
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    await expect(page.locator('[data-route-pending]')).toHaveCount(0);
  });
}
