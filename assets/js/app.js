'use strict';

const $ = (s) => document.querySelector(s);
const stage = $('#stage');
const media = $('#media');
const textEl = $('#text');

const RATE = 16000; // the engine hears 16 kHz mono
const V = '?v=1.0.0';

// Speech models, downloaded on first use and kept in the browser.
// To host them yourself, copy the "models" folder of tinyasr to your server and put its address first.
const MODEL_HOSTS = [
  'https://huggingface.co/TelegramMessenger/TinyASR/resolve/444b8ff30da9237f4b0e9532bf483d158dde40cb/models/',
  'https://dkaraush.github.io/tinyasr/models/',
];

// model file: [size in MB, languages]
const MODELS = {
  'en-ru-uk': [33.4, 'en ru uk'],
  'en-es-it-pt': [32.2, 'es it pt'],
  uz: [34.2, 'uz-Latn uz-Latin-Russian uz-Cyrl'],
  fa: [35.8, 'fa'],
  'en-km': [30.1, 'km'],
  ar: [31.3, 'ar ar-EG ar-Levantine ar-Gulf ar-IQ ar-MA ar-DZ ar-TN ar-LY ar-SD ar-YE ar-MR'],
  'id-ms': [31.3, 'id ms'],
  'fr-de': [32.3, 'fr de'],
  zh: [37.2, 'zh-Hans zh-Hant'],
  'tr-az': [31.3, 'tr az'],
  'hi-mr-ur': [31.8, 'hi hi-Deva mr mr-Deva ur'],
  'pl-cs-sk': [31.8, 'pl cs sk'],
  'bg-sr-hr-bs-sl-mk': [36.8, 'bg sr sr_latn hr bs sl mk'],
  ko: [37.8, 'ko'],
  vi: [36.8, 'vi'],
  'nl-sv-no-da-is-af': [38.3, 'nl sv no-Bokmål no-Nynorsk da is af'],
  ja: [38.8, 'ja ja-Hira ja-Kana'],
  he: [37.8, 'he'],
  'kk-ky': [37.8, 'kk ky'],
  'th-lo': [36.8, 'th lo'],
  my: [35.8, 'my'],
  bn: [35.8, 'bn'],
  'gu-bn-pa-si-or-as': [38.3, 'gu pa si or as'],
  'ta-te-kn-ml': [38.7, 'ta te kn ml'],
  'hu-fi-et': [37.8, 'hu fi et'],
  'ro-sq': [36.8, 'ro sq'],
  el: [35.8, 'el'],
  'ka-hy': [36.8, 'ka hy'],
  yue: [39.7, 'yue'],
  'lt-lv': [36.8, 'lt lv'],
  ku: [36.8, 'ku-Kurmanji ku-Sorani'],
  'tt-ba': [37.8, 'tt ba'],
  mn: [36.7, 'mn'],
  tg: [36.7, 'tg'],
  tk: [36.8, 'tk'],
  am: [36.7, 'am'],
  be: [36.8, 'be'],
};
const VARIANTS = {
  'uz-Latn': 'Uzbek (Latin)', 'uz-Latin-Russian': 'Uzbek (Latin, Russian)', 'uz-Cyrl': 'Uzbek (Cyrillic)',
  'hi-Deva': 'Hindi (Devanagari only)', 'mr-Deva': 'Marathi (Devanagari only)', 'ja-Hira': 'Japanese (Hiragana)', 'ja-Kana': 'Japanese (Katakana)',
  ar: 'Arabic', 'ar-EG': 'Arabic (Egypt)', 'ar-Levantine': 'Arabic (Levantine)', 'ar-Gulf': 'Arabic (Gulf)', 'ar-IQ': 'Arabic (Iraq)',
  'ar-MA': 'Arabic (Morocco)', 'ar-DZ': 'Arabic (Algeria)', 'ar-TN': 'Arabic (Tunisia)', 'ar-LY': 'Arabic (Libya)', 'ar-SD': 'Arabic (Sudan)',
  'ar-YE': 'Arabic (Yemen)', 'ar-MR': 'Arabic (Mauritania)',
  'zh-Hans': 'Chinese (Simplified)', 'zh-Hant': 'Chinese (Traditional)', yue: 'Cantonese',
  sr: 'Serbian (Cyrillic)', sr_latn: 'Serbian (Latin)', 'no-Bokmål': 'Norwegian (Bokmål)', 'no-Nynorsk': 'Norwegian (Nynorsk)',
  'ku-Kurmanji': 'Kurdish (Kurmanji)', 'ku-Sorani': 'Kurdish (Sorani)',
};
// what the language detector calls some of them
const DETECTED = { uz: 'uz-Latn', zh: 'zh-Hans', no: 'no-Bokmål', nb: 'no-Bokmål', nn: 'no-Nynorsk', ku: 'ku-Kurmanji', kmr: 'ku-Kurmanji', ckb: 'ku-Sorani' };

// as the tinyasr demo names them; browsers do not know them all (some show just "tg" or "or")
const NAMES = {
  en: 'English', ru: 'Russian', uk: 'Ukrainian', es: 'Spanish', it: 'Italian', pt: 'Portuguese', uz: 'Uzbek', fa:
  'Persian', km: 'Khmer', ar: 'Arabic', id: 'Indonesian', ms: 'Malay', fr: 'French', de: 'German', zh: 'Chinese', tr:
  'Turkish', az: 'Azerbaijani', hi: 'Hindi', mr: 'Marathi', ur: 'Urdu', pl: 'Polish', cs: 'Czech', sk: 'Slovak', bg:
  'Bulgarian', sr: 'Serbian', hr: 'Croatian', bs: 'Bosnian', sl: 'Slovenian', mk: 'Macedonian', ko: 'Korean', vi:
  'Vietnamese', nl: 'Dutch', sv: 'Swedish', no: 'Norwegian', da: 'Danish', is: 'Icelandic', af: 'Afrikaans', ja:
  'Japanese', he: 'Hebrew', kk: 'Kazakh', ky: 'Kyrgyz', th: 'Thai', lo: 'Lao', my: 'Burmese', gu: 'Gujarati', bn:
  'Bengali', pa: 'Punjabi', si: 'Sinhala', or: 'Odia', as: 'Assamese', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml:
  'Malayalam', hu: 'Hungarian', fi: 'Finnish', et: 'Estonian', ro: 'Romanian', sq: 'Albanian', el: 'Greek', ka:
  'Georgian', hy: 'Armenian', yue: 'Cantonese', lt: 'Lithuanian', lv: 'Latvian', ku: 'Kurdish', tt: 'Tatar', ba:
  'Bashkir', mn: 'Mongolian', tg: 'Tajik', tk: 'Turkmen', am: 'Amharic', be: 'Belarusian',
};
const nameOf = (code) => NAMES[code];
const LANGS = {}; // code: { name, model }
for (const [model, [, codes]] of Object.entries(MODELS)) {
  for (const code of codes.split(' ')) LANGS[code] = { model, name: VARIANTS[code] || nameOf(code) };
}
const baseOf = (code) => code.split(/[-_]/)[0];
const BASES = {}; // language: its codes, like ar: ['ar', 'ar-EG', ...]
for (const code of Object.keys(LANGS)) (BASES[baseOf(code)] ||= []).push(code);
const isRtl = (code) => /^(fa|ar|he|ur|ku-Sorani)/.test(code || '');

// ---------- helpers ----------

const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0');
  return (h ? h + ':' : '') + mm + ':' + String(s % 60).padStart(2, '0');
};
const isTyping = (el) => el.closest?.('input, textarea, select');

function join(chunks, limit = Infinity) {
  const out = new Float32Array(Math.min(limit, chunks.reduce((n, c) => n + c.length, 0)));
  let at = 0;
  for (const c of chunks) {
    if (at >= out.length) break;
    out.set(c.subarray(0, out.length - at), at);
    at += c.length;
  }
  return out;
}

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

let toastTimer;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

// ---------- downloads ----------

async function gunzip(buf) {
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function readAll(res, onBytes, alive) {
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(parts);
    alive();
    parts.push(value);
    got += value.length;
    onBytes?.(got);
  }
}

const modelCache = () => caches.open('models-v1').catch(() => null);

async function fetchModel(name, onBytes) {
  const cache = self.caches && await modelCache();
  const hit = await cache?.match('/models/' + name);
  if (hit) return gunzip(await hit.arrayBuffer());

  onBytes?.(0); // shows the download before the first bytes arrive
  let error;
  for (const host of MODEL_HOSTS) {
    const ctrl = new AbortController();
    let timer;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), 20000); };
    try {
      alive();
      const res = await fetch(host + name, { signal: ctrl.signal });
      if (!res.ok) throw new Error(res.status);
      const blob = await readAll(res, onBytes, alive);
      await cache?.put('/models/' + name, new Response(blob)).catch(() => {}); // disk full: works without it
      return await gunzip(await blob.arrayBuffer());
    } catch (err) {
      error = err;
    } finally {
      clearTimeout(timer);
    }
  }
  console.warn(name, error);
  throw new Error('Could not download the speech model. Check your connection and try again.');
}

const isCached = async (name) => !!(await (self.caches && await modelCache())?.match('/models/' + name).catch(() => null));

// ---------- engine ----------

const THREADS = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
let engine; // transcribes
let detector; // finds the language
let enginePromise;
let detectorPromise;
const waiting = {}; // answers the page is waiting for

const answer = (key) => new Promise((resolve, reject) => { waiting[key] = { resolve, reject }; });
function settle(key, value, error) {
  if (error) waiting[key]?.reject(error);
  else waiting[key]?.resolve(value);
  delete waiting[key];
}

// the relaxed SIMD build where the browser has it (same text, faster)
async function wasmFile(name) {
  const load = async (f) => {
    const res = await fetch('assets/vendor/tinyasr/' + f + '.wasm');
    if (!res.ok) throw new Error(f + ': ' + res.status);
    return res.arrayBuffer();
  };
  const fast = await load(name + '-relaxed').catch(() => null);
  return fast && WebAssembly.validate(fast) ? fast : load(name);
}

async function startWorker(key, models) {
  const [wasm, mt, ...rest] = await Promise.all([
    THREADS > 1 ? null : wasmFile('tinyasr'),
    THREADS > 1 ? wasmFile('tinyasr-mt') : null,
    ...models.map((m) => fetchModel(m)),
  ]);
  const w = new Worker('assets/js/engine.min.js' + V);
  w.onmessage = onEngine;
  w.key = key;
  const ready = answer(key);
  w.onerror = (ev) => settle(key, null, new Error(ev.message || 'The speech engine could not start.'));
  // threads can fail to start, so the plain build goes along
  w.postMessage({ type: 'init', wasm: wasm || await wasmFile('tinyasr'), mt, threads: THREADS, ...(key === 'detector' ? { lid: rest[0] } : { vad: rest[0], para: rest[1] }) });
  return [w, await ready];
}

function loadEngine() {
  enginePromise ||= startWorker('engine', ['silero_vad.onnx.gz', 'tinypar.tpar.gz']).then(([w]) => { engine = w; }).catch((err) => { enginePromise = null; throw err; });
  return enginePromise;
}

let detectable;
function loadDetector() {
  detectorPromise ||= startWorker('detector', ['tinylid.bin.gz']).then(([w, langs]) => {
    detector = w;
    detectable = langs;
  }).catch((err) => { detectorPromise = null; throw err; });
  return detectorPromise;
}

function warmUp() {
  warmUp = () => {};
  loadEngine().catch(() => {}); // a real use retries and shows any error
  const code = langPick.value;
  if (code === 'auto') loadDetector().catch(() => {});
  else haveModel(code).then((have) => have && getModel(code)).catch(() => {});
}

function onEngine({ data: m, target }) {
  if (m.type === 'ready') settle(target.key, m.langs);
  else if (m.type === 'model') settle('model ' + m.name);
  else if (m.type === 'probs') settle('probs ' + m.id, m.probs);
  else if (m.type === 'error') {
    const error = new Error(m.text);
    settle(target.key, null, error);
    if (m.name) settle('model ' + m.name, null, error);
    settle('probs ' + m.id, null, error);
    if (job && m.id === job.id) fail(job, error);
  } else if (job && m.id === job.id) {
    if (m.type === 'events') onEvents(job, m);
    else if (m.type === 'pushed') settle('pushed', m.at);
    else if (m.type === 'done') finish(job);
  }
}

// ---------- speech models ----------

const modelPromises = {};
let wanted; // the model asked for last: only its progress is shown
function setDownload(text, progress) {
  $('#langNote').textContent = $('#askNote').textContent = text;
  document.querySelectorAll('.progress.getting').forEach((el) => {
    el.hidden = progress === undefined;
    el.firstChild.style.width = (progress || 0) * 100 + '%';
  });
}
function getModel(code) {
  const { model } = LANGS[code];
  const [mb] = MODELS[model];
  wanted = model;
  modelPromises[model] ||= (async () => {
    const text = `Getting ${nameOf(baseOf(code))} ready...`;
    setNote(text);
    setDownload(text);
    const buf = await fetchModel(model + '.tzf.gz', (got) => {
      if (wanted !== model) return;
      const part = Math.min(0.99, got / 1e6 / mb);
      const text = `Getting ${nameOf(baseOf(code))} ready, first time only: ${Math.round(part * 100)}% of ${Math.round(mb)} MB`;
      setNote(mic ? `Keep talking, the text will catch up. ${text}` : text, part);
      setDownload(text, part);
    });
    await loadEngine();
    const loaded = answer('model ' + model);
    engine.postMessage({ type: 'model', name: model, buf }, [buf]);
    await loaded;
  })().catch((err) => { delete modelPromises[model]; throw err; }).finally(() => { if (wanted === model) setDownload(''); });
  return modelPromises[model];
}

// gets a language ready as soon as it is picked
function prepare(code) {
  wanted = null;
  setDownload('');
  if (!LANGS[code]) return;
  getModel(code).then(
    () => { if (wanted === LANGS[code].model) $('#langNote').textContent = `${nameOf(baseOf(code))} is ready. Record, or choose a file.`; },
    (err) => { if (wanted === LANGS[code].model) toast(err.message); },
  );
}

// ---------- language detection ----------

// seconds of speech heard, and how sure the detector must be by then
const CHECKS = [[1, 0.85], [2, 0.75], [5, 0.6], [10, 0.6], [20, 0.6]];
const LIKELY = 0.4;

// Keeps only the parts louder than the background, so pauses never count as speech
function speechOnly(a) {
  const hop = 480;
  const n = Math.floor(a.length / hop);
  if (!n) return a.subarray(0, 0);
  const db = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    let e = 0;
    for (let i = f * hop; i < (f + 1) * hop; i++) e += a[i] * a[i];
    db[f] = 10 * Math.log10(e / hop + 1e-12);
  }
  const floor = db.slice().sort()[Math.floor(n * 0.1)];
  const level = Math.max(floor + 12, -55);
  const pad = 7;
  const keep = new Uint8Array(n);
  for (let f = 0; f < n; f++) if (db[f] > level) keep.fill(1, Math.max(0, f - pad), Math.min(n, f + pad + 1));
  const out = new Float32Array(keep.reduce((s, k) => s + k, 0) * hop);
  let at = 0;
  for (let f = 0; f < n; f++) if (keep[f]) { out.set(a.subarray(f * hop, (f + 1) * hop), at); at += hop; }
  return out;
}

// The languages of the user's system, and the main one of their country by time zone. Only read when the detector is
// in doubt: asking for every country takes about 0.1 s.
let known;
function userLangs() {
  if (known) return known;
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const abc = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const zonesOf = (country) => country.getTimeZones?.() ?? country.timeZones;
  let home = 'fa'; // Tehran is known also to browsers that cannot list time zones
  if (timeZone !== 'Asia/Tehran') {
    const country = abc.flatMap((a) => abc.map((b) => new Intl.Locale(`und-${a}${b}`))).find((c) => zonesOf(c)?.includes(timeZone));
    home = /^(HK|MO)$/.test(country?.region) ? 'yue' : country?.maximize().language;
  }
  const bases = [home, ...navigator.languages.map(baseOf)].filter(Boolean);
  known = new Set(bases.map((base) => baseOf(DETECTED[base] || base)));
  return known;
}

// In doubt, the user's languages count this much more, if they were heard at all. On 111 FLEURS clips cut to 2 s, sure
// and right answers went from 44 to 61, with no new sure mistakes in other languages; from 5 up there were some.
const USER_WEIGHT = 3;
const HEARD = 0.1;

let probeId = 0;
// { code, p, sure, heard } of the likeliest language that has a model, or null; heard: in doubt, all it could be
async function detect(speech, enough) {
  await loadDetector();
  const id = ++probeId;
  const reply = answer('probs ' + id);
  detector.postMessage({ type: 'detect', id, pcm: speech.slice(0, 30 * RATE) });
  const probs = await reply;
  return probs && likeliest([...probs].map((p, i) => ({ code: DETECTED[detectable[i]] || detectable[i], p })), enough);
}

function likeliest(all, enough) {
  const best = (list) => list.reduce((a, b) => (LANGS[b.code] && !(a?.p >= b.p) ? b : a), null);
  const top = best(all);
  const persian = all.some((l) => l.code === 'fa' && l.p >= 0.02); // on FLEURS clips, never when it was sure of another language
  if (!top || top.p >= enough) return top && { ...top, sure: true, persian };
  const weighed = all.map(({ code, p }) => ({ code, p: p >= HEARD && userLangs().has(baseOf(code)) ? p * USER_WEIGHT : p }));
  const sum = weighed.reduce((n, l) => n + l.p, 0);
  const { code, p } = best(weighed);
  const heard = all.filter((l) => LANGS[l.code] && l.p >= HEARD).sort((a, b) => b.p - a.p).map((l) => l.code);
  return { code, p: p / sum, sure: p / sum >= enough, heard, persian };
}

// { code, p, sure } for the start of a file or a whole recording, or null: all of the speech first, then shorter parts
async function identify(speech) {
  if (speech.length < RATE / 2) return null;
  let first = null;
  for (const [sec, sure] of [[30, 0.6], ...[...CHECKS].reverse()]) {
    if (sec < 30 && speech.length < sec * RATE) continue;
    const found = await detect(speech.subarray(0, sec * RATE), sure);
    if (found?.sure) return found;
    first ||= found;
  }
  return first;
}

const haveModel = async (code) => !!modelPromises[LANGS[code].model] || isCached(LANGS[code].model + '.tzf.gz');
const sizeOf = (code) => `${Math.round(MODELS[LANGS[code].model][0])} MB`;

// The language to write in: one tap or one pick starts it, and nothing is downloaded before that. Undefined when cancelled
async function confirmLang(j, found) {
  if (stale(j)) return;
  // Persian goes first whenever it was heard, even faintly, and in doubt for users who have it
  const persian = found?.code !== 'fa' && (found?.persian || (!found?.sure && userLangs().has('fa'))) ? 'fa' : '';
  const top = found?.p >= LIKELY ? found.code : '';
  const likely = persian ? '' : top;
  const title = !likely ? 'Which language is spoken?' : found.sure ? `This sounds like ${LANGS[likely].name}` : `Is this ${LANGS[likely].name}?`;
  // in doubt, the other languages it heard and the user's own are one tap away too
  const mine = found?.sure ? [] : [...found?.heard || [], ...[...userLangs()].map((base) => BASES[base]?.[0]), ...COMMON.slice(0, 2)];
  const codes = [...new Set([persian, top, ...mine])].filter(Boolean).slice(0, 4);
  for (;;) {
    await offer(title, codes, likely);
    if (stale(j)) return;
    $('#askLang').options[0].text = likely ? 'No, another language' : 'Another language';
    $('#askLang').value = '';
    view('ask');
    $(likely ? '#askPicks button' : '#askLang').focus({ preventScroll: true });
    const code = await answer('lang');
    if (stale(j)) return;
    remember(code);
    view('working');
    try {
      await getModel(code);
      return code;
    } catch (err) { // a lost connection must not cost the recording: ask again
      if (stale(j)) return;
      toast(err.message);
    }
  }
}

// one button for each language
async function offer(title, codes, likely) {
  const have = await Promise.all(codes.map(haveModel));
  $('#askTitle').textContent = title;
  $('#askNote').textContent = have.every(Boolean) ? '' : `The first time, a language needs a download of about ${sizeOf(codes[0])}. After that it starts right away.`;
  $('#askPicks').replaceChildren(...codes.map((code, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = likely && !i ? 'btn main' : 'btn';
    b.textContent = code === likely ? `Yes, ${LANGS[code].name}` : LANGS[code].name;
    b.onclick = () => settle('lang', code);
    return b;
  }));
}

// ---------- language pickers ----------

const COMMON = ['en', 'fa', 'ar', 'zh', 'fr', 'de', 'hi', 'pt', 'ru', 'es', 'tr']; // on top: these two, then by name

// one entry per language
function fillLangs(sel, empty) {
  const group = (label, bases) => {
    const el = document.createElement('optgroup');
    el.label = label;
    el.append(...bases.map((base) => new Option(nameOf(base), base)));
    return el;
  };
  const others = Object.keys(BASES).filter((base) => !COMMON.includes(base)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  sel.append(empty, group('Common', COMMON), group('Other languages, A to Z', others));
  // A pick starts right away, so keys open the list first: on a closed one, each arrow key would be a pick
  sel.onkeydown = (ev) => {
    if (!/^(Arrow.*|Home|End|Page.*|\S)$/.test(ev.key) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    try {
      if (sel.matches(':open')) return;
      sel.showPicker();
      ev.preventDefault();
    } catch { /* older browsers */ }
  };
}

const kindOf = (code) => LANGS[code].name.match(/\((.+)\)/)?.[1] || 'Standard';

// A second list shows up beside it for a language with dialects or scripts
function picker(sel, empty) {
  const kind = sel.cloneNode();
  kind.removeAttribute('id');
  kind.title = kind.ariaLabel = 'Dialect or script';
  kind.hidden = true;
  sel.after(kind);
  fillLangs(sel, empty);
  const pick = {
    get value() { return kind.hidden ? sel.value : kind.value; },
    set value(code) {
      sel.value = baseOf(code);
      const codes = BASES[sel.value] || [];
      kind.hidden = codes.length < 2;
      kind.replaceChildren(...codes.map((c) => new Option(kindOf(c), c)));
      if (!kind.hidden) kind.value = code;
    },
  };
  sel.onchange = () => { pick.value = BASES[sel.value]?.[0] || sel.value; pick.onchange(); };
  kind.onchange = () => pick.onchange();
  return pick;
}
const langPick = picker($('#lang'), new Option('Auto-detect', 'auto'));
const relangPick = picker($('#relang'), new Option('Auto-detect', 'auto'));
fillLangs($('#askLang'), new Option('Another language', ''));

// what the user agreed to or picked is selected on the next visit too
function remember(code) {
  langPick.value = code;
  store.set('picked', code);
}

// ---------- jobs ----------

// one recording or one file at a time; late answers for an older job are ignored by id
let job = null;
let jobId = 0;

function newJob(kind, name, lang) {
  stopPlayback();
  engine?.postMessage({ type: 'abort' });
  settle('pushed', 0);
  settle('lang');
  job = {
    id: ++jobId, kind, name, lang: lang === 'auto' ? null : lang, auto: lang === 'auto',
    words: [], open: [], tail: [], peaks: [], parts: [], samples: 0, done: false,
  };
  $('#name').textContent = name;
  relangPick.value = job.lang || 'auto';
  document.title = name + ' - Simple Transcribe';
  renderAll();
  return job;
}

const stale = (j) => j !== job;

// a finished recording exists only here, until its text or sound is saved
const unsaved = () => job?.kind === 'mic' && !job.saved && (job.done ? job.words.length > 0 : job.stopped);
const mayReplace = () => !unsaved() || confirm('Your recording is not saved. Start over anyway?');

function setLang(j, code) {
  j.lang = code;
  relangPick.value = code;
  textEl.dir = isRtl(code) ? 'rtl' : 'ltr';
  textEl.lang = code.split(/[-_]/)[0];
}

// keeps the sound itself (for playback and re-runs) and one peak per 0.1 s (for the waveform)
function keepAudio(j, pcm) {
  const i16 = new Int16Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    const v = Math.max(-1, Math.min(1, pcm[i]));
    i16[i] = v * 32767;
    const slot = Math.floor((j.samples + i) / 1600);
    const a = Math.abs(v);
    if (!(j.peaks[slot] >= a)) j.peaks[slot] = a;
  }
  j.parts.push(i16);
  j.samples += pcm.length;
}

function view(name) {
  for (const el of stage.children) el.hidden = el.dataset.view !== name;
  $('#result').hidden = name === 'empty' || name === 'ask';
  $('#result').classList.toggle('done', name === 'player');
  document.querySelectorAll('[data-done]').forEach((b) => { b.disabled = name !== 'player'; });
}

function setNote(text, progress) {
  document.querySelectorAll('.note[role]').forEach((el) => { el.textContent = text; });
  $('#progress').classList.toggle('wait', progress === undefined);
  $('#progress i').style.width = progress === undefined ? '' : Math.min(100, progress * 100) + '%';
}

function fail(j, err) {
  if (stale(j)) return;
  console.error(err);
  closeMic();
  reset();
  toast(err.message || 'Something went wrong.');
}

function reset() {
  closeMic();
  stopPlayback();
  engine?.postMessage({ type: 'abort' });
  settle('pushed', 0);
  settle('lang');
  job = null;
  document.title = pageTitle;
  view('empty');
}
const pageTitle = document.title;

// ---------- microphone ----------

let mic = null;

const WORKLET = `registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = []; }
  process([[c]]) {
    if (c) {
      this.buf.push(...c);
      if (this.buf.length >= sampleRate / 25) { this.port.postMessage(Float32Array.from(this.buf)); this.buf = []; }
    }
    return true;
  }
})`;

async function openMic(onPcm) {
  // the model was trained on raw sound; gain control stays on for quiet microphones
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
  const ctx = new AudioContext();
  const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const node = new AudioWorkletNode(ctx, 'mic');
  const resample = resampler(ctx.sampleRate);
  node.port.onmessage = (ev) => onPcm(resample(ev.data));
  ctx.createMediaStreamSource(stream).connect(node);
  if (ctx.state === 'suspended') await ctx.resume();
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  return { stream, ctx, lock };
}

function closeMic() {
  if (!mic) return;
  mic.stream.getTracks().forEach((t) => t.stop());
  mic.ctx.close();
  mic.lock?.release().catch(() => {});
  mic = null;
}

let opening = false;
async function record() {
  if (opening || (job && !job.done) || !mayReplace()) return;
  if (!navigator.mediaDevices?.getUserMedia) return toast('This browser cannot record. You can still open a file.');
  warmUp();
  opening = true;
  let j;
  try {
    mic = await openMic((pcm) => { if (j && !stale(j) && !j.stopped) onMicPcm(j, pcm); });
  } catch (err) {
    return toast(err.name === 'NotFoundError' ? 'No microphone found.' : 'Allow the microphone in your browser to record.');
  } finally {
    opening = false;
  }
  // like recording_2026-12-29_14-30-05, in local time
  j = newJob('mic', 'recording_' + new Date().toLocaleString('sv').replace(' ', '_').replaceAll(':', '-'), langPick.value);
  j.chunks = [];
  $('#liveBtn').hidden = true;
  view('recording');
  setNote('Listening...');
  $('#stopBtn').focus({ preventScroll: true }); // Space or Enter stops
  mic.stream.getAudioTracks()[0].onended = stopRecording; // unplugged

  // recording never waits for a download: the text catches up when the model is ready
  if (!j.auto) startSession(j, j.lang).catch((err) => fail(j, err));
}

function onMicPcm(j, pcm) {
  keepAudio(j, pcm);
  j.chunks.push(pcm);
  feed(j);
  $('#timer').textContent = clock(j.samples / RATE);
  drawLevel(j.peaks);
  if (j.samples > 3 * RATE && j.samples < 3.1 * RATE && !j.peaks.some((p) => p > 0.002)) toast('No sound yet. Check that your microphone is not muted.');
  if (j.auto) checkLang(j).catch((err) => console.warn(err));
}

// starts the live text in this language, or moves it there, from the beginning of the recording
async function startSession(j, code) {
  const run = j.run = (j.run || 0) + 1;
  setLang(j, code);
  await getModel(code);
  if (stale(j) || run !== j.run) return;
  if (j.stopped) return;
  engine.postMessage({ type: 'start', id: j.id, model: LANGS[code].model, lang: code });
  j.live = true;
  j.sent = 0;
  setNote(`Listening in ${LANGS[code].name}`);
  feed(j);
}

// one piece at a time, so a slow device falls behind quietly instead of piling up work
function feed(j) {
  if (!j.live || j.feeding || j.sent >= j.chunks.length) return;
  const next = j.chunks.slice(j.sent, j.sent + 25);
  j.sent += next.length;
  j.feeding = true;
  engine.postMessage({ type: 'audio', id: j.id, pcm: join(next) });
}

// the whole recording in one go
async function transcribeChunks(j, code) {
  j.run = (j.run || 0) + 1;
  j.live = false;
  setLang(j, code);
  await getModel(code);
  if (stale(j)) return;
  j.words = [];
  j.open = j.tail = [];
  renderAll();
  engine.postMessage({ type: 'fileStart', id: j.id, model: LANGS[code].model, lang: code });
  const all = join(j.chunks);
  for (let i = 0; i < all.length && !stale(j); i += 5 * RATE) await pushPcm(j, all.slice(i, i + 5 * RATE), all.length / RATE);
  if (!stale(j)) engine.postMessage({ type: 'fileEnd', id: j.id });
}

async function pushPcm(j, pcm, duration) {
  const pushed = answer('pushed');
  engine.postMessage({ type: 'filePush', id: j.id, pcm });
  const at = await pushed;
  if (stale(j)) return;
  const done = Math.min(0.99, at / duration || 0);
  setNote(`Transcribing in ${LANGS[j.lang].name}: ${Math.round(done * 100)}%`, done);
}

async function checkLang(j) {
  j.step ||= 0;
  if (j.checking || j.step >= CHECKS.length || j.samples > 120 * RATE) return;
  const [sec, sure] = CHECKS[j.step];
  if (j.samples < sec * RATE || j.samples < (j.nextCheck || 0)) return;
  j.checking = true;
  try {
    const speech = speechOnly(join(j.chunks));
    if (speech.length < sec * RATE) { j.nextCheck = j.samples + RATE / 2; return; }
    const found = await detect(speech.subarray(0, sec * RATE), sure);
    if (stale(j) || j.stopped) return;
    j.step++;
    if (!found?.sure) return;
    if (found.code === j.guess?.code || (j.guess && found.p < 0.8)) return;
    j.guess = found;
    const have = await haveModel(found.code);
    if (stale(j) || j.stopped) return;
    $('#liveBtn').hidden = have || found.code === j.lang;
    $('#liveBtn').textContent = `Is this ${LANGS[found.code].name}? See the text live (first time only: ${sizeOf(found.code)})`;
    if (have && found.code !== j.lang) startSession(j, found.code).catch((err) => fail(j, err));
  } finally {
    j.checking = false;
  }
}

// a detector that cannot load must not cost the recording: the user is asked instead
const identifyOrAsk = (chunks) => identify(speechOnly(join(chunks, 60 * RATE))).catch((err) => { console.warn(err); return null; });

async function stopRecording() {
  const j = job;
  if (!mic || !j || j.stopped) return;
  j.stopped = true;
  closeMic();
  view('working');
  $('#workTitle').textContent = 'Finishing your recording';
  setNote('Writing the text...');
  try {
    let code = j.lang;
    if (j.auto && (!code || j.guess.code !== code)) {
      code = await confirmLang(j, j.guess || await identifyOrAsk(j.chunks));
      if (stale(j)) return;
    }
    const left = j.chunks.slice(j.sent);
    if (j.live && code === j.lang && join(left).length < 2 * RATE) {
      if (left.length) engine.postMessage({ type: 'audio', id: j.id, pcm: join(left) });
      engine.postMessage({ type: 'stop', id: j.id });
    } else await transcribeChunks(j, code);
  } catch (err) {
    fail(j, err);
  }
}

// ---------- files ----------

// Streaming resampler to 16 kHz (windowed sinc, exact ratio)
function resampler(from) {
  if (from === RATE) return (a) => a;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const g = gcd(RATE, from);
  const up = RATE / g;
  const down = from / g;
  const cut = Math.min(1, RATE / from) * 0.94;
  const half = Math.ceil(12 / cut);
  const size = half * 2;
  const kernels = new Float32Array(up * size);
  for (let p = 0; p < up; p++) {
    let sum = 0;
    for (let k = 0; k < size; k++) {
      const t = k - half + 1 - p / up;
      const w = 0.5 + 0.5 * Math.cos((Math.PI * t) / half);
      const v = (t === 0 ? cut : Math.sin(Math.PI * cut * t) / (Math.PI * t)) * (Math.abs(t) < half ? w : 0);
      kernels[p * size + k] = v;
      sum += v;
    }
    for (let k = 0; k < size; k++) kernels[p * size + k] /= sum;
  }
  let rest = new Float32Array(half - 1);
  let pos = 0; // next output, in 1/up input samples from the start of rest
  return (a) => {
    const buf = new Float32Array(rest.length + a.length);
    buf.set(rest);
    buf.set(a, rest.length);
    const out = new Float32Array(Math.max(0, Math.ceil(((buf.length - size + 1) * up - pos) / down)));
    let n = 0;
    for (; n < out.length; n++) {
      const i = Math.floor(pos / up);
      const k0 = (pos % up) * size;
      let s = 0;
      for (let k = 0; k < size; k++) s += buf[i + k] * kernels[k0 + k];
      out[n] = s;
      pos += down;
    }
    const used = Math.min(buf.length, Math.floor(pos / up));
    pos -= used * up;
    rest = buf.slice(used);
    return out;
  };
}

function mono(channels) {
  if (channels.length === 1) return channels[0];
  const out = new Float32Array(channels[0].length);
  for (const c of channels) for (let i = 0; i < out.length; i++) out[i] += c[i] / channels.length;
  return out;
}

// 1. Mediabunny reads the file in small pieces, so size does not matter
async function* decodeStream(file, info) {
  const M = await import('../vendor/mediabunny/mediabunny.min.js');
  const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  const track = await input.getPrimaryAudioTrack();
  info.silent = !track && await input.canRead(); // a video without sound
  if (!track || !(await track.canDecode())) return;
  const origin = await input.getFirstTimestamp();
  info.duration = await track.computeDuration() - origin;
  let resample;
  let rate;
  let written = 0; // seconds
  for await (const s of new M.AudioSampleSink(track).samples()) {
    const planes = Array.from({ length: s.numberOfChannels }, (_, planeIndex) => {
      const plane = new Float32Array(s.numberOfFrames);
      s.copyTo(plane, { planeIndex, format: 'f32-planar' });
      return plane;
    });
    if (s.sampleRate !== rate) resample = resampler(rate = s.sampleRate);
    // silence where the file has a hole, so the text stays in sync with the video
    const gap = s.timestamp - origin - written;
    if (gap > 0.1) { yield resample(new Float32Array(Math.round(gap * rate))); written += gap; }
    written += s.numberOfFrames / rate;
    s.close();
    yield resample(mono(planes));
  }
}

// 2. the browser's own decoder, for browsers without WebCodecs
async function* decodeNative(file, info) {
  if (file.size > 300e6) return;
  const audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer());
  info.duration = audio.duration;
  yield mono(Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i)));
}

// 3. FFmpeg, for everything else
async function* decodeFfmpeg(file, info) {
  info.ffmpeg = true;
  const w = new Worker('assets/js/ffmpeg.min.js' + V);
  try {
    setNote('Preparing this file type...');
    const pcm = await new Promise((resolve, reject) => {
      info.cancel = () => resolve(new ArrayBuffer(0));
      w.onerror = () => reject(new Error('Could not read this file.'));
      w.onmessage = ({ data }) => {
        if (data.error) reject(new Error('Could not read this file.'));
        else if (data.pcm) resolve(data.pcm);
        else if (data.progress > 0 && data.progress <= 1) setNote('Reading the sound...', data.progress);
      };
      w.postMessage(file);
    });
    const i16 = new Int16Array(pcm);
    info.duration = i16.length / RATE;
    for (let i = 0; i < i16.length; i += RATE * 5) yield Float32Array.from(i16.subarray(i, i + RATE * 5), (v) => v / 32768);
  } finally {
    w.terminate();
  }
}

// 5 second pieces from the first decoder that can read the file
async function* decode(file, info) {
  for (const decoder of [decodeStream, decodeNative, decodeFfmpeg]) {
    let any = false;
    let chunks = [];
    let size = 0;
    try {
      for await (const pcm of decoder(file, info)) {
        chunks.push(pcm);
        size += pcm.length;
        if (size < 5 * RATE) continue;
        const all = join(chunks);
        any = true;
        for (let i = 0; i < all.length; i += 5 * RATE) yield all.slice(i, i + 5 * RATE);
        chunks = [];
        size = 0;
      }
    } catch (err) {
      console.warn(decoder.name, err);
      // a damaged ending still gives the text up to there
      if (!any && !size && decoder === decodeFfmpeg) throw err;
    }
    if (size) yield join(chunks);
    if (any || size || info.silent) return;
  }
}

async function openFile(file, lang = langPick.value) {
  if (!file) return;
  if (mic || opening) return toast('Stop the recording first.');
  if (/^(image|text)\/|pdf|zip|msword|officedocument/.test(file.type)) return toast('This is not an audio or video file.');
  if (!mayReplace()) return;
  const j = newJob('file', file.name, lang);
  j.file = file;
  const info = {};
  view('working');
  $('#workTitle').textContent = file.name;
  setNote('Opening the file...');
  warmUp();
  setupMedia(j, file);

  const pieces = decode(file, info);
  j.cancel = () => info.cancel?.();
  try {
    // auto-detect listens to the first 30 seconds of speech
    const head = [];
    if (j.auto) {
      let n = 0;
      while (n < 30 * RATE && head.length < 60) {
        const { value, done } = await pieces.next();
        if (stale(j)) return;
        if (done) break;
        head.push(value);
        n += speechOnly(value).length;
      }
      if (head.length) {
        setNote('Finding the language...');
        const code = await confirmLang(j, await identifyOrAsk(head));
        if (stale(j)) return;
        setLang(j, code);
      }
    } else setLang(j, j.lang);

    if (head.length || !j.auto) {
      await getModel(j.lang);
      if (stale(j)) return;
      engine.postMessage({ type: 'fileStart', id: j.id, model: LANGS[j.lang].model, lang: j.lang });
      setNote('Transcribing...', 0);
    }

    const push = (pcm) => { keepAudio(j, pcm); return pushPcm(j, pcm, info.duration); };
    for (const pcm of head) { await push(pcm); if (stale(j)) return; }
    for await (const pcm of pieces) { if (stale(j)) return; await push(pcm); if (stale(j)) return; }

    if (!j.samples) throw new Error('No sound found in this file.');
    j.ffmpeg = info.ffmpeg;
    await j.media;
    if (stale(j)) return;
    engine.postMessage({ type: 'fileEnd', id: j.id });
  } catch (err) {
    fail(j, err);
  } finally {
    pieces.return(); // stops reading when cancelled
  }
}

// ---------- transcript ----------

let timed = false;
let spans = []; // one per word of job.words, null for breaks
let block = null; // paragraph being filled
let liveEl = null; // words that can still change

const isBreak = (w) => /^\n+$/.test(w.text);
const endsSentence = (w) => /[.!?…。！？؟۔।]["'”’»)]*$/.test(w.text);

function onEvents(j, m) {
  if (m.reset) { j.words = []; j.open = []; j.tail = []; renderAll(); }
  for (const e of m.events) {
    if (e.type === 'commit') {
      j.words.push(...e.words);
      j.open = j.tail = [];
      renderNew();
    } else if (e.type === 'replace') {
      j.words = e.words;
      j.open = j.tail = [];
      renderAll();
    } else if (e.type === 'partial') {
      j.open = e.open;
      j.tail = e.tail;
    }
  }
  renderLive();
  if (m.heard) { j.feeding = false; if (!j.stopped) feed(j); }
}

function newBlock(w) {
  block = document.createElement('p');
  if (timed) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stamp';
    b.dataset.t = w.start;
    b.textContent = clock(w.start);
    block.append(b, document.createElement('span'));
  }
  block.words = 0;
  textEl.append(block);
}

const inside = () => (timed ? block.lastChild : block);

function addWord(w, cls) {
  const span = document.createElement('span');
  span.className = cls;
  span.textContent = w.text;
  if (block.words++ && !w.join) inside().append(' ');
  inside().append(span);
  return span;
}

function renderNew() {
  liveEl?.remove();
  liveEl = null;
  const { words } = job;
  for (let i = spans.length; i < words.length; i++) {
    const w = words[i];
    if (isBreak(w)) { spans.push(null); block = null; continue; }
    const prev = words[i - 1];
    if (timed && block && prev && (endsSentence(prev) || w.start - prev.end > 1.2)) block = null;
    if (!block) newBlock(w);
    const span = addWord(w, 'w');
    span.dataset.i = i;
    spans.push(span);
  }
}

function renderLive() {
  const { open, tail } = job;
  liveEl?.remove();
  liveEl = null;
  const list = [...open, ...tail].filter((w) => !isBreak(w));
  if (list.length) {
    if (!job.words.length) textEl.textContent = '';
    if (!block?.isConnected) newBlock(list[0]);
    liveEl = document.createElement('span');
    if (block.words && !list[0].join) liveEl.append(' ');
    list.forEach((w, i) => {
      const s = document.createElement('span');
      if (i >= open.length) s.className = 'tail';
      s.textContent = (i && !w.join ? ' ' : '') + w.text;
      liveEl.append(s);
    });
    inside().append(liveEl);
  }
  if (!list.length && !job.words.length) placeholder();
  else textEl.querySelector('.wait')?.remove();
  if (!job.done && follow) textEl.scrollTop = textEl.scrollHeight;
}

function placeholder() {
  textEl.textContent = '';
  block = null;
  const p = document.createElement('p');
  p.className = 'wait';
  p.dir = 'ltr';
  p.textContent = job.done ? 'No speech found. If somebody does speak, pick the language above and try again.' : 'Your text appears here.';
  textEl.append(p);
}

function renderAll() {
  textEl.textContent = '';
  textEl.classList.toggle('timed', timed);
  spans = [];
  block = liveEl = null;
  follow = true;
  renderNew();
  renderLive();
}

let follow = true;
textEl.addEventListener('scroll', () => { follow = textEl.scrollTop + textEl.clientHeight >= textEl.scrollHeight - 40; });

function finish(j) {
  j.done = true;
  j.words = j.words.filter((w) => w.text);
  $('#timer').textContent = clock(0);
  if (j.kind === 'mic' || j.ffmpeg || !j.playable) useOwnAudio(j);
  j.chunks = j.kind === 'mic' ? j.chunks : null;
  $('#saveAudio').hidden = j.kind !== 'mic';
  view('player');
  showMedia(j);
  renderAll();
  textEl.scrollTop = 0;
}

// ---------- playback ----------

function wavOf(j) {
  const h = new DataView(new ArrayBuffer(44));
  const tag = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  const bytes = j.samples * 2;
  tag(0, 'RIFF'); h.setUint32(4, 36 + bytes, true); tag(8, 'WAVEfmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  tag(36, 'data'); h.setUint32(40, bytes, true);
  return new Blob([h, ...j.parts], { type: 'audio/wav' });
}

function setSource(blob) {
  if (media.src) URL.revokeObjectURL(media.src);
  media.src = URL.createObjectURL(blob);
}

function setupMedia(j, file) {
  j.media = new Promise((resolve) => {
    media.onloadedmetadata = () => { j.playable = true; resolve(); };
    media.onerror = resolve;
    setTimeout(resolve, 4000);
  });
  setSource(file);
}

// the sound the engine heard, when the browser cannot play the file itself
function useOwnAudio(j) {
  media.onloadedmetadata = media.onerror = null;
  setSource(wavOf(j));
  j.video = false;
}

function showMedia(j) {
  media.hidden = j.video === false || !media.videoWidth;
  showSubtitles(!media.hidden);
  media.playbackRate = 1;
  $('#speed').textContent = '1x';
  drawWave();
  updateTime();
}

// the same lines as the SRT file, on top of the video
let track;
let captions = true;
function showSubtitles(on) {
  $('#ccBtn').hidden = !on;
  if (track) while (track.cues?.length) track.removeCue(track.cues[0]);
  if (!on) return;
  track ||= media.addTextTrack('subtitles', 'Subtitles');
  track.mode = 'hidden'; // cues can only be changed while the track is on
  while (track.cues?.length) track.removeCue(track.cues[0]);
  cues().forEach((c) => {
    const cue = new VTTCue(c.start, c.end, c.text);
    cue.line = -2; // a little above the edge
    track.addCue(cue);
  });
  track.mode = captions ? 'showing' : 'hidden';
}

function stopPlayback() {
  job?.cancel?.();
  media.pause();
  if (media.src) {
    URL.revokeObjectURL(media.src);
    media.removeAttribute('src');
    media.load();
  }
}

const togglePlay = () => (media.paused ? media.play().catch(() => {}) : media.pause());
const total = () => (job ? job.samples / RATE : 0);

function seek(t, play) {
  media.currentTime = Math.max(0, Math.min(t, total()));
  if (play) media.play().catch(() => {});
}

let nowEl;
function updateTime() {
  if (!job?.done) return;
  const t = media.currentTime;
  $('#time').textContent = clock(t) + ' / ' + clock(total());
  drawWave();
  const { words } = job;
  let lo = 0;
  let hi = words.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (words[mid].start <= t + 0.02) lo = mid + 1; else hi = mid; }
  while (lo && !spans[lo - 1]) lo--;
  const el = t > 0 ? spans[lo - 1] : null;
  if (el === nowEl) return;
  nowEl?.classList.remove('now');
  nowEl = el;
  if (!el) return;
  el.classList.add('now');
  if (!media.paused) {
    const box = textEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < box.top || r.bottom > box.bottom - 20) textEl.scrollTop += r.top - box.top - 60;
  }
}

function tick() {
  updateTime();
  if (!media.paused) requestAnimationFrame(tick);
}

media.addEventListener('play', () => { stage.classList.add('playing'); tick(); });
media.addEventListener('pause', () => { stage.classList.remove('playing'); updateTime(); });
media.addEventListener('seeked', updateTime);

// ---------- drawing ----------

function canvas(el) {
  const dpr = devicePixelRatio || 1;
  const w = el.clientWidth;
  const h = el.clientHeight;
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
  }
  const c = el.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return [c, w, h];
}

function bar(c, x, h, v) {
  const len = Math.max(3, v * h);
  c.beginPath();
  c.roundRect(x, (h - len) / 2, 3, len, 1.5);
  c.fill();
}

const loud = (v) => Math.min(1, Math.sqrt(v || 0) * 1.15);

// the last seconds of the microphone, newest on the right
function drawLevel(peaks) {
  const [c, w, h] = canvas($('#level'));
  const n = Math.floor(w / 6);
  c.fillStyle = '#3ecf9f';
  for (let i = 0; i < n; i++) {
    const v = peaks[peaks.length - n + i];
    c.globalAlpha = v === undefined ? 0.2 : 0.35 + 0.65 * (i / n);
    bar(c, i * 6, h, loud(v));
  }
}

function drawWave() {
  const [c, w, h] = canvas($('#wave'));
  const n = Math.floor(w / 5);
  const { peaks } = job;
  const at = total() ? (media.currentTime / total()) * n : 0;
  for (let i = 0; i < n; i++) {
    const from = Math.floor((i * peaks.length) / n);
    const to = Math.max(from + 1, Math.floor(((i + 1) * peaks.length) / n));
    let v = 0;
    for (let k = from; k < to; k++) v = Math.max(v, peaks[k] || 0);
    c.fillStyle = i < at ? '#3ecf9f' : '#4a4e58';
    bar(c, i * 5, h, loud(v));
  }
}

// ---------- copy and download ----------

function plainText() {
  let out = '';
  let fresh = true;
  for (const w of job.words) {
    if (isBreak(w)) { out += '\n\n'; fresh = true; continue; }
    out += (fresh || w.join ? '' : ' ') + w.text;
    fresh = false;
  }
  return out.trim();
}

function timedText() {
  return [...textEl.querySelectorAll('p')].map((p) => `[${p.firstChild.textContent}] ${p.lastChild.textContent}`).join('\n');
}
const currentText = () => (timed ? timedText() : plainText());

// subtitle lines: up to 80 letters or 6 seconds, broken at sentence ends and pauses
function cues() {
  const list = [];
  let cue = null;
  let prev;
  for (const w of job.words) {
    if (isBreak(w)) { cue = null; continue; }
    if (!cue || cue.text.length + w.text.length > 80 || w.end - cue.start > 6 || (w.start - prev.end > 0.8 && cue.text.length > 12) || w.start - prev.end > 2 || (endsSentence(prev) && cue.text.length > 12)) {
      list.push(cue = { start: w.start, end: w.end, text: w.text });
    } else {
      cue.text += (w.join ? '' : ' ') + w.text;
      cue.end = w.end;
    }
    prev = w;
  }
  // very short lines stay long enough to read
  list.forEach((c, i) => { c.end = Math.max(c.end, Math.min(c.start + 1, list[i + 1]?.start ?? Infinity)); });
  return list;
}

const stamp = (s, dot) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', dot);
const FORMATS = {
  txt: () => currentText() + '\n',
  srt: () => cues().map((c, i) => `${i + 1}\n${stamp(c.start, ',')} --> ${stamp(c.end, ',')}\n${c.text}\n`).join('\n'),
  vtt: () => 'WEBVTT\n\n' + cues().map((c) => `${stamp(c.start, '.')} --> ${stamp(c.end, '.')}\n${c.text}\n`).join('\n'),
};

function download(blob, ext) {
  job.saved = true;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = job.name.replace(/\.[^.]+$/, '').replace(/\s+/g, '_') + '.' + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

async function copy() {
  const text = currentText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  job.saved = true;
  toast('Text copied.');
}

// ---------- page ----------

if (LANGS[store.get('picked')]) langPick.value = store.get('picked');
langPick.onchange = () => { remember(langPick.value); prepare(langPick.value); };

// wrong language? run the same sound again in the right one
relangPick.onchange = async () => {
  const lang = relangPick.value;
  if (lang !== 'auto') remember(lang);
  const old = job;
  if (old.kind === 'file') return openFile(old.file, lang);
  const j = newJob('mic', old.name, lang);
  Object.assign(j, { chunks: old.chunks, parts: old.parts, peaks: old.peaks, samples: old.samples, stopped: true });
  view('working');
  $('#workTitle').textContent = 'Writing it again';
  setNote('Writing the text...');
  try {
    if (j.auto) {
      j.lang = await confirmLang(j, await identifyOrAsk(j.chunks));
      if (stale(j)) return;
    }
    await transcribeChunks(j, j.lang);
  } catch (err) {
    fail(j, err);
  }
};

$('#recordBtn').onclick = record;
$('#stopBtn').onclick = stopRecording;
$('#fileBtn').onclick = () => $('#fileInput').click();
$('#fileInput').onchange = (ev) => { openFile(ev.target.files[0]); ev.target.value = ''; };
$('#cancelBtn').onclick = $('#askCancel').onclick = () => { if (mayReplace()) reset(); };
$('#askLang').onchange = async () => {
  const codes = BASES[$('#askLang').value];
  if (!codes) return;
  if (codes.length < 2) return settle('lang', codes[0]);
  // the kinds of a language share one model, so it can load while the user picks one
  await offer(`Which ${nameOf(baseOf(codes[0]))}?`, codes);
  document.querySelectorAll('#askPicks button').forEach((b, i) => { b.textContent = kindOf(codes[i]); });
  prepare(codes[0]);
};
$('#liveBtn').onclick = () => { $('#liveBtn').hidden = true; remember(job.guess.code); startSession(job, job.guess.code).catch((err) => fail(job, err)); };
$('#newBtn').onclick = () => { if (!mayReplace()) return; reset(); stage.scrollIntoView({ block: 'nearest' }); };
$('#playBtn').onclick = togglePlay;
media.onclick = togglePlay;
$('#speed').onclick = () => {
  const next = { 1: 1.25, 1.25: 1.5, 1.5: 2, 2: 0.75, 0.75: 1 }[media.playbackRate] || 1;
  media.playbackRate = next;
  $('#speed').textContent = next + 'x';
};
media.volume = 0.5;
$('#volume').hidden = media.volume !== 0.5; // iPhones only let a page mute
media.volume = 1;
$('#volume').oninput = (ev) => { media.volume = ev.target.value; media.muted = false; };
const silent = () => media.muted || !media.volume;
$('#muteBtn').onclick = () => {
  media.muted = !silent();
  if (!media.volume) media.volume = 1;
};
media.addEventListener('volumechange', () => {
  $('#muteBtn').setAttribute('aria-pressed', silent());
  $('#volume').value = silent() ? 0 : media.volume;
});
$('#volume').onpointerup = (ev) => ev.target.blur(); // gives the keyboard shortcuts back
$('#ccBtn').onclick = (ev) => {
  captions = !captions;
  track.mode = captions ? 'showing' : 'hidden';
  ev.currentTarget.setAttribute('aria-pressed', captions);
};
$('#wave').onpointerdown = (ev) => {
  const r = ev.currentTarget.getBoundingClientRect();
  seek(((ev.clientX - r.left) / r.width) * total());
};
$('#timesBtn').onclick = (ev) => {
  timed = !timed;
  ev.currentTarget.setAttribute('aria-pressed', timed);
  if (job) renderAll();
};
$('#copyBtn').onclick = copy;
$('#saveAudio').onclick = () => download(wavOf(job), 'wav');
document.querySelectorAll('[data-format]').forEach((b) => {
  b.onclick = () => download(new Blob([FORMATS[b.dataset.format]()], { type: 'text/plain;charset=utf-8' }), b.dataset.format);
});
textEl.addEventListener('click', (ev) => {
  if (!job?.done || String(getSelection())) return; // selecting text is not a click
  const { i, t } = ev.target.dataset;
  if (i) seek(job.words[i].start, true);
  else if (t) seek(+t, true);
});

// drop and paste
let drag = 0;
const hasFiles = (ev) => ev.dataTransfer?.types.includes('Files');
addEventListener('dragenter', (ev) => { if (hasFiles(ev)) { drag++; document.body.classList.add('dragging'); } });
addEventListener('dragleave', (ev) => { if (hasFiles(ev) && --drag <= 0) { drag = 0; document.body.classList.remove('dragging'); } });
addEventListener('dragover', (ev) => { if (hasFiles(ev)) ev.preventDefault(); });
addEventListener('drop', (ev) => {
  if (!hasFiles(ev)) return;
  ev.preventDefault();
  drag = 0;
  document.body.classList.remove('dragging');
  openFile(ev.dataTransfer.files[0]);
});
addEventListener('paste', (ev) => { if (ev.clipboardData?.files[0]) openFile(ev.clipboardData.files[0]); });

addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || isTyping(ev.target)) return;
  const key = ev.key.toLowerCase();
  const done = job?.done;
  if (key === 'r') { if (mic) stopRecording(); else record(); }
  else if (key === 'o' && !mic) $('#fileInput').click();
  else if (key === ' ' && done && !ev.target.closest('button, summary, a')) togglePlay();
  else if (key === 'arrowleft' && done) seek(media.currentTime - 5);
  else if (key === 'arrowright' && done) seek(media.currentTime + 5);
  else if (key === 'c' && done) copy();
  else if (key === 't' && done) $('#timesBtn').click();
  else return;
  ev.preventDefault();
});

addEventListener('resize', () => { if (job?.done) drawWave(); });
addEventListener('beforeunload', (ev) => { if (mic || unsaved()) ev.preventDefault(); });

// get the engine ready as soon as somebody is about to use it
let touched = false;
for (const type of ['pointerenter', 'pointerdown', 'focusin']) {
  stage.addEventListener(type, () => { touched = true; warmUp(); }, { once: true });
}

// The worker adds the headers for threads. One quiet reload on the first visit, unless the page is already in use.
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    if (crossOriginIsolated || touched || job || scrollY > 200) return;
    try {
      if (sessionStorage.getItem('isolated')) return;
      sessionStorage.setItem('isolated', '1');
    } catch { return; }
    location.reload();
  }).catch((err) => console.warn(err));
}

view('empty');