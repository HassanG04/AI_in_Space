import { expect } from '@playwright/test';
import { test } from './helpers/navigation.js';

test('theme switching changes the globe and opens the matching observation', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await toggle.click();
  await page.getByRole('button', { name: 'The Sun Inspect observation' }).click();
  await expect(page.getByRole('dialog')).toContainText('The Sun at 171');
  await page.keyboard.press('Escape');
  await toggle.press('Enter');
  await page.getByRole('button', { name: 'Jupiter Inspect observation' }).press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Crescent Jupiter');
  await page.getByRole('link', { name: /Explore how NVIP/ }).click();
  await expect(page).toHaveURL(/methodology#scientific-data-catalog$/);
});

for (const width of [390, 1440]) {
  test(`account links animate and successful sign-in opens the hub directly at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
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
