// מנוע צלילים עדין ב-Web Audio API והקראה בעברית (קליפים מובנים + גיבוי Web Speech API)
let sharedAudioCtx = null;
let activeWordSource = null;
let ttsWatchdogTimer = null;
const decodedAudioCache = new Map();

const WORD_AUDIO_SLUGS = {
  תפוח: 'tapuach',
  בננה: 'banana',
  ענבים: 'anavim',
  אבטיח: 'avatiach',
  תות: 'tut',
  תפוז: 'tapuz',
  לימון: 'limon',
  דובדבנים: 'duvdevanim',
  אננס: 'ananas',
  מנגו: 'mango',
  אגס: 'agas',
  אבוקדו: 'avocado',
  כלב: 'kelev',
  חתול: 'chatul',
  עכבר: 'achbar',
  ארנב: 'arnav',
  שועל: 'shual',
  דוב: 'dov',
  פנדה: 'panda',
  נמר: 'namer',
  אריה: 'arye',
  חזיר: 'chazir',
  מכונית: 'mechonit',
  מונית: 'monit',
  אוטובוס: 'otobus',
  ניידת: 'nayedet',
  אמבולנס: 'ambulans',
  כבאית: 'kabait',
  טרקטור: 'traktor',
  אופניים: 'ofanayim',
  קטנוע: 'katnoa',
  אופנוע: 'ofanoa',
  מטוס: 'matos',
  סירה: 'sira',
  רכבת: 'rakevet',
};

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function isHebrewLang(lang) {
  if (!lang) return false;
  const lower = lang.toLowerCase();
  return lower.startsWith('he') || lower.startsWith('iw');
}

/**
 * Plays synthesized UI and feedback sound effects without external audio assets.
 */
export function playSound(type, enabled) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const playTone = (freq, startOffset, duration, wave = 'sine', volume = 0.12) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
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

function speakWithSpeechSynthesis(word, onStatus) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onStatus?.({ ok: false, detail: 'TTS unsupported: no window.speechSynthesis' });
    return;
  }

  try {
    const ss = window.speechSynthesis;
    if (ttsWatchdogTimer) {
      clearTimeout(ttsWatchdogTimer);
      ttsWatchdogTimer = null;
    }

    const voices = ss.getVoices();
    const hebrewVoices = voices.filter((v) => isHebrewLang(v.lang));
    const voiceSummary = hebrewVoices.length
      ? hebrewVoices.map((v) => `${v.name}(${v.lang})`).join(', ')
      : `none (total=${voices.length})`;

    const utterance = new SpeechSynthesisUtterance(word);
    if (hebrewVoices.length > 0) {
      utterance.voice = hebrewVoices[0];
      utterance.lang = hebrewVoices[0].lang;
    } else {
      utterance.lang = 'he-IL';
    }
    utterance.rate = 0.92;
    utterance.pitch = 1.05;

    let settled = false;

    utterance.onstart = () => {
      settled = true;
      if (ttsWatchdogTimer) {
        clearTimeout(ttsWatchdogTimer);
        ttsWatchdogTimer = null;
      }
      onStatus?.({ ok: true });
    };

    utterance.onerror = (event) => {
      if (event?.error === 'canceled' || event?.error === 'interrupted') return;
      settled = true;
      if (ttsWatchdogTimer) {
        clearTimeout(ttsWatchdogTimer);
        ttsWatchdogTimer = null;
      }
      onStatus?.({
        ok: false,
        detail: `TTS error=${event?.error || 'unknown'} | he/iw=${voiceSummary}`,
      });
    };

    if (ss.paused) {
      ss.resume();
    }
    if (ss.speaking || ss.pending) {
      ss.cancel();
    }

    ss.speak(utterance);

    ttsWatchdogTimer = setTimeout(() => {
      ttsWatchdogTimer = null;
      if (!settled) {
        onStatus?.({
          ok: false,
          detail: `TTS no-start | speaking=${ss.speaking} pending=${ss.pending} paused=${ss.paused} | he/iw=${voiceSummary}`,
        });
      }
    }, 1200);
  } catch (err) {
    onStatus?.({
      ok: false,
      detail: `TTS exception: ${err?.message || String(err)}`,
    });
  }
}

function stopActiveWordClip() {
  if (activeWordSource) {
    try {
      activeWordSource.stop();
    } catch {
      // כבר הסתיים
    }
    activeWordSource = null;
  }
}

async function playBundledWordClip(slug, ctx) {
  const url = `/audio/${slug}.mp3`;
  let audioBuffer = decodedAudioCache.get(url);
  if (!audioBuffer) {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    decodedAudioCache.set(url, audioBuffer);
  }

  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  stopActiveWordClip();
  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(ctx.destination);
  source.onended = () => {
    if (activeWordSource === source) {
      activeWordSource = null;
    }
  };
  activeWordSource = source;
  source.start(0);
}

/**
 * Pronounces a Hebrew word using bundled MP3 audio via Web Audio API,
 * falling back to SpeechSynthesis (preferring nikud when provided) if the audio clip fails to load/play.
 */
export function speakHebrewWord(wordOrItem, enabled, onStatus) {
  if (!enabled || typeof window === 'undefined') return;

  const lookupName =
    typeof wordOrItem === 'object' && wordOrItem !== null
      ? wordOrItem.name
      : wordOrItem;
  const speechText =
    typeof wordOrItem === 'object' && wordOrItem !== null
      ? wordOrItem.nikud || wordOrItem.name
      : wordOrItem;

  const slug = WORD_AUDIO_SLUGS[lookupName];
  const ctx = getAudioContext();

  if (slug && ctx) {
    playBundledWordClip(slug, ctx)
      .then(() => {
        onStatus?.({ ok: true });
      })
      .catch(() => {
        speakWithSpeechSynthesis(speechText, onStatus);
      });
    return;
  }

  speakWithSpeechSynthesis(speechText, onStatus);
}
