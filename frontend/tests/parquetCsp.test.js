import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('photometry and dashboard imports work when the site blocks WebAssembly compilation', async (t) => {
  // Import after applying the constraint. The old codec compiled during module initialization.
  const blocked = () => { throw new WebAssembly.CompileError('WebAssembly blocked by CSP'); };
  for (const key of ['Module', 'compile', 'instantiate']) t.mock.method(WebAssembly, key, blocked);
  const { parseParquet } = await import('../src/utils/parquetReader.js');
  const { createWorkerSession } = await import('../src/pages/analytics/builder/workerSession.js');
  const bytes = await readFile(new URL('../../data/lightcurves/legacy_sample/tess/TESS_140706664.parquet', import.meta.url));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const data = await parseParquet(buffer, { minColumns: 2 });
  assert.equal(data.rows.length, 14146);
  assert.deepEqual(data.headers.slice(0, 2), ['time', 'flux']);
  const { profile } = await createWorkerSession()({
    operation: 'import',
    file: { name: 'tess.parquet', size: bytes.byteLength, arrayBuffer: async () => buffer },
  });
  assert.equal(profile.records, data.rows.length);
});
