// Every sound is synthesised with the Web Audio API — oscillators and filtered noise, no
// audio files. The context is created on the first user gesture (browsers block sound
// before that), and every call is safe when it is not yet ready.

function makeNoiseBuffer(context, seconds) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createAudio() {
  let context = null;
  let noise = null;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      noise = makeNoiseBuffer(context, 0.5);
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, endFreq, seconds, type, volume, when = 0) {
    if (!ensure()) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function burst(seconds, filterFreq, volume, when = 0) {
    if (!ensure()) return;
    const t0 = context.currentTime + when;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
    source.stop(t0 + seconds + 0.02);
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    punch() {
      burst(0.12, 900, 0.9);
      tone(180, 60, 0.12, 'sine', 0.8);
    },
    kick() {
      burst(0.18, 600, 1.0);
      tone(120, 45, 0.2, 'sine', 0.9);
    },
    block() {
      tone(1400, 900, 0.06, 'square', 0.25);
      burst(0.05, 4000, 0.3);
    },
    special() {
      tone(300, 900, 0.25, 'sawtooth', 0.25);
      burst(0.3, 1800, 0.5);
    },
    jump() {
      tone(280, 520, 0.12, 'sine', 0.18);
    },
    bell() {
      tone(880, 880, 0.5, 'sine', 0.5);
      tone(1320, 1320, 0.5, 'sine', 0.25, 0.02);
    },
    ko() {
      burst(0.7, 300, 1.0);
      tone(90, 30, 0.7, 'sine', 1.0);
      tone(55, 28, 0.9, 'triangle', 0.8, 0.05);
    },
    win() {
      tone(523, 523, 0.16, 'triangle', 0.4);
      tone(659, 659, 0.16, 'triangle', 0.4, 0.14);
      tone(784, 784, 0.34, 'triangle', 0.45, 0.28);
    },
  };
}
