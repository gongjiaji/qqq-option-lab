export function seededRandom(seed) {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;
  return () => { state += 0x6d2b79f5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function expressionValue(expression, values) {
  if (!/^[\w\s.+\-*/%()<>!=&|]+$/.test(expression)) throw new Error(`Unsafe expression: ${expression}`);
  const names = Object.keys(values);
  if (names.some((name) => !/^[A-Za-z_]\w*$/.test(name))) throw new Error("Invalid parameter name");
  return Function(...names, `"use strict"; return (${expression});`)(...names.map((name) => values[name]));
}

function chooseField(rule, random) {
  if (Array.isArray(rule.values)) return rule.values[Math.floor(random() * rule.values.length)];
  if (Number.isFinite(rule.min) && Number.isFinite(rule.max)) {
    const step = rule.step || 1;
    const count = Math.floor((rule.max - rule.min) / step) + 1;
    return Number((rule.min + Math.floor(random() * count) * step).toFixed(10));
  }
  throw new Error("A field needs values, min/max, or derive");
}

export function generateParameters(spec = { mode: "static", fields: {}, constraints: [] }, seed = 1, maxAttempts = 200) {
  if (spec.mode === "static") return { values: {}, seed, variantId: `static-${seed}` };
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const random = seededRandom((Number(seed) + attempt * 2654435761) >>> 0);
    const values = {};
    for (const [name, rule] of Object.entries(spec.fields || {})) if (!rule.derive) values[name] = chooseField(rule, random);
    for (const [name, rule] of Object.entries(spec.fields || {})) if (rule.derive) values[name] = expressionValue(rule.derive, values);
    if ((spec.constraints || []).every((constraint) => Boolean(expressionValue(constraint, values)))) {
      return { values, seed, variantId: `${seed}-${hashValues(values)}` };
    }
  }
  throw new Error(`No valid parameter set after ${maxAttempts} attempts`);
}

export function interpolate(template, values) {
  return String(template).replace(/\{([A-Za-z_]\w*)(?::(\d+))?\}/g, (_, key, digits) => {
    if (!(key in values)) return `{${key}}`;
    return digits === undefined ? String(values[key]) : Number(values[key]).toFixed(Number(digits));
  });
}

export function materializeQuestion(question, seed) {
  const generated = generateParameters(question.parameters, seed);
  return { ...question, prompt: interpolate(question.prompt, generated.values), choices: question.choices.map((choice) => ({ ...choice, text: interpolate(choice.text, generated.values), feedback: interpolate(choice.feedback, generated.values) })), explanation: Object.fromEntries(Object.entries(question.explanation).map(([key, value]) => [key, interpolate(value, generated.values)])), parameterValues: generated.values, seed, variantId: `${question.id}-${generated.variantId}` };
}

function hashValues(values) {
  let hash = 2166136261;
  for (const character of JSON.stringify(values)) { hash ^= character.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(36);
}
