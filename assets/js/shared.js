import { readPlan, readTheme, writeTheme } from "./store.js";
export function initTheme() {
  const button = document.querySelector("[data-theme-toggle]");
  const apply = theme => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (button) {
      button.setAttribute("aria-pressed", String(theme === "dark"));
      button.setAttribute("aria-label", theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему");
      button.querySelector("[data-theme-label]").textContent = theme === "dark" ? "Світла тема" : "Темна тема";
    }
  };
  const saved = readTheme();
  apply(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  button?.addEventListener("click", () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    apply(next);
    writeTheme(next);
  });
}
export function initHeader() {
  initTheme();
  const button = document.querySelector("[data-menu-button]");
  const menu = document.querySelector("[data-menu]");
  button?.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(open));
    menu?.classList.toggle("hidden", !open);
  });
  const state = readPlan();
  const count = state.plan ? state.plan.filter(day => day.workoutId).length : 0;
  document.querySelectorAll("[data-plan-count]").forEach(el => { el.textContent = String(count); });
}
export function toast(message) {
  let region = document.querySelector("[data-toast]");
  if (!region) {
    region = document.createElement("div");
    region.dataset.toast = "";
    region.setAttribute("aria-live","polite");
    region.className = "fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-xl";
    document.body.append(region);
  }
  region.textContent = message;
  region.classList.remove("opacity-0");
  clearTimeout(region._timer);
  region._timer = setTimeout(() => region.classList.add("opacity-0"), 2600);
}
export function createError(container, message, retry) {
  container.replaceChildren();
  const box=document.createElement("div"); box.className="rounded-2xl border border-ember-400 p-5";
  const p=document.createElement("p"); p.textContent=message;
  const button=document.createElement("button"); button.type="button"; button.textContent="Спробувати ще раз"; button.className="mt-3 min-h-11 rounded-xl bg-ember-600 px-4 text-white";
  button.addEventListener("click", retry);
  box.append(p,button); container.append(box);
}
document.addEventListener("DOMContentLoaded", initHeader);
