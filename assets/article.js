'use strict';
const back=document.querySelector('a[data-article]');
if(back){
 const q=new URLSearchParams(location.search);
 const allowed=new Set(['q','category','sort','tag','issue']);
 for(const k of [...q.keys()])if(!allowed.has(k))q.delete(k);
 back.href='../index.html'+(q.toString()?'?'+q.toString():'')+'#'+encodeURIComponent(back.dataset.article);
}
