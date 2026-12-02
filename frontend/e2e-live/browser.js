import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';

export async function openWorkspace(page, path) {
  await page.goto(path);
  const preview = page.getByRole('button', { name: 'Preview as Researcher' });
  const banner = page.getByRole('complementary', { name: 'Preview mode' });
  await expect(preview.or(banner)).toBeVisible();
  if (await preview.isVisible()) {
    await expect(page).toHaveURL(/\/login$/);
    await preview.click();
  }
  await expect(banner).toContainText('Researcher');
}

export async function downloadBytes(page, button) {
  const pending = page.waitForEvent('download');
  await button.click();
  const download = await pending;
  return readFile(await download.path());
}
