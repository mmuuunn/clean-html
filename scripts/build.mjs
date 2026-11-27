import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname,extname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {marked,Renderer} from 'marked';
import {build} from 'esbuild';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const [inputArg,outputArg]=process.argv.slice(2);
const templateIndex=process.argv.indexOf('--template');
const templatePath=templateIndex<0?resolve(root,'assets/template.html'):resolve(process.argv[templateIndex+1]||'');
if(templateIndex>=0&&!process.argv[templateIndex+1])throw Error('--template requires a path.');
if(!inputArg||!outputArg)throw Error('Usage: node scripts/build.mjs document.json|source.md|source.txt output.html');
const input=resolve(inputArg),output=resolve(outputArg);
if(input===output)throw Error('Input and output must differ.');
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const raw=readFileSync(input,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
let doc;
if(extname(input).toLowerCase()==='.json')doc=JSON.parse(raw);
else if(extname(input).toLowerCase()==='.txt'){
 doc={title:basename(input,extname(input)),sections:[{plain:raw}]};
}else if(extname(input).toLowerCase()==='.md'){
 const fm={};const source=raw.replace(/^---\n([\s\S]*?)\n---\n/,(_,s)=>{for(const line of s.split('\n')){const i=line.indexOf(':');if(i>0)fm[line.slice(0,i)]=line.slice(i+1).trim();}return '';});
 const pieces=source.split(/^## /m),lead=pieces.shift();
 const sections=pieces.map(s=>{const i=s.indexOf('\n');return {title:(i<0?s:s.slice(0,i)).trim(),markdown:i<0?'':s.slice(i+1)};});
 if(lead.trim())sections.unshift({defaultTitle:sections.length?'intro':'body',markdown:lead});
 doc={title:fm.title||basename(input,'.md'),subtitle:fm.subtitle,lang:fm.lang,sections};
}else throw Error('Convert extracted source content to document.json, .md, or .txt first.');
if(typeof doc.title!=='string'||!doc.title.trim()||!Array.isArray(doc.sections)||!doc.sections.length)throw Error('A title and non-empty sections array are required.');
const readerText=[doc.title,doc.subtitle,...doc.sections.flatMap(s=>[s.title,s.markdown,s.plain]),...(doc.images||[]).map(i=>i.title)].filter(Boolean).join('\n');
const lang=doc.lang||(/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(readerText)?'ko':'en');
if(!['ko','en'].includes(lang))throw Error('lang must be ko or en.');
const ui=lang==='en'?{toclabel:'Contents',darklabel:'Dark mode',closelabel:'Close ×',zoomlabel:'Enlarge image',expand:'Enlarge',photo:'Photo',photos:'Photos',body:'Text',intro:'Introduction'}:{toclabel:'목차',darklabel:'다크 모드',closelabel:'닫기 ×',zoomlabel:'사진 확대',expand:'확대',photo:'사진',photos:'사진',body:'본문',intro:'들어가며'};
for(const section of doc.sections)section.title||=ui[section.defaultTitle||'body'];
doc.images??=[];
const ids=new Set();
for(const item of doc.images){
 item.id=String(item.id);
 if(!/^[A-Za-z0-9_-]+$/.test(item.id)||ids.has(item.id)||typeof item.path!=='string')throw Error('Image IDs must be unique simple strings, with a local path.');
 ids.add(item.id);
 if(/^(?:[a-z]+:)?\/\//i.test(item.path)||/^data:/i.test(item.path))throw Error('Use local image files; output must be portable.');
}
// Standalone Markdown image syntax is normalized into the same figure pipeline.
for(const section of doc.sections){
 if(section.plain!==undefined&&typeof section.plain!=='string')throw Error('plain must be a string.');
 section.markdown=String(section.markdown??'').replace(/^!\[([^\]]*)\]\(([^)\n]+)\)\s*$/gm,(_,title,path)=>{
  let serial=doc.images.length+1;while(ids.has(`auto-${serial}`))serial++;
  const id=`auto-${serial}`;ids.add(id);
  if(/^(?:[a-z]+:)?\/\//i.test(path)||/^data:/i.test(path))throw Error('Download explicitly supplied remote images before building.');
  doc.images.push({id,path:path.trim(),title});return `{{image:${id}}}`;
 });
}
for(const k of ['imageMaxEdge','imageQuality'])if(doc[k]!==undefined&&(!Number.isFinite(doc[k])||doc[k]<=0))throw Error(`Invalid ${k}`);
if(doc.imageQuality>100)throw Error('imageQuality must be at most 100.');
const prepared=JSON.parse(execFileSync(process.env.PYTHON||'python',[resolve(root,'scripts/prepare_assets.py')],{input:JSON.stringify({...doc,base:dirname(input),text:readerText+'\n'+Object.values(ui).join(' ')}),encoding:'utf8',maxBuffer:128*1024*1024,windowsHide:true}));
const images=new Map(prepared.images.map(i=>[i.id,i])),used=new Set();
const renderer=new Renderer();
renderer.html=token=>escape(token.text);
renderer.image=()=>{throw Error('Place Markdown images on their own line, or use {{image:id}}.');};
renderer.link=function(token){
 const href=token.href||'';
 if(!/^(https?:|mailto:|#)/i.test(href))return this.parser.parseInline(token.tokens);
 return `<a href="${escape(href)}">${this.parser.parseInline(token.tokens)}</a>`;
};
const parse=s=>marked.parse(s,{renderer});
function figure(id){
 const i=images.get(id);if(!i)throw Error(`Missing image: ${id}`);
 if(used.has(id))throw Error(`Image used twice: ${id}`);
 used.add(id);
 const caption=escape(i.title||'');
 return `<figure class="slide" id="image-${id}"><button class="image-open" type="button" aria-label="${caption||ui.photo} ${ui.expand}"><img src="${i.src}" width="${i.width}" height="${i.height}" alt="${caption}" loading="eager" decoding="async"></button>${caption?`<figcaption>${caption}</figcaption>`:''}</figure>`;
}
function layout(section){
 if(section.plain!==undefined)return `<div class="text">${section.plain.split(/\n\s*\n/).filter(s=>s.trim()).map(s=>`<p>${escape(s).replaceAll('\n','<br>')}</p>`).join('')}</div>`;
 const source=section.markdown;
 const units=[...source.matchAll(/\{\{image:([A-Za-z0-9_-]+)\}\}([\s\S]*?)(?=\{\{image:|$)/g)];
 if(!units.length)return `<div class="text">${parse(source)}</div>`;
 const lead=source.slice(0,units[0].index).trim();
 let out=lead?`<div class="lead text">${parse(lead)}</div>`:'';
 for(let n=0;n<units.length;n+=2){
  const pair=units.slice(n,n+2),shared=pair.length===2&&pair.some(u=>!u[2].trim());
  out+=`<div class="spread ${pair.length===1?'single':shared?'common':''}">`+pair.map(u=>`<article class="media-block">${figure(u[1])}${shared?'':`<div class="text">${parse(u[2].trim())}</div>`}</article>`).join('')+(shared?`<div class="shared text">${parse(pair.map(u=>u[2].trim()).join('\n\n'))}</div>`:'')+'</div>';
 }
 return out;
}
let body='',toc='';
function section(title,content){
 const num=String((body.match(/class="chapter"/g)||[]).length+1).padStart(2,'0'),id=`chapter-${num}`;
 body+=`<section class="chapter"><h2 id="${id}"><span>${num}</span>${escape(title||ui.body)}</h2>${content}</section>`;
 toc+=`<a href="#${id}"><span>${num}</span>${escape(title||ui.body)}</a>`;
}
for(const s of doc.sections){
 const content=layout(s);
 if(content.includes('<figure ')||content.replace(/<[^>]*>/g,'').trim())section(s.title,content);
}
const remaining=prepared.images.filter(i=>!used.has(i.id));
if(remaining.length)section(ui.photos,layout({markdown:remaining.map(i=>`{{image:${i.id}}}`).join('\n\n')}));
if(!body)throw Error('No reader content: provide text or pictures.');
const tex=readFileSync(resolve(root,'assets/hyph-en-us.tex'),'utf8').replace(/%[^\n]*/g,'');
const patternsBlock=tex.match(/\\patterns\{([^}]*)\}/)?.[1];
if(!patternsBlock)throw Error('Missing English hyphenation patterns.');
const patterns={};
for(const raw of patternsBlock.trim().split(/\s+/)){
 const pattern=raw.replaceAll('.','_');
 patterns[pattern.length]=(patterns[pattern.length]||'')+pattern;
}
const englishModule=JSON.stringify({id:['en-us','en'],leftmin:2,rightmin:3,patterns});
const bundle=(await build({entryPoints:[resolve(root,'assets/reader-layout.js')],bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',write:false,plugins:[{name:'english-patterns',setup(build){
 build.onResolve({filter:/^clean-html:english-patterns$/},()=>({path:'english-patterns',namespace:'patterns'}));
 build.onLoad({filter:/.*/,namespace:'patterns'},()=>({contents:`export default ${englishModule}`,loader:'js'}));
}}]})).outputFiles[0].text;
let template=readFileSync(templatePath,'utf8');
// Replace slots in one pass so literal {{title}} in user content is preserved.
const slots={...ui,fontfaces:prepared.fontStyles,typesetter:bundle,title:escape(doc.title),subtitle:escape(doc.subtitle||''),toc,body,hasimages:String(used.size>0),lang};
let html=template.replace(/\{\{([A-Za-z]+)\}\}/g,(slot,k)=>Object.hasOwn(slots,k)?slots[k]:slot);
if(!doc.subtitle)html=html.replace('class="cover"','class="cover no-subtitle"');
const licenses=['<!-- Bundled fonts and runtime licenses (build tools are not shipped):'];
if(existsSync(resolve(root,'LICENSE')))licenses.push(readFileSync(resolve(root,'LICENSE'),'utf8'));
licenses.push(prepared.fontLicense);
for(const file of ['hyphenation.txt','tex-linebreak.txt'])licenses.push(readFileSync(resolve(root,'assets/licenses',file),'utf8'));
for(const name of ['linebreak','hypher','unicode-trie','fflate']){
 for(const file of ['LICENSE','LICENSE.txt','LICENSE.md','LICENCE','LICENSE-MIT.txt','LICENSE-MIT','BSD.txt']){
  const path=resolve(root,'node_modules',name,file);
  if(existsSync(path)){licenses.push(`${name}\n${readFileSync(path,'utf8')}`);break;}
 }
}
html+='\n'+licenses.join('\n').replaceAll('--','—')+'\n-->';
mkdirSync(dirname(output),{recursive:true});writeFileSync(output,html);
const report={title:doc.title,lang,fonts:prepared.fontInfo,output,bytes:Buffer.byteLength(html),images:used.size,imageSourceBytes:prepared.images.reduce((s,i)=>s+i.sourceBytes,0),imageEncodedBytes:prepared.images.reduce((s,i)=>s+i.encodedBytes,0)};
writeFileSync(output+'.build.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
