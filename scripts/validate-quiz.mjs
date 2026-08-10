import { readFile, readdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [schema, taxonomy, conceptsTaxonomy, chapterEntries] = await Promise.all([
  readJson(new URL("data/schemas/quiz.schema.json", root)),
  readJson(new URL("data/taxonomy/misconceptions.json", root)),
  readJson(new URL("data/taxonomy/concepts.json", root)),
  readdir(new URL("chapters/", root), { withFileTypes: true })
]);
const bankUrls = [];
for (const entry of chapterEntries.filter((item) => item.isDirectory())) {
  const url = new URL(`chapters/${entry.name}/quiz.json`, root);
  try { await readFile(url); bankUrls.push(url); } catch (error) { if (error.code !== "ENOENT") throw error; }
}
const errors = [];
const allowedTypes = new Set(schema.$defs.question.properties.type.enum);
const allowedDifficulties = new Set(schema.$defs.question.properties.difficulty.enum);
const allowedFormats = new Set(schema.$defs.question.properties.format.enum);
const validTags = new Set(taxonomy.tags.map((tag) => tag.id));
const validConcepts = new Set(conceptsTaxonomy.concepts.map((concept) => concept.id));
const ids = new Set();
for (const bankUrl of bankUrls) {
const bank = await readJson(bankUrl);
const bankName = bankUrl.pathname.split("/").slice(-2, -1)[0];
if (bank.schemaVersion !== "1.0" || !/^\d{2}$/.test(bank.chapterId)) errors.push(`${bankName}: invalid bank header`);
if (!Array.isArray(bank.questions) || bank.questions.length < 1) errors.push(`${bankName}: questions must be a non-empty array`);
for (const concept of bank.criticalConcepts || []) if (!validConcepts.has(concept)) errors.push(`${bankName}: unknown criticalConcept ${concept}`);
for (const [index, question] of bank.questions.entries()) {
  const at = `${bankName}.questions[${index}]`;
  for (const key of ["id","type","difficulty","format","prompt","concepts","misconceptionsTested","choices","explanation","remediation"]) if (!(key in question)) errors.push(`${at} missing ${key}`);
  if (ids.has(question.id)) errors.push(`${at} duplicate id ${question.id}`); ids.add(question.id);
  if (!/^ch\d{2}-[a-z0-9-]+$/.test(question.id)) errors.push(`${at} invalid id`);
  if (!allowedTypes.has(question.type) || !allowedDifficulties.has(question.difficulty) || !allowedFormats.has(question.format)) errors.push(`${at} invalid enum`);
  if (!Array.isArray(question.concepts) || !question.concepts.length) errors.push(`${at} needs concepts`);
  for (const concept of question.concepts || []) if (!validConcepts.has(concept)) errors.push(`${at} unknown concept ${concept}`);
  if (!Array.isArray(question.misconceptionsTested)) errors.push(`${at} misconceptionsTested must be an array`);
  else {
    const tested = new Set();
    for (const tag of question.misconceptionsTested) {
      if (!validTags.has(tag)) errors.push(`${at} unknown misconception ${tag}`);
      if (tested.has(tag)) errors.push(`${at} duplicate misconception ${tag}`);
      tested.add(tag);
    }
  }
  if (question.parameters) {
    if (!Array.isArray(question.parameters.constraints)) errors.push(`${at} constraints must be an array`);
    if (question.parameters.mode === "template" && !question.parameters.constraints.length) errors.push(`${at} template needs constraints`);
  }
  const choiceIds = new Set(); let correct = 0;
  if (!Array.isArray(question.choices) || question.choices.length !== 3) errors.push(`${at} must have exactly 3 choices`);
  for (const choice of question.choices || []) {
    if (choiceIds.has(choice.id)) errors.push(`${at} duplicate choice id`); choiceIds.add(choice.id);
    if (!choice.feedback) errors.push(`${at}.${choice.id} missing feedback`);
    if (choice.correct) correct += 1;
    else if (!Array.isArray(choice.errorTags) || choice.errorTags.length < 1 || choice.errorTags.length > 2) errors.push(`${at}.${choice.id} needs 1-2 errorTags`);
    for (const tag of choice.errorTags || []) if (!validTags.has(tag)) errors.push(`${at}.${choice.id} unknown errorTag ${tag}`);
  }
  if (correct !== 1) errors.push(`${at} single choice must have exactly one correct choice`);
  for (const key of ["summary","rule","whyItMatters"]) if (!question.explanation?.[key]) errors.push(`${at} explanation missing ${key}`);
  for (const key of ["variantGroup","lessonAnchor","requiredVariantCorrect"]) if (!(key in (question.remediation || {}))) errors.push(`${at} remediation missing ${key}`);
}
const counts = Object.fromEntries(["concept","calculation","decision","misconception"].map((type) => [type, bank.questions.filter((q) => q.type === type).length]));
if (Object.values(counts).some((count) => count < 4 || count > 5)) errors.push(`type mix must be 4-5 each: ${JSON.stringify(counts)}`);
if (bank.questions.length < 16 || bank.questions.length > 20) errors.push(`${bankName}: bank must contain 16-20 templates`);
const feedbacks = bank.questions.flatMap((question) => question.choices.map((choice) => choice.feedback));
if (new Set(feedbacks).size !== feedbacks.length) errors.push(`${bankName}: choice feedback must be question-specific and unique`);
const explanations = bank.questions.map((question) => JSON.stringify(question.explanation));
if (new Set(explanations).size !== explanations.length) errors.push(`${bankName}: explanations must be question-specific and unique`);
if (["01","02","03","04","05","06","07","08","09","10","11","12","14"].includes(bank.chapterId)) {
  const difficultyCounts = Object.fromEntries(["L1","L2","L3"].map((difficulty) => [difficulty, bank.questions.filter((question) => question.difficulty === difficulty).length]));
  if (difficultyCounts.L1 !== 8 || difficultyCounts.L2 !== 6 || difficultyCounts.L3 !== 2) errors.push(`${bankName}: basic chapter difficulty mix must be 8/6/2, got ${JSON.stringify(difficultyCounts)}`);
}
if (bank.chapterId === "13") {
  const difficultyCounts = Object.fromEntries(["L1","L2","L3"].map((difficulty) => [difficulty, bank.questions.filter((question) => question.difficulty === difficulty).length]));
  if (difficultyCounts.L1 !== 3 || difficultyCounts.L2 !== 7 || difficultyCounts.L3 !== 6) errors.push(`${bankName}: advanced chapter difficulty mix must be 3/7/6, got ${JSON.stringify(difficultyCounts)}`);
}
console.log(`Quiz valid: ${bankName}; ${bank.questions.length} questions; ${JSON.stringify(counts)}`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }

async function readJson(url) { return JSON.parse(await readFile(url, "utf8")); }
