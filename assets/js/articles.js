import { loadData } from "./data.js";
import { createError } from "./shared.js";
const grid=document.querySelector("[data-article-grid]");
async function init(){
  try{
    const articles=await loadData("articles");
    const search=document.querySelector("[data-article-search]");
    const category=document.querySelector("[data-article-category]");
    function render(){
      const term=search.value.trim().toLowerCase();
      const selected=category.value;
      const filtered=articles.filter(a=>(!selected||a.category===selected)&&(!term||(`${a.title} ${a.summary} ${a.tags.join(" ")}`).toLowerCase().includes(term)));
      grid.replaceChildren();
      filtered.forEach(a=>{
        const card=document.createElement("article");card.className="rounded-2xl bg-surface p-5 shadow-sm dark:bg-surface";
        const cat=document.createElement("p");cat.className="text-sm font-semibold text-teal-600";cat.textContent=a.category;
        const title=document.createElement("h2");title.className="mt-2 text-xl font-bold";title.textContent=a.title;
        const summary=document.createElement("p");summary.className="mt-2 text-sm text-slate dark:text-darkText";summary.textContent=a.summary;
        const meta=document.createElement("p");meta.className="mt-3 text-sm";meta.textContent=`${a.readMinutes} хв читання`;
        const link=document.createElement("a");link.className="mt-4 inline-block min-h-11 rounded-xl border px-4 py-2 font-semibold";link.href=`article.html?id=${encodeURIComponent(a.id)}`;link.textContent="Читати статтю";
        card.append(cat,title,summary,meta,link);grid.append(card);
      });
      if(!filtered.length){const p=document.createElement("p");p.className="col-span-full rounded-2xl border p-6";p.textContent="Статей за таким запитом не знайдено.";grid.append(p)}
    }
    search.addEventListener("input",render);category.addEventListener("change",render);render();
  }catch(error){createError(grid,error.message,init)}
}
init();
