// מנוע צלילים עדין ב-Web Audio API והקראה בעברית באמצעות Web Speech API
let sharedAudioCtx = null;

/**
 * Plays synthesized UI and feedback sound effects without external audio assets.
 */
export function playSound(type, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;

    const playTone = (freq, startOffset, duration, wave = 'sine', volume = 0.12) => {
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (type === 'tap') {
      playTone(520, 0, 0.055, 'triangle', 0.08);
    } else if (type === 'group') {
      playTone(440, 0, 0.08, 'sine', 0.1);
      playTone(660, 0.07, 0.12, 'sine', 0.11);
    } else if (type === 'correct') {
      playTone(523.25, 0, 0.11, 'triangle', 0.13);
      playTone(659.25, 0.09, 0.11, 'triangle', 0.13);
      playTone(783.99, 0.18, 0.18, 'triangle', 0.14);
      playTone(1046.5, 0.28, 0.24, 'sine', 0.13);
    } else if (type === 'wrong') {
      playTone(290, 0, 0.12, 'sawtooth', 0.07);
      playTone(230, 0.11, 0.16, 'sawtooth', 0.07);
    } else if (type === 'reveal') {
      playTone(392, 0, 0.12, 'sine', 0.1);
      playTone(330, 0.11, 0.16, 'sine', 0.1);
    }
  } catch {
    // מניעת קריסה אם הדפדפן חוסם שמע
  }
}

/**
 * Pronounces a Hebrew word via the browser's SpeechSynthesis API.
 */
export function speakHebrewWord(word, enabled) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'he-IL';
    utterance.rate = 0.92;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const hebrewVoice = voices.find(
      (v) => v.lang && v.lang.toLowerCase().startsWith('he')
    );
    if (hebrewVoice) {
      utterance.voice = hebrewVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // התעלמות משגיאות הקראה
  }
}
