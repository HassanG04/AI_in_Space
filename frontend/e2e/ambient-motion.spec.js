import { expect } from '@playwright/test';
import { ambientMotionKey, preferenceKey } from '../src/features/accessibility/preferences.js';
import { storageKey } from '../src/features/audio/preferences.js';
import { enterDestination, preview, test } from './helpers/navigation.js';

test.use({ reducedMotion: 'no-preference' });

const canvasFrame = (canvas) => canvas.evaluate((node) => node.toDataURL());

async function changedSkyPixels(page, before, after) {
  return page.evaluate(async (frames) => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    async function read(frame) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + frame;
      await image.decode();
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    }
    const [first, second] = await Promise.all(frames.map(read));
    let count = 0;
    for (let i = 0; i < first.length; i += 4) {
      const change = Math.max(Math.abs(first[i] - second[i]), Math.abs(first[i + 1] - second[i + 1]),
        Math.abs(first[i + 2] - second[i + 2]));
      if (change >= 48) count++;
    }
    return count;
  }, [before.toString('base64'), after.toString('base64')]);
}

for (const [width, height, band] of [[1440, 960, 108], [390, 850, 76]]) {
  test(`Hub idle stars visibly drift in the upper sky at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      let seed = 5137;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
      };
    });
    await preview(page, 'Researcher');
    await page.locator('.hub-horizon').evaluate((image) => image.decode());
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.locator('.hub-welcome').evaluate((welcome) => Promise.all(welcome.getAnimations().map((animation) => animation.finished)));
    const hero = page.locator('.hub-hero');
    const sky = hero.locator('canvas');
    await expect(sky).toHaveAttribute('data-motion', 'running');
    const box = await sky.boundingBox();
    const heroBox = await hero.boundingBox();
    expect(box.y + box.height).toBeLessThan(heroBox.y + heroBox.height * .32);
    const clip = { x: Math.ceil(box.x) + 2, y: Math.ceil(box.y) + 2, width: Math.floor(box.width) - 5, height: band };
    const first = await page.screenshot({ clip });
    // Compare the composited page so a dim or obscured canvas cannot pass by drawing internally.
    await expect.poll(async () => changedSkyPixels(page, first, await page.screenshot({ clip })),
      { timeout: 4500, intervals: [500, 700, 900] }).toBeGreaterThan(55);
    expect(await page.evaluate(() => ({ width: document.documentElement.scrollWidth, y: scrollY })))
      .toEqual({ width, y: 0 });

    await hero.getByRole('button', { name: 'Pause visual motion' }).press('Enter');
    await expect(sky).toHaveAttribute('data-motion', 'paused');
    const frozen = await canvasFrame(sky);
    expect(await changedSkyPixels(page, await page.screenshot({ clip }), await page.screenshot({ clip }))).toBe(0);
    const resume = hero.getByRole('button', { name: 'Resume visual motion' });
    await expect(resume).toBeFocused();
    await resume.press('Enter');
    await expect.poll(() => canvasFrame(sky)).not.toBe(frozen);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(sky).toHaveCount(0);
    await expect(hero.getByRole('link', { name: 'Explore destinations' })).toBeVisible();
  });
}

test('the idle sky moves, pauses without sound, resumes, and persists across routes and refresh', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, preferences: { enabled: true, effects: true } }));
    const start = OscillatorNode.prototype.start;
    window.ambientSoundStarts = 0;
    OscillatorNode.prototype.start = function (...args) {
      window.ambientSoundStarts++;
      return start.apply(this, args);
    };
  }, storageKey);
  await page.goto('/');
  const sky = page.locator('.ambient-sky--landing');
  const pause = page.getByRole('button', { name: 'Pause visual motion' });
  const resume = page.getByRole('button', { name: 'Resume visual motion' });
  await expect(sky).toHaveAttribute('aria-hidden', 'true');
  await expect(sky).toHaveCSS('pointer-events', 'none');
  await expect(sky).toHaveAttribute('data-motion', 'running');
  const start = await canvasFrame(sky);
  await expect.poll(() => canvasFrame(sky)).not.toBe(start);

  await pause.press('Enter');
  await expect(resume).toBeFocused();
  await expect(sky).toHaveAttribute('data-motion', 'paused');
  const frozen = await canvasFrame(sky);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 170)));
  expect(await canvasFrame(sky)).toBe(frozen);
  expect(await page.evaluate(() => window.ambientSoundStarts)).toBe(0);

  await page.reload();
  await expect(resume).toBeVisible();
  await expect(sky).toHaveAttribute('data-motion', 'paused');
  expect(await page.evaluate((key) => localStorage.getItem(key), ambientMotionKey)).toBe('paused');
  const restored = await canvasFrame(sky);
  await resume.press('Enter');
  await expect(sky).toHaveAttribute('data-motion', 'running');
  await expect.poll(() => canvasFrame(sky)).not.toBe(restored);
  await page.goto('/accessibility');
  const setting = page.getByRole('checkbox', { name: 'Ambient visual motion' });
  await expect(setting).toBeChecked();
  await setting.uncheck();
  await page.goto('/login');
  await expect(page.locator('.ambient-sky--saturn')).toHaveAttribute('data-motion', 'paused');
  await expect(resume).toBeVisible();
});

test('the canvas stops while offscreen or the document reports it is hidden', async ({ page }) => {
  await page.goto('/');
  const sky = page.locator('.ambient-sky--landing');
  await expect(sky).toHaveAttribute('data-motion', 'running');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(sky).toHaveAttribute('data-motion', 'offscreen');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(sky).toHaveAttribute('data-motion', 'running');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(sky).toHaveAttribute('data-motion', 'hidden');
  const frozen = await canvasFrame(sky);
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 170)));
  expect(await canvasFrame(sky)).toBe(frozen);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(sky).toHaveAttribute('data-motion', 'running');
});

test('system and NVIP reduced motion and high contrast suppress the sky without overwriting the choice', async ({ page }) => {
  await page.goto('/');
  const sky = page.locator('.ambient-sky');
  await expect(sky).toHaveAttribute('data-motion', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(sky).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Begin your journey' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(sky).toHaveAttribute('data-motion', 'running');
  await page.goto('/accessibility');
  await page.getByRole('combobox', { name: 'Animations' }).selectOption('reduced');
  await expect(page.getByRole('checkbox', { name: 'Ambient visual motion' })).toBeChecked();
  await page.goto('/');
  await expect(sky).toHaveCount(0);
  await page.goto('/accessibility');
  await page.getByRole('combobox', { name: 'Animations' }).selectOption('system');
  await page.getByRole('checkbox', { name: 'High contrast' }).check();
  await page.goto('/login');
  await expect(sky).toHaveCount(0);
  await expect(page.locator('.auth-saturn')).toBeVisible();
  await expect(page.locator('.auth-orbits')).toBeHidden();
  expect(await page.evaluate((key) => localStorage.getItem(key), ambientMotionKey)).toBe('enabled');
});

test('Cassini imagery accompanies both account routes, with role carryover and the workspace still static', async ({ page }) => {
  await page.goto('/login');
  const saturn = page.getByRole('img', { name: /Saturn in shadow/ });
  const credit = page.getByRole('link', { name: 'NASA/JPL-Caltech/SSI' });
  const assertImage = async () => {
    await expect(saturn).toHaveAttribute('src', /cassini-saturn-pia17172\.webp$/);
    await expect.poll(() => saturn.evaluate((image) => image.naturalWidth)).toBe(1440);
    await expect(credit).toHaveAttribute('href', 'https://science.nasa.gov/resource/the-day-the-earth-smiled/');
  };
  await assertImage();
  const back = page.getByRole('link', { name: 'Back to NVIP' });
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeDisabled();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await assertImage();
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await back.click();
  await page.getByRole('link', { name: 'Begin investigating' }).click();
  await expect(page.getByRole('radio', { name: 'Researcher' })).toBeChecked();
  await page.getByRole('radio', { name: 'Researcher' }).press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Explorer' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Explorer' })).toBeChecked();
  await page.getByRole('button', { name: 'Preview as Explorer' }).click();
  await expect(page.locator('.ambient-sky--hub')).toHaveAttribute('data-motion', 'running');
  await enterDestination(page, 'Exoplanet Explorer');
  await expect(page.locator('.ambient-sky')).toHaveCount(0);
});

test('Saturn and account controls reflow at 320px and 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ high_contrast: true, text_scale: 200 })), preferenceKey);
  await page.goto('/register?role=researcher');
  await expect(page.getByRole('heading', { name: 'Create your account.' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Researcher' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Create Researcher account' })).toBeDisabled();
  await expect(page.getByRole('img', { name: /Saturn in shadow/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
