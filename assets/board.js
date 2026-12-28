'use strict';
const board=document.querySelector('#stories'),cards=[...board.querySelectorAll('.story')];
const q=document.querySelector('#search'),sort=document.querySelector('#order'),issue=document.querySelector('#issue');
const cats=[...document.querySelectorAll('button[data-category]')];
const count=document.querySelector('#count'),empty=document.querySelector('#empty'),clear=document.querySelector('#clear');
const records=cards.map(el=>({el,number:Number(el.dataset.number),title:el.querySelector('.headline-text').textContent,short:el.querySelector('.blurb').textContent,summary:el.querySelector('.expanded p').textContent,tags:JSON.parse(el.dataset.tags),category:el.dataset.category,issue:el.dataset.issue,date:el.dataset.date}));
const allTags=new Set(records.flatMap(r=>r.tags)),active=new Set();
const PAGE_SIZE=15;
let category='',committedQuery='',page=1;
function readState(){
 const p=new URLSearchParams(location.search);
 category=cats.some(b=>b.dataset.category===p.get('category'))?p.get('category'):'';
 committedQuery=(p.get('q')||'').slice(0,160).trim();q.value=committedQuery;
 sort.value=[...sort.options].some(o=>o.value===p.get('sort'))?p.get('sort'):'recent';
 issue.value=[...issue.options].some(o=>o.value===p.get('issue'))?p.get('issue'):'';
 active.clear();p.getAll('tag').filter(v=>allTags.has(v)).forEach(v=>active.add(v));
 page=Math.max(1,Math.min(100000,Number.parseInt(p.get('page')||'1',10)||1));
}
readState();
function state(){
 const p=new URLSearchParams();
 if(committedQuery)p.set('q',committedQuery);
 if(category)p.set('category',category);
 if(sort.value!=='recent')p.set('sort',sort.value);
 if(issue.value)p.set('issue',issue.value);
 [...active].sort().forEach(t=>p.append('tag',t));
 if(page>1)p.set('page',String(page));
 return p.toString();
}
const pager=document.createElement('nav');pager.className='board-pagination';pager.setAttribute('aria-label','기사 목록 페이지');
board.after(pager);
const tagSection=document.querySelector('.side .box:has(button[data-tag])')||document.querySelector('#trend-tags');
const trendButtons=[];
let activeBox=null;
if(tagSection){
 const title=tagSection.querySelector('h2');title.textContent='이달의 주목 태그';
 const sub=tagSection.querySelector('.side-intro');sub.textContent='최근 30일 발행 기사 · 사용 빈도 TOP 10';
 const old=tagSection.querySelector('.tags');old?.remove();
 const recentDays=[...issue.options].map(o=>o.value.slice(0,10)).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
 const last=recentDays.at(-1)||records[0]?.issue.slice(0,10);
 const cutoff=new Date(last+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-29);
 const from=Number.isFinite(cutoff.getTime())?cutoff.toISOString().slice(0,10):'';
 const frequencies=new Map();
 for(const r of records){const day=r.issue.slice(0,10);if(day>=from&&day<=last)for(const t of new Set(r.tags))frequencies.set(t,(frequencies.get(t)||0)+1);}
 const list=document.createElement('ol');list.className='trend-ranking';
 const top=[...frequencies].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).slice(0,10);
 const changeTag=t=>{active.has(t)?active.delete(t):active.add(t);page=1;refresh('push');};
 top.forEach(([t,n],i)=>{
  const li=document.createElement('li'),b=document.createElement('button');
  b.type='button';b.dataset.tag=t;b.setAttribute('aria-pressed','false');b.className='trend-button';
  const rank=document.createElement('span');rank.className='trend-rank';rank.textContent=String(i+1);
  const label=document.createElement('span');label.className='trend-label';label.textContent='#'+t;
  const frequency=document.createElement('span');frequency.className='trend-count';frequency.textContent=String(n)+'건';
  b.append(rank,label,frequency);b.addEventListener('click',()=>changeTag(t));li.append(b);list.append(li);trendButtons.push(b);
 });
 if(!top.length){const li=document.createElement('li');li.textContent='집계된 태그가 없습니다.';list.append(li);}
 if(from&&last)sub.textContent='최근 30일 · '+from.slice(5).replace('-','.')+'~'+last.slice(5).replace('-','.')+' (발행 기준)';
 tagSection.append(list);
 activeBox=document.createElement('div');activeBox.className='active-tag-filters';tagSection.append(activeBox);
}
function matchRecords(){
 const m=DailySlopSearch.shown(records,{query:committedQuery,category,tags:[...active],issue:issue.value,order:sort.value});
 if(sort.value==='recent')m.sort((a,b)=>a.number-b.number);
 if(sort.value==='oldest')m.sort((a,b)=>b.number-a.number);
 return m;
}
function renderPager(total){
 pager.replaceChildren();pager.hidden=total<=1;
 if(total<=1)return;
 const add=(text,target,disabled,current=false)=>{
  const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled;
  if(current)b.setAttribute('aria-current','page');
  else b.addEventListener('click',()=>{page=target;refresh('push');count.scrollIntoView({block:'start',behavior:'auto'});pager.querySelector('[aria-current=page]')?.focus({preventScroll:true});});
  pager.append(b);
 };
 add('‹ 이전',page-1,page<=1);
 const start=Math.max(1,Math.min(page-2,total-4)),end=Math.min(total,start+4);
 if(start>1){add('1',1,false);if(start>2){const dots=document.createElement('span');dots.textContent='…';pager.append(dots);}}
 for(let n=start;n<=end;n++)add(String(n),n,false,n===page);
 if(end<total){if(end<total-1){const dots=document.createElement('span');dots.textContent='…';pager.append(dots);}add(String(total),total,false);}
 add('다음 ›',page+1,page>=total);
}
function refresh(mode='replace',focusId=''){
 const matched=matchRecords(),total=Math.max(1,Math.ceil(matched.length/PAGE_SIZE));
 if(focusId){const pos=matched.findIndex(r=>r.el.id===focusId);if(pos>=0)page=Math.floor(pos/PAGE_SIZE)+1;}
 page=Math.min(Math.max(1,page),total);
 const slice=matched.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE),visible=new Set(slice.map(r=>r.el));
 for(const r of records)r.el.hidden=!visible.has(r.el);
 for(const r of slice)board.appendChild(r.el);
 for(const el of cats)el.setAttribute('aria-pressed',String(category===el.dataset.category));
 for(const el of trendButtons)el.setAttribute('aria-pressed',String(active.has(el.dataset.tag)));
 if(activeBox){
  activeBox.replaceChildren();activeBox.hidden=active.size===0;
  if(active.size){const label=document.createElement('p');label.textContent='선택 태그';activeBox.append(label);
   for(const t of active){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent='#'+t+' ×';b.setAttribute('aria-label',t+' 필터 해제');b.addEventListener('click',()=>{active.delete(t);page=1;refresh('push');});activeBox.append(b);}}
 }
 count.textContent=matched.length?matched.length+'건 · '+((page-1)*PAGE_SIZE+1)+'–'+Math.min(page*PAGE_SIZE,matched.length)+'번째': '0건';
 count.setAttribute('aria-live','polite');empty.hidden=matched.length>0;
 renderPager(total);
 const tail=state();
 try{const url=location.pathname+(tail?'?'+tail:'')+(focusId?'#'+encodeURIComponent(focusId):'');if(mode==='push')history.pushState(null,'',url);else history.replaceState(null,'',url);}catch{}
 for(const r of records){const link=r.el.querySelector('.article-link');link.setAttribute('href',link.dataset.original+(tail?'?'+tail:''));}
 if(focusId){const el=document.getElementById(focusId);if(el&&!el.hidden)el.scrollIntoView({block:'nearest'});}
}
const navMenus=[...document.querySelectorAll('.news-nav .nav-menu')];
function closeMenus(except=null){for(const m of navMenus)if(m!==except)m.open=false;}
for(const menu of navMenus){menu.addEventListener('toggle',()=>{if(menu.open)closeMenus(menu);});menu.addEventListener('keydown',evt=>{if(evt.key==='Escape'&&menu.open){evt.preventDefault();menu.open=false;menu.querySelector('summary').focus();}});}
document.addEventListener('click',evt=>{if(!evt.target.closest('.news-nav .nav-menu'))closeMenus();});
for(const b of cats)b.addEventListener('click',()=>{category=b.dataset.category;page=1;refresh('push');const menu=b.closest('.nav-menu');closeMenus();if(menu)menu.querySelector('summary').focus();});
for(const el of [sort,issue])el.addEventListener('change',()=>{page=1;refresh('push');});
clear.addEventListener('click',()=>{category='';active.clear();committedQuery='';q.value='';sort.value='recent';issue.value='';page=1;refresh('push');q.focus();});
document.querySelector('#filter-form').addEventListener('submit',event=>{event.preventDefault();committedQuery=q.value.trim().slice(0,160);page=1;refresh('push');});
function anchor(){try{return decodeURIComponent(location.hash.slice(1));}catch{return '';}}
window.addEventListener('popstate',()=>{readState();refresh('replace',anchor());});
refresh('replace',anchor());
