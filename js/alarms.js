// Local rest alerts; never require a network connection or notification permission.
let context;
let activeSource;
const AudioContextClass =
  globalThis.AudioContext || globalThis.webkitAudioContext;
export const soundSupported = Boolean(AudioContextClass);
export const vibrationSupported = typeof navigator.vibrate === "function";

export function unlockSound() {
  if (!soundSupported) return;
  try {
    // Safari: treat the alarm as media playback, including in silent mode.
    try {
      if (
        navigator.audioSession &&
        navigator.audioSession.type !== "playback"
      ) {
        navigator.audioSession.type = "playback";
      }
    } catch (error) {
      console.warn("Unable to configure playback audio session", error);
    }
    context ||= new AudioContextClass();
    if (context.state !== "running") context.resume().catch(() => {});
  } catch (error) {
    console.warn("Unable to enable rest alarm audio", error);
  }
}

export function playSound() {
  if (!context || context.state !== "running") return false;
  try {
    // Same timing, pitch and envelope as the triple-beep preview.
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(rate * 0.77), rate);
    const samples = buffer.getChannelData(0);
    for (const [start, duration] of [
      [0, 0.13],
      [0.23, 0.13],
      [0.46, 0.19],
    ]) {
      for (let i = 0; i < Math.floor(duration * rate); i++) {
        const t = i / rate;
        const envelope = Math.min(1, t / 0.008, (duration - t) / 0.035);
        samples[Math.round(start * rate) + i] =
          0.65 * envelope * Math.sin(2 * Math.PI * 1040 * t);
      }
    }
    if (activeSource) activeSource.stop();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    activeSource = source;
    source.onended = () => {
      source.disconnect();
      if (activeSource === source) activeSource = null;
    };
    source.start();
    return true;
  } catch (error) {
    console.warn("Unable to play rest alarm", error);
    return false;
  }
}

export function testSound() {
  unlockSound();
  if (!context) return Promise.resolve(false);
  return context.resume().then(playSound, () => false);
}

export function vibrate() {
  if (!vibrationSupported) return;
  try {
    navigator.vibrate([130, 100, 130, 100, 190]);
  } catch (error) {
    console.warn("Unable to vibrate", error);
  }
}
