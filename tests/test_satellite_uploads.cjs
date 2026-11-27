const assert = require('node:assert/strict');
const { File } = require('node:buffer');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const pageScript = readFileSync(path.resolve(__dirname, '../AI/static/satellite.js'), 'utf8');

class Element {
  constructor() {
    this.events = new Map();
    this.classList = new Set();
    this.classList.remove = this.classList.delete;
    this.attributes = new Set();
    this.files = [];
    this.value = '';
    this.complete = true;
    this.naturalWidth = 64;
    this.naturalHeight = 32;
  }

  addEventListener(name, handler) { this.events.set(name, handler); }
  dispatch(name, event) { return this.events.get(name)(event); }
  toggleAttribute(name, enabled) { enabled ? this.attributes.add(name) : this.attributes.delete(name); }
  removeAttribute(name) { this.attributes.delete(name); }
  decode() { return Promise.resolve(); }
}

function loadPage() {
  const elements = new Map();
  const document = new Element();
  document.querySelector = selector => {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  };
  const get = document.querySelector;
  const form = get('#satellite-form');
  form.elements = Object.fromEntries(['before', 'after', 'before_date', 'after_date', 'valid_mask']
    .map(name => [name, new Element()]));
  const requests = [];
  const fetch = async (url, request) => {
    requests.push([url, Array.from(request.body.entries())]);
    return { ok: false, status: 400, json: async () => ({ error: 'End of form wiring check' }) };
  };
  vm.runInNewContext(pageScript, { document, fetch, URL, FormData });
  return { form, get, requests };
}

function fileDrag(...files) {
  return {
    dataTransfer: { types: ['Files'], files, dropEffect: '' },
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; },
  };
}

test('drop and browse populate the earlier and later multipart fields', async () => {
  const { form, get, requests } = loadPage();
  const earlier = new File(['earlier'], 'earlier.png', { type: 'image/png' });
  const later = new File(['later'], 'later.jpg', { type: 'image/jpeg' });
  const beforeZone = get('[data-drop-role="before"]');
  const drop = fileDrag(earlier);
  beforeZone.dispatch('dragenter', drop);
  beforeZone.dispatch('dragover', drop);
  assert(beforeZone.classList.has('is-dragging'));
  assert.equal(drop.dataTransfer.dropEffect, 'copy');
  beforeZone.dispatch('drop', drop);
  assert(drop.defaultPrevented);
  assert(!beforeZone.classList.has('is-dragging'));
  assert.equal(get('#before-file-name').textContent, 'Selected: earlier.png');
  form.elements.after.files = [later];
  form.elements.after.dispatch('change');
  form.elements.before_date.value = '2016-06-13';
  form.elements.after_date.value = '2025-12-18';
  await form.dispatch('submit', fileDrag());
  assert.equal(requests[0][0], '/api/v1/images/predict-change');
  assert.deepEqual(requests[0][1].map(([key, file]) => [key, file.name]),
    [['before', 'earlier.png'], ['after', 'later.jpg']]);
});

test('mismatched dimensions are reported before any upload', async () => {
  const { form, get, requests } = loadPage();
  const file = new File(['pixels'], 'scene.png', { type: 'image/png' });
  get('[data-drop-role="before"]').dispatch('drop', fileDrag(file));
  get('[data-drop-role="after"]').dispatch('drop', fileDrag(file));
  get('#after-preview').naturalHeight = 33;
  await form.dispatch('submit', fileDrag());
  assert.match(get('#satellite-status').textContent, /earlier 64 × 32, later 64 × 33/);
  assert.equal(requests.length, 0);
});
