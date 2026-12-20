// js/audio-engine.js — ui-themes Procedural Web Audio Synthesizer
// Zero binary assets; scheduled directly on Web Audio's render quantum.

export class ThemeAudioEngine {
  #ctx = null;
  #noiseBuf = null;
  #muted = false;
  #sounds;
  #fallback;

  /** @param {object} manifest themes/manifest.json, which carries every theme's cues. */
  constructor(manifest) {
    this.#sounds = new Map(manifest.themes.map((t) => [t.id, t.sound]));
    this.#fallback = manifest.defaultSound;
  }

  setMuted(muted) {
    this.#muted = Boolean(muted);
  }

  isMuted() {
    return this.#muted;
  }

  unlock(sessionType = 'transient') {
    if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
      try {
        navigator.audioSession.type = sessionType;
      } catch {
        // Unsupported session value or restricted context
      }
    }

    if (!this.#ctx) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return false;

      this.#ctx = new AC({ latencyHint: 'interactive' });
      this.#noiseBuf = this.#buildNoiseBuffer(this.#ctx);

      this.#ctx.addEventListener('statechange', () => {
        if (this.#ctx?.state === 'interrupted') {
          this.#ctx.resume().catch(() => {});
        }
      });
    }

    if (this.#ctx.state !== 'running') {
      this.#ctx.resume().catch(() => {});
    }
    return true;
  }

  play(themeId, cueName) {
    if (this.#muted || !this.#ctx) return;

    if (this.#ctx.state === 'suspended' || this.#ctx.state === 'interrupted') {
      this.#ctx.resume().then(() => this.play(themeId, cueName)).catch(() => {});
      return;
    }

    const spec = (this.#sounds.get(themeId) ?? this.#fallback)[cueName];
    if (!spec) return;

    const t0 = this.#ctx.currentTime + 0.002;
    const jitter = 0.98 + Math.random() * 0.04;
    const notes = spec.notes || [spec.f || spec.bodyHz];

    notes.forEach((freq, i) => {
      const t = t0 + i * (spec.step || 0);
      if (spec.type === 'marimba') this.#voiceMarimba(t, freq * jitter, spec);
      else if (spec.type === 'click') this.#voiceClick(t, freq * jitter, spec);
      else this.#voiceBell(t, freq * jitter, spec);
    });
  }

  #buildNoiseBuffer(ctx) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  #voiceMarimba(t, freq, s) {
    const osc = this.#ctx.createOscillator();
    const g = this.#ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (s.fEnd) osc.frequency.exponentialRampToValueAtTime(s.fEnd, t + s.decay * 0.5);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(s.gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + s.decay);

    osc.connect(g).connect(this.#ctx.destination);
    osc.start(t);
    osc.stop(t + s.decay + 0.01);

    this.#noiseBurst(t, s.clickHz, 3.0, 0.012, s.gain * 0.35);
  }

  #voiceClick(t, bodyHz, s) {
    this.#noiseBurst(t, s.noiseHz, s.q, s.decay, s.gain);

    const osc = this.#ctx.createOscillator();
    const g = this.#ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(bodyHz, t);
    osc.frequency.exponentialRampToValueAtTime(bodyHz * 0.45, t + s.decay);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(s.gain * 0.5, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + s.decay);

    osc.connect(g).connect(this.#ctx.destination);
    osc.start(t);
    osc.stop(t + s.decay + 0.01);

    if (s.bellHz) {
      this.#voiceBell(t + 0.01, s.bellHz, { ratios: [1, 2.7], decay: 0.14, gain: 0.06 });
    }
  }

  #voiceBell(t, freq, s) {
    s.ratios.forEach((ratio, idx) => {
      const osc = this.#ctx.createOscillator();
      const g = this.#ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t);

      const partialGain = s.gain / Math.pow(idx + 1, 1.4);
      const partialDecay = s.decay / (idx * 0.7 + 1);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(partialGain, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + partialDecay);

      osc.connect(g).connect(this.#ctx.destination);
      osc.start(t);
      osc.stop(t + partialDecay + 0.01);
    });
  }

  #noiseBurst(t, hz, q, dur, gain) {
    const src = this.#ctx.createBufferSource();
    src.buffer = this.#noiseBuf;

    const filter = this.#ctx.createBiquadFilter();
    const g = this.#ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(hz, t);
    filter.Q.setValueAtTime(q, t);

    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter).connect(g).connect(this.#ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.005);
  }
}
