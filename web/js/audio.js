// Sound effects and card narration (Amazon Polly with browser-voice fallback).
import { api, mediaUrl } from './api.js';

let ac = null;
export const AudioFX = {
  enabled: true,
  play(type) {
    if (!this.enabled) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);
      const f = { click: [600, 'sine'], pop: [900, 'sine'], spin: [300, 'triangle'], win: [800, 'square'], bounce: [180, 'sawtooth'] }[type] || [440, 'sine'];
      osc.frequency.value = f[0]; osc.type = f[1];
      const now = ac.currentTime;
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.16);
    } catch { /* audio not available */ }
  },
};

// Voice presets: "Dulce" and "Clásico" map to the theme's two Polly voices.
export const VOICES = [
  { id: 'dulce', label: 'Dulce', icon: 'microphone-lines', polly: 'main' },
  { id: 'clasico', label: 'Clásico', icon: 'microphone', polly: 'alt' },
];
export const getVoice = () => localStorage.getItem('arcade.voice') || 'dulce';
export const setVoice = (v) => localStorage.setItem('arcade.voice', v);

function browserSpeak(text, lang, preset) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang || 'es-MX';
  const voices = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('es'));
  if (voices.length) u.voice = voices.find((v) => /MX|US/.test(v.lang)) || voices[0];
  u.pitch = preset === 'dulce' ? 1.08 : 0.88;
  u.rate = preset === 'dulce' ? 0.9 : 1.0;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

export async function narrate(theme, card) {
  const audio = document.getElementById('narrator');
  const preset = getVoice();
  try {
    const { url } = await api('/narrate', { method: 'POST', body: { themeId: theme.id, cardId: card.id, voice: VOICES.find((v) => v.id === preset)?.polly } });
    audio.src = mediaUrl(url);
    await audio.play();
  } catch {
    browserSpeak(`${card.rhyme} ¡${card.name}!`, theme.language, preset);
  }
}
/** Reads a Deploy fallido hint aloud with the browser voice. Only the rhyme: Polly audio includes the card name. */
export function speakHint(text, lang) {
  browserSpeak(String(text).replace(/[¡!]/g, '').replace(/\.\.\./g, '.'), lang, getVoice());
}

export function silence() {
  const a = document.getElementById('narrator');
  a.pause();
  window.speechSynthesis?.cancel();
}
