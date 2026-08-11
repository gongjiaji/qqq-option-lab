import { allowedEndings, settleContract } from "../../shared/lifecycle/lifecycle-engine.js";
import { findRemediation, gradeAnswer, selectQuestions } from "../../shared/assessment/quiz-engine.js";
import { conceptEvidence, evaluateMastery } from "../../shared/assessment/mastery-engine.js";
import { createStorage } from "../../shared/assessment/storage.js";

const storage = createStorage();
const chapterId = "01";
const seedKey = "qqq-option-lab.ch01.seed";
const sessionSeed = Number(localStorage.getItem(seedKey)) || 20260811;
localStorage.setItem(seedKey, String(sessionSeed));
const [bank, misconceptionTaxonomy] = await Promise.all([
  fetch("quiz.json?v=20260811-2").then((response) => { if (!response.ok) throw new Error("题库加载失败"); return response.json(); }),
  fetch("../../data/taxonomy/misconceptions.json?v=20260811-2").then((response) => { if (!response.ok) throw new Error("误区标签加载失败"); return response.json(); })
]);
const criticalErrorTags = new Set(misconceptionTaxonomy.tags.filter((tag) => tag.risk === "critical").map((tag) => tag.id));
let session = null;

const byId = (id) => document.getElementById(id);
const chapterState = () => storage.load().chapters[chapterId] || {};
function updateStatus() {
  const state = chapterState();
  const labels = { "not-started": "尚未开始", "in-progress": "学习中", "completed-not-mastered": "已完成 · 待掌握", mastered: "已掌握", "stable-mastery": "稳定掌握" };
  byId("chapter-status").textContent = labels[state.status] || "尚未开始";
}

byId("content-complete").addEventListener("click", () => {
  storage.updateChapter(chapterId, { contentCompleted: true, status: "in-progress", contentCompletedAt: new Date().toISOString() });
  byId("content-complete").textContent = "核心内容已完成 ✓";
  updateStatus();
});

const lifePosition = byId("life-position"), lifeEnding = byId("life-ending");
function syncEndings() {
  const labels = { close: "平仓", exercise: "行权", assignment: "被指派", expire: "失效" };
  lifeEnding.innerHTML = allowedEndings(lifePosition.value).map((value) => `<option value="${value}">${labels[value]}</option>`).join("");
  renderLifecycle();
}
function renderLifecycle() {
  const result = settleContract({ position: lifePosition.value, optionType: byId("life-type").value, strike: Number(byId("life-strike").value), premium: Number(byId("life-premium").value), spotAtEnd: Number(byId("life-spot").value), ending: lifeEnding.value });
  byId("life-result").innerHTML = `<strong>${result.shares > 0 ? "+" : ""}${result.shares} 股 · 现金 ${result.cash >= 0 ? "+" : "−"}$${Math.abs(result.cash).toLocaleString()}</strong><p>${result.message}</p>`;
}
byId("life-form").addEventListener("input", (event) => event.target === lifePosition ? syncEndings() : renderLifecycle());
syncEndings();

byId("start-initial").addEventListener("click", () => startQuiz("initial", 8));
byId("start-mastery").addEventListener("click", () => startQuiz("mastery", 4));
function startQuiz(mode, count) {
  const offset = mode === "mastery" ? 5000 + (chapterState().masteryRuns || 0) * 1000 : 0;
  session = { mode, questions: selectQuestions(bank.questions, { count, seed: sessionSeed + offset, mode }), index: 0, selected: null, attempts: [], remediation: null };
  byId("quiz-card").hidden = false;
  renderQuestion();
  byId("quiz-card").scrollIntoView({ behavior: "smooth", block: "center" });
}

function renderQuestion() {
  const question = session.remediation || session.questions[session.index];
  const label = session.remediation ? "纠错变式" : session.mode === "mastery" ? "掌握检查" : "首次题组";
  byId("quiz-card").innerHTML = `<p class="progress-line">${label} · ${session.index + 1} / ${session.questions.length} · ${question.type} · ${question.difficulty}</p><h3>${question.prompt}</h3><div id="choices">${question.choices.map((choice) => `<button class="choice" data-id="${choice.id}"><b>${choice.id.toUpperCase()}.</b> ${choice.text}</button>`).join("")}</div><button id="submit-answer" class="primary" disabled>提交答案</button>`;
  byId("choices").addEventListener("click", (event) => {
    const button = event.target.closest("button"); if (!button) return;
    session.selected = button.dataset.id;
    document.querySelectorAll(".choice").forEach((item) => item.classList.toggle("selected", item === button));
    byId("submit-answer").disabled = false;
  });
  byId("submit-answer").addEventListener("click", submitAnswer);
}

function submitAnswer() {
  const question = session.remediation || session.questions[session.index];
  const grade = gradeAnswer(question, session.selected);
  const selectedChoice = question.choices.find((choice) => choice.id === session.selected);
  document.querySelectorAll(".choice").forEach((button) => { button.disabled = true; if (button.dataset.id === session.selected) button.classList.add(grade.correct ? "correct" : "wrong"); if (button.dataset.id === grade.correctIds[0]) button.classList.add("correct"); });
  const now = new Date().toISOString();
  const remediationTags = session.remediation ? (session.remediationFor || []) : [];
  const attempt = { attemptId: `${question.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, questionId: question.id, variantId: question.variantId, seed: question.seed, chapterId, type: question.type, difficulty: question.difficulty, concepts: question.concepts, selectedAnswer: session.selected, correct: grade.correct, errorTags: grade.errorTags, criticalErrorTags: grade.errorTags.filter((tag) => criticalErrorTags.has(tag)), startedAt: now, answeredAt: now, explanationViewed: true, isRemediation: Boolean(session.remediation), remediatesTags: remediationTags };
  storage.addAttempt(attempt); session.attempts.push(attempt);
  for (const concept of question.concepts) {
    const progress = storage.load();
    const previous = progress.concepts[concept] || { attempts: 0, correct: 0 };
    const evidence = conceptEvidence(progress.attempts, concept);
    storage.updateConcept(concept, { attempts: previous.attempts + 1, correct: previous.correct + Number(grade.correct), distinctVariantsCorrect: evidence.distinctVariantsCorrect, critical: bank.criticalConcepts.includes(concept), status: evidence.passed ? "mastered" : grade.correct ? "provisional-mastery" : "needs-review" });
  }
  const explanation = `<div class="feedback-box ${grade.correct ? "success" : "error"}"><b>${grade.correct ? "答对了" : "需要纠正"}</b><p>${selectedChoice.feedback}</p><p><strong>正确规则：</strong>${question.explanation.rule}</p><p><strong>为何重要：</strong>${question.explanation.whyItMatters}</p></div>`;
  byId("quiz-card").insertAdjacentHTML("beforeend", explanation + `<button id="next-step" class="primary">${!grade.correct && !session.remediation ? "试一道变式题" : "继续"}</button>${!grade.correct && session.remediation ? `<a href="#${question.remediation.lessonAnchor}">回到对应微课</a>` : ""}`);
  byId("submit-answer").remove();
  byId("next-step").addEventListener("click", () => {
    if (!grade.correct && !session.remediation) { session.remediationFor = grade.errorTags; session.remediation = findRemediation(bank.questions, question, question.seed + 997); renderQuestion(); return; }
    if (session.remediation) { session.remediation = null; session.remediationFor = []; }
    session.index += 1;
    if (session.index >= session.questions.length) finishQuiz(); else { session.selected = null; renderQuestion(); }
  });
}

function finishQuiz() {
  const progress = storage.load();
  if (session.mode === "initial") {
    const allDone = session.attempts.filter((attempt) => !attempt.isRemediation).length === session.questions.length;
    storage.updateChapter(chapterId, { initialQuizCompleted: allDone, status: chapterState().contentCompleted && allDone ? "completed-not-mastered" : "in-progress", initialQuizCompletedAt: new Date().toISOString() });
  } else {
    const evidence = storage.load().attempts;
    const result = evaluateMastery(evidence, bank.criticalConcepts, { recentAttempts: session.attempts, safetyConcepts: ["contract.multiplier", "rights-obligations.buyer-seller", "exercise-assignment.lifecycle", "exercise-assignment.auto-exercise"] });
    storage.updateChapter(chapterId, { ...result, masteryCheckPassed: result.passed, masteryRuns: (chapterState().masteryRuns || 0) + 1, masteryCheckedAt: new Date().toISOString() });
  }
  updateStatus();
  const state = chapterState();
  byId("quiz-card").innerHTML = `<h3>本轮完成</h3><p>${session.mode === "mastery" ? `最近检查正确率 ${Math.round((state.recentMasteryAccuracy || 0) * 100)}%，状态：${state.status || "待掌握"}。四类题、总体 80%、关键概念和关键误区纠错需同时满足。` : "首次题组已记录。读完内容后，章节会标记为“已完成 · 待掌握”。"}</p>`;
}

byId("records").addEventListener("click", () => {
  const blob = new Blob([storage.export()], { type: "application/json" });
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "qqq-option-lab-progress.json" }); link.click(); URL.revokeObjectURL(link.href);
});
updateStatus();
