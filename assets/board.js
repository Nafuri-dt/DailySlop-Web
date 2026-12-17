'use strict';
const board=document.querySelector('#stories'), cards=[...board.querySelectorAll('.story')];
const q=document.querySelector('#search'), sort=document.querySelector('#order'), issue=document.querySelector('#issue');
const cats=[...document.querySelectorAll('button[data-category]')], tags=[...document.querySelectorAll('button[data-tag]')];
const count=document.querySelector('#count'), empty=document.querySelector('#empty'), clear=document.querySelector('#clear');
const params=new URLSearchParams(location.search), active=new Set(params.getAll('tag').filter(v=>tags.some(b=>b.dataset.tag===v)));
let category=cats.some(b=>b.dataset.category===params.get('category'))?params.get('category'):'';
let committedQuery=(params.get('q')||'').slice(0,160).trim();
q.value=committedQuery;
if([...sort.options].some(o=>o.value===params.get('sort')))sort.value=params.get('sort');
if([...issue.options].some(o=>o.value===params.get('issue')))issue.value=params.get('issue');
const records=cards.map(el=>({el,number:Number(el.dataset.number),title:el.querySelector('.headline-text').textContent,short:el.querySelector('.blurb').textContent,summary:el.querySelector('.expanded p').textContent,tags:JSON.parse(el.dataset.tags),category:el.dataset.category,issue:el.dataset.issue,date:el.dataset.date}));
function state(){
 const p=new URLSearchParams();
 if(committedQuery)p.set('q',committedQuery);
 if(category)p.set('category',category);
 if(sort.value!=='recent')p.set('sort',sort.value);
 if(issue.value)p.set('issue',issue.value);
 [...active].sort().forEach(t=>p.append('tag',t));
 return p.toString();
}
function refresh(){
 const matched=DailySlopSearch.shown(records,{query:committedQuery,category,tags:[...active],issue:issue.value,order:sort.value});
 const visible=new Set(matched.map(r=>r.el));
 for(const r of records)r.el.hidden=!visible.has(r.el);
 const before=[...board.children].filter(el=>visible.has(el));
 if(before.some((el,i)=>el!==matched[i]?.el)){
  const focused=document.activeElement;
  for(const r of matched)board.appendChild(r.el);
  if(focused&&board.contains(focused))focused.focus({preventScroll:true});
 }
 for(const el of [...cats,...tags])el.setAttribute('aria-pressed',String(el.dataset.tag?active.has(el.dataset.tag):category===el.dataset.category));
 count.textContent=matched.length+'건';
 empty.hidden=matched.length>0;
 const tail=state();
 try{history.replaceState(null,'',location.pathname+(tail?'?'+tail:'')+location.hash);}catch{}
 for(const r of records){
  const link=r.el.querySelector('.article-link');
  link.setAttribute('href',link.dataset.original+(tail?'?'+tail:''));
 }
}
const navMenus=[...document.querySelectorAll('.news-nav .nav-menu')];
function closeMenus(except=null){
 for(const m of navMenus)if(m!==except)m.open=false;
}
for(const menu of navMenus){
 menu.addEventListener('toggle',()=>{if(menu.open)closeMenus(menu);});
 menu.addEventListener('keydown',evt=>{
  if(evt.key==='Escape'&&menu.open){evt.preventDefault();menu.open=false;menu.querySelector('summary').focus();}
 });
}
document.addEventListener('click',evt=>{if(!evt.target.closest('.news-nav .nav-menu'))closeMenus();});
for(const b of cats)b.addEventListener('click',()=>{category=b.dataset.category;refresh();const menu=b.closest('.nav-menu');closeMenus();if(menu)menu.querySelector('summary').focus();});
for(const b of tags)b.addEventListener('click',()=>{const t=b.dataset.tag;if(active.has(t))active.delete(t);else active.add(t);refresh();});
sort.addEventListener('change',refresh);issue.addEventListener('change',refresh);
clear.addEventListener('click',()=>{category='';active.clear();committedQuery='';q.value='';sort.value='recent';issue.value='';refresh();q.focus();});
document.querySelector('#filter-form').addEventListener('submit',event=>{event.preventDefault();committedQuery=q.value.trim().slice(0,160);refresh();});
refresh();
const last=document.getElementById(location.hash.slice(1));
if(last?.matches('article.story')&&!last.hidden){last.querySelector('details').open=true;last.scrollIntoView({block:'nearest'});}
