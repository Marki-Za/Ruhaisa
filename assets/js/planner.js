import { loadData } from "./data.js";
import { generatePlan, summarizePlan, clamp } from "./generator.js";
import { readPlan, writePlan } from "./store.js";
import { createError, toast } from "./shared.js";

const form=document.querySelector("[data-planner-form]");
const grid=document.querySelector("[data-week-grid]");
const summary=document.querySelector("[data-summary]");
let workouts=[];let plan=[];let completed={};
const dayNames=["Пн","Вт","Ср","Чт","Пт","Сб","Нд"];
function valNum(input,min,max,fallback){
  const n=Number(input.value);
  if(input.value.trim()===""||!Number.isFinite(n)||n<min||n>max||!Number.isInteger(n)){input.value=String(fallback);return fallback;}
  return n;
}
function readParams(){
  const level=form.querySelector("[name=level]:checked")?.value||"початківець";
  const days=[...form.querySelectorAll("[name=day]:checked")].map(x=>x.value);
  const types=[...form.querySelectorAll("[name=type]:checked")].map(x=>x.value);
  const time=valNum(form.querySelector("[name=time]"),15,90,30);
  const weightInput=form.querySelector("[name=weight]");
  const weight=valNum(weightInput,20,300,70);
  const goal=form.querySelector("[name=goal]").value;
  const withWarmups=form.querySelector("[name=warmups]").checked;
  const timeByDay={};
  document.querySelectorAll("[data-day-time]").forEach(input=>{
    if(!input.closest("label").hidden)timeByDay[input.dataset.dayTime]=valNum(input,15,90,time);
  });
  return {level,days,types,time,weight,goal,withWarmups,timeByDay};
}
function paramsToUrl(params){
  const url=new URL(location.href);url.search="";
  url.searchParams.set("level",params.level);url.searchParams.set("days",params.days.join(","));url.searchParams.set("types",params.types.join(","));url.searchParams.set("time",String(params.time));url.searchParams.set("weight",String(params.weight));url.searchParams.set("goal",params.goal);url.searchParams.set("warmups",params.withWarmups?"1":"0");
  return url;
}
function restoreParams(){
  const state=readPlan();const p= new URLSearchParams(location.search);
  let params=state.params;
  if(p.get("level")){
    const rawDays=p.get("days")||"";
    const dayCount=/^\d+$/.test(rawDays)?clamp(Number(rawDays),1,7):0;
    const quickDays=dayCount?[["Пн","Ср","Пт","Нд","Вт","Чт","Сб"].slice(0,dayCount)][0]:rawDays.split(",").filter(Boolean);
    params={level:p.get("level"),days:quickDays,types:(p.get("types")||"").split(",").filter(Boolean),time:Number(p.get("time"))||30,weight:Number(p.get("weight"))||70,goal:p.get("goal")||"загальна форма",withWarmups:p.get("warmups")!== "0",timeByDay:{}};
  }
  if(!params)return;
  const level=form.querySelector(`[name=level][value="${params.level}"]`);if(level)level.checked=true;
  form.querySelectorAll("[name=day]").forEach(x=>x.checked=params.days?.includes(x.value));
  form.querySelectorAll("[name=type]").forEach(x=>x.checked=params.types?.includes(x.value));
  form.querySelector("[name=time]").value=params.time||30;syncRange();
  form.querySelector("[name=weight]").value=params.weight||70;
  form.querySelector("[name=goal]").value=params.goal||"загальна форма";
  form.querySelector("[name=warmups]").checked=params.withWarmups!==false;
}
function syncRange(){
  const range=form.querySelector("[name=time-range]");
  const number=form.querySelector("[name=time]");
  range.value=number.value||30;
  document.querySelector("[data-time-value]").textContent=`${range.value} хв`;
  range.addEventListener("input",()=>{number.value=range.value;document.querySelector("[data-time-value]").textContent=`${range.value} хв`;renderCurrent(false)});
  number.addEventListener("change",()=>{number.value=String(valNum(number,15,90,30));range.value=number.value;document.querySelector("[data-time-value]").textContent=`${number.value} хв`;renderCurrent(false)});
}
function saveState(params){
  writePlan({params,plan,completed});
}
function card(day,index){
  const article=document.createElement("article");article.className="rounded-2xl border border-slate/10 bg-surface p-4 shadow-sm dark:bg-surface";
  const h=document.createElement("h2");h.className="font-extrabold";h.textContent=day.day;
  article.append(h);
  const workout=workouts.find(w=>w.id===day.workoutId);
  if(!workout){
    const rest=document.createElement("p");rest.className="mt-3 text-sm";rest.textContent="День відпочинку";
    const tip=document.createElement("p");tip.className="mt-1 text-xs text-slate";tip.textContent=day.restTip||"Легка ходьба або повільна розтяжка.";
    article.append(rest,tip);
  }else{
    const title=document.createElement("h3");title.className="mt-3 text-lg font-extrabold";title.textContent=workout.title;
    const meta=document.createElement("p");meta.className="mt-1 text-sm text-teal-600";meta.textContent=`${workout.type} · ${day.totalMinutes||0} хв · інтенсивність ${workout.intensity}/3`;
    const done=document.createElement("label");done.className="mt-3 flex min-h-11 items-center gap-2";
    const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.checked=Boolean(completed[day.day]);checkbox.addEventListener("change",()=>{completed[day.day]=checkbox.checked;renderCurrent(false);saveState(readParams())});const doneText=document.createElement("span");doneText.textContent="Виконано";done.append(checkbox,doneText);
    const actions=document.createElement("div");actions.className="mt-3 grid grid-cols-2 gap-2";
    const replace=smallButton("Замінити");replace.addEventListener("click",()=>replaceDialog(index));
    const remove=smallButton("Видалити");remove.addEventListener("click",()=>{day.workoutId=null;day.totalMinutes=0;day.restTip="Заняття видалено. Додайте легку ходьбу за бажанням.";renderCurrent(false);saveState(readParams())});
    const details=smallButton("Деталі");details.addEventListener("click",()=>detailsDialog(workout,day));
    actions.append(replace,remove,details);article.append(title,meta,done,actions);
  }
  return article;
}
function smallButton(text){const b=document.createElement("button");b.type="button";b.className="min-h-11 rounded-xl border px-2 text-sm font-semibold";b.textContent=text;return b;}
function replaceDialog(index){
  const dialog=document.querySelector("[data-replace-dialog]");dialog.replaceChildren();
  const alternatives=workouts.filter(w=>w.id!==plan[index].workoutId).slice(0,8);
  const title=document.createElement("h2");title.className="text-xl font-extrabold";title.textContent="Замінити заняття";
  const list=document.createElement("div");list.className="mt-4 grid gap-2";
  alternatives.forEach(w=>{const b=document.createElement("button");b.type="button";b.className="min-h-11 rounded-xl border px-3 text-left";b.textContent=`${w.title} · ${w.type}`;b.addEventListener("click",()=>{plan[index]={...plan[index],workoutId:w.id,rounds:1,totalMinutes:w.roundMinutes+10};completed[plan[index].day]=false;dialog.close();renderCurrent(false);saveState(readParams())});list.append(b)});
  dialog.append(title,list);dialog.showModal();
}
function detailsDialog(w,day){
  const dialog=document.querySelector("[data-details-dialog]");dialog.replaceChildren();
  const title=document.createElement("h2");title.className="text-xl font-extrabold";title.textContent=w.title;
  const p=document.createElement("p");p.className="mt-2";p.textContent=`Кіл: ${day.rounds||1}`;
  const list=document.createElement("ul");list.className="mt-3 list-disc pl-5";
  w.exercises.forEach(e=>{const li=document.createElement("li");li.textContent=`${e.name} — ${e.reps||e.seconds}${e.reps?" повторень":" секунд"} (${e.tip})`;list.append(li)});
  const close=document.createElement("button");close.type="button";close.className="mt-4 min-h-11 rounded-xl bg-ink px-4 text-white";close.textContent="Закрити";close.addEventListener("click",()=>dialog.close());
  dialog.append(title,p,list,close);dialog.showModal();
}
function renderGrid(){
  grid.replaceChildren();
  plan.forEach((day,i)=>grid.append(card(day,i)));
}
function renderSummary(params){
  const s=summarizePlan(plan,workouts,params.weight);
  summary.replaceChildren();
  const cards=[
    ["Занять",String(s.count)],
    ["Тривалість",s.minutes?`${Math.floor(s.minutes/60)} год ${s.minutes%60} хв`:"—"],
    ["Середня сесія",s.count?`${s.average} хв`:"—"],
    ["Калорії",String(s.calories)+" ккал"],
    ["Відпочинок",String(s.restDays)+" дн."]
  ];
  const box=document.createElement("div");box.className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5";
  cards.forEach(([name,value])=>{const c=document.createElement("div");c.className="rounded-2xl bg-bg p-4 dark:bg-ink";const k=document.createElement("p");k.className="text-xs text-slate";k.textContent=name;const v=document.createElement("p");v.className="mt-1 text-xl font-extrabold";v.textContent=value;c.append(k,v);box.append(c)});
  summary.append(box);
  const doneCount=plan.filter(d=>d.workoutId&&completed[d.day]).length;
  const progress=document.createElement("div");progress.className="mt-5";
  const text=document.createElement("p");text.className="font-semibold";text.textContent=`Виконано ${doneCount} із ${s.count} занять`;
  const bar=document.createElement("div");bar.className="mt-2 h-3 overflow-hidden rounded-full bg-slate/20";bar.setAttribute("role","progressbar");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(s.count||1));bar.setAttribute("aria-valuenow",String(doneCount));
  const fill=document.createElement("div");fill.className="h-full rounded-full bg-ember-500";fill.style.width=`${s.count?doneCount/s.count*100:0}%`;bar.append(fill);
  const scale=document.createElement("p");scale.className="mt-4 text-sm";scale.textContent=`Порівняння з орієнтиром 150 хв: ${Math.min(100,Math.round(s.minutes/150*100))}%`;progress.append(text,bar,scale);summary.append(progress);
  const breakdown=document.createElement("ul");breakdown.className="mt-4 grid gap-2 sm:grid-cols-2";breakdown.setAttribute("aria-label","Розподіл тренувань");
  Object.entries(s.types).forEach(([type,v])=>{const li=document.createElement("li");li.className="rounded-xl border p-3";li.textContent=`${type}: ${v.count} зан., ${v.minutes} хв`;breakdown.append(li)});
  summary.append(breakdown);
  if(s.missing)summary.append(Object.assign(document.createElement("p"),{className:"mt-3 text-sm text-ember-600",textContent:`Попередження: ${s.missing} тренувань із збереженого плану зникло з даних.`}));
}
function renderCurrent(autoSave=true){
  const params=readParams();
  if(!plan.length)return;
  renderGrid();renderSummary(params);
  if(autoSave)saveState(params);
}
async function build(){
  const button=form.querySelector("[data-build]");
  if(button.disabled)return;
  button.disabled=true;
  const params=readParams();
  if(!params.days.length){document.querySelector("[data-plan-message]").textContent="Оберіть хоча б один день.";button.disabled=false;return;}
  if(!params.types.length){document.querySelector("[data-plan-message]").textContent="Оберіть хоча б один вид активності.";button.disabled=false;return;}
  try{
    const result=generatePlan(params,workouts);plan=result.plan;completed={};
    document.querySelector("[data-plan-message]").textContent=result.messages.join(" ");
    const url=paramsToUrl(params);history.replaceState({}, "", url);
    renderGrid();renderSummary(params);saveState(params);toast("План складено");
  }finally{setTimeout(()=>button.disabled=false,300)}
}
function bindActions(){
  form.addEventListener("submit",e=>{e.preventDefault();build()});
  form.querySelector("[data-reset]").addEventListener("click",()=>{localStorage.removeItem("rukhaisia.plan.v1");plan=[];completed={};form.reset();form.querySelector("[name=time]").value=30;syncRange();grid.replaceChildren();renderSummary(readParams());toast("Параметри скинуто")});
  form.querySelector("[data-suggest-days]").addEventListener("click",()=>{
    const level=form.querySelector("[name=level]:checked")?.value||"початківець";
    const count=level==="початківець"?3:level==="середній"?5:6;
    form.querySelectorAll("[name=day]").forEach(x=>x.checked=false);
    [0,2,4,5,6,7].slice(0,count).forEach(i=>{if(i<7)form.querySelector(`[name=day][value="${dayNames[i]}"]`).checked=true});
  });
  document.querySelector("[data-copy]").addEventListener("click",copyPlan);
  document.querySelector("[data-download-txt]").addEventListener("click",()=>download("txt"));
  document.querySelector("[data-download-json]").addEventListener("click",()=>download("json"));
  document.querySelector("[data-print]").addEventListener("click",()=>print());
  document.querySelector("[data-share]").addEventListener("click",()=>{navigator.clipboard?.writeText(location.href).then(()=>toast("Посилання скопійовано")).catch(()=>{prompt("Скопіюйте посилання:",location.href)})});
  document.querySelector("[data-different-times]").addEventListener("change",e=>{document.querySelector("[data-day-times]").hidden=!e.target.checked});
  form.querySelectorAll("[name=day]").forEach(x=>x.addEventListener("change",()=>updateDayTimes()));
  syncRange();
}
function updateDayTimes(){
  const wrap=document.querySelector("[data-day-times]");wrap.replaceChildren();
  form.querySelectorAll("[name=day]:checked").forEach(x=>{const label=document.createElement("label");label.className="block text-sm";label.textContent=`Час у ${x.value}`;const input=document.createElement("input");input.type="number";input.min="15";input.max="90";input.step="5";input.value=form.querySelector("[name=time]").value;input.dataset.dayTime=x.value;input.className="mt-1 min-h-11 w-full rounded-xl border p-2";label.append(input);wrap.append(label)});
}
async function copyPlan(){
  const text=planText();
  try{await navigator.clipboard.writeText(text);toast("План скопійовано")}catch{
    const area=document.createElement("textarea");area.value=text;area.style.position="fixed";document.body.append(area);area.select();
    try{document.execCommand("copy");toast("План скопійовано")}catch{prompt("Скопіюйте план:",text)}finally{area.remove()}
  }
}
function planText(){
  return ["Рухайся — тижневий план",...plan.map(d=>{const w=workouts.find(x=>x.id===d.workoutId);return `${d.day}: ${w?w.title:"День відпочинку"}${w?` (${d.totalMinutes} хв)`:""}`;})].join("\n");
}
function download(type){
  const content=type==="json"?JSON.stringify({plan,completed},null,2):planText();
  const blob=new Blob([content],{type:type==="json"?"application/json":"text/plain"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`rukhaisia-plan.${type}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function init(){
  try{workouts=await loadData("workouts");restoreParams();bindActions();
    const state=readPlan();plan=state.plan||[];completed=state.completed||{};
    if(plan.length)renderGrid(),renderSummary(readParams());
  }catch(error){createError(document.querySelector("[data-planner-root]"),error.message,init)}
}
init();
