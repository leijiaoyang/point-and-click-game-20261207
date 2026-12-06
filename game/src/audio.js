// Synthesised sound: no audio files ship with the game. Every sound is a WebAudio
// oscillator or filtered-noise burst made at run time, so the game loads nothing over
// the network and stays silent until the player first interacts (browsers require it).

/** Build the sound board. Every method is safe to call before unlock or with no audio. */
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = AC ? new AC() : null;
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  /** One oscillator note with a fast attack and an exponential fade. */
  function tone(freq, dur, type = 'sine', vol = 0.1, delay = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** A short burst of filtered noise (footsteps, paper, a drawer sliding). */
  function noise(dur, vol = 0.08, freq = 1200, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    /** Call from any user gesture: browsers let audio start only after one. */
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'triangle', 0.06); },
    step() { noise(0.05, 0.03, 500); },
    pickup() { tone(520, 0.08, 'triangle', 0.09); tone(780, 0.12, 'triangle', 0.09, 0.07); },
    page() { noise(0.18, 0.06, 2600); },
    drawer() { noise(0.25, 0.07, 700); tone(180, 0.2, 'sine', 0.05, 0, 120); },
    thud() { tone(90, 0.18, 'sine', 0.14, 0, 55); noise(0.08, 0.05, 300); },
    error() { tone(220, 0.14, 'square', 0.04); tone(180, 0.18, 'square', 0.04, 0.1); },
    /** The regulator's bell: n chimes, each a struck sine with a bright partial. */
    chime(n) {
      for (let i = 0; i < n; i++) {
        tone(1046, 1.4, 'sine', 0.12, i * 0.9);
        tone(1568, 0.9, 'sine', 0.05, i * 0.9);
      }
    },
    /** The clock's tick-tock, alternating high and low, kept very quiet. */
    tickTock(high) { tone(high ? 980 : 740, 0.04, 'square', 0.018); },
    /** A small solved-puzzle arpeggio. */
    success() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, i * 0.09));
    },
    /** The win: the Great Clock strikes twelve, then a warm chord. */
    win() {
      for (let i = 0; i < 3; i++) { tone(523, 1.6, 'sine', 0.1, i * 1.1); tone(784, 1.2, 'sine', 0.05, i * 1.1); }
      [261, 329, 392, 523].forEach((f) => tone(f, 2.2, 'triangle', 0.06, 3.4));
    },
  };
}
