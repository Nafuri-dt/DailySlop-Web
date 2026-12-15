(function(root){
'use strict';
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/gu,' ').trim();
const words=s=>norm(s).split(/\s+/u).filter(Boolean);
function shown(records,{query='',category='',tags=[],issue='',order='recent'}={}){
 const tokens=words(query);
 const matching=records.filter(r=>(!category||r.category===category)&&(!issue||r.issue===issue)&&
 tags.every(t=>r.tags.some(x=>norm(x)===norm(t))) &&
 tokens.every(x=>norm([r.title,r.short,r.summary,r.category,...r.tags].join(' ')).includes(x)));
 const date=r=>[r.date ? 1 : 0,r.date||r.issue];
 return matching.sort((a,b)=>{
  if(order==='title')return a.title.localeCompare(b.title,'ko')||a.number-b.number;
  const [ha,da]=date(a),[hb,db]=date(b);
  return (hb-ha)|| (order==='oldest'?da.localeCompare(db):db.localeCompare(da)) || a.number-b.number;
 });
}
const api={norm,shown};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DailySlopSearch=api;
})(globalThis);
