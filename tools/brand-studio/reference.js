'use strict';

const token = document.querySelector('meta[name=studio-session]')?.content;
const reference = $('#reference');
const directionList = $('#routes');
const principle = $('#principle');
const filePicker = make('input');
filePicker.type = 'file';
filePicker.accept = 'image/jpeg,image/png,image/webp';
filePicker.hidden = true;
document.body.append(filePicker);

function element(tag, cls, text) {
  const node = make(tag, cls);
  node.textContent = text;
  return node;
}

function field(label, value, max, multiline = false) {
  const wrap = element('label', 'study-field', label);
  const input = make(multiline ? 'textarea' : 'input');
  input.maxLength = max;
  input.value = value;
  if (multiline) input.rows = 2;
  wrap.append(input);
  return { wrap, input };
}

function setReferenceLabel(text) {
  reference.querySelector('span').textContent = text;
  reference.title = text;
  reference.classList.toggle('pending', text === 'Analyzing…');
  reference.classList.toggle('ready', text === 'Review ideas');
  reference.setAttribute('aria-label', text);
}

let lastRoutes;
const routeButtons = [0, 1, 2].map(i => {
  const btn = button('', null, () => {
    if (working().study.selected !== i) edit(() => setWorking(variation(working(), i)));
  });
  btn.append(make('canvas'), make('span'));
  directionList.append(btn);
  return btn;
});

function controlHint() {
  $('.instruction').textContent = current.pins[focusIndex] ?
    'Editing this pin only' : 'Drag up or down to adjust';
}

function refreshStudy(d) {
  const study = d.study;
  $('#originals').textContent = 'Presets';
  const brand = $('.brandname');
  brand.textContent = study?.brand || 'Postpetal';
  brand.title = study?.brand || 'Fictional brand for this demo';
  document.title = 'Remix Brand Studio · ' + brand.textContent;
  $('#presets').hidden = !!study;
  $('#originals').hidden = directionList.hidden = principle.hidden = !study;
  controlHint();
  const count = controlsFor(d).length;
  $('#controls').dataset.count = count;
  const route = routeOf(d);
  const used = route?.layers?.map(l => l.kind);
  photoButtons.forEach((btn, i) => {
    btn.hidden = !!used && !used.includes(scenePhotos[i]);
  });
  $('.photos').hidden = photoButtons.every(btn => btn.hidden);
  directionList.classList.toggle('generated', !!route?.frames);
  if (!study) return;
  const key = JSON.stringify([study.directions, study.copy[1], study.brand,
    ...d.photos.map(src => src?.length)]);
  routeButtons.forEach((b, i) => {
    const route = study.directions[i];
    b.hidden = !route;
    if (!route) return;
    b.setAttribute('aria-pressed', i === study.selected);
    if (key !== lastRoutes) {
      b.title = route.name + ' · ' + route.observed;
      b.lastChild.textContent = route.name;
      const canvas = b.querySelector('canvas');
      if (route.frames) renderArt(canvas, 1, variation(d, i), 0.65);
      else routeSwatch(canvas, variation(d, i));
    }
  });
  lastRoutes = key;
  principle.textContent = routeOf(d).name;
  principle.title = routeOf(d).rule;
  principle.append(element('span', '', 'View idea ↗'));
}

$('#originals').onclick = () => {
  const open = $('#presets').hidden;
  $('#presets').hidden = !open;
  directionList.hidden = principle.hidden = open;
  $('#originals').textContent = open ? 'My ideas' : 'Presets';
};

function editCopy() {
  const idx = focusIndex;
  const draft = clone(working());
  const row = draft.study.copy[idx];
  modal('Edit ' + formats[idx][0].toLowerCase());
  const preview = make('canvas', 'copy-preview');
  const title = field('Headline', row.title, 100, true);
  const detail = field('Supporting line', row.detail, 140);
  const form = make('form', 'copy-editor');
  const submit = button('Apply text', 'check', null, 'primary');
  const draw = () => {
    row.title = title.input.value.trim();
    row.detail = detail.input.value.trim();
    submit.disabled = !row.title || !row.detail;
    renderArt(preview, idx, draft, 1.4);
  };
  form.oninput = draw;
  form.onsubmit = event => {
    event.preventDefault();
    if (submit.disabled) return;
    edit(() => working().study.copy[idx] = row);
    sheet.close();
  };
  form.append(preview, title.wrap, detail.wrap, submit);
  inside.append(form);
  draw();
  title.input.focus();
}

// Each interpretation can be judged on the same piece before changing the board.
function showIdeas(d, source = null) {
  const fresh = !!source;
  let selected = d.study.selected;
  let sample = fresh ? 1 : focusIndex >= 0 ? focusIndex : 1;
  modal(fresh ? 'What should carry over?' : 'Explore the direction');
  const grid = make('div', 'study-grid');
  const stage = make('div', 'idea-stage');
  const preview = make('canvas');
  const format = make('select');
  format.setAttribute('aria-label', 'Preview format');
  formats.forEach(([title], i) => format.add(new Option(title, i)));
  format.value = String(sample);
  stage.append(preview, format);
  const menu = make('div', 'idea-menu');
  if (source) {
    const note = make('div', 'source-note');
    const image = make('img');
    image.src = source;
    image.alt = 'Your reference';
    const count = d.study.directions.length;
    note.append(image, element('span', '', count === 3 ? 'Three readings of your reference' :
      count + ' of 3 ideas passed the layout and dial checks'));
    menu.append(note);
  }
  const choices = d.study.directions.map((route, i) => {
    const b = button('', null, () => { selected = i; draw(); }, 'idea-option');
    const swatch = make('canvas');
    renderArt(swatch, 1, variation(d, i), 0.5);
    const caption = make('span');
    caption.append(element('strong', '', route.name), element('span', '', route.observed));
    b.append(swatch, caption);
    menu.append(b);
    return b;
  });
  const rule = make('div', 'idea-rule');
  menu.append(rule);
  grid.append(stage, menu);
  inside.append(grid);
  const apply = button('Use as direction', 'wand', () => {
    const next = candidate();
    if (fresh) {
      if (focusIndex >= 0) focusAsset(-1);
      edit(() => current = next);
      // Only the editable study belongs in the workspace. Release the reference and brief.
      Object.assign(intake, { image: '', brand: '', brief: '', review: null });
      inside.replaceChildren();
    } else edit(() => setWorking(next));
    sheet.close();
    toast(fresh && Object.keys(next.pins).length ? 'Updated the board. Pins kept.' : routeOf(next).name);
  }, 'primary');
  actions(button(fresh ? 'Back to reference' : 'Cancel', null, () => {
    if (fresh) showReference();
    else sheet.close();
  }, 'outlined'), apply);
  function candidate() {
    return selected === d.study.selected ? d : variation(d, selected);
  }
  function draw() {
    choices.forEach((b, i) => b.setAttribute('aria-pressed', i === selected));
    rule.textContent = d.study.directions[selected].rule;
    if (d.study.directions[selected].dials) rule.append(dialNames(candidate()));
    renderArt(preview, sample, candidate(), 1.5);
    preview.setAttribute('aria-label', formats[sample][0] + ' · ' + routeOf(candidate()).name);
    apply.textContent = !fresh && d.study.selected === selected ? 'Done' : 'Use as direction';
  }
  format.onchange = () => { sample = Number(format.value); draw(); };
  draw();
}

principle.onclick = () => showIdeas(working());
async function localRequest(path, body = {}) {
  let response;
  try {
    response = await fetch('/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio-Session': token },
      body: JSON.stringify(body),
    });
  } catch {
    const error = Error('Studio is offline. Keep this tab open. Run python3 -B studio.py in the Remix folder, then choose Check again.');
    error.disconnected = true;
    throw error;
  }
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Couldn’t reach Codex.');
  return result;
}

// Send the photo once. A transient outage can retry a status check without starting a new run.
async function requestStudy(input) {
  const { job } = await localRequest('generate', input);
  let failures = 0;
  for (;;) {
    await new Promise(resolve => setTimeout(resolve, 1500));
    try {
      const result = await localRequest('result', { job });
      if (!result.pending) return result;
      failures = 0;
    } catch (error) {
      if (!error.disconnected || ++failures >= 4) throw error;
    }
  }
}

const intake = { image: '', brand: '', brief: '', review: null, busy: false, error: '' };
let loadNumber = 0;
async function selectReference(file) {
  if (!file || intake.busy) return;
  const turn = ++loadNumber;
  intake.image = '';
  intake.error = '';
  intake.review = null;
  if (!filePicker.accept.split(',').includes(file.type) || file.size > 25e6) {
    intake.error = 'Choose a JPG, PNG or WebP under 25 MB.';
    showReference();
    return;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = make('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    if (turn !== loadNumber) return;
    intake.image = canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    if (turn !== loadNumber) return;
    intake.error = 'This image could not be opened. Try another file.';
  }
  showReference();
}
filePicker.onchange = () => {
  selectReference(filePicker.files[0]);
  filePicker.value = '';
};

function showProgress() {
  setReferenceLabel('Analyzing…');
  modal('Reading your reference');
  const wait = make('div', 'study-progress');
  const img = make('img');
  img.src = intake.image;
  img.alt = 'Reference being analyzed';
  wait.append(img, element('p', '', 'Codex is composing three directions and designing their dials. You can keep using the canvas.'));
  inside.append(wait);
  actions(button('Return to canvas', null, () => sheet.close(), 'outlined'));
}

function showReference() {
  setReferenceLabel('Add reference');
  if (!token) {
    modal('Start Studio with Codex', 'Open the downloaded Remix folder in Terminal and run the command below. The local launcher connects this canvas to your ChatGPT sign-in.');
    inside.append(element('code', 'launch-command', 'python3 -B studio.py'));
    actions(button('Close', null, () => sheet.close(), 'primary'));
    return;
  }
  if (intake.busy) return showProgress();
  modal('Start from a reference');
  const grid = make('div', 'study-grid');
  const drop = button('', 'image', () => filePicker.click(), 'reference-drop');
  drop.setAttribute('aria-label', 'Choose reference image');
  if (intake.image) {
    const img = make('img');
    img.src = intake.image;
    img.alt = 'Reference preview';
    drop.replaceChildren(img, element('span', '', 'Replace image'));
  } else {
    drop.append(element('strong', '', 'Drop an image or browse'), element('span', '', 'JPG, PNG or WebP · 25 MB max'));
  }
  const form = make('section', 'reference-form');
  const brand = field('Brand name', intake.brand || current.study?.brand || 'Postpetal', 36);
  const brief = field('What should we look for? (optional)', intake.brief, 500, true);
  brief.input.placeholder = 'For example, keep the quiet center but try a bolder rhythm.';
  const status = element('div', 'connection', 'Checking Codex…');
  const check = button('Check again', 'reset', () => {
    intake.error = '';
    showReference();
  }, 'small');
  check.hidden = true;
  const note = element('p', 'privacy-note', 'Analyze sends a resized image and these fields to OpenAI through your Codex account. The reference stays out of exports.');
  form.append(status, check, brand.wrap, brief.wrap, note);
  const error = element('div', 'study-error', intake.error);
  error.setAttribute('role', 'alert');
  grid.append(drop, form);
  inside.append(grid, error);
  let ready = false;
  const analyze = button('Analyze with Codex', 'wand', async () => {
    if (intake.busy || !ready || !intake.image) return;
    intake.busy = true;
    intake.review = null;
    intake.error = '';
    showProgress();
    try {
      const result = await requestStudy({
        image: intake.image, brand: intake.brand, brief: intake.brief,
      });
      intake.review = prepareStudy(result);
    } catch (err) {
      intake.error = err.message;
    } finally {
      intake.busy = false;
    }
    const visible = sheet.open && inside.querySelector('.study-progress');
    if (visible && intake.review) openReview();
    else if (visible) {
      setReferenceLabel('Add reference');
      showReference();
    } else {
      setReferenceLabel(intake.review ? 'Review ideas' : 'Retry reference');
      toast(intake.review ? 'Ready to review' : intake.error);
    }
  }, 'primary');
  const controls = [];
  if (intake.image) controls.push(button('Remove image', 'trash', () => {
    intake.image = '';
    intake.review = null;
    intake.error = '';
    showReference();
  }));
  const review = button('Review ideas', null, openReview, 'outlined');
  if (intake.review) controls.push(review);
  actions(...controls, analyze);
  function update() {
    if (!form.isConnected) return;
    if (intake.review && (intake.brand !== brand.input.value || intake.brief !== brief.input.value)) {
      intake.review = null;
      review.hidden = true;
    }
    intake.brand = brand.input.value;
    intake.brief = brief.input.value;
    analyze.disabled = !ready || !intake.image || !intake.brand.trim();
  }
  brand.input.oninput = brief.input.oninput = update;
  update();
  localRequest('status').then(() => {
    ready = true;
    status.textContent = 'Codex connected';
    status.classList.add('connected');
    update();
  }).catch(err => {
    status.textContent = err.message;
    check.hidden = false;
  });
  addDropTarget(drop);
}

function openReview() {
  setReferenceLabel('Add reference');
  const d = variation({ ...current, study: intake.review }, 0);
  showIdeas(d, intake.image);
}
reference.onclick = () => {
  if (intake.review && reference.title === 'Review ideas') openReview();
  else showReference();
};

function addDropTarget(node) {
  node.ondragover = event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    node.classList.add('drop-active');
  };
  node.ondragleave = () => node.classList.remove('drop-active');
  node.ondrop = event => {
    event.preventDefault();
    node.classList.remove('drop-active');
    if (token && !intake.busy) selectReference(event.dataTransfer.files[0]);
    else showReference();
  };
}
addDropTarget($('#work'));
