'use strict';

// Fallback worker for files the browser cannot decode itself (AVI, WMV, FLV, AC3, DTS, AMR...).
// Turns any audio or video file into 16 kHz mono samples with FFmpeg.

importScripts('../vendor/ffmpeg/ffmpeg-core.js');

onmessage = async (ev) => {
  try {
    const res = await fetch('../vendor/ffmpeg/ffmpeg-core.wasm.gz');
    if (!res.ok) throw new Error('ffmpeg: ' + res.status);
    let wasm = await res.arrayBuffer();
    // some servers unpack .gz files on their own
    if (new Uint8Array(wasm, 0, 1)[0] === 0x1f) {
      wasm = await new Response(new Blob([wasm]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    // the core takes the address of its wasm in this odd way
    const wasmURL = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
    const core = await createFFmpegCore({ mainScriptUrlOrBlob: '#' + btoa(JSON.stringify({ wasmURL })) });
    URL.revokeObjectURL(wasmURL);
    core.setLogger(() => {});
    core.setProgress(({ progress }) => postMessage({ progress }));
    core.FS.mkdir('/in');
    core.FS.mount(core.FS.filesystems.WORKERFS, { blobs: [{ name: 'input', data: ev.data }] }, '/in');
    core.exec('-i', '/in/input', '-vn', '-sn', '-dn', '-ac', '1', '-af', 'aresample=16000:async=1:first_pts=0', '-f', 's16le', '/out');
    let pcm;
    try { pcm = core.FS.readFile('/out'); } catch { pcm = new Uint8Array(0); }
    postMessage({ pcm: pcm.buffer }, [pcm.buffer]);
  } catch (err) {
    postMessage({ error: String(err?.message || err) });
  }
};