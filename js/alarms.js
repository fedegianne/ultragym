// Local rest alerts; independently selectable mixing and media playback.
let context, activeSource, audio, priming;
let primed = false;
let attempt = 0;
const AudioContextClass =
  globalThis.AudioContext || globalThis.webkitAudioContext;
const mediaSupported = typeof globalThis.Audio === "function";
export const soundSupported = mediaSupported || Boolean(AudioContextClass);
export const vibrationSupported = typeof navigator.vibrate === "function";

function getAudio() {
  if (!audio && mediaSupported) {
    audio = new Audio(
      new URL("../audio/triple-beep.wav", import.meta.url).href,
    );
    audio.preload = "auto";
  }
  return audio;
}

function configureSession(mode) {
  try {
    if (navigator.audioSession) {
      const type = mode === "mix" ? "transient" : "auto";
      if (navigator.audioSession.type !== type)
        navigator.audioSession.type = type;
    }
  } catch (error) {
    console.warn("Unable to configure audio session", error);
  }
}

export function unlockSound(mode = "mix") {
  // Reuse the same media element so Safari can retain gesture authorization.
  try {
    configureSession(mode);
    const media = mode === "media" || !AudioContextClass ? getAudio() : null;
    if (media && !primed && !priming) {
      media.muted = true;
      const generation = attempt;
      priming = Promise.resolve(media.play())
        .then(() => {
          primed = true;
        })
        .catch(() => {})
        .finally(() => {
          if (generation === attempt) {
            media.pause();
            media.currentTime = 0;
            media.muted = false;
          }
          priming = null;
        });
    }
    // Keep the original Web Audio fallback available, without session overrides.
    if (AudioContextClass) {
      context ||= new AudioContextClass();
      if (context.state !== "running") context.resume().catch(() => {});
    }
  } catch (error) {
    console.warn("Unable to prepare rest alarm audio", error);
  }
}

async function fallbackSound(generation) {
  if (!AudioContextClass) return false;
  let timeout;
  try {
    context ||= new AudioContextClass();
    if (context.state !== "running") {
      await Promise.race([
        context.resume(),
        new Promise((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error("Audio resume timed out")),
            1200,
          );
        }),
      ]);
    }
    if (generation !== attempt || context.state !== "running") return false;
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
    if (activeSource) {
      try {
        activeSource.stop();
      } catch {}
    }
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
    console.warn("Unable to play fallback alarm", error);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function playSound(mode = "mix") {
  configureSession(mode);
  const generation = ++attempt;
  if (mode === "mix" && AudioContextClass) return fallbackSound(generation);
  let timeout;
  let media;
  try {
    media = getAudio();
    if (media) {
      if (activeSource) {
        try {
          activeSource.stop();
        } catch {}
        activeSource = null;
      }
      media.pause();
      media.currentTime = 0;
      media.muted = false;
      await Promise.race([
        media.play(),
        new Promise((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error("Media playback timed out")),
            1200,
          );
        }),
      ]);
      if (generation !== attempt) return false;
      primed = true;
      return true;
    }
  } catch (error) {
    if (generation !== attempt) return false;
    if (media) media.pause();
    console.warn("Media alarm unavailable; trying Web Audio", error);
  } finally {
    clearTimeout(timeout);
  }
  return generation === attempt ? fallbackSound(generation) : false;
}

export function testSound(mode = "mix") {
  return playSound(mode);
}

export function vibrate() {
  if (!vibrationSupported) return;
  try {
    navigator.vibrate([130, 100, 130, 100, 190]);
  } catch (error) {
    console.warn("Unable to vibrate", error);
  }
}
