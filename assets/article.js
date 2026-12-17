'use strict';
const back=document.querySelector('a[data-article]');
if(back){
 const q=new URLSearchParams(location.search);
 const allowed=new Set(['q','category','sort','tag','issue']);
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
