import React, { useState, useEffect, useRef, useCallback } from 'react';
import { THEMES } from './data/themes.js';
import {
  STORAGE_KEYS,
  readStoredInt,
  readStoredBool,
  writeStored,
} from './utils/storage.js';
import { playSound, speakHebrewWord } from './utils/audio.js';
import {
  canGroupAt,
  createProblem,
  evaluatePairAt,
} from './utils/problemGenerator.js';
import Keypad from './components/Keypad.jsx';

const CELEBRATION_STARS = ['⭐', '🌟', '✨', '🎉', '⭐', '🌟'];

export default function App() {
  const [theme, setTheme] = useState('fruits');
  const [level, setLevel] = useState(() => readStoredInt(STORAGE_KEYS.level, 1, 1));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestScore, setBestScore] = useState(() =>
    readStoredInt(STORAGE_KEYS.bestScore, 0, 0)
  );
  const [showNikud, setShowNikud] = useState(() =>
    readStoredBool(STORAGE_KEYS.nikud, true)
  );
  const [soundEnabled, setSoundEnabled] = useState(() =>
    readStoredBool(STORAGE_KEYS.sound, true)
  );

  const [problem, setProblem] = useState(() =>
    createProblem(readStoredInt(STORAGE_KEYS.level, 1, 1), 'fruits')
  );
  const [userInput, setUserInput] = useState('');
  const [status, setStatus] = useState('playing'); // 'playing' | 'wrong' | 'correct' | 'revealed'
  const [message, setMessage] = useState('');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [groupedOpIdx, setGroupedOpIdx] = useState(null);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const timerRef = useRef(null);
  const speakTimerRef = useRef(null);

  // ניקוי טיימרים בעת פירוק הקומפוננטה
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    };
  }, []);

  // שמירת הגדרות ורמה ב-localStorage
  useEffect(() => {
    writeStored(STORAGE_KEYS.level, level);
  }, [level]);

  useEffect(() => {
    writeStored(STORAGE_KEYS.nikud, showNikud);
  }, [showNikud]);

  useEffect(() => {
    writeStored(STORAGE_KEYS.sound, soundEnabled);
  }, [soundEnabled]);

  const clearWrongState = useCallback(() => {
    if (status === 'wrong') {
      setStatus('playing');
      setMessage('');
    }
  }, [status]);

  // טעינת תרגיל חדש ואיפוס מצבים מקומיים
  const loadNextProblem = useCallback((targetLevel, targetTheme) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setProblem(createProblem(targetLevel, targetTheme));
    setUserInput('');
    setStatus('playing');
    setMessage('');
    setWrongAttempts(0);
    setGroupedOpIdx(null);
    setShowConfetti(false);
  }, []);

  // החלפת נושא קוסמטית בלבד (לא מאפסת רמה או ניקוד)
  const handleThemeChange = (e) => {
    const nextTheme = e.target.value;
    setTheme(nextTheme);
    loadNextProblem(level, nextTheme);
  };

  // שינוי רמה ידני (+ / -)
  const handleLevelChange = (delta) => {
    const nextLevel = Math.max(1, level + delta);
    if (nextLevel === level) return;
    playSound('tap', soundEnabled);
    setLevel(nextLevel);
    loadNextProblem(nextLevel, theme);
  };

  // לחיצה על אימוג'י בתרגיל להקראת שמו
  const handleSpeakItem = (item, idx) => {
    speakHebrewWord(item.name, soundEnabled);
    setSpeakingIdx(idx);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => setSpeakingIdx(null), 500);
  };

  // הפעלה או ביטול של קיבוץ בסוגריים בלחיצה על סימן פעולה
  const handleToggleGroup = (opIdx) => {
    if (status === 'correct' || status === 'revealed') return;
    if (!canGroupAt(problem.equation, opIdx)) return;

    playSound('tap', soundEnabled);
    setUserInput('');
    clearWrongState();
    setGroupedOpIdx((prev) => (prev === opIdx ? null : opIdx));
  };

  // הקלדת ספרה במקלדת המובנית או במחשב
  const handleDigit = useCallback(
    (digit) => {
      if (status === 'correct' || status === 'revealed') return;
      playSound('tap', soundEnabled);
      clearWrongState();
      setUserInput((prev) => {
        const isNeg = prev.startsWith('-');
        const digitsOnly = isNeg ? prev.slice(1) : prev;
        if (digitsOnly.length >= 3) return prev;
        if (digitsOnly === '0') return isNeg ? `-${digit}` : String(digit);
        return prev + String(digit);
      });
    },
    [status, soundEnabled, clearWrongState]
  );

  // הוספה או הסרה של סימן מינוס (לתוצאות ביניים שליליות)
  const handleToggleMinus = useCallback(() => {
    if (status === 'correct' || status === 'revealed') return;
    playSound('tap', soundEnabled);
    clearWrongState();
    setUserInput((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  }, [status, soundEnabled, clearWrongState]);

  // מחיקת ספרה אחרונה
  const handleBackspace = useCallback(() => {
    if (status === 'correct' || status === 'revealed') return;
    playSound('tap', soundEnabled);
    clearWrongState();
    setUserInput((prev) => prev.slice(0, -1));
  }, [status, soundEnabled, clearWrongState]);

  // גילוי תשובה לפי בחירת הילד
  const handleReveal = useCallback(() => {
    if (status === 'correct' || status === 'revealed') return;
    playSound('reveal', soundEnabled);
    setGroupedOpIdx(null);
    setStatus('revealed');
    setUserInput(String(problem.result));
    setMessage(`התשובה: ${problem.result}`);
  }, [status, soundEnabled, problem.result]);

  // המשך לתרגיל הבא אחרי גילוי תשובה (ירידה הדרגתית ברמה)
  const handleContinueAfterReveal = useCallback(() => {
    playSound('tap', soundEnabled);
    const nextLevel = Math.max(1, level - 1);
    setLevel(nextLevel);
    setStreak(0);
    loadNextProblem(nextLevel, theme);
  }, [soundEnabled, level, theme, loadNextProblem]);

  const markWrongAttempt = useCallback(() => {
    playSound('wrong', soundEnabled);
    setStatus('wrong');
    setWrongAttempts((w) => w + 1);
    setUserInput('');
    setMessage('נסה שוב 🤔');
  }, [soundEnabled]);

  // בדיקת תשובה (לתת-תרגיל בסוגריים או לתרגיל כולו)
  const handleSubmit = useCallback(() => {
    if (status === 'correct' || status === 'revealed') return;
    if (userInput === '' || userInput === '-') return;

    const answer = parseInt(userInput, 10);
    if (Number.isNaN(answer)) return;

    // מקרה א': פתרון חלקי של זוג בסוגריים
    if (groupedOpIdx !== null) {
      const expectedSub = evaluatePairAt(problem.equation, groupedOpIdx);

      if (answer === expectedSub) {
        playSound('group', soundEnabled);
        const collapsedEquation = [
          ...problem.equation.slice(0, groupedOpIdx - 1),
          { type: 'number', value: expectedSub },
          ...problem.equation.slice(groupedOpIdx + 2),
        ];
        setProblem((prev) => ({ ...prev, equation: collapsedEquation }));
        setGroupedOpIdx(null);
        setUserInput('');
        setStatus('playing');
        setMessage('יופי! 👍');
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setMessage((curr) => (curr === 'יופי! 👍' ? '' : curr));
        }, 900);
      } else {
        markWrongAttempt();
      }
      return;
    }

    // מקרה ב': פתרון התרגיל השלם
    if (answer === problem.result) {
      playSound('correct', soundEnabled);
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 3 ? 5 : 0;
      const nextScore = score + 10 + bonus;
      setStreak(nextStreak);
      setScore(nextScore);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        writeStored(STORAGE_KEYS.bestScore, nextScore);
      }
      setStatus('correct');
      setShowConfetti(true);
      setMessage(bonus > 0 ? 'אלוף! 🔥🌟' : 'כל הכבוד! 🌟');

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        const nextLevel = level + 1;
        setLevel(nextLevel);
        loadNextProblem(nextLevel, theme);
      }, 1350);
    } else {
      markWrongAttempt();
    }
  }, [
    status,
    userInput,
    groupedOpIdx,
    problem,
    soundEnabled,
    streak,
    score,
    bestScore,
    level,
    theme,
    loadNextProblem,
    markWrongAttempt,
  ]);

  // תמיכה מלאה גם במקלדת פיזית במחשב
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && e.target.tagName === 'SELECT') return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '-') {
        e.preventDefault();
        handleToggleMinus();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (status === 'revealed') {
          handleContinueAfterReveal();
        } else {
          handleSubmit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDigit,
    handleToggleMinus,
    handleBackspace,
    handleSubmit,
    handleContinueAfterReveal,
    status,
  ]);

  const showValuesInEquation = status === 'correct' || status === 'revealed';
  const canSubmit =
    status !== 'correct' &&
    status !== 'revealed' &&
    userInput !== '' &&
    userInput !== '-';

  return (
    <div
      dir="rtl"
      className="min-h-dvh w-full bg-gradient-to-b from-sky-100 to-indigo-50 flex flex-col items-center justify-center p-2 sm:p-4 font-sans select-none"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-amber-300 p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3 overflow-hidden">
        {/* שכבת כוכבי חגיגה בהצלחה */}
        {showConfetti && (
          <div className="pointer-events-none absolute inset-0 z-20 flex justify-around items-center overflow-hidden">
            {CELEBRATION_STARS.map((star, idx) => (
              <span
                key={idx}
                className="text-3xl sm:text-4xl animate-star-pop"
                style={{ animationDelay: `${idx * 70}ms` }}
              >
                {star}
              </span>
            ))}
          </div>
        )}

        <h1 className="text-center text-base sm:text-lg font-black text-amber-700 leading-none">
          קוראים חשבון
        </h1>

        {/* שורה עליונה: בחירת נושא, ניקוד וצליל */}
        <div className="flex items-center justify-between gap-2">
          <select
            value={theme}
            onChange={handleThemeChange}
            aria-label="בחירת נושא"
            className="bg-amber-50 border-2 border-amber-300 text-gray-800 font-bold text-sm sm:text-base rounded-xl px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-blue-400"
          >
            {Object.entries(THEMES).map(([key, data]) => (
              <option key={key} value={key}>
                {data.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSound('tap', soundEnabled);
                setShowNikud((v) => !v);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border-2 transition active:scale-95 touch-manipulation ${
                showNikud
                  ? 'bg-blue-100 border-blue-300 text-blue-800'
                  : 'bg-gray-100 border-gray-200 text-gray-500'
              }`}
            >
              {showNikud ? 'נִיקּוּד' : 'בלי ניקוד'}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'השתק צלילים' : 'הפעל צלילים'}
              className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border-2 transition active:scale-95 touch-manipulation ${
                soundEnabled
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-gray-100 border-gray-200 opacity-60'
              }`}
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
          </div>
        </div>

        {/* שורת מדדים: שליטה ברמה, נקודות, רצף ושיא */}
        <div className="flex items-center justify-between bg-sky-50/80 border border-sky-100 rounded-2xl px-2.5 py-1.5 text-sm font-bold">
          {/* שליטה ידנית ברמה */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleLevelChange(-1)}
              disabled={level <= 1}
              aria-label="הורד רמה"
              className="w-7 h-7 rounded-lg bg-white border border-sky-200 text-blue-700 font-black text-base flex items-center justify-center shadow-sm active:scale-90 disabled:opacity-35 touch-manipulation"
            >
              −
            </button>
            <span className="text-blue-800 min-w-[3.4rem] text-center">
              רמה {level}
            </span>
            <button
              type="button"
              onClick={() => handleLevelChange(1)}
              aria-label="העלה רמה"
              className="w-7 h-7 rounded-lg bg-white border border-sky-200 text-blue-700 font-black text-base flex items-center justify-center shadow-sm active:scale-90 touch-manipulation"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="text-emerald-600">⭐ {score}</span>
            {streak >= 2 && <span className="text-orange-500">🔥 {streak}</span>}
            <span className="text-amber-600">🏆 {bestScore}</span>
          </div>
        </div>

        {/* אזור התרגיל (משמאל לימין) */}
        <div
          dir="ltr"
          className="min-h-[5.5rem] sm:min-h-[6.5rem] bg-gradient-to-b from-white to-sky-50/60 rounded-2xl border-2 border-sky-100 px-2 py-3 flex flex-wrap items-center justify-center gap-1 sm:gap-2"
        >
          {problem.equation.map((item, idx) => {
            const isInGroup =
              groupedOpIdx !== null &&
              idx >= groupedOpIdx - 1 &&
              idx <= groupedOpIdx + 1;
            const isGroupStart = groupedOpIdx !== null && idx === groupedOpIdx - 1;
            const isGroupEnd = groupedOpIdx !== null && idx === groupedOpIdx + 1;
            const dimClass =
              groupedOpIdx !== null && !isInGroup ? 'opacity-30' : 'opacity-100';

            let nodeEl;

            if (item.type === 'operand') {
              const isSpeaking = speakingIdx === idx;
              nodeEl = (
                <div className={`flex flex-col items-center transition-opacity ${dimClass}`}>
                  <button
                    type="button"
                    onClick={() => handleSpeakItem(item.item, idx)}
                    aria-label="הקרא שם תמונה"
                    className={`text-4xl sm:text-5xl leading-none p-1 rounded-xl transition-transform active:scale-95 touch-manipulation ${
                      isSpeaking ? 'scale-125' : 'hover:scale-110'
                    }`}
                  >
                    {item.item.emoji}
                  </button>
                  <span
                    className={`text-xs sm:text-sm font-black mt-0.5 px-1.5 rounded-md transition-opacity ${
                      showValuesInEquation
                        ? 'opacity-100 bg-amber-100 text-amber-900'
                        : 'opacity-0'
                    }`}
                  >
                    {item.item.value}
                  </span>
                </div>
              );
            } else if (item.type === 'number') {
              nodeEl = (
                <div className={`flex flex-col items-center transition-opacity ${dimClass}`}>
                  <span className="min-w-[2.5rem] h-11 sm:h-12 px-2 rounded-xl bg-purple-100 border-2 border-purple-400 text-purple-800 text-2xl sm:text-3xl font-black flex items-center justify-center shadow-sm">
                    {item.value < 0 ? `(${item.value})` : item.value}
                  </span>
                  <span className="text-xs sm:text-sm font-black mt-0.5 px-1.5 opacity-0">
                    {item.value}
                  </span>
                </div>
              );
            } else {
              const groupable =
                status !== 'correct' &&
                status !== 'revealed' &&
                canGroupAt(problem.equation, idx);
              const isActiveOp = groupedOpIdx === idx;

              nodeEl = (
                <div className={`flex flex-col items-center transition-opacity ${dimClass}`}>
                  {groupable ? (
                    <button
                      type="button"
                      onClick={() => handleToggleGroup(idx)}
                      aria-label="קבץ בסוגריים"
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full text-2xl sm:text-3xl font-black flex items-center justify-center border-2 transition active:scale-90 touch-manipulation ${
                        isActiveOp
                          ? 'bg-purple-500 border-purple-700 text-white shadow-md scale-110'
                          : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100'
                      }`}
                    >
                      {item.op}
                    </button>
                  ) : (
                    <span className="text-2xl sm:text-4xl font-black text-gray-500 px-1">
                      {item.op}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm mt-0.5 opacity-0">.</span>
                </div>
              );
            }

            return (
              <React.Fragment key={idx}>
                {isGroupStart && (
                  <span className="text-4xl sm:text-5xl font-black text-purple-600 leading-none pb-4">
                    (
                  </span>
                )}
                {nodeEl}
                {isGroupEnd && (
                  <span className="text-4xl sm:text-5xl font-black text-purple-600 leading-none pb-4">
                    )
                  </span>
                )}
              </React.Fragment>
            );
          })}

          {/* סימן שווה ותיבת תשובה סופית */}
          <div
            className={`flex items-center gap-1.5 pb-4 transition-opacity ${
              groupedOpIdx !== null ? 'opacity-30' : 'opacity-100'
            }`}
          >
            <span className="text-2xl sm:text-4xl font-black text-gray-500">=</span>
            <div
              className={`min-w-[3rem] h-11 sm:h-12 px-2.5 rounded-xl border-2 text-2xl sm:text-3xl font-black flex items-center justify-center transition-colors ${
                status === 'correct'
                  ? 'bg-emerald-100 border-emerald-400 text-emerald-700'
                  : status === 'revealed'
                  ? 'bg-amber-100 border-amber-400 text-amber-800'
                  : status === 'wrong'
                  ? 'bg-rose-50 border-rose-400 text-rose-600'
                  : 'bg-white border-blue-300 text-blue-700 shadow-inner'
              }`}
            >
              {groupedOpIdx === null ? userInput || '?' : '?'}
            </div>
          </div>
        </div>

        {/* המילון (ממוין לפי א-ב עברי) */}
        <div className="bg-amber-50/90 rounded-2xl p-2.5 sm:p-3 border-2 border-amber-200/80">
          <div className="flex flex-wrap justify-center gap-2">
            {problem.dictionary.map((item, idx) => {
              const highlightUsed = showValuesInEquation && item.isUsed;
              const dimUnused = showValuesInEquation && !item.isUsed;

              return (
                <div
                  key={idx}
                  className={`px-3 py-1.5 rounded-xl border-2 text-base sm:text-lg font-bold flex items-center gap-1.5 shadow-sm transition-all ${
                    highlightUsed
                      ? 'bg-emerald-50 border-emerald-400 scale-105'
                      : dimUnused
                      ? 'bg-gray-50 border-gray-200 opacity-40'
                      : 'bg-white border-amber-200/70'
                  }`}
                >
                  <span className="text-blue-700">
                    {showNikud ? item.nikud : item.name}
                  </span>
                  <span className="text-gray-300 font-normal">=</span>
                  <span dir="ltr" className="text-rose-600 font-black">
                    {item.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* שורת משוב, תצוגת תשובת סוגריים, כפתור תשובה וכפתור בדיקה */}
        <div className="min-h-[3.25rem] flex items-center justify-between gap-2">
          <div className="flex-1 flex flex-wrap items-center gap-2 min-w-0">
            {/* כשפותרים סוגריים, מוצגת כאן תיבת הקלט הסגולה */}
            {groupedOpIdx !== null && (
              <div
                dir="ltr"
                className="flex items-center gap-1.5 bg-purple-50 border-2 border-purple-300 rounded-xl px-2.5 py-1"
              >
                <span className="text-purple-600 font-black text-base">( ) =</span>
                <span className="min-w-[1.8rem] text-center text-xl font-black text-purple-900">
                  {userInput || '?'}
                </span>
              </div>
            )}

            {message && (
              <span
                className={`text-sm sm:text-base font-black ${
                  status === 'correct'
                    ? 'text-emerald-600'
                    : status === 'revealed'
                    ? 'text-amber-700'
                    : message === 'יופי! 👍'
                    ? 'text-purple-600'
                    : 'text-rose-500'
                }`}
              >
                {message}
              </span>
            )}

            {/* כפתור ויתור מופיע אחרי טעות ראשונה, לפי החלטת הילד */}
            {wrongAttempts > 0 && status !== 'correct' && status !== 'revealed' && (
              <button
                type="button"
                onClick={handleReveal}
                className="bg-amber-100 hover:bg-amber-200 active:scale-95 text-amber-800 border-2 border-amber-300 font-bold text-xs sm:text-sm px-3 py-1.5 rounded-full transition touch-manipulation"
              >
                💡 תשובה
              </button>
            )}
          </div>

          {status !== 'revealed' && (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="shrink-0 h-11 sm:h-12 px-6 sm:px-8 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 active:scale-95 text-white font-black text-lg sm:text-xl rounded-2xl border-b-4 border-emerald-700 shadow-md transition touch-manipulation disabled:opacity-40"
            >
              בדוק ✓
            </button>
          )}
        </div>

        {/* מקלדת מספרים מובנית (או כפתור המשך לאחר גילוי תשובה) */}
        <Keypad
          status={status}
          userInput={userInput}
          onDigit={handleDigit}
          onToggleMinus={handleToggleMinus}
          onBackspace={handleBackspace}
          onContinueAfterReveal={handleContinueAfterReveal}
        />
      </div>
    </div>
  );
}
