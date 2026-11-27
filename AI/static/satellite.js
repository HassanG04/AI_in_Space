const form = document.querySelector('#satellite-form');
const inputs = document.querySelector('#satellite-inputs');
const statusMessage = document.querySelector('#satellite-status');
const result = document.querySelector('#satellite-result');
const overlay = document.querySelector('#satellite-overlay');
const exampleCredit = document.querySelector('#sample-credit');
const opacity = document.querySelector('#overlay-opacity');
const fields = form.elements;
const roles = ['before', 'after'];
const example = {
  before: { url: '/examples/satellite-2018.jpg', date: '2018-04-01' },
  after: { url: '/examples/satellite-2019.jpg', date: '2019-04-01' },
};
const legend = [
  ['vegetation_gain', 'Vegetation gain', '#3bd46d'],
  ['vegetation_loss', 'Vegetation loss', '#ef9c42'],
  ['water_gain', 'Water gain', '#28b8ff'],
  ['water_loss', 'Water loss', '#cc66ff'],
];
const objectUrls = {};
let sampleSelected = false;

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.toggleAttribute('data-error', isError);
}

function clearResult() {
  overlay.hidden = true;
  overlay.removeAttribute('src');
  result.hidden = true;
}

function updateDates() {
  for (const role of roles) {
    const label = role === 'before' ? 'Earlier image' : 'Later image';
    const date = fields[`${role}_date`].value;
    document.querySelector(`#${role}-caption`).textContent = date ? `${label} · ${date}` : label;
  }
}

function updatePreviews() {
  for (const role of roles) {
    if (objectUrls[role]) URL.revokeObjectURL(objectUrls[role]);
    const file = fields[role].files[0];
    objectUrls[role] = !sampleSelected && file ? URL.createObjectURL(file) : '';
    const url = sampleSelected ? example[role].url : objectUrls[role];
    const img = document.querySelector(`#${role}-preview`);
    if (url) img.src = url;
    else img.removeAttribute('src');
    img.hidden = !url;
    document.querySelector(`#${role}-empty`).hidden = Boolean(url);
  }
  updateDates();
}

document.querySelector('#satellite-example').addEventListener('click', () => {
  sampleSelected = true;
  for (const role of roles) {
    fields[role].value = '';
    fields[`${role}_date`].value = example[role].date;
  }
  fields.valid_mask.value = '';
  exampleCredit.hidden = false;
  clearResult();
  updatePreviews();
  setStatus('Example loaded. Select Compare images to run the model.');
});

for (const role of roles) {
  fields[role].addEventListener('change', () => {
    if (sampleSelected) {
      for (const dateRole of roles) fields[`${dateRole}_date`].value = '';
      fields.valid_mask.value = '';
    }
    sampleSelected = false;
    exampleCredit.hidden = true;
    clearResult();
    updatePreviews();
    setStatus('Choose both images, then select Compare images.');
  });
  fields[`${role}_date`].addEventListener('input', updateDates);
}

fields.valid_mask.addEventListener('change', clearResult);
opacity.addEventListener('input', () => {
  overlay.style.opacity = Number(opacity.value) / 100;
});

function renderPrediction(data) {
  overlay.src = data.overlay_png;
  overlay.hidden = false;
  const summary = data.description.map(sentence => {
    const item = document.createElement('li');
    item.textContent = sentence;
    return item;
  });
  document.querySelector('#satellite-summary').replaceChildren(...summary);
  const categories = legend.map(([key, label, color]) => {
    const item = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.backgroundColor = color;
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, `${label} · ${data.changes[key].percent.toFixed(2)}%`);
    return item;
  });
  document.querySelector('#satellite-legend').replaceChildren(...categories);
  const maskInfo = data.quality_mask_applied ? 'A quality mask was applied.' : 'No cloud or shadow mask was supplied.';
  document.querySelector('#satellite-coverage').textContent =
    `Percentages use ${data.valid_pixels.toLocaleString()} comparable cells. Gray marks excluded coverage. ${maskInfo}`;
  result.hidden = false;
}

async function sampleFile(role) {
  const response = await fetch(example[role].url);
  if (!response.ok) throw new Error('The example image is unavailable.');
  return response.blob();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearResult();
  const earlier = fields.before_date.value;
  const later = fields.after_date.value;
  if (earlier && later && earlier >= later) {
    setStatus('Enter a later date after the earlier date.', true);
    return;
  }

  inputs.disabled = true;
  setStatus('Comparing images…');
  try {
    const [before, after] = sampleSelected
      ? await Promise.all(roles.map(sampleFile))
      : roles.map(role => fields[role].files[0]);
    if (!before || !after) throw new Error('Choose both an earlier and a later image.');
    const mask = fields.valid_mask.files[0];
    if (before.size + after.size + (mask?.size ?? 0) >= 16 * 1024 * 1024) {
      throw new Error('Use smaller files so the full upload fits within 16 MiB.');
    }
    const body = new FormData();
    body.append('before', before, before.name || 'earlier.jpg');
    body.append('after', after, after.name || 'later.jpg');
    if (mask) body.append('valid_mask', mask);
    const response = await fetch('/api/v1/images/predict-change', { method: 'POST', body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Comparison unavailable (HTTP ${response.status}).`);
    renderPrediction(data);
    setStatus('Comparison complete. The estimated changes are overlaid on the later image.');
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    inputs.disabled = false;
  }
});
