import { readFile } from "node:fs/promises";
import { generateParameters, materializeQuestion } from "../shared/assessment/parameter-generator.js";

const bank = JSON.parse(await readFile(new URL("../chapters/01-contract-basics/quiz.json", import.meta.url), "utf8"));
const templates = bank.questions.filter((question) => question.parameters?.mode === "template");
if (!templates.length) throw new Error("No parameterized templates found");
for (let seed = 1; seed <= 1000; seed += 1) {
  for (const question of templates) {
    const first = generateParameters(question.parameters, seed);
    const repeat = generateParameters(question.parameters, seed);
    if (JSON.stringify(first) !== JSON.stringify(repeat)) throw new Error(`${question.id}: seed ${seed} is not reproducible`);
    const rendered = materializeQuestion(question, seed);
    if (/\{[A-Za-z_]\w*(?::\d+)?\}/.test(rendered.prompt + rendered.choices.map((choice) => choice.text).join(""))) throw new Error(`${question.id}: unresolved placeholder at seed ${seed}`);
  }
}
console.log(`Parameter test passed: ${templates.length} templates × 1000 seeds; reproducible and constraint-safe`);
