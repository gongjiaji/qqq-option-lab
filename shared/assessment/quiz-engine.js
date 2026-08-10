import { materializeQuestion, seededRandom } from "./parameter-generator.js";

export function selectQuestions(questions, { count, seed = 1, mode = "initial" }) {
  const random = seededRandom(seed);
  const shuffled = [...questions].sort(() => random() - .5);
  const picked = [];
  const types = ["concept", "calculation", "decision", "misconception"];
  const requiredDifficulties = mode === "mastery" ? ["L1", "L2", "L2", "L3"] : ["L1", "L1", "L2", "L2"];
  for (const [index, type] of types.entries()) {
    const candidates = shuffled.filter((question) => question.type === type);
    const preferred = candidates.find((question) => question.difficulty === requiredDifficulties[index]) || candidates[0];
    if (preferred && picked.length < count) picked.push(preferred);
  }
  const targetCounts = mode === "mastery" ? { L1: 1, L2: 2, L3: 1 } : { L1: 4, L2: 3, L3: 1 };
  for (const difficulty of ["L3", "L2", "L1"]) {
    const current = picked.filter((question) => question.difficulty === difficulty).length;
    picked.push(...shuffled.filter((question) => question.difficulty === difficulty && !picked.includes(question)).slice(0, Math.max(0, targetCounts[difficulty] - current)));
  }
  for (const question of shuffled) if (picked.length < count && !picked.includes(question)) picked.push(question);
  return picked.slice(0, count).map((question, index) => materializeQuestion(question, seed + index * 101));
}

export function gradeAnswer(question, selectedAnswer) {
  const selectedIds = Array.isArray(selectedAnswer) ? selectedAnswer : [selectedAnswer];
  const correctIds = question.choices.filter((choice) => choice.correct).map((choice) => choice.id);
  const correct = selectedIds.length === correctIds.length && selectedIds.every((id) => correctIds.includes(id));
  const selectedChoices = question.choices.filter((choice) => selectedIds.includes(choice.id));
  return { correct, correctIds, errorTags: correct ? [] : [...new Set(selectedChoices.flatMap((choice) => choice.errorTags || []))], feedback: selectedChoices.map((choice) => choice.feedback) };
}

export function nextQuestionState(state, action) {
  const allowed = { unseen: ["attempt"], attempted: ["correct", "incorrect", "revealed"], incorrect: ["remediate"], correct: [], revealed: [], remediated: [] };
  if (!allowed[state]?.includes(action)) throw new Error(`Invalid question transition: ${state} -> ${action}`);
  return { attempt: "attempted", correct: "correct", incorrect: "incorrect", revealed: "revealed", remediate: "remediated" }[action];
}

export function findRemediation(questions, current, seed) {
  const candidates = questions.filter((q) => q.id !== current.id && q.remediation.variantGroup === current.remediation.variantGroup);
  if (!candidates.length) return materializeQuestion(current, seed + 1);
  return materializeQuestion(candidates[seed % candidates.length], seed + 1);
}
