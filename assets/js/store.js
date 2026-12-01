const PLAN_KEY = "rukhaisia.plan.v1";
const THEME_KEY = "rukhaisia.theme";
export function memoryFallback() { return { params:null, plan:null, completed:{} }; }
export function readPlan() {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return memoryFallback();
    const value = JSON.parse(raw);
    if (!value || value.version !== 1 || typeof value !== "object") throw new Error("Невірна версія");
    return { params:value.params || null, plan:Array.isArray(value.plan) ? value.plan : null, completed:value.completed && typeof value.completed==="object" ? value.completed : {} };
  } catch {
    return { ...memoryFallback(), corrupt:true };
  }
}
export function writePlan(state) {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify({ version:1, ...state }));
    return true;
  } catch {
    return false;
  }
}
export function readTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
}
export function writeTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); return true; } catch { return false; }
}
