import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    // The suite runs without credentials or a scientific backend.
    await page.route('**/api/**', (route) => route.fulfill({
      status: 503,
      json: { detail: 'Scientific backend is offline in this browser test.' },
    }));
    await use(page);
  },
});

export async function preview(page, role = 'Explorer') {
  await page.route('**/api/web/auth/me', route => route.fulfill({ json: { user: {
    name: 'Test account', user_id: 'test-account', role: role.toLowerCase(),
  } } }));
  await page.goto('/hub');
  await expect(page).toHaveURL(/\/hub$/);
}

export async function workspaceLink(page, name) {
  if (name === 'Behind the Science') return page.locator('.science-shortcut').click();
  const menu = page.getByRole('button', { name: 'Open workspace menu' });
  const sidebar = page.getByRole('navigation', { name: 'Workspace navigation' });
  await expect(menu.or(sidebar).first()).toBeVisible();
  if (await menu.isVisible()) await menu.click();
  const navigation = ['Account and Settings','Exploration Hub'].includes(name)
    ? page.getByRole('navigation', {name:'Main navigation'}) : sidebar;
  await navigation.getByRole('link', { name, exact: true }).click();
}

export async function openBuilder(page, role) {
  await preview(page, role);
  await page.locator('main').getByRole('link', { name: /Analytics & Insights/ }).click();
  await workspaceLink(page, 'Dashboard Builder');
  await expect(page.getByRole('heading', { name: 'Intelligent Dashboard Builder' })).toBeVisible();
}

export async function enterDestination(page, name) {
  await page.locator('main').getByRole('link', { name, exact: true }).click();
}

export const syntheticCandidate = 'SYNTHETIC-08T';

export async function mockCatalog(page) {
  await page.route((url) => url.pathname === '/api/catalog', (route) => {
    const mission = new URL(route.request().url()).searchParams.get('mission');
    const candidate = {
      id: syntheticCandidate, mission: 'Kepler', disposition: 'CANDIDATE',
      priority: 'high priority', score: 80, evidence_coverage: 0.75,
      period_days: 24.5, transit_depth_ppm: 350, planet_radius_earth: 1.7,
    };
    return route.fulfill({ json: { results: mission === 'TESS' ? [] : [candidate] } });
  });
}
