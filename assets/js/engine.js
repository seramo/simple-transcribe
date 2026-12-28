'use strict';

// Speech engine worker around tinyasr (WebAssembly, https://github.com/dkaraush/tinyasr).
// The page starts two of these: one transcribes, the other one detects the spoken language.

let x; // wasm exports
let MEM;
let helpers = 0;
let ctl, runTask;

const mem = () => new Uint8Array(MEM.buffer);

function str(p) {
  if (!p) return null;
  const m = mem();
  let e = p;
  while (m[e]) e++;
  return new TextDecoder().decode(m.slice(p, e));
}

const put = (bytes) => {
  const p = x.tinyasr_alloc(bytes.length);
  mem().set(bytes, p);
  return [p, bytes.length];
};
const free = ([p, n]) => x.tinyasr_dealloc(p, n);

function withPcm(a, fn) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try { return fn(p, a.length); } finally { x.tinyasr_dealloc(p, a.length * 4); }
}

// ---------- threads ----------

const SPIN = 2000; // checks before sleeping, the next step usually comes within microseconds

function parallelFor(n, task, ctx) {
  ctl[1] = n; ctl[4] = task; ctl[5] = ctx;
  Atomics.store(ctl, 2, 0);
  Atomics.store(ctl, 3, 0);
  Atomics.add(ctl, 0, 1);
  Atomics.notify(ctl, 0);
  for (;;) {
    const i = Atomics.add(ctl, 2, 1);
    if (i >= n) break;
    runTask(task, ctx, i);
  }
  for (let k = 0, done; (done = Atomics.load(ctl, 3)) < helpers; k++) if (k > SPIN) Atomics.wait(ctl, 3, done, 1);
}

// Runs inside each helper thread: same module, shared memory, own stack
function helperMain() {
  onmessage = (ev) => {
    const w = ev.data;
    const env = { memory: w.memory, now: () => performance.now() / 1000, parallel_for: () => { throw new Error('nested parallel step'); } };
    const e = new WebAssembly.Instance(w.mod, { env }).exports;
    e.__stack_pointer.value = w.top;
    e.__wasm_init_tls(w.tls);
    postMessage('up');
    const ctl = w.ctl;
    let seen = 0;
    for (;;) {
      for (let k = 0; Atomics.load(ctl, 0) === seen; k++) if (k > w.spin) Atomics.wait(ctl, 0, seen);
      seen = Atomics.load(ctl, 0);
      const n = ctl[1], task = ctl[4], ctx = ctl[5];
      for (;;) {
        const i = Atomics.add(ctl, 2, 1);
        if (i >= n) break;
        e.tinyasr_web_task(task, ctx, i);
      }
      Atomics.add(ctl, 3, 1);
      Atomics.notify(ctl, 3);
    }
  };
}

async function startThreaded(m) {
  const list = [];
  const src = URL.createObjectURL(new Blob(['(' + helperMain + ')()'], { type: 'text/javascript' }));
  let timer;
  try {
    MEM = new WebAssembly.Memory({ initial: 1024, maximum: 16384, shared: true });
    ctl = new Int32Array(new SharedArrayBuffer(64)); // step, count, next task, helpers done, task, ctx
    const mod = new WebAssembly.Module(m.mt);
    const ex = new WebAssembly.Instance(mod, { env: { memory: MEM, now: () => performance.now() / 1000, parallel_for: parallelFor } }).exports;
    runTask = ex.tinyasr_web_task;
    const STACK = 1 << 20;
    await new Promise((resolve, reject) => {
      let up = 0;
      timer = setTimeout(() => reject(new Error('helper startup timed out')), 10000);
      for (let k = 1; k < m.threads; k++) {
        const w = new Worker(src);
        list.push(w);
        w.onerror = w.onmessageerror = (e) => { e.preventDefault(); reject(e); };
        w.onmessage = () => { if (++up === m.threads - 1) resolve(); };
        w.postMessage({ mod, memory: MEM, ctl, top: ex.tinyasr_alloc(STACK) + STACK, tls: ex.tinyasr_alloc(ex.__tls_size.value), spin: SPIN });
      }
    });
    helpers = list.length;
    return ex;
  } catch (err) {
    list.forEach((w) => w.terminate());
    console.warn('Using one thread:', err);
  } finally {
    clearTimeout(timer);
    URL.revokeObjectURL(src);
  }
}

async function start(m) {
  if (m.mt && m.threads > 1) x = await startThreaded(m);
  if (x) return;
  x = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), { env: { now: () => performance.now() / 1000 } }).exports;
  MEM = x.memory;
}

// ---------- transcription ----------

const LIVE_BEAM = 1; // fastest
const FILE_BEAM = 4; // a bit slower, fewer mistakes
const models = {};
let vad, para;
let live = 0; // microphone session
let file = 0; // file being transcribed

function loadModel(name, buf) {
  if (models[name]) return;
  const a = put(new Uint8Array(buf));
  const v = put(vad);
  const err = x.tinyasr_alloc(256);
  const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
  free(a);
  free(v);
  const text = str(err);
  x.tinyasr_dealloc(err, 256);
  if (!m) throw new Error(text || 'could not load ' + name);
  if (para) {
    const p = put(para);
    const e = x.tinyasr_alloc(256);
    x.tinyasr_set_para(m, p[0], p[1], e, 256);
    free(p);
    x.tinyasr_dealloc(e, 256);
  }
  if (helpers) x.tinyasr_set_parallel_for(m, x.tinyasr_web_parallel_for(), 0, helpers + 1);
  models[name] = m;
}

// A session or a file always takes exactly one language
function create(lang, make) {
  const l = put(new TextEncoder().encode(lang + '\0'));
  const err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  const p = make(l[0], err, 512);
  const text = str(err);
  free(l);
  x.tinyasr_dealloc(err, 512);
  if (!p) throw new Error(text || 'could not start');
  return p;
}

function abort() {
  if (live) x.tinyasr_session_free(live);
  if (file) x.tinyasr_file_free(file);
  live = file = 0;
}

function drainFile(id) {
  for (let r; (r = x.tinyasr_file_next(file));) {
    postMessage({ type: 'events', id, events: [{ type: 'commit', words: JSON.parse(str(r)) }] });
  }
}

const handlers = {
  async init(m) {
    await start(m);
    vad = m.vad && new Uint8Array(m.vad);
    para = m.para && new Uint8Array(m.para);
    if (m.lid) loadLid(new Uint8Array(m.lid));
    postMessage({ type: 'ready', langs: lidLangs, threads: helpers + 1 });
  },
  model(m) {
    loadModel(m.name, m.buf);
    postMessage({ type: 'model', name: m.name });
  },
  abort,

  // microphone, with live text
  start(m) {
    abort();
    live = create(m.lang, (l, err, n) => x.tinyasr_session_new(models[m.model], l, x.tinyasr_clock(), LIVE_BEAM, 0, err, n));
    postMessage({ type: 'events', id: m.id, reset: true, events: [] });
  },
  audio(m) {
    const events = live ? JSON.parse(str(withPcm(m.pcm, (p, n) => x.tinyasr_session_push(live, p, n)))) : [];
    postMessage({ type: 'events', id: m.id, heard: true, events });
  },
  stop(m) {
    if (live) postMessage({ type: 'events', id: m.id, events: JSON.parse(str(x.tinyasr_session_finish(live))) });
    abort();
    postMessage({ type: 'done', id: m.id });
  },

  // files: pushed piece by piece, so long videos never sit in memory. Much faster than the live session.
  fileStart(m) {
    abort();
    file = create(m.lang, (l, err, n) => x.tinyasr_file_new(models[m.model], l, FILE_BEAM, err, n));
  },
  filePush(m) {
    if (file) {
      withPcm(m.pcm, (p, n) => x.tinyasr_file_push(file, p, n));
      drainFile(m.id);
    }
    postMessage({ type: 'pushed', id: m.id, at: file ? x.tinyasr_file_position(file) : 0 });
  },
  fileEnd(m) {
    if (!file) return;
    x.tinyasr_file_finish(file);
    drainFile(m.id);
    abort();
    postMessage({ type: 'done', id: m.id });
  },

  detect(m) {
    postMessage({ type: 'probs', id: m.id, probs: detect(m.pcm) });
  },
};

// ---------- language detection ----------

let lid, lidLangs;

function loadLid(bytes) {
  const p = x.tinylid_alloc(bytes.length);
  mem().set(bytes, p);
  lid = x.tinylid_load(p, bytes.length);
  x.tinylid_dealloc(p, bytes.length);
  if (helpers) x.tinylid_set_parallel_for(lid, x.tinyasr_web_parallel_for(), 0, helpers + 1);
  lidLangs = Array.from({ length: x.tinylid_num_languages(lid) }, (_, i) => str(x.tinylid_language(lid, i)));
}

function detect(a) {
  const n = lidLangs.length;
  const p = x.tinylid_alloc(a.length * 4);
  const o = x.tinylid_alloc(n * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  const rc = (helpers ? x.tinylid_predict_parallel : x.tinylid_predict)(lid, p, a.length, 16000, 0, o);
  const probs = new Float32Array(MEM.buffer, o, n).slice();
  x.tinylid_dealloc(p, a.length * 4);
  x.tinylid_dealloc(o, n * 4);
  return rc === 0 ? probs : null;
}

// init is async, so messages wait for each other
let queue = Promise.resolve();
onmessage = (ev) => {
  queue = queue.then(() => handlers[ev.data.type](ev.data)).catch((err) => {
    postMessage({ type: 'error', id: ev.data.id, name: ev.data.name, text: String(err?.message || err) });
  });
};