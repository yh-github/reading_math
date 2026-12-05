const DIGIT_BUTTON_CLASS =
  'h-10 sm:h-12 bg-sky-50 hover:bg-sky-100 active:bg-sky-200 active:scale-95 text-blue-900 font-black text-xl sm:text-2xl rounded-xl sm:rounded-2xl border-b-[3px] sm:border-b-4 border-sky-200 shadow-sm transition touch-manipulation disabled:opacity-50';

/**
 * Custom built-in numeric keypad to prevent native mobile keyboards from popping up,
 * or a continue button once the answer has been revealed.
 */
export default function Keypad({
  status,
  userInput,
  onDigit,
  onToggleMinus,
  onBackspace,
  onContinueAfterReveal,
}) {
  if (status === 'revealed') {
    return (
      <button
        type="button"
        onClick={onContinueAfterReveal}
        className="w-full py-2.5 sm:py-3.5 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white font-black text-lg sm:text-xl rounded-xl sm:rounded-2xl border-b-[3px] sm:border-b-4 border-blue-700 shadow-lg transition touch-manipulation"
      >
        הבא ←
      </button>
    );
  }

  const isCorrect = status === 'correct';

  return (
    <div dir="ltr" className="grid grid-cols-3 gap-1.5 sm:gap-2">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
        <button
          key={num}
          type="button"
          disabled={isCorrect}
          onClick={() => onDigit(num)}
          className={DIGIT_BUTTON_CLASS}
        >
          {num}
        </button>
      ))}

      {/* כפתור מינוס לתוצאות ביניים שליליות */}
      <button
        type="button"
        disabled={isCorrect}
        onClick={onToggleMinus}
        aria-label="סימן מינוס"
        className={`h-10 sm:h-12 font-black text-xl sm:text-2xl rounded-xl sm:rounded-2xl border-b-[3px] sm:border-b-4 shadow-sm transition active:scale-95 touch-manipulation disabled:opacity-40 ${
          userInput.startsWith('-')
            ? 'bg-purple-500 border-purple-700 text-white'
            : 'bg-purple-50 hover:bg-purple-100 active:bg-purple-200 border-purple-200 text-purple-800'
        }`}
      >
        −
      </button>

      <button
        type="button"
        disabled={isCorrect}
        onClick={() => onDigit(0)}
        className={DIGIT_BUTTON_CLASS}
      >
        0
      </button>

      <button
        type="button"
        disabled={isCorrect || !userInput}
        onClick={onBackspace}
        aria-label="מחק ספרה"
        className="h-10 sm:h-12 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 active:scale-95 text-rose-600 font-black text-lg sm:text-xl rounded-xl sm:rounded-2xl border-b-[3px] sm:border-b-4 border-rose-200 shadow-sm transition touch-manipulation disabled:opacity-40"
      >
        ⌫
      </button>
    </div>
  );
}
