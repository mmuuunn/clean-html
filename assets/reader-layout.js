import {breakLines,positionItems,forcedBreak,MAX_COST} from 'tex-linebreak';
import {LineBreaker} from 'linebreak';
import Hypher from 'hypher';
import englishPatterns from 'clean-html:english-patterns';

// 줄바꿈 후보: Unicode UAX #14. 문단 전체 최적화: Knuth–Plass.
// 실제 단어 공백은 고정하고, 글자 사이의 작은 여유만 glue로 제공한다.
const source=new WeakMap();let seen=new WeakMap();
const ctx=document.createElement('canvas').getContext('2d');
const segmenter=new Intl.Segmenter('ko',{granularity:'grapheme'});
const english=new Hypher(englishPatterns);
let frame=0;
function shape(raw,font,width,em){
 ctx.font=font;ctx.fontKerning='none';
 const breaker=new LineBreaker(raw),breakable=new Set();let candidate;
 while(candidate=breaker.nextBreak())breakable.add(candidate.position);
 const chars=[...segmenter.segment(raw)];
 const hyphens=new Set();
 for(const match of raw.matchAll(/[A-Za-z]{7,}/g)){
  let offset=match.index;const parts=english.hyphenate(match[0]);
  for(const part of parts.slice(0,-1)){offset+=part.length;hyphens.add(offset);}
 }
 const hyphenWidth=ctx.measureText('-').width;
 const advance=chars.map(c=>ctx.measureText(c.segment).width);
 for(const limits of [[.065,.035],[.09,.045],[.12,.05],[.18,.06]]){
  const items=[];
  chars.forEach((c,k)=>{
   const isSpace=/\s/u.test(c.segment);
   if(isSpace){items.push({type:'glue',width:advance[k],stretch:0,shrink:0,text:c.segment,offset:c.index});return;}
   items.push({type:'box',width:advance[k],text:c.segment,offset:c.index});
   const next=chars[k+1];
   if(next&&!/\s/u.test(next.segment)){
    const hyphen=hyphens.has(next.index),legal=breakable.has(next.index);
    items.push({type:'penalty',width:hyphen?hyphenWidth:0,cost:legal?15:hyphen?60:MAX_COST,flagged:hyphen,hyphen});
    items.push({type:'glue',width:0,stretch:em*limits[0],shrink:em*limits[1],letterGap:true});
   }
  });
  items.push({type:'glue',width:0,stretch:100000,shrink:0});
  items.push(forcedBreak());
  try{
   const breaks=breakLines(items,width,{initialMaxAdjustmentRatio:1,maxAdjustmentRatio:1});
   const placed=positionItems(items,width,breaks,{includeGlue:true});
   const lines=[];
   for(const box of placed){const item=items[box.item];if(!lines[box.line])lines[box.line]=[];lines[box.line].push({...box,...item,paintWidth:box.width});}
   return {lines:lines.filter(x=>x.some(c=>c.text!==undefined)),trackingLimit:limits[0]};
  }catch(error){if(limits[0]===.18)throw error;}
 }
}
function fit(p,inheritedWidth){
 const lead=p.parentElement.classList.contains('lead');
 const balanced=lead&&inheritedWidth===undefined;
 let width=lead?(inheritedWidth??p.parentElement.getBoundingClientRect().width):p.getBoundingClientRect().width;if(width<80)return width;
 const style=getComputedStyle(p),font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
 const key=[width,font,balanced?'balanced':lead?'inherited':'normal'].join('|');if(seen.get(p)===key)return p.getBoundingClientRect().width;
 if(!source.has(p)){
  if(p.children.length){
   // 굵게·링크 등은 기본 CSS 조판을 보존하되 같은 묶음의 폭은 적용한다.
   if(lead){p.style.width=width+'px';p.dataset.widthMode=balanced?'container':'inherited';}
   return width;
  }
  source.set(p,p.textContent);
 }
 const raw=source.get(p);if(!raw.trim())return width;
 let result;
 try{
  const em=parseFloat(style.fontSize);
  result=shape(raw,font,width,em);
  if(balanced){
   // 같은 줄 수 안에서 폭을 줄인다. 글을 고치거나 공백을 늘리지 않는다.
   // 최종 줄바꿈도 기존 Knuth–Plass 엔진에서 결정해 이중 조판을 피한다.
   const count=result.lines.length;
   ctx.font=font;ctx.fontKerning='none';
   const natural=[...segmenter.segment(raw)].reduce((sum,c)=>sum+ctx.measureText(c.segment).width,0);
   let low=Math.min(width,natural/count),high=width,best=result;
   for(let i=0;i<13&&high-low>.25;i++){
    const trial=(low+high)/2;
    try{
     const candidate=shape(raw,font,trial,em);
     if(candidate.lines.length<=count){high=trial;best=candidate;}else low=trial;
    }catch{low=trial;}
   }
   width=high;result=best;p.style.width=width+'px';
   p.dataset.balanced='true';p.dataset.balanceLines=count;
  }else if(lead){
   // 이어지는 문단은 앞 문단의 폭을 공유한다. 마지막 줄은 자연스럽게 남긴다.
   p.style.width=width+'px';p.dataset.balanced='false';p.dataset.balanceLines=result.lines.length;
  }
  if(lead)p.dataset.widthMode=balanced?'balanced':'inherited';
 }
 catch(error){p.dataset.typesettingError=error.message||error.constructor.name;p.textContent=raw;if(lead)p.style.width='';return lead?p.parentElement.getBoundingClientRect().width:width;}
 delete p.dataset.typesettingError;
 const fragment=document.createDocumentFragment();
 result.lines.forEach((items,i)=>{
  const textItems=items.filter(x=>x.text!==undefined);
  const next=result.lines[i+1]?.find(x=>x.text!==undefined);
  const end=next?next.offset:raw.length;
  const line=document.createElement('span');line.className='jt-line';line.setAttribute('aria-hidden','true');line.dataset.last=String(i===result.lines.length-1);line.dataset.engine='tex-linebreak';
  line.dataset.spacing=String(Math.max(0,...items.filter(x=>x.letterGap).map(x=>x.paintWidth)));
  let cursor=textItems[0].offset;
  for(const item of textItems){
   if(item.offset>cursor){const boundary=document.createElement('span');boundary.className='jt-boundary';boundary.textContent=raw.slice(cursor,item.offset);line.append(boundary);}
   const letter=document.createElement('span');letter.className='jt-char';letter.textContent=item.text;
   letter.style.left=item.xOffset+'px';
   line.append(letter);cursor=item.offset+item.text.length;
  }
  const hyphen=items.find(x=>x.hyphen&&x.paintWidth>0);
  if(hyphen){const mark=document.createElement('span');mark.className='jt-hyphen';mark.style.left=hyphen.xOffset+'px';mark.style.width=hyphen.paintWidth+'px';line.append(mark);}
  if(cursor<end){const boundary=document.createElement('span');boundary.className='jt-boundary';boundary.textContent=raw.slice(cursor,end);line.append(boundary);}
  fragment.append(line);
 });
 p.replaceChildren(fragment);p.setAttribute('aria-label',raw);p.dataset.justified='true';p.dataset.engine='tex-linebreak';p.dataset.trackingLimit=result.trackingLimit;seen.set(p,key);return width;
}
function run(){
 frame=0;const leadWidths=new WeakMap();
 document.querySelectorAll('.text p').forEach(p=>{
  const parent=p.parentElement,lead=parent.classList.contains('lead');
  const inherited=lead&&p.previousElementSibling?.tagName==='P'?leadWidths.get(parent):undefined;
  const width=fit(p,inherited);if(lead)leadWidths.set(parent,width);
 });
 window.dispatchEvent(new Event('clean-html:typeset'));
}
function schedule(){if(!frame)frame=requestAnimationFrame(run);}
const observer=new ResizeObserver(schedule);
document.fonts.ready.then(()=>{document.querySelectorAll('.text p,.lead').forEach(p=>observer.observe(p));run();});
addEventListener('resize',schedule);document.addEventListener('toggle',schedule,true);document.fonts.addEventListener('loadingdone',()=>{seen=new WeakMap();schedule();});
window.cleanHtmlTypeset=schedule;

// 시각적인 줄바꿈을 복사 결과에 넣지 않는다. 사용자가 복사할 때만 처리한다.
document.addEventListener('copy',event=>{
 const selection=getSelection();if(!selection?.rangeCount||selection.isCollapsed||!event.clipboardData)return;
 const fragment=selection.getRangeAt(0).cloneContents();if(!fragment.querySelector('.jt-line,.jt-char'))return;
 function plain(node){
  if(node.nodeType===Node.TEXT_NODE)return node.data;
  if(node.nodeType!==Node.ELEMENT_NODE&&node.nodeType!==Node.DOCUMENT_FRAGMENT_NODE)return '';
  if(node.matches?.('script,style,button'))return '';
  if(node.matches?.('br'))return '\n';
  const text=[...node.childNodes].map(plain).join('');
  return text+(node.matches?.('p,h1,h2,h3,li,figcaption,summary')?'\n\n':'');
 }
 event.clipboardData.setData('text/plain',plain(fragment));event.preventDefault();
});
