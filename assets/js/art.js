export function makeWorkoutSvg(workout) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 400 220");
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label",`Обкладинка тренування «${workout.title}»`);
  const defs=document.createElementNS(svg.namespaceURI,"defs");
  const gradient=document.createElementNS(svg.namespaceURI,"linearGradient");
  gradient.setAttribute("id",`g-${workout.id}`);gradient.setAttribute("x1","0");gradient.setAttribute("y1","0");gradient.setAttribute("x2","1");gradient.setAttribute("y2","1");
  const stop1=document.createElementNS(svg.namespaceURI,"stop");stop1.setAttribute("stop-color",workout.color);
  const stop2=document.createElementNS(svg.namespaceURI,"stop");stop2.setAttribute("offset","1");stop2.setAttribute("stop-color","#51607A");
  gradient.append(stop1,stop2);defs.append(gradient);
  svg.append(defs);
  const rect=document.createElementNS(svg.namespaceURI,"rect"); rect.setAttribute("width","400"); rect.setAttribute("height","220"); rect.setAttribute("rx","24"); rect.setAttribute("fill",`url(#g-${workout.id})`);
  svg.append(rect);
  const circle=document.createElementNS(svg.namespaceURI,"circle"); circle.setAttribute("cx","330"); circle.setAttribute("cy","48"); circle.setAttribute("r","70"); circle.setAttribute("fill","#fff"); circle.setAttribute("opacity",".12"); svg.append(circle);
  const path=document.createElementNS(svg.namespaceURI,"path"); path.setAttribute("d","M0 170L400 70v150H0z"); path.setAttribute("fill","#C6F432"); path.setAttribute("opacity",".18"); svg.append(path);
  const text=document.createElementNS(svg.namespaceURI,"text"); text.setAttribute("x","200"); text.setAttribute("y","130"); text.setAttribute("text-anchor","middle"); text.setAttribute("font-size","82"); text.textContent=workout.emoji; svg.append(text);
  return svg;
}
