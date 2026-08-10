export const QUESTION_TYPES = ["concept", "calculation", "decision", "misconception"];

export function conceptEvidence(attempts, concept, requiredDistinctVariants = 2) {
  const eligible = attempts.filter((attempt) => !attempt.revealed && attempt.explanationViewed && attempt.concepts?.includes(concept) && attempt.variantId && attempt.answeredAt);
  const latestByVariant = new Map();
  for (const attempt of eligible) {
    const previous = latestByVariant.get(attempt.variantId);
    if (!previous || new Date(attempt.answeredAt) > new Date(previous.answeredAt)) latestByVariant.set(attempt.variantId, attempt);
  }
  const recentDistinct = [...latestByVariant.values()]
    .sort((a, b) => new Date(b.answeredAt) - new Date(a.answeredAt))
    .slice(0, requiredDistinctVariants);
  const passed = recentDistinct.length >= requiredDistinctVariants && recentDistinct.every((attempt) => attempt.correct);
  return { passed, recentDistinct, distinctVariantsCorrect: [...new Set(eligible.filter((attempt) => attempt.correct).map((attempt) => attempt.variantId))] };
}

export function evaluateMastery(attempts, criticalConcepts, { safetyConcepts = [], delayedRetest = false, recentAttempts = attempts } = {}) {
  const eligible = attempts.filter((attempt) => !attempt.revealed && attempt.explanationViewed);
  const recentEligible = recentAttempts.filter((attempt) => !attempt.revealed && attempt.explanationViewed && !attempt.isRemediation);
  const latestByType = Object.fromEntries(QUESTION_TYPES.map((type) => [type, [...recentEligible].reverse().find((a) => a.type === type)]));
  const typeCoverage = Object.fromEntries(QUESTION_TYPES.map((type) => [type, Boolean(latestByType[type]?.correct)]));
  const accuracy = recentEligible.length ? recentEligible.filter((a) => a.correct).length / recentEligible.length : 0;
  const conceptPassed = (concept) => conceptEvidence(eligible, concept).passed;
  const criticalConceptsPassed = criticalConcepts.filter(conceptPassed);
  const safetyPassed = safetyConcepts.every(conceptPassed);
  const triggeredCriticalTags = new Set(eligible.flatMap((a) => a.criticalErrorTags || []));
  const remediatedTags = new Set(eligible.filter((a) => a.correct && a.isRemediation).flatMap((a) => a.remediatesTags || []));
  const misconceptionsCorrected = [...triggeredCriticalTags].every((tag) => remediatedTags.has(tag));
  const passed = Object.values(typeCoverage).every(Boolean) && accuracy >= .8 && criticalConceptsPassed.length === criticalConcepts.length && safetyPassed && misconceptionsCorrected;
  return { passed, status: passed ? (delayedRetest ? "stable-mastery" : "mastered") : "completed-not-mastered", typeCoverage, recentMasteryAccuracy: accuracy, criticalConceptsPassed: criticalConceptsPassed.length, criticalConceptsTotal: criticalConcepts.length, misconceptionsCorrected, safetyPassed };
}

export function chapterCompletion({ contentCompleted, initialQuizCompleted, allIncorrectExplanationsViewed }) {
  return Boolean(contentCompleted && initialQuizCompleted && allIncorrectExplanationsViewed);
}
