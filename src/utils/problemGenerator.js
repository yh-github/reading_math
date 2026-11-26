import { THEMES } from '../data/themes.js';

/**
 * Returns a shuffled copy of an array using the Fisher-Yates algorithm.
 */
export function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Extracts the numeric value of an equation node (either an emoji operand or a collapsed number).
 */
export function getOperandValue(node) {
  return node.type === 'number' ? node.value : node.item.value;
}

/**
 * Checks whether wrapping the pair around opIdx in parentheses preserves operator precedence.
 * Intentionally allows negative sub-results so grouping never spoils the answer.
 */
export function canGroupAt(eq, opIdx) {
  if (!eq || eq.length < 5) return false;
  if (opIdx < 1 || opIdx >= eq.length - 1) return false;
  if (eq[opIdx].type !== 'operator') return false;

  // אם לפני הזוג יש סימן '-', הוספת סוגריים תשנה את התוצאה (X - a + b != X - (a + b))
  if (opIdx > 1 && eq[opIdx - 2]?.op === '-') return false;

  return true;
}

/**
 * Evaluates a grouped pair around opIdx and returns its expected result.
 */
export function evaluatePairAt(eq, opIdx) {
  const leftVal = getOperandValue(eq[opIdx - 1]);
  const rightVal = getOperandValue(eq[opIdx + 1]);
  return eq[opIdx].op === '+' ? leftVal + rightVal : leftVal - rightVal;
}

/**
 * Generates an equation, its non-negative solution, and a Hebrew-sorted dictionary with distractors.
 */
export function createProblem(currentLevel, currentTheme) {
  const themeData = THEMES[currentTheme] || THEMES.fruits;
  const availableItems = themeData.items;

  const numOperands = currentLevel <= 3 ? 2 : currentLevel <= 6 ? 3 : 4;
  const maxVal = Math.min(3 + currentLevel * 2, 20);
  // מילים מסיחות: ברמה 1 אין, ברמות 2-3 אחת, מרמה 4 ומעלה שתיים
  const numDistractors = currentLevel <= 1 ? 0 : currentLevel <= 3 ? 1 : 2;

  let valid = false;
  let attempts = 0;
  let equation = [];
  let result = 0;
  let usedItems = [];
  let remainingPool = [];

  while (!valid && attempts < 120) {
    const shuffled = shuffleArray(availableItems);
    usedItems = shuffled.slice(0, numOperands).map((item) => ({
      ...item,
      value: Math.floor(Math.random() * maxVal) + 1,
      isUsed: true,
    }));
    remainingPool = shuffled.slice(numOperands);

    equation = [];
    result = usedItems[0].value;
    equation.push({ type: 'operand', item: usedItems[0] });

    let tempValid = true;
    for (let i = 1; i < numOperands; i++) {
      const op = currentLevel <= 2 ? '+' : Math.random() > 0.5 ? '+' : '-';
      const currentItem = usedItems[i];

      equation.push({ type: 'operator', op });
      equation.push({ type: 'operand', item: currentItem });

      if (op === '+') {
        result += currentItem.value;
      } else {
        result -= currentItem.value;
      }

      // מבטיח שתוצאת הביניים משמאל לימין והתוצאה הסופית אינן שליליות
      if (result < 0) {
        tempValid = false;
        break;
      }
    }

    if (tempValid && result >= 0) {
      valid = true;
    }
    attempts++;
  }

  // מנגנון גיבוי בטוח במקרה נדיר שלא נמצא תרגיל בלולאה
  if (!valid) {
    const shuffled = shuffleArray(availableItems);
    usedItems = shuffled.slice(0, numOperands).map((item) => ({
      ...item,
      value: Math.floor(Math.random() * Math.max(3, Math.floor(maxVal / 2))) + 1,
      isUsed: true,
    }));
    remainingPool = shuffled.slice(numOperands);
    equation = [];
    result = 0;
    usedItems.forEach((item, idx) => {
      if (idx > 0) equation.push({ type: 'operator', op: '+' });
      equation.push({ type: 'operand', item });
      result += item.value;
    });
  }

  // הוספת מילים מסיחות ומיון המילון כולו לפי האלפבית העברי
  const distractors = remainingPool.slice(0, numDistractors).map((item) => ({
    ...item,
    value: Math.floor(Math.random() * maxVal) + 1,
    isUsed: false,
  }));

  const dictionary = [...usedItems, ...distractors].sort((a, b) =>
    a.name.localeCompare(b.name, 'he')
  );

  return { equation, result, dictionary };
}
