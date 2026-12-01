import { loadData } from "./data.js";
import { createError } from "./shared.js";
async function init(){
  const id=new URLSearchParams(location.search).get("id");
  const main=document.querySelector("[data-article]");
  try{
    const articles=await loadData("articles");const article=articles.find(a=>a.id===id)||articles[0];
    if(!article){throw new Error("Стаття не знайдена.");}
    document.title=`${article.title} — Рухайся`;
    const category=document.querySelector("[data-category]");category.textContent=article.category;
    const h1=document.querySelector("[data-title]");h1.textContent=article.title;
    const meta=document.querySelector("[data-meta]");meta.textContent=`${article.readMinutes} хв читання`;
    const content=document.querySelector("[data-content]");article.content.forEach(text=>{const p=document.createElement("p");p.className="mt-4";p.textContent=text;content.append(p)});
    document.querySelector("[data-content]").setAttribute("aria-label",article.title);
    const jsonLd=document.querySelector("#article-jsonld");
    if(jsonLd)jsonLd.textContent=JSON.stringify({"@context":"https://schema.org","@type":"Article","headline":article.title,"description":article.summary,"inLanguage":"uk"});
  }catch(error){createError(main,error.message,init)}
}
init();
