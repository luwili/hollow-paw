// Procedural Web Audio API sound effects & adaptive Hollow Knight-inspired soundtrack
// Upgraded with bowed Cello/Viola strings, dynamic rain patter ambience, dive sub-bass & mobile iOS/Android audio unlock!

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.reverbNode = null;
    this.lowpassFilter = null;

    this.initialized = false;
    this.muted = false;
    this.currentBiome = 'ruins';
    this.rainActive = false;

    this.musicTimer = 0;
    this.stepIndex = 0;
    this.purrNodes = null;
    this.windNode = null;
    this.rainNode = null;
    this.heartbeatTimer = 0;

    this._bindMobileAudioUnlock();
  }

  _bindMobileAudioUnlock() {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const unlock = () => {
      if (!this.initialized) {
        this.init();
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    this.lowpassFilter = this.ctx.createBiquadFilter();
    this.lowpassFilter.type = 'lowpass';
    this.lowpassFilter.frequency.value = 20000;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.74;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.38;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.7;

    this.reverbNode = this._createCaveReverb(2.9, 2.7);
    const reverbWet = this.ctx.createGain();
    reverbWet.gain.value = 0.45;

    this.musicGain.connect(this.lowpassFilter);
    this.musicGain.connect(this.reverbNode);
    this.sfxGain.connect(this.lowpassFilter);
    this.sfxGain.connect(this.reverbNode);

    this.reverbNode.connect(reverbWet);
    reverbWet.connect(this.lowpassFilter);

    this.lowpassFilter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this._startAmbientWind();
    this._startRainGenerator();
    this.initialized = true;
  }

  _createCaveReverb(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  _createNoiseBuffer(seconds = 0.5) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _startAmbientWind() {
    if (!this.ctx) return;
    const buffer = this._createNoiseBuffer(3.0);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 250;
    filter.Q.value = 2.6;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 105;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.05;

    src.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.musicGain);

    src.start();
    lfo.start();
    this.windNode = { src, filter, windGain };
  }

  _startRainGenerator() {
    if (!this.ctx) return;
    const buffer = this._createNoiseBuffer(2.5);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.9;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.musicGain);
    src.start();
    this.rainNode = { src, rainGain };
  }

  setRainActive(active) {
    this.rainActive = !!active;
    if (this.rainNode && this.ctx) {
      const target = this.rainActive && !this.muted ? 0.055 : 0.0001;
      this.rainNode.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.74, this.ctx.currentTime, 0.05);
    }
    this.setRainActive(this.rainActive);
    return this.muted;
  }

  setLowHealthMuffle(isLowHp, dt) {
    if (!this.initialized || !this.ctx) return;
    const targetFreq = isLowHp ? 950 : 20000;
    this.lowpassFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.18);

    if (isLowHp) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = 0.95;
        this._playHeartbeat();
      }
    }
  }

  _playHeartbeat() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 68 : 54, now + offset);
      osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.14);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.14, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  }

  setBiome(biome) {
    if (this.currentBiome !== biome) {
      this.currentBiome = biome;
      this.stepIndex = 0;
    }
  }

  update(dt) {
    if (!this.initialized || !this.ctx || this.muted) return;

    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this._stepMusic();
    }
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _stepMusic() {
    const b = this.currentBiome;

    if (b === 'boss1' || b === 'boss2') {
      const fast = b === 'boss2';
      this.musicTimer = fast ? 0.175 : 0.225;

      const bassPattern = [36, 36, 43, 36, 44, 43, 39, 47, 36, 36, 43, 48, 44, 43, 41, 35];
      const leadPattern = [72, 0, 75, 74, 72, 0, 68, 67, 72, 75, 79, 0, 80, 79, 75, 71];
      const celloVoice = [60, 0, 0, 0, 56, 0, 0, 0, 55, 0, 0, 0, 59, 0, 0, 0];
      const idx = this.stepIndex % 16;

      this._playBassPulse(this._midiToFreq(bassPattern[idx]), this.musicTimer * 0.9, fast ? 0.22 : 0.16);

      if (idx % 4 === 0) {
        this._playWarDrum(idx === 0 ? 0.26 : 0.18);
      }
      if (leadPattern[idx] > 0 && (fast || idx % 2 === 0)) {
        this._playGothicBell(this._midiToFreq(leadPattern[idx]), fast ? 0.55 : 0.75, 0.13);
      }
      if (fast && celloVoice[idx] > 0) {
        this._playCelloString(this._midiToFreq(celloVoice[idx]), 0.8, 0.09);
      }
      this.stepIndex++;
      return;
    }

    if (b === 'bench') {
      this.musicTimer = 0.82;
      const notes = [62, 65, 69, 72, 76, 72, 69, 65];
      const midi = notes[this.stepIndex % notes.length];
      this._playFeltPiano(this._midiToFreq(midi), 2.3, 0.12);
      if (this.stepIndex % 8 === 0) {
        this._playPadChord([50, 57, 65], 5.5, 0.065);
        this._playCelloString(this._midiToFreq(57), 4.2, 0.055);
      }
      this.stepIndex++;
      return;
    }

    if (b === 'victory') {
      this.musicTimer = 0.62;
      const notes = [60, 64, 67, 71, 74, 76, 79, 76];
      this._playFeltPiano(this._midiToFreq(notes[this.stepIndex % notes.length]), 2.6, 0.14);
      if (this.stepIndex % 4 === 0) {
        this._playCelloString(this._midiToFreq(60), 2.5, 0.07);
      }
      this.stepIndex++;
      return;
    }

    // Exploration themes: 'ruins', 'fungal', 'sanctum'
    const scales = {
      ruins: {
        tempo: 0.6,
        arp: [60, 63, 67, 74, 72, 67, 63, 62, 56, 60, 63, 70, 68, 63, 60, 55],
        cello: [48, 0, 0, 0, 55, 0, 0, 0, 56, 0, 0, 0, 55, 0, 0, 0],
        pads: [[48, 55, 63], [44, 51, 60], [41, 48, 56], [43, 50, 59]],
      },
      fungal: {
        tempo: 0.48,
        arp: [65, 68, 72, 75, 79, 75, 72, 68, 63, 67, 70, 75, 77, 75, 70, 67],
        cello: [53, 0, 0, 0, 60, 0, 0, 0, 58, 0, 0, 0, 55, 0, 0, 0],
        pads: [[53, 60, 68], [51, 58, 67], [49, 56, 65], [48, 55, 64]],
      },
      sanctum: {
        tempo: 0.76,
        arp: [58, 61, 65, 0, 66, 65, 61, 0, 54, 58, 61, 68, 0, 65, 61, 57],
        cello: [46, 0, 0, 0, 53, 0, 0, 0, 54, 0, 0, 0, 49, 0, 0, 0],
        pads: [[46, 53, 61], [42, 49, 58], [39, 46, 54], [41, 48, 57]],
      },
    };

    const theme = scales[b] || scales.ruins;
    this.musicTimer = theme.tempo + (Math.random() * 0.05 - 0.025);
    const idx = this.stepIndex % 16;
    const note = theme.arp[idx];

    if (note > 0) {
      if (b === 'fungal') {
        this._playGlassHarp(this._midiToFreq(note), 1.9, 0.11);
      } else {
        this._playFeltPiano(this._midiToFreq(note), 2.2, 0.13);
      }
    }

    // Expressive Christopher Larkin-style solo cello/viola counter-melody!
    if (theme.cello[idx] > 0) {
      this._playCelloString(this._midiToFreq(theme.cello[idx]), theme.tempo * 3.8, 0.068);
    }

    if (idx % 4 === 0) {
      const chord = theme.pads[Math.floor(idx / 4) % theme.pads.length];
      this._playPadChord(chord, theme.tempo * 4.4, 0.06);
    }

    if (Math.random() < 0.16) {
      this._playWaterDrop();
    }

    this.stepIndex++;
  }

  _playCelloString(freq, duration, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = freq;

    vib.type = 'sine';
    vib.frequency.value = 5.2;
    vibGain.gain.value = freq * 0.008;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(1150, now + duration * 0.45);
    filter.frequency.exponentialRampToValueAtTime(480, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + duration * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    vib.start(now);
    osc.stop(now + duration + 0.08);
    vib.stop(now + duration + 0.08);
  }

  _playFeltPiano(freq, duration, vol) {
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2.002;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.9, now + duration);

    const mix2 = this.ctx.createGain();
    mix2.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(filter);
    osc2.connect(mix2);
    mix2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  _playGlassHarp(freq, duration, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    mod.type = 'sine';
    mod.frequency.value = freq * 3.0;
    modGain.gain.setValueAtTime(freq * 0.4, now);
    modGain.gain.exponentialRampToValueAtTime(0.1, now + 0.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    mod.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    mod.start(now);
    osc.stop(now + duration + 0.05);
    mod.stop(now + duration + 0.05);
  }

  _playPadChord(midiNotes, duration, vol) {
    const now = this.ctx.currentTime;
    midiNotes.forEach((m) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = this._midiToFreq(m);
      osc.detune.value = (Math.random() - 0.5) * 10;

      filter.type = 'lowpass';
      filter.frequency.value = 520;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + duration * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  _playBassPulse(freq, duration, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playWarDrum(vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  _playGothicBell(freq, duration, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playWaterDrop() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = 900 + Math.random() * 700;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.09);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.035, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // ==================== GAMEPLAY SFX ====================

  playClawSlash(direction = 'side', comboStep = 0) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.14);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const comboMult = comboStep === 1 ? 1.12 : comboStep === 2 ? 0.92 : 1.0;
    const startF = (direction === 'down' ? 1950 : direction === 'up' ? 1700 : 1480) * comboMult;
    filter.frequency.setValueAtTime(startF, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.11);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((690 + Math.random() * 90) * comboMult, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.085);
    og.gain.setValueAtTime(0.12, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playJump(isWallJump = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const f0 = isWallJump ? 260 : 190;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, now + 0.11);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playLand() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.075);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playStep(wetPuddle = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.045);
    const filter = this.ctx.createBiquadFilter();
    filter.type = wetPuddle ? 'bandpass' : 'lowpass';
    filter.frequency.value = wetPuddle ? 1650 + Math.random() * 500 : 550 + Math.random() * 200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(wetPuddle ? 0.07 : 0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  playDiveImpact() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    // Massive Void Meteor sub-bass drop + shattering ring!
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    sg.gain.setValueAtTime(0.45, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.46);

    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.32);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.3);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.34, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
  }

  playMetallicClang(pitchScale = 1.0) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [1180, 1790, 2640].map((f) => f * pitchScale * (0.97 + Math.random() * 0.06));
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.28);
      g.gain.setValueAtTime(0.18 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28 - i * 0.05);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  playEnemyHit(isKill = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isKill ? 240 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (isKill ? 0.22 : 0.12));
    g.gain.setValueAtTime(isKill ? 0.28 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.23 : 0.13));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);

    if (isKill) {
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(520, now);
      chime.frequency.exponentialRampToValueAtTime(1040, now + 0.24);
      cg.gain.setValueAtTime(0.14, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(now);
      chime.stop(now + 0.27);
    }
  }

  playShadowDash() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.24);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.23);
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.2);
    sg.gain.setValueAtTime(0.24, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.22);
  }

  playMeow(style = 'cute') {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const formant = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    formant.type = 'bandpass';
    formant.Q.value = 3.2;

    if (style === 'hurt') {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(920, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.26);
      formant.frequency.setValueAtTime(1400, now);
      formant.frequency.exponentialRampToValueAtTime(700, now + 0.26);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(formant);
      formant.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.29);

      this.playMetallicClang(0.55);
      return;
    }

    const dur = style === 'ghost' ? 0.42 : 0.28;
    const base = style === 'ghost' ? 390 : 510 + Math.random() * 50;
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.linearRampToValueAtTime(base * 1.28, now + dur * 0.35);
    osc.frequency.exponentialRampToValueAtTime(base * 0.76, now + dur);

    formant.frequency.setValueAtTime(900, now);
    formant.frequency.linearRampToValueAtTime(1650, now + dur * 0.4);
    formant.frequency.exponentialRampToValueAtTime(820, now + dur);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.17, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(formant);
    formant.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  startPurr() {
    if (!this.initialized || this.muted || this.purrNodes) return;
    const now = this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    carrier.type = 'sawtooth';
    carrier.frequency.value = 56;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 24;

    const amGain = this.ctx.createGain();
    amGain.gain.value = 0.14;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 0.11;

    const shimmer = this.ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(340, now);
    shimmer.frequency.linearRampToValueAtTime(820, now + 0.85);
    const shimmerGain = this.ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.01, now);
    shimmerGain.gain.linearRampToValueAtTime(0.11, now + 0.8);

    lfo.connect(lfoDepth);
    lfoDepth.connect(amGain.gain);

    carrier.connect(filter);
    filter.connect(amGain);
    amGain.connect(this.sfxGain);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(this.sfxGain);

    carrier.start(now);
    lfo.start(now);
    shimmer.start(now);

    this.purrNodes = { carrier, lfo, shimmer, amGain, shimmerGain };
  }

  stopPurr(completedHeal = false) {
    if (!this.purrNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const { carrier, lfo, shimmer, amGain, shimmerGain } = this.purrNodes;
    try {
      amGain.gain.setTargetAtTime(0.0001, now, 0.04);
      shimmerGain.gain.setTargetAtTime(0.0001, now, 0.04);
      carrier.stop(now + 0.12);
      lfo.stop(now + 0.12);
      shimmer.stop(now + 0.12);
    } catch (_) {}
    this.purrNodes = null;

    if (completedHeal && !this.muted) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, now + i * 0.035);
        g.gain.linearRampToValueAtTime(0.15, now + i * 0.035 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.035);
        osc.stop(now + 0.58);
      });
    }
  }

  playShadeSpell() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.36);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.36);

    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);

    this.playShadowDash();
  }

  playRelicUnlock() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [48, 55, 60, 63, 67, 72, 79];
    notes.forEach((m, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i < 3 ? 'sawtooth' : 'triangle';
      osc.frequency.value = this._midiToFreq(m);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.15 + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 2.5);
    });
  }

  playBossRoar() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.linearRampToValueAtTime(740, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.95);

    mod.frequency.value = 38;
    modG.gain.value = 65;
    mod.connect(modG);
    modG.connect(osc.frequency);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    mod.start(now);
    osc.stop(now + 1.05);
    mod.stop(now + 1.05);
  }
}
