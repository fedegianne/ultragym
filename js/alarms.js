// Local rest alerts; never require a network connection or notification permission.
let context;
let activeSource;
let alarmAttempt = 0;
let playingAttempt = 0;
let releaseTimeout;
const AudioContextClass =
  globalThis.AudioContext || globalThis.webkitAudioContext;
export const soundSupported = Boolean(AudioContextClass);
export const vibrationSupported = typeof navigator.vibrate === "function";

function setSession(type) {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== type) {
      navigator.audioSession.type = type;
    }
  } catch (error) {
    console.warn("Unable to configure rest alarm audio session", error);
  }
}

function releaseSession(attempt) {
  if (playingAttempt !== attempt) return;
  clearTimeout(releaseTimeout);
  playingAttempt = 0;
  setSession("transient");
}

export function unlockSound() {
  if (!soundSupported) return;
  try {
    // Do not interrupt music while preparing a timer or downgrade an active alarm.
    if (!playingAttempt) setSession("transient");
    context ||= new AudioContextClass();
    if (context.state !== "running") context.resume().catch(() => {});
  } catch (error) {
    console.warn("Unable to enable rest alarm audio", error);
  }
}

export async function playSound() {
  const attempt = ++alarmAttempt;
  if (!soundSupported) return false;
  clearTimeout(releaseTimeout);
  playingAttempt = attempt;
  if (activeSource) {
    try {
      activeSource.stop();
    } catch {}
    activeSource = null;
  }
  // Request exclusive playback only for the actual alarm (including silent mode).
  setSession("playback");
  unlockSound();
  if (!context) {
    releaseSession(attempt);
    return false;
  }
  try {
    if (context.state !== "running") {
      // Do not queue an alarm indefinitely if the browser blocks playback.
      let timeout;
      try {
        await Promise.race([
          context.resume(),
          new Promise((_, reject) => {
            timeout = setTimeout(
              () => reject(new Error("Audio resume timed out")),
              1500,
            );
          }),
        ]);
      } finally {
        clearTimeout(timeout);
      }
    }
  } catch (error) {
    console.warn("Unable to resume rest alarm audio", error);
    releaseSession(attempt);
    return false;
  }
  if (attempt !== alarmAttempt || context.state !== "running") {
    releaseSession(attempt);
    return false;
  }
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
      releaseSession(attempt);
    };
    source.start();
    // Release even if an interruption prevents the source's ended event.
    releaseTimeout = setTimeout(() => {
      if (playingAttempt !== attempt) return;
      try {
        source.stop();
      } catch {}
      releaseSession(attempt);
    }, 2000);
    return true;
  } catch (error) {
    console.warn("Unable to play rest alarm", error);
    releaseSession(attempt);
    return false;
  }
}

export function testSound() {
  return playSound();
}

export function vibrate() {
  if (!vibrationSupported) return;
  try {
    navigator.vibrate([130, 100, 130, 100, 190]);
  } catch (error) {
    console.warn("Unable to vibrate", error);
  }
}
