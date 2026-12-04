import { expect } from '@playwright/test';
import { test } from './helpers/navigation.js';

test('both planets slide across the same star field and reverse on a second toggle', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  const sun = page.locator('.orbit-slide--sun');
  const jupiter = page.locator('.orbit-slide--jupiter');
  await toggle.click();
  await expect(sun).toHaveAttribute('aria-hidden', 'false');
  await expect(page.locator('.hero-sun')).toHaveCSS('animation-duration', '240s');
  await expect.poll(() => sun.evaluate(el => Math.round(el.getBoundingClientRect().left))).toBe(0);
  expect(await jupiter.evaluate(el => el.getBoundingClientRect().right)).toBeLessThan(0);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(jupiter).toHaveAttribute('aria-hidden', 'false');
  await expect.poll(() => jupiter.evaluate(el => Math.round(el.getBoundingClientRect().left))).toBe(0);
});

for (const width of [390, 1440]) {
  test(`account links animate and successful sign-in opens the hub directly at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/earth/gallery?source=bookmark');
    await expect(page).toHaveURL(/\/login$/);
    await page.getByRole('link', { name: 'Create an account' }).click();
    await expect(page.locator('.auth-layout')).toHaveAttribute('data-departing', 'true');
    await expect(page).toHaveURL(/\/register$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel('Email address')).toBeEditable();
    await page.getByLabel('Email address').fill('scene@example.test');
    await page.getByLabel('Password', {exact:true}).fill('example-password');
    await page.getByRole('button', { name:'Sign in', exact:true }).click();
    await expect(page.getByRole('alert')).toHaveText('The account service is unavailable. Try again shortly.');
    await expect(page.locator('.auth-layout')).toHaveAttribute('data-departing', 'false');
    await page.route('**/api/web/auth/login', route => route.fulfill({json:{user:{role:'explorer',name:'Scene test'}}}));
    const layout = await page.locator('.auth-layout').evaluateHandle(element => element);
    await page.getByRole('button', { name:'Sign in', exact:true }).click();
    await expect(page).toHaveURL(/\/hub$/);
    expect(await layout.evaluate(element => element.dataset.departing)).toBe('false');
    await expect(page.locator('.auth-exit-portal')).toHaveCount(0);
  });
}
