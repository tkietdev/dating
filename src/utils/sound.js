/* ==========================================================================
   Notification Sound & Browser Notification Utilities
   ========================================================================== */
import { formatMessagePreview } from './formatters';

const SOUND_KEY = 'hhmt_sound';
let audioCtx = null;

export function isSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
  } catch {}
}

export function playNotifSound(kind = 'msg') {
  if (!isSoundEnabled()) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const playTone = (freq, start, dur, vol = 0.07) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(vol, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };
    if (kind === 'match') {
      playTone(523.25, 0, 0.14, 0.08);
      playTone(659.25, 0.1, 0.16, 0.08);
      playTone(783.99, 0.2, 0.24, 0.09);
    } else if (kind === 'global') {
      playTone(587.33, 0, 0.12, 0.05);
    } else {
      playTone(660, 0, 0.09, 0.07);
      playTone(880, 0.08, 0.15, 0.07);
    }
  } catch {}
}

export function sendBrowserNotification({ title, body, onClick }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return;
  try {
    const n = new Notification(title, {
      body: formatMessagePreview(body),
      icon: '/icons/icon.svg',
    });
    n.onclick = () => {
      window.focus();
      onClick?.();
      n.close();
    };
  } catch {}
}
