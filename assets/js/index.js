import { loadData } from "./data.js";
import { makeWorkoutSvg } from "./art.js";
import { createError, toast } from "./shared.js";
async function init(){
  try{
    const workouts=await loadData("workouts");
    const list=document.querySelector("[data-popular-list]");
    workouts.slice(0,8).forEach(w=>{
      const slide=document.createElement("article");slide.className="swiper-slide rounded-2xl border border-slate/10 bg-surface p-4 dark:bg-surface";
      const svg=makeWorkoutSvg(w);svg.setAttribute("class","h-44 w-full");
      const title=document.createElement("h3");title.className="mt-3 text-xl font-bold";title.textContent=w.title;
      const link=document.createElement("a");link.className="mt-3 inline-block min-h-11 rounded-xl border px-4 py-2 font-semibold";link.href=`workouts.html?type=${encodeURIComponent(w.type)}`;link.textContent="Дивитися";
      slide.append(svg,title,link);list.append(slide);
    });
    if(window.Swiper) new window.Swiper("[data-popular-swiper]",{slidesPerView:1,spaceBetween:16,pagination:{el:".swiper-pagination",clickable:true},breakpoints:{768:{slidesPerView:2},1024:{slidesPerView:3}}});
    const articles=await loadData("articles");document.querySelector("[data-stat-workouts]").textContent=String(workouts.length);document.querySelector("[data-stat-articles]").textContent=String(articles.length);
  }catch(error){createError(document.querySelector("[data-popular-list]"),error.message,init)}
  try{
    const reviews=await loadData("reviews");const wrap=document.querySelector("[data-reviews]");
    reviews.slice(0,6).forEach(r=>{const c=document.createElement("article");c.className="rounded-2xl border p-5";const name=document.createElement("h3");name.className="font-bold";name.textContent=r.name;const city=document.createElement("p");city.className="text-sm text-slate";city.textContent=`${r.city} · Демонстраційний відгук`;const text=document.createElement("p");text.className="mt-3";text.textContent=r.text;const rating=document.createElement("p");rating.className="mt-3";rating.setAttribute("aria-label",`Оцінка ${r.rating} з 5`);rating.textContent=`★ ${r.rating}/5`;c.append(name,city,text,rating);wrap.append(c)});
  }catch{}
}
init();
const form=document.querySelector("[data-subscribe-form]");
form?.addEventListener("submit",e=>{
  e.preventDefault();const input=form.querySelector("input");const error=form.querySelector("[data-subscribe-error],#subscribe-error");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(input.value.trim())){error.textContent="Введіть коректний email.";input.setAttribute("aria-invalid","true");input.focus();return;}
  input.setAttribute("aria-invalid","false");error.textContent="";toast("Ви підписані на оновлення");form.reset();
});
