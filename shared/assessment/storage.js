export const STORAGE_KEY = "qqq-option-lab.progress";
export const SCHEMA_VERSION = "1.0";
export const emptyProgress = () => ({ schemaVersion: SCHEMA_VERSION, attempts: [], concepts: {}, chapters: {} });

export function createStorage(adapter = globalThis.localStorage) {
  const load = () => migrate(safeParse(adapter?.getItem(STORAGE_KEY)));
  const save = (progress) => { const migrated = migrate(progress); adapter?.setItem(STORAGE_KEY, JSON.stringify(migrated)); return migrated; };
  return {
    load, save,
    addAttempt(attempt) { const progress = load(); progress.attempts.push(attempt); return save(progress); },
    updateConcept(id, patch) { const progress = load(); progress.concepts[id] = { status: "unseen", attempts: 0, correct: 0, distinctVariantsCorrect: [], critical: false, ...progress.concepts[id], ...patch }; return save(progress); },
    updateChapter(id, patch) { const progress = load(); progress.chapters[id] = { contentCompleted: false, initialQuizCompleted: false, masteryCheckPassed: false, status: "not-started", typeCoverage: {}, criticalConceptsPassed: 0, criticalConceptsTotal: 0, recentMasteryAccuracy: 0, ...progress.chapters[id], ...patch }; return save(progress); },
    export() { return JSON.stringify(load(), null, 2); },
    clear() { adapter?.removeItem(STORAGE_KEY); return emptyProgress(); }
  };
}

export function migrate(value) {
  if (!value || typeof value !== "object") return emptyProgress();
  if (!value.schemaVersion || value.schemaVersion === "0.1") return { schemaVersion: SCHEMA_VERSION, attempts: value.attempts || [], concepts: value.concepts || {}, chapters: value.chapters || {} };
  if (value.schemaVersion !== SCHEMA_VERSION) throw new Error(`Unsupported progress version ${value.schemaVersion}`);
  return { ...emptyProgress(), ...value };
}

function safeParse(value) { try { return value ? JSON.parse(value) : null; } catch { return null; } }
