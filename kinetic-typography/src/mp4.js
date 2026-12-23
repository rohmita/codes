// mp4.js: merender film frame demi frame menjadi MP4 (WebCodecs + mp4-muxer), tanpa merekam layar.
const MP4 = {
  fps: 30, rate: 48000, ok: () => 'VideoEncoder' in window && 'VideoFrame' in window,
  async codecs(w, h) {
    let video, audio;
    for (const [codec, box] of [['avc1.640028', 'avc'], ['avc1.4D0028', 'avc'], ['avc1.42E028', 'avc'], ['vp09.00.40.08', 'vp9'], ['av01.0.08M.08', 'av1']]) {
      const c = { codec, width: w, height: h, bitrate: h > 800 ? 10e6 : 5e6, framerate: MP4.fps, ...(box === 'avc' ? { avc: { format: 'avc' } } : {}) };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { video = { c, box }; break; } } catch { }
    }
    if ('AudioEncoder' in window) for (const [codec, box] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      const c = { codec, sampleRate: MP4.rate, numberOfChannels: 2, bitrate: 192000 };
      try { if ((await AudioEncoder.isConfigSupported(c)).supported) { audio = { c, box }; break; } } catch { }
    }
    return { video, audio };
  },
  // draw(T) menggambar satu frame ke canvas; sound = AudioBuffer mulai dari detik `from`
  async make({ canvas, draw, sound, from, to, codecs, progress, stopped }) {
    const { video, audio } = codecs, w = canvas.width, h = canvas.height, n = Math.round((to - from) * MP4.fps), target = new Mp4Muxer.ArrayBufferTarget(), withSound = audio && sound; let fail = null;
    const mux = new Mp4Muxer.Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: video.box, width: w, height: h, frameRate: MP4.fps }, ...(withSound ? { audio: { codec: audio.box, numberOfChannels: 2, sampleRate: MP4.rate } } : {}) });
    const err = e => { fail = fail || e; }, V = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: err }); V.configure(video.c); let A;
    const breathe = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r(); }; m.port2.postMessage(0); }), room = async (e, q) => { while (e.encodeQueueSize > q && !fail && !stopped()) await new Promise(r => setTimeout(r, 4)); };
    try {
      if (withSound) {
        A = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: err }); A.configure(audio.c);
        const L = sound.getChannelData(0), R = sound.getChannelData(Math.min(1, sound.numberOfChannels - 1)), len = Math.min(L.length, Math.round((to - from) * MP4.rate)), B = 4800;
        for (let i = 0; i < len && !fail && !stopped(); i += B) { const k = Math.min(B, len - i), d = new Float32Array(k * 2); d.set(L.subarray(i, i + k)); d.set(R.subarray(i, i + k), k); const a = new AudioData({ format: 'f32-planar', sampleRate: MP4.rate, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / MP4.rate * 1e6), data: d }); A.encode(a); a.close(); await room(A, 40); }
      }
      let last = 0; for (let i = 0; i < n && !fail && !stopped(); i++) {
        draw(from + i / MP4.fps); const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / MP4.fps), duration: Math.round(1e6 / MP4.fps), alpha: 'discard' }); V.encode(f, { keyFrame: i % (MP4.fps * 2) === 0 }); f.close(); await room(V, 6);
        if (performance.now() - last > 60) { last = performance.now(); progress((i + 1) / n); await breathe(); }
      }
      if (fail) throw fail; if (stopped()) return null;
      await V.flush(); if (A) await A.flush(); if (fail) throw fail; mux.finalize(); progress(1);
      return new Blob([target.buffer], { type: 'video/mp4' });
    } finally { for (const e of [V, A]) if (e && e.state !== 'closed') e.close(); }
  },
};
