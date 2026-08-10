import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [bank, schema, taxonomy] = await Promise.all([
  readJson(new URL("chapters/01-contract-basics/quiz.json", root)),
  readJson(new URL("data/schemas/quiz.schema.json", root)),
  readJson(new URL("data/taxonomy/misconceptions.json", root))
]);
const errors = [];
const allowedTypes = new Set(schema.$defs.question.properties.type.enum);
const allowedDifficulties = new Set(schema.$defs.question.properties.difficulty.enum);
const allowedFormats = new Set(schema.$defs.question.properties.format.enum);
const validTags = new Set(taxonomy.tags.map((tag) => tag.id));
const ids = new Set();
if (bank.schemaVersion !== "1.0" || !/^\d{2}$/.test(bank.chapterId)) errors.push("invalid bank header");
if (!Array.isArray(bank.questions) || bank.questions.length < 1) errors.push("questions must be a non-empty array");
for (const [index, question] of bank.questions.entries()) {
  const at = `questions[${index}]`;
  for (const key of ["id","type","difficulty","format","prompt","concepts","misconceptionsTested","choices","explanation","remediation"]) if (!(key in question)) errors.push(`${at} missing ${key}`);
  if (ids.has(question.id)) errors.push(`${at} duplicate id ${question.id}`); ids.add(question.id);
  if (!/^ch\d{2}-[a-z0-9-]+$/.test(question.id)) errors.push(`${at} invalid id`);
  if (!allowedTypes.has(question.type) || !allowedDifficulties.has(question.difficulty) || !allowedFormats.has(question.format)) errors.push(`${at} invalid enum`);
  if (!Array.isArray(question.concepts) || !question.concepts.length) errors.push(`${at} needs concepts`);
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
if (bank.questions.length < 16 || bank.questions.length > 20) errors.push("chapter 1 bank must contain 16-20 templates");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`Quiz valid: ${bank.questions.length} questions; ${JSON.stringify(counts)}`);

async function readJson(url) { return JSON.parse(await readFile(url, "utf8")); }
