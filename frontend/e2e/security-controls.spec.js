import { test, expect } from '@playwright/test';

test('paused researcher signup leaves student signup available', async ({ page }) => {
  await page.route('**/api/pilot/capabilities', route => route.fulfill({ json: { researcher_registration: false } }));
  await page.route('**/api/web/auth/me', route => route.fulfill({ json: { user: null } }));
  await page.goto('/register?role=researcher');
  await expect(page.locator('input[value="researcher"]')).toBeDisabled();
  await expect(page.getByText(/New Researcher accounts are paused/)).toBeVisible();
  await expect(page.locator('.auth-submit')).toBeDisabled();
  await page.locator('label.auth-role').first().click();
  await expect(page.locator('.auth-submit')).toBeEnabled();
});

test('authenticator challenge keeps the first step signed out', async ({ page }) => {
  await page.route('**/api/pilot/capabilities', route => route.fulfill({ json: { mfa: true } }));
  await page.route('**/api/web/auth/me', route => route.fulfill({ json: { user: null } }));
  await page.route('**/api/web/auth/prepare', route => route.fulfill({ json: { ready: true } }));
  await page.route('**/api/web/auth/login', route => route.fulfill({ json: { factor_required: true, user: null } }));
  await page.goto('/login');
  await page.locator('[name="email"]').fill('fixture@example.org');
  await page.locator('[name="password"]').fill('test-fixture-only');
  await page.locator('.auth-submit').click();
  await expect(page.locator('[name="code"]')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('recovery fragment is removed while the form retains the token', async ({ page }) => {
  await page.route('**/api/pilot/capabilities', route => route.fulfill({ json: { recovery: true } }));
  await page.route('**/api/web/auth/me', route => route.fulfill({ json: { user: null } }));
  await page.goto('/account/recover#token=fixture');
  await expect(page.getByText('Choose a new password.')).toBeVisible();
  await expect(page).toHaveURL(/\/account\/recover$/);
});
