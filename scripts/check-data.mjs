import fs from "node:fs";
const workouts=JSON.parse(fs.readFileSync("data/workouts.json","utf8"));
const articles=JSON.parse(fs.readFileSync("data/articles.json","utf8"));
const reviews=JSON.parse(fs.readFileSync("data/reviews.json","utf8"));
function unique(items,label){const ids=new Set();items.forEach(x=>{if(!x.id)throw new Error(`${label}: відсутній id`);if(ids.has(x.id))throw new Error(`${label}: дубль id ${x.id}`);ids.add(x.id)})}
unique(workouts,"workouts");unique(articles,"articles");unique(reviews,"reviews");
if(workouts.length!==25)throw new Error("workouts.json має містити рівно 25 тренувань");
if(articles.length!==10)throw new Error("articles.json має містити рівно 10 статей");
if(reviews.length!==6)throw new Error("reviews.json має містити рівно 6 відгуків");
const types=["кардіо","силові","HIIT","йога та розтяжка","біг і ходьба"];
types.forEach(type=>{if(workouts.filter(w=>w.type===type).length!==5)throw new Error(`Виду ${type} має бути рівно 5 тренувань`)});
for(const w of workouts){for(const key of ["id","title","type","levels","intensity","met","roundMinutes","minRounds","maxRounds","equipment","muscles","emoji","color","description","exercises","safety"])if(!(key in w))throw new Error(`${w.id}: відсутнє поле ${key}`);if(w.minRounds>w.maxRounds)throw new Error(`${w.id}: minRounds більше maxRounds`)}
console.log("Перевірка JSON пройдена");
