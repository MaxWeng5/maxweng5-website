function renderWriting(p,text){
 for(const line of text.split(/\n\s*\n|\n(?=## |> )/)){
  const tag=line.startsWith('## ')?'h3':line.startsWith('> ')?'blockquote':'p'
  const e=document.createElement(tag)
  e.style.whiteSpace='pre-wrap';e.style.overflowWrap='anywhere'
  e.textContent=line.slice(tag==='p'?0:tag==='h3'?3:2);p.append(e)
 }
}
