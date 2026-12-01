export function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
export function getDayMinutes(workout, rounds, warmup = 5, cooldown = 5) {
  return warmup + workout.roundMinutes * rounds + cooldown;
}
export function generatePlan(params, workouts) {
  const messages = [];
  const level = ["початківець","середній","просунутий"].includes(params.level) ? params.level : "початківець";
  const selectedDays = Array.isArray(params.days) ? params.days.filter(Boolean).slice(0,7) : [];
  const selectedTypes = Array.isArray(params.types) ? params.types : [];
  if (!selectedDays.length) return { plan:[], messages:["Оберіть хоча б один день для тренувань."] };
  if (!selectedTypes.length) return { plan:[], messages:["Оберіть хоча б один вид активності."] };
  let maxCount = level === "початківець" ? 5 : level === "середній" ? 6 : 7;
  if (selectedDays.length > maxCount) messages.push(`Для рівня «${level}» вибрано до ${maxCount} занять — решту днів залишено відпочинковими.`);
  const allowedDays = selectedDays.slice(0, maxCount);
  const maxRoundsByIntensity = level === "початківець" ? 2 : 3;
  const preferred = new Map([
    ["загальна форма",["кардіо","силові","HIIT","йога та розтяжка","біг і ходьба"]],
    ["витривалість",["кардіо","біг і ходьба","HIIT","силові","йога та розтяжка"]],
    ["сила",["силові","HIIT","кардіо","йога та розтяжка","біг і ходьба"]],
    ["гнучкість",["йога та розтяжка","кардіо","силові","біг і ходьба","HIIT"]]
  ]);
  const order = [...selectedTypes].sort((a,b) => preferred.get(params.goal || "загальна форма").indexOf(a)-preferred.get(params.goal || "загальна форма").indexOf(b));
  let previous = null;
  let changedLevel = false;
  const plan = [];
  for (let i=0;i<7;i++) {
    const dayKey=["Пн","Вт","Ср","Чт","Пт","Сб","Нд"][i];
    if (!selectedDays.includes(dayKey)) { plan.push({day:dayKey, workoutId:null, rounds:0, warmup:0,cooldown:0,totalMinutes:0, restTip:"Відновлення важливо для регулярного прогресу."}); continue; }
    if (!allowedDays.includes(dayKey)) { plan.push({day:dayKey, workoutId:null, rounds:0,warmup:0,cooldown:0,totalMinutes:0,restTip:"Додатковий відпочинок для цього рівня."}); continue; }
    const wantedType = order[i % order.length];
    let totalTime = Number(params.timeByDay?.[dayKey] ?? params.time ?? 30);
    if (!Number.isFinite(totalTime) || totalTime <= 0) totalTime = 30;
    totalTime = clamp(Math.round(totalTime),15,90);
    const warmup=params.withWarmups ? 5 : 0;
    const cooldown=params.withWarmups ? 5 : 0;
    let candidates=workouts.filter(w=>w.type===wantedType && w.levels.includes(level) && w.intensity<=maxRoundsByIntensity);
    if (!candidates.length) candidates=workouts.filter(w=>w.type===wantedType);
    if (params.goal==="гнучкість" && wantedType==="йога та розтяжка") candidates=[...candidates].sort((a,b)=>a.intensity-b.intensity);
    let chosen=null;
    for (const w of candidates) {
      if (previous && w.id===previous.id) continue;
      if (previous?.intensity===3 && w.intensity===3) continue;
      if (previous?.intensity===3 && (w.intensity===1 || w.intensity===2)) {}
      if (previous && previous.intensity===3 && w.type==="силові") continue;
      if (previous && previous.type==="силові" && w.type==="силові") {
        const overlap=(previous.muscles||[]).some(m=>w.muscles?.includes(m));
        if (overlap) continue;
      }
      const main=totalTime-warmup-cooldown;
      const rounds=clamp(Math.floor(main/w.roundMinutes),w.minRounds,w.maxRounds);
      if (rounds*w.roundMinutes<=main && rounds>=w.minRounds) { chosen={w,rounds,totalMinutes:main >= w.roundMinutes ? warmup+rounds*w.roundMinutes+cooldown:0}; break; }
    }
    if (!chosen) {
      const fallback=workouts.filter(w=>w.type===wantedType && w.intensity<=maxRoundsByIntensity).find(w=>{
        const main=totalTime-warmup-cooldown;
        return main>=w.minRounds*w.roundMinutes;
      });
      if (fallback) {
        const main=totalTime-warmup-cooldown;
        const rounds=clamp(Math.floor(main/fallback.roundMinutes),fallback.minRounds,fallback.maxRounds);
        chosen={w:fallback,rounds,totalMinutes:warmup+rounds*fallback.roundMinutes+cooldown};
        changedLevel=true;
      }
    }
    if (!chosen) {
      const easier=workouts.filter(w=>w.intensity<=2).find(w=>{
        const main=totalTime-warmup-cooldown;
        return w.type===wantedType && main>=w.minRounds*w.roundMinutes;
      });
      if (easier) {
        const main=totalTime-warmup-cooldown;
        const rounds=clamp(Math.floor(main/easier.roundMinutes),easier.minRounds,easier.maxRounds);
        chosen={w:easier,rounds,totalMinutes:warmup+rounds*easier.roundMinutes+cooldown};
        changedLevel=true;
      }
    }
    if (!chosen) {
      plan.push({day:dayKey,workoutId:null,rounds:0,warmup:0,cooldown:0,totalMinutes:0,restTip:"Недостатньо часу для основного блоку. Збільште час хоча б до 15 хв або вимкніть розминку й заминку."});
      continue;
    }
    previous=chosen.w;
    plan.push({day:dayKey,workoutId:chosen.w.id,rounds:chosen.rounds,warmup,cooldown,totalMinutes:chosen.totalMinutes,restTip:null});
  }
  if (changedLevel) messages.push("Для деяких днів підібрано легший фолбек за часом або рівнем.");
  return { plan,messages };
}
export function summarizePlan(plan, workouts, weight=70) {
  const safeWeight=Number.isFinite(Number(weight))&&Number(weight)>0?Number(weight):70;
  const active=plan.filter(d=>d.workoutId);
  const missing=active.filter(d=>!workouts.some(w=>w.id===d.workoutId)).length;
  const valid=active.filter(d=>workouts.some(w=>w.id===d.workoutId));
  const minutes=valid.reduce((sum,d)=>sum+(Number(d.totalMinutes)||0),0);
  const count=valid.length;
  const average=count?Math.round(minutes/count):0;
  const calories=valid.reduce((sum,d)=>{
    const w=workouts.find(x=>x.id===d.workoutId);
    return sum+(w? w.met*safeWeight*((d.totalMinutes||0)/60):0);
  },0);
  const types={};
  valid.forEach(d=>{ const w=workouts.find(x=>x.id===d.workoutId); if(w){if(!types[w.type])types[w.type]={count:0,minutes:0};types[w.type].count++;types[w.type].minutes+=(d.totalMinutes||0);} });
  return {count,minutes,average,calories:Math.round(calories),restDays:7-count,types,missing};
}
