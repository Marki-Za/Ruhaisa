import { loadData } from "./data.js";
import { makeWorkoutSvg } from "./art.js";
import { createError, toast } from "./shared.js";
import { readPlan, writePlan } from "./store.js";

const grid=document.querySelector("[data-workout-grid]");
const count=document.querySelector("[data-results-count]");
const params=new URLSearchParams(location.search);
const filters={ types:[...document.querySelectorAll("[data-type-filter]:checked")].map(x=>x.value), level:"", duration:"", equipment:false, intensity:"", search:"", sort:"name"};
function stateLoad(){
  try{const raw=localStorage.getItem("rukhaisia.catalog.filters"); if(raw){const v=JSON.parse(raw);Object.assign(filters,v);}}catch{}
  const type=params.get("type"); if(type)filters.types=[type];
  const level=params.get("level"); if(level)filters.level=level;
}
function stateSave(){
  const url=new URL(location.href); filters.types.forEach((t,i)=>i?null:null);
  url.search="";
  if(filters.types.length===1)url.searchParams.set("type",filters.types[0]);
  if(filters.level)url.searchParams.set("level",filters.level);
  history.replaceState({}, "", url);
  try{localStorage.setItem("rukhaisia.catalog.filters",JSON.stringify(filters));}catch{}
}
function getDuration(w){return w.roundMinutes*w.minRounds+10;}
function card(w){
  const article=document.createElement("article"); article.className="overflow-hidden rounded-2xl border border-slate/10 bg-surface shadow-sm dark:bg-surface";
  const art=makeWorkoutSvg(w); art.setAttribute("class","h-44 w-full"); art.setAttribute("width","400"); art.setAttribute("height","220");
  const body=document.createElement("div"); body.className="p-5";
  const meta=document.createElement("p"); meta.className="text-sm font-semibold text-teal-600"; meta.textContent=w.type;
  const title=document.createElement("h2"); title.className="mt-1 text-xl font-extrabold"; title.textContent=w.title;
  const desc=document.createElement("p"); desc.className="mt-2 line-clamp-3 text-sm text-slate dark:text-darkText"; desc.textContent=w.description;
  const details=document.createElement("p"); details.className="mt-3 text-sm"; details.textContent=`${w.roundMinutes*w.minRounds+10}–${w.roundMinutes*w.maxRounds+10} хв · Інтенсивність ${w.intensity}/3`;
  const levels=document.createElement("p"); levels.className="mt-1 text-xs text-slate"; levels.textContent=`Рівні: ${w.levels.join(", ")}`;
  const buttons=document.createElement("div"); buttons.className="mt-4 flex gap-2";
  const detail=document.createElement("button"); detail.type="button"; detail.className="min-h-11 flex-1 rounded-xl border border-ink/20 px-3 font-semibold"; detail.textContent="Деталі";
  detail.addEventListener("click",()=>openDetails(w));
  const add=document.createElement("button"); add.type="button"; add.className="min-h-11 flex-1 rounded-xl bg-ember-600 px-3 font-semibold text-white"; add.textContent="+ В план";
  add.addEventListener("click",()=>openDay(w));
  buttons.append(detail,add);body.append(meta,title,desc,details,levels,buttons);article.append(art,body);return article;
}
function openDetails(w){
  const dialog=document.querySelector("[data-details-dialog]");
  dialog.replaceChildren();
  const title=document.createElement("h2");title.className="text-2xl font-extrabold";title.textContent=w.title;
  const list=document.createElement("ul");list.className="mt-4 space-y-2";
  w.exercises.forEach(e=>{const li=document.createElement("li");li.textContent=`${e.name}: ${e.reps||e.seconds}${e.reps?" повторень":" секунд"} — ${e.tip}`;list.append(li)});
  const safety=document.createElement("p");safety.className="mt-4 rounded-xl bg-teal-50 p-3 text-teal-600";safety.textContent=`Безпека: ${w.safety}`;
  const close=document.createElement("button");close.type="button";close.className="mt-5 min-h-11 rounded-xl bg-ink px-4 text-white";close.textContent="Закрити";close.addEventListener("click",()=>dialog.close());
  dialog.append(title,list,safety,close);dialog.showModal();
}
function openDay(w){
  const dialog=document.querySelector("[data-plan-dialog]");
  dialog.replaceChildren();
  const title=document.createElement("h2");title.className="text-xl font-extrabold";title.textContent=`Додати «${w.title}»`;
  const label=document.createElement("label");label.className="mt-4 block";label.textContent="День тижня";
  const select=document.createElement("select");select.className="mt-2 min-h-11 w-full rounded-xl border p-3";select.setAttribute("aria-label","День тижня");
  ["Пн","Вт","Ср","Чт","Пт","Сб","Нд"].forEach(d=>{const o=document.createElement("option");o.value=d;o.textContent=d;select.append(o)});
  label.append(select);
  const save=document.createElement("button");save.type="button";save.className="mt-5 min-h-11 rounded-xl bg-ember-600 px-4 text-white";save.textContent="Додати";
  save.addEventListener("click",()=>{
    const state=readPlan(); const plan=state.plan && state.plan.length===7?state.plan:["Пн","Вт","Ср","Чт","Пт","Сб","Нд"].map(day=>({day,workoutId:null,rounds:0,warmup:0,cooldown:0,totalMinutes:0,restTip:"День відпочинку."}));
    const index=plan.findIndex(d=>d.day===select.value);
    plan[index]={day:select.value,workoutId:w.id,rounds:1,warmup:5,cooldown:5,totalMinutes:w.roundMinutes+10,restTip:null};
    writePlan({params:state.params,plan,completed:state.completed||{}});dialog.close();toast("Заняття додано");
  });
  dialog.append(title,label,save);dialog.showModal();
}
let all=[];
async function render(){
  grid.setAttribute("aria-busy","true");
  grid.replaceChildren();
  for(let i=0;i<6;i++){const s=document.createElement("div");s.className="skeleton h-72 rounded-2xl";grid.append(s)}
  try{
    all=await loadData("workouts");
    let list=[...all];
    if(filters.types.length)list=list.filter(w=>filters.types.includes(w.type));
    if(filters.level)list=list.filter(w=>w.levels.includes(filters.level));
    if(filters.duration){list=list.filter(w=>getDuration(w)<=Number(filters.duration));}
    if(filters.equipment)list=list.filter(w=>w.equipment.includes("без обладнання"));
    if(filters.intensity)list=list.filter(w=>w.intensity===Number(filters.intensity));
    if(filters.search)list=list.filter(w=>w.title.toLowerCase().includes(filters.search.toLowerCase()));
    if(filters.sort==="duration")list.sort((a,b)=>getDuration(a)-getDuration(b));
    if(filters.sort==="intensity")list.sort((a,b)=>b.intensity-a.intensity);
    if(filters.sort==="name")list.sort((a,b)=>a.title.localeCompare(b.title,"uk"));
    grid.replaceChildren();
    if(!list.length){
      const empty=document.createElement("div");empty.className="col-span-full rounded-2xl border p-8 text-center";
      empty.textContent="За цими фільтрами тренування не знайдено.";
      const reset=document.createElement("button");reset.type="button";reset.className="mt-4 min-h-11 rounded-xl bg-ember-600 px-5 text-white";reset.textContent="Скинути фільтри";reset.addEventListener("click",resetFilters);empty.append(reset);grid.append(empty);
    }else list.forEach(w=>grid.append(card(w)));
    count.textContent=`Знайдено тренувань: ${list.length}`;
  }catch(error){createError(grid,error.message,render)}
  finally{grid.setAttribute("aria-busy","false")}
}
function resetFilters(){
  filters.types=[];filters.level="";filters.duration="";filters.equipment=false;filters.intensity="";filters.search="";filters.sort="name";
  document.querySelectorAll("[data-type-filter]").forEach(x=>x.checked=false);
  document.querySelectorAll("[data-level-filter],[data-duration-filter],[data-intensity-filter],[data-search]").forEach(x=>{if(x.tagName==="SELECT")x.value="";else x.value=""});
  document.querySelector("[data-no-equipment]").checked=false;
  stateSave();render();
}
function bind(){
  document.querySelectorAll("[data-type-filter]").forEach(x=>{x.checked=filters.types.includes(x.value);x.addEventListener("change",()=>{filters.types=[...document.querySelectorAll("[data-type-filter]:checked")].map(y=>y.value);stateSave();render()})});
  document.querySelector("[data-level-filter]").value=filters.level;document.querySelector("[data-level-filter]").addEventListener("change",e=>{filters.level=e.target.value;stateSave();render()});
  document.querySelectorAll("[data-duration-filter]").forEach(x=>x.addEventListener("click",()=>{filters.duration=x.dataset.durationFilter;document.querySelectorAll("[data-duration-filter]").forEach(y=>y.classList.remove("bg-ink","text-white"));x.classList.add("bg-ink","text-white");stateSave();render()}));
  const eq=document.querySelector("[data-no-equipment]");eq.checked=filters.equipment;eq.addEventListener("change",()=>{filters.equipment=eq.checked;stateSave();render()});
  document.querySelector("[data-intensity-filter]").value=filters.intensity;document.querySelector("[data-intensity-filter]").addEventListener("change",e=>{filters.intensity=e.target.value;stateSave();render()});
  document.querySelector("[data-search]").addEventListener("input",e=>{filters.search=e.target.value;render()});
  document.querySelector("[data-sort]").addEventListener("change",e=>{filters.sort=e.target.value;render()});
  document.querySelector("[data-reset]").addEventListener("click",resetFilters);
}
stateLoad();bind();render();
