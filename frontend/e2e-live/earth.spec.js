import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { downloadBytes, openWorkspace } from './browser.js';

const route = '/api/v1/images/predict-change';
const releases = ['change-sentinel-v2', 'change-imagenet-v2', 'change-yolo-v2'];
const sample = (year) => new URL(`../public/imagery/dynamic-earthnet-${year}.jpg`, import.meta.url);
const mask = new URL('./fixtures/quality-mask.png', import.meta.url);
const pngSize = (uri) => {
  const png = Buffer.from(uri.split(',')[1], 'base64');
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

async function upload(name, mimeType, file) {
  return { name, mimeType, buffer: await readFile(file) };
}

test('satellite discovery, three real ONNX releases, mask and HTTP validation', async ({ request }) => {
  test.setTimeout(180_000);
  const health = await (await request.get('/api/health')).json();
  expect(health.satellite_change).toBe(true);
  expect(health.satellite_models.map(({ id }) => id).sort()).toEqual([...releases].sort());
  expect(health.satellite_default_model).toBe(releases[0]);

  const before = await upload('earlier.jpg', 'image/jpeg', sample(2018));
  const after = await upload('later.jpg', 'image/jpeg', sample(2019));
  const valid_mask = await upload('coverage.png', 'image/png', mask);
  for (const [index, id] of releases.entries()) {
    const response = await request.post(`${route}?previews=1${index ? `&model=${id}` : ''}`, {
      multipart: index === 1 ? { before, after, valid_mask } : { before, after },
      timeout: 55_000,
    });
    expect(response.status(), response.ok() ? id : await response.text()).toBe(200);
    const result = await response.json();
    expect(result.model_id).toBe(id);
    expect(result.runtime_artifact_sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.quality_mask_applied).toBe(index === 1);
    expect(result.input_geometry).toMatchObject({ earlier_resized: false, comparison_dimensions: [1024, 1024] });
    expect(result.grid_size).toBe(256);
    expect(result.valid_pixels).toBe(index === 1 ? 49_152 : 65_536);
    expect(pngSize(result.mask_png)).toEqual([256, 256]);
    expect(pngSize(result.overlay_png)).toEqual([1024, 1024]);
    for (const key of ['before', 'after']) {
      expect(Buffer.from(result.previews[key].split(',')[1], 'base64').subarray(0, 3).toString('hex')).toBe('ffd8ff');
    }
    for (const name of ['vegetation', 'water']) {
      const gain = result.changes[`${name}_gain`];
      const loss = result.changes[`${name}_loss`];
      for (const change of [gain, loss]) {
        expect(change.pixels).toBeGreaterThanOrEqual(0);
        expect(change.pixels).toBeLessThanOrEqual(result.valid_pixels);
        expect(change.percent).toBeCloseTo(100 * change.pixels / result.valid_pixels);
      }
      expect(result.net[name].percentage_points).toBeCloseTo(gain.percent - loss.percent);
    }
    console.log(JSON.stringify({ id, validPixels: result.valid_pixels, net: result.net }));
  }
  for (const [path, options, status] of [
    [`${route}?model=unknown`, { multipart: { before: valid_mask, after: valid_mask } }, 400],
    [route, { multipart: { before } }, 400],
    [route, { data: {} }, 415],
    [route, { multipart: { before, after, valid_mask: before } }, 400],
  ]) {
    const response = await request.post(path, options);
    expect(response.status()).toBe(status);
    expect((await response.json()).error).toEqual(expect.any(String));
  }
});

test('satellite browser upload, alignment, failure recovery and comparison controls', async ({ page }) => {
  test.setTimeout(150_000);
  await openWorkspace(page, '/earth/change-detection');
  const selector = page.getByRole('combobox', { name: 'Change detection model' });
  await expect(selector).toHaveValue(releases[0]);
  await selector.selectOption(releases[2]);
  await page.getByLabel(/choose or drop earlier observation/i).setInputFiles({
    name: 'invalid.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('invalid raster'),
  });
  await expect(page.getByText('Choose a supported JPEG, PNG or WebP file.')).toBeVisible();
  await page.getByLabel(/choose or drop earlier observation/i).setInputFiles(await upload('before.jpg', 'image/jpeg', sample(2018)));
  const webp = await page.evaluate(async () => {
    const image = new Image();
    image.src = '/imagery/dynamic-earthnet-2019.jpg';
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp').split(',')[1];
  });
  await page.getByLabel(/choose or drop later observation/i).setInputFiles({
    name: 'after.webp', mimeType: 'image/webp', buffer: Buffer.from(webp, 'base64'),
  });
  await page.getByText('Optional joint quality mask', { exact: true }).click();
  await page.getByLabel(/choose or drop joint quality mask/i).setInputFiles(await upload('coverage.png', 'image/png', mask));
  const analyze = page.getByRole('button', { name: 'Analyze comparison' });
  await expect(analyze).toBeEnabled();
  await analyze.click();
  await expect(page.getByRole('alert')).toContainText(/confirm.*alignment/i);
  await page.getByRole('checkbox', { name: /I verified/ }).check();
  await expect(page.getByText(/does not perform geographic registration/)).toBeVisible();
  await page.route(`**${route}?*`, (transfer) => transfer.abort(), { times: 1 });
  await analyze.click();
  await expect(page.getByRole('alert')).toContainText(/unavailable or inference failed/);

  const pending = page.waitForResponse((response) => response.url().includes(route), { timeout: 90_000 });
  await analyze.click();
  await expect(page.getByText('The scientific service is processing the pair…')).toBeVisible();
  expect((await pending).status()).toBe(200);
  const result = page.getByRole('region', { name: 'Estimated change' });
  await expect(result.getByRole('heading', { name: 'Estimated change' })).toBeVisible({ timeout: 90_000 });
  await expect(result.getByText(/georeferencing/)).toBeVisible();
  const opacity = result.getByRole('slider', { name: /Overlay opacity/ });
  const initialOpacity = Number(await opacity.inputValue());
  await opacity.press('ArrowLeft');
  await expect(opacity).toHaveValue(String(initialOpacity - 1));
  await result.getByRole('button', { name: 'Service previews' }).click();
  await expect(result.getByRole('button', { name: 'Side by side' })).toHaveAttribute('aria-pressed', 'true');
  await result.getByRole('button', { name: 'Swipe reveal' }).click();
  const swipe = result.getByRole('slider', { name: 'Reveal earlier observation' });
  await swipe.press('End');
  await expect(swipe).toHaveValue('100');
  const exported = JSON.parse(await downloadBytes(page, result.getByRole('button', { name: /JSON/ })));
  expect(exported.model_id).toBe(releases[2]);
  expect(exported.quality_mask_applied).toBe(true);
  expect(exported.input_formats).toMatchObject({ before: { format: 'JPEG' }, after: { format: 'WEBP' } });
});
