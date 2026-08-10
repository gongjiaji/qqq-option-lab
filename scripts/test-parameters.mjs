import { readFile, readdir } from "node:fs/promises";
import { generateParameters, materializeQuestion } from "../shared/assessment/parameter-generator.js";

const root = new URL("../", import.meta.url);
const entries = await readdir(new URL("chapters/", root), { withFileTypes: true });
const templates = [];
for (const entry of entries.filter((item) => item.isDirectory())) {
  try {
    const bank = JSON.parse(await readFile(new URL(`chapters/${entry.name}/quiz.json`, root), "utf8"));
    templates.push(...bank.questions.filter((question) => question.parameters?.mode === "template"));
  } catch (error) { if (error.code !== "ENOENT") throw error; }
}
if (!templates.length) throw new Error("No parameterized templates found");
for (let seed = 1; seed <= 1000; seed += 1) {
  for (const question of templates) {
    const first = generateParameters(question.parameters, seed);
    const repeat = generateParameters(question.parameters, seed);
    if (JSON.stringify(first) !== JSON.stringify(repeat)) throw new Error(`${question.id}: seed ${seed} is not reproducible`);
    const rendered = materializeQuestion(question, seed);
    if (/\{[A-Za-z_]\w*(?::\d+)?\}/.test(rendered.prompt + rendered.choices.map((choice) => choice.text + choice.feedback).join("") + Object.values(rendered.explanation).join(""))) throw new Error(`${question.id}: unresolved placeholder at seed ${seed}`);
  }
}
console.log(`Parameter test passed: ${templates.length} templates × 1000 seeds; reproducible and constraint-safe`);
