import { useState } from 'react';
import { THEMES } from '../data/themes.js';

/**
 * Modal dialog housing non-essential HUD items: scores, level controls,
 * theme selection, nikud/sound toggles, and new-game reset.
 */
export default function SettingsModal({
  isOpen,
  onClose,
  theme,
  onThemeChange,
  level,
  onLevelChange,
  score,
  streak,
  bestScore,
  showNikud,
  onToggleNikud,
  soundEnabled,
  onToggleSound,
  onResetGame,
  onTapSound,
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmReset(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="הגדרות"
    >
      <div
        dir="rtl"
        className="w-full max-w-sm bg-white rounded-3xl border-4 border-amber-300 shadow-2xl p-4 flex flex-col gap-3 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-amber-800 flex items-center gap-1.5">
            <span aria-hidden="true">⚙️</span>
            <span>הגדרות</span>
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="סגור הגדרות"
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 active:scale-95 text-gray-600 font-black text-base flex items-center justify-center transition touch-manipulation"
          >
            ✕
          </button>
        </div>

        {/* ניקוד והישגים */}
        <div className="grid grid-cols-3 gap-2 bg-sky-50/90 border border-sky-100 rounded-2xl p-2.5 text-center">
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-gray-500">ניקוד</span>
            <span className="text-base font-black text-emerald-600">⭐ {score}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-gray-500">רצף</span>
            <span className="text-base font-black text-orange-500">🔥 {streak}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-gray-500">שיא</span>
            <span className="text-base font-black text-amber-600">🏆 {bestScore}</span>
          </div>
        </div>

        {/* שליטה ברמה */}
        <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2">
          <span className="text-sm font-black text-gray-700">רמה</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLevelChange(-1)}
              disabled={level <= 1}
              aria-label="הורד רמה"
              className="w-8 h-8 rounded-xl bg-white border border-sky-200 text-blue-700 font-black text-lg flex items-center justify-center shadow-sm active:scale-90 disabled:opacity-35 touch-manipulation"
            >
              −
            </button>
            <span className="text-blue-800 font-black text-base min-w-[2.5rem] text-center">
              {level}
            </span>
            <button
              type="button"
              onClick={() => onLevelChange(1)}
              aria-label="העלה רמה"
              className="w-8 h-8 rounded-xl bg-white border border-sky-200 text-blue-700 font-black text-lg flex items-center justify-center shadow-sm active:scale-90 touch-manipulation"
            >
              +
            </button>
          </div>
        </div>

        {/* בחירת נושא */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-black text-gray-500 px-1">נושא</span>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.entries(THEMES).map(([key, data]) => {
              const selected = theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onThemeChange(key)}
                  className={`py-2 px-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition active:scale-95 touch-manipulation ${
                    selected
                      ? 'bg-amber-100 border-amber-400 text-amber-900 shadow-sm'
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {data.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ניקוד וצלילים */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleNikud}
            className={`py-2 px-2.5 rounded-xl text-sm font-bold border-2 transition active:scale-95 touch-manipulation ${
              showNikud
                ? 'bg-blue-100 border-blue-300 text-blue-800'
                : 'bg-gray-100 border-gray-200 text-gray-500'
            }`}
          >
            {showNikud ? 'נִיקּוּד ✓' : 'בלי ניקוד'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`py-2 px-2.5 rounded-xl text-sm font-bold border-2 transition active:scale-95 touch-manipulation ${
              soundEnabled
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-gray-100 border-gray-200 text-gray-500'
            }`}
          >
            {soundEnabled ? '🔊 צליל פועל' : '🔇 מושתק'}
          </button>
        </div>

        {/* משחק חדש */}
        <div className="pt-1 border-t border-gray-100 flex flex-col gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                onTapSound();
                setConfirmReset(true);
              }}
              className="w-full py-2 px-3 bg-gray-100 hover:bg-gray-200 active:scale-95 text-gray-700 font-bold text-sm rounded-xl transition touch-manipulation flex items-center justify-center gap-1.5"
            >
              <span aria-hidden="true">↺</span>
              <span>משחק חדש</span>
            </button>
          ) : (
            <div className="flex flex-col gap-2 bg-rose-50/70 border border-rose-200 rounded-2xl p-2.5">
              <p className="text-xs font-black text-rose-800 text-center">
                התחלת משחק חדש?
              </p>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetGame(false);
                }}
                className="w-full py-2 px-3 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white font-black text-xs sm:text-sm rounded-xl border-b-4 border-blue-700 transition touch-manipulation"
              >
                אפס ⭐ וחזור לרמה 1
              </button>
              {bestScore > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetGame(true);
                  }}
                  className="w-full py-1.5 px-3 bg-rose-100 hover:bg-rose-200 active:scale-95 text-rose-700 border border-rose-300 font-bold text-xs rounded-xl transition touch-manipulation"
                >
                  אפס גם את השיא 🏆
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onTapSound();
                  setConfirmReset(false);
                }}
                className="w-full py-1.5 px-3 bg-white hover:bg-gray-100 active:scale-95 text-gray-600 border border-gray-200 font-bold text-xs rounded-xl transition touch-manipulation"
              >
                ביטול
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
