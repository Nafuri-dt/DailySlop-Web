'use strict';
const back=document.querySelector('a[data-article]');
if(back){
 const q=new URLSearchParams(location.search);
 const allowed=new Set(['q','category','sort','tag','issue','page']);
 for(const k of [...q.keys()])if(!allowed.has(k))q.delete(k);
 back.href='../index.html'+(q.toString()?'?'+q.toString():'')+'#'+encodeURIComponent(back.dataset.article);
}

const articleMenus=[...document.querySelectorAll('.news-nav .nav-menu')];
function closeArticleMenus(except=null){
 for(const menu of articleMenus)if(menu!==except)menu.open=false;
}
for(const menu of articleMenus){
 menu.addEventListener('toggle',()=>{if(menu.open)closeArticleMenus(menu);});
 menu.addEventListener('keydown',evt=>{
  if(evt.key==='Escape'&&menu.open){evt.preventDefault();menu.open=false;menu.querySelector('summary').focus();}
 });
}
document.addEventListener('click',evt=>{if(!evt.target.closest('.news-nav .nav-menu'))closeArticleMenus();});

/* Same-day and tag-similar stories from the published same-origin index.
   Copy only validated paths and plain text; never inject fetched HTML. */
(async()=>{
 const paper=document.querySelector('main > article.paper'),current=back?.dataset.article;
 if(!paper||!current||!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(current))return;
 const indexURL=new URL('../index.html',location.href);
 try{
  const res=await fetch(indexURL,{credentials:'omit',redirect:'error'});
  if(!res.ok)return;
  const doc=new DOMParser().parseFromString(await res.text(),'text/html');
  const norm=s=>String(s).normalize('NFKC').toLocaleLowerCase('ko-KR').trim();
  const validArticle=/^articles\/\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,95}\.html$/;
  const validImage=/^assets\/(?:editorial-[a-z-]+\.png|story\/\d{4}-\d{2}-\d{2}-(?:am|pm)-[a-z0-9-]{1,90}\.(?:png|webp))$/;
  const rows=[...doc.querySelectorAll('#stories .story')].flatMap(card=>{
   const id=card.id,href=card.querySelector('.article-link')?.dataset.original,img=card.querySelector('.story-thumb')?.getAttribute('src'),title=card.querySelector('.headline-text')?.textContent;
   let tags;try{tags=JSON.parse(card.dataset.tags);}catch{return [];}
   if(!title||!href||!validArticle.test(href)||href!=='articles/'+id+'.html'||!Array.isArray(tags)||!tags.every(t=>typeof t==='string')||!/^\d{4}-\d{2}-\d{2}(?:-am|-pm)?$/.test(card.dataset.issue))return [];
   return [{id,href,img:validImage.test(img||'')?img:'',title,tags:tags.map(norm),issue:card.dataset.issue,category:card.dataset.category||'',number:Number(card.dataset.number)}];
  });
  const own=rows.find(r=>r.id===current);if(!own)return;
  const day=own.issue.slice(0,10),others=rows.filter(r=>r.id!==current);
  const same=others.filter(r=>r.issue.slice(0,10)===day).sort((a,b)=>a.number-b.number);
  const overlap=r=>new Set(r.tags.filter(t=>own.tags.includes(t))).size;
  // Do not repeat today's entries in recommendations if alternatives exist.
  const ranked=others.filter(r=>overlap(r)>0||r.category===own.category)
    .sort((a,b)=>overlap(b)-overlap(a)||Number(b.category===own.category)-Number(a.category===own.category)||Number(a.issue.slice(0,10)===day)-Number(b.issue.slice(0,10)===day)||a.number-b.number);
  const sameIds=new Set(same.map(r=>r.id));
  const related=[...ranked.filter(r=>!sameIds.has(r.id)&&overlap(r)>0),...ranked.filter(r=>sameIds.has(r.id)&&overlap(r)>0),...ranked.filter(r=>!sameIds.has(r.id)&&overlap(r)===0),...ranked.filter(r=>sameIds.has(r.id)&&overlap(r)===0)].slice(0,3);
  const side=document.createElement('aside');side.className='article-sidebar';side.setAttribute('aria-label','다른 기사');
  function section(title,items,isRelated){
   const sec=document.createElement('section');sec.className='box sidebar-section';
   const h=document.createElement('h2');h.textContent=title;sec.append(h);
   const list=document.createElement('div');list.className='sidebar-news-list';
   if(!items.length){const p=document.createElement('p');p.className='muted';p.textContent='해당하는 기사가 없습니다.';list.append(p);}
   for(const r of items){const a=document.createElement('a');a.className='sidebar-story';a.href=new URL(r.href,indexURL).href;
    if(r.img){const img=document.createElement('img');img.src=new URL(r.img,indexURL).href;img.alt='';img.loading='lazy';img.decoding='async';img.width=120;img.height=68;a.append(img);}
    const text=document.createElement('span');text.className='sidebar-story-text';
    const meta=document.createElement('span');meta.className='sidebar-meta';
    meta.textContent=isRelated?(overlap(r)>0?'공통 태그 '+overlap(r)+'개':'같은 분야')+' · '+r.issue.slice(5,10).replace('-','.'):(r.issue.endsWith('-am')?'오전판':r.issue.endsWith('-pm')?'오후판':'창간호')+' · '+r.category;
    const head=document.createElement('strong');head.textContent=r.title;text.append(meta,head);a.append(text);list.append(a);}
   sec.append(list);return sec;
  }
  side.append(section(day.slice(5).replace('-','.')+' 당일 기사',same,false),section('태그로 보는 관련 기사',related,true));
  const layout=document.createElement('div');layout.className='article-layout';
  paper.before(layout);layout.append(paper,side);
 }catch{/* Article itself remains readable if the index is unavailable. */}
})();
