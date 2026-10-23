// Diagnostic quiz question bank with difficulty levels (IRT b-parameter proxies).
// Bilingual AR/EN per question. Difficulty ranges roughly -2 (easy) to +2 (hard).

export interface DiagnosticQuestion {
  id: string;
  difficulty: number;
  subject: "math";
  question: { ar: string; en: string; fr: string };
  choices: { ar: string[]; en: string[]; fr: string[] };
  correct: number;
}

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: "q1",
    difficulty: -1.5,
    subject: "math",
    question: { ar: "كم يساوي ٢ + ٣؟", en: "What is 2 + 3?", fr: "Combien fait 2 + 3 ?" },
    choices: { ar: ["٤", "٥", "٦", "٧"], en: ["4", "5", "6", "7"], fr: ["4", "5", "6", "7"] },
    correct: 1,
  },
  {
    id: "q2",
    difficulty: -1,
    subject: "math",
    question: { ar: "كم يساوي ٧ - ٤؟", en: "What is 7 - 4?", fr: "Combien fait 7 - 4 ?" },
    choices: { ar: ["٢", "٣", "٤", "٥"], en: ["2", "3", "4", "5"], fr: ["2", "3", "4", "5"] },
    correct: 1,
  },
  {
    id: "q3",
    difficulty: -0.5,
    subject: "math",
    question: { ar: "كم زوجاً في العدد ١٢؟", en: "Is 12 even or odd?", fr: "12 est-il pair ou impair ?" },
    choices: { ar: ["زوجي", "فردي", "كلاهما", "لا شيء"], en: ["Even", "Odd", "Both", "Neither"], fr: ["Pair", "Impair", "Les deux", "Aucun"] },
    correct: 0,
  },
  {
    id: "q4",
    difficulty: 0,
    subject: "math",
    question: { ar: "كم يساوي ٦ × ٤؟", en: "What is 6 × 4?", fr: "Combien fait 6 × 4 ?" },
    choices: { ar: ["٢٠", "٢٢", "٢٤", "٢٦"], en: ["20", "22", "24", "26"], fr: ["20", "22", "24", "26"] },
    correct: 2,
  },
  {
    id: "q5",
    difficulty: 0.5,
    subject: "math",
    question: { ar: "ما ناتج ٤٨ ÷ ٦؟", en: "What is 48 ÷ 6?", fr: "Combien fait 48 ÷ 6 ?" },
    choices: { ar: ["٦", "٧", "٨", "٩"], en: ["6", "7", "8", "9"], fr: ["6", "7", "8", "9"] },
    correct: 2,
  },
  {
    id: "q6",
    difficulty: 1,
    subject: "math",
    question: { ar: "إذا كان لديك ٣ صناديق في كل منها ٥ تفاحات، كم تفاحة في المجموع؟", en: "If you have 3 boxes with 5 apples each, how many apples total?", fr: "Tu as 3 boîtes de 5 pommes chacune. Combien de pommes au total ?" },
    choices: { ar: ["٨", "١٢", "١٥", "١٨"], en: ["8", "12", "15", "18"], fr: ["8", "12", "15", "18"] },
    correct: 2,
  },
  {
    id: "q7",
    difficulty: 1.5,
    subject: "math",
    question: { ar: "ما الكسر المكافئ لـ ١/٢؟", en: "Which fraction equals 1/2?", fr: "Quelle fraction équivaut à 1/2 ?" },
    choices: { ar: ["٢/٣", "٣/٦", "٢/٥", "٤/٧"], en: ["2/3", "3/6", "2/5", "4/7"], fr: ["2/3", "3/6", "2/5", "4/7"] },
    correct: 1,
  },
  {
    id: "q8",
    difficulty: 2,
    subject: "math",
    question: { ar: "إذا كان المثلث له زاوية ٩٠° وأخرى ٣٥°، كم تساوي الزاوية الثالثة؟", en: "A triangle has angles 90° and 35°. What's the third angle?", fr: "Un triangle a des angles de 90° et 35°. Quel est le troisième ?" },
    choices: { ar: ["٤٥°", "٥٥°", "٦٥°", "٧٠°"], en: ["45°", "55°", "65°", "70°"], fr: ["45°", "55°", "65°", "70°"] },
    correct: 1,
  },
];

// Simple 1PL (Rasch) IRT: P(correct) = 1 / (1 + exp(-(theta - b)))
export function probabilityCorrect(theta: number, difficulty: number): number {
  return 1 / (1 + Math.exp(-(theta - difficulty)));
}

// Update theta via a simple gradient step: move up if correct, down if not,
// scaled by how surprising the response was (information-weighted).
export function updateTheta(theta: number, correct: boolean, difficulty: number): number {
  const p = probabilityCorrect(theta, difficulty);
  const info = p * (1 - p); // Fisher information for 1PL
  const step = 0.7 * info;
  return correct ? theta + step : theta - step;
}

// Pick the next question whose difficulty is closest to current theta
// (maximizing information), excluding already-asked questions.
export function pickNextQuestion(theta: number, asked: Set<string>): DiagnosticQuestion | null {
  const remaining = DIAGNOSTIC_QUESTIONS.filter((q) => !asked.has(q.id));
  if (remaining.length === 0) return null;
  let best = remaining[0];
  let bestDist = Math.abs(best.difficulty - theta);
  for (const q of remaining) {
    const d = Math.abs(q.difficulty - theta);
    if (d < bestDist) { best = q; bestDist = d; }
  }
  return best;
}
