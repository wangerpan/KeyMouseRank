// All dates are labels supplied by the Beijing calendar on the host.
// Browser time zone, locale, DOM and system clock must not affect these functions.
export type Day = {
  date: string; partial?: boolean; counts?: Record<string, number>; keyCounts?: Record<string, number>;
  shortcuts?: Record<string, number>; [field: string]: unknown;
};
export type Application = {
  id: string; name: string; category?: string; mode: number; star?: boolean;
  short?: boolean; conflict?: boolean; recordCount?: number; rows: Day[];
};
export type Snapshot = {
  today:string; revision:number; history?:number; protected?:boolean; fault?:string;
  enabled?:boolean; paused?:boolean; appPaused?:boolean; duration?:boolean; globalShort?:boolean; wipePending?:boolean;
  apps?:Application[]; days?:Record<string, Day>; earlier?:boolean;
};
export type Query = {
  page:string; id?:string; period:string; from:string; to:string; pinned?:string; ids:string[]; scan:boolean;
};
export type Request = (payload:Record<string,unknown>)=>Promise<Snapshot>;
export const globals=['keys','clicks','meters','notches'];
export const weeklyMetrics=[...globals,'scroll','active','focus'];
export const metrics=[...weeklyMetrics,'left','right','middle'];
export const weeklyViews=['board','weekly','keyWeek','distribution','changes','changeDay'];
const date=(label:string)=>Date.parse(label+'T00:00:00Z');
export const at=(label:string,n:number)=>new Date(date(label)+86400000*n).toISOString().slice(0,10);
export const days=(d:string,n:number=7)=>Array.from({length:n},(_,i)=>at(d,i));
export const monday=(d:string)=>at(d,-((new Date(date(d)).getUTCDay()+6)%7));
export const sum=(x:number[])=>x.reduce((a,b)=>a+b,0);
export const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(date(d))&&at(d,0)===d;
export const dayCount=(a:string,b:string)=>1+(date(b)-date(a))/86400000;
export function dates(q:Query,today:string):[string,string]{
  const start=monday(today);
  switch(q.period){
    case 'custom':return [q.from,q.to];
    case 'all':return ['',today];
    case 'week':return [start,today];
    case 'lastWeek':return [at(start,-7),at(start,-1)];
    case 'month':return [today.slice(0,7)+'-01',today];
    case 'year':return [today.slice(0,4)+'-01-01',today];
    case 'yesterday':return [at(today,-1),at(today,-1)];
    default:return [q.period.startsWith('d')?at(today,1-Number(q.period.slice(1))):today,today];
  }
}
export function period(today:string,pinned?:string) {
  const current=monday(today),start=pinned==='current'?current:pinned&&pinned<=current?monday(pinned):at(current,-7);
  const all=days(start),dates=all.filter(d=>d<=today),compared=dates.filter(d=>d<today);
  return {start,all,dates,live:start===current,end:dates[dates.length-1],compared,previous:compared.map(d=>at(d,-7))};
}
export function value(row:Day|undefined,m:string):number|null {
  if (!row) return null;
  const x=m==='clicks'&&row.left!=null?Number(row.left)+Number(row.middle)+Number(row.right):
    m.startsWith('key:')?row.keyCounts?.[m.slice(4)]:row[m];
  return typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
}
export function summary(rows:(Day|undefined)[],metric:string){
  const valid=rows.filter(d=>value(d,metric)!=null);
  return {recorded:valid.length,total:valid.length?sum(valid.map(d=>value(d,metric)!)):null,
    partial:valid.filter(d=>d?.partial).length,full:!!valid.length&&valid.length===rows.length&&!valid.some(d=>d?.partial)};
}
export const complete=(row?:Day)=>!!row?.counts&&!row.partial&&sum(Object.values(row.counts))===row.keys;
export const keyCount=(r:Day|undefined,id:string)=>r?.counts?.[id]??(complete(r)?0:null);
export const keyTotals=(rows:Day[],field:'counts'|'keyCounts'|'shortcuts')=>{
  const bag=new Map<string,number>();
  for(const r of rows)for(const [k,v] of Object.entries(r?.[field]??{}))
    if(k && Number.isSafeInteger(v)&&v>0)bag.set(k,(bag.get(k)??0)+v);
  return [...bag].sort((a,b)=>b[1]-a[1]||cmp(a[0],b[0]));
};
const cmp=(a:string,b:string)=>a<b?-1:a>b?1:0;
type Rank={key:string; total:number; rank:number; before?:number; gain?:number; streak:number; seen:boolean};
function ranked(source:Record<string,Day>,ds:string[]){
  const result=new Map<string,Rank>();let prev:Rank|undefined;
  for(const [key,total] of keyTotals(ds.map(d=>source[d]),'counts')){
    if(key==='其他键')continue;
    const rank:number=total===prev?.total?prev.rank:result.size+1;
    prev={key,total,rank,streak:0,seen:false};result.set(key,prev);
  }
  return result;
}
type Period=ReturnType<typeof period>;
export function board(source:Record<string,Day>,p:Period,scan:boolean,key?:string) {
  const valid=(ds:string[])=>ds.length===7&&ds.every(d=>complete(source[d]));
  const prev=days(at(p.start,-7)),full=!p.live&&valid(p.dates),comparable=full&&valid(prev);
  const rows=[...ranked(source,p.dates).values()],before=ranked(source,prev);
  for(const r of rows){
    const prior=before.get(r.key);
    r.before=prior?.total;
    if(comparable&&prior)r.gain=prior.rank-r.rank;
    r.streak=full&&r.rank<=3?1:0;
  }
  let verified=scan&&comparable,continuous=true;
  let peak:{date:string;count:number}|undefined;
  let best=key&&full?rows.find(r=>r.key===key)?.rank:undefined;
  if(scan){
    const dates=Object.keys(source).sort(),candidates=rows.filter(r=>r.rank<=10);
    if(key)for(const d of dates){
      const count=source[d].counts?.[key];
      if(count&&(!peak||count>peak.count))peak={date:d,count};
    }
    for(let start=prev[0],i=1;dates[0]&&at(start,6)>=dates[0];start=at(start,-7),i++){
      const ds=days(start);
      if(!valid(ds)){verified=false;continuous=false;if(!key)break;continue;}
      const old=i===1?before:ranked(source,ds);
      const position=key?old.get(key)?.rank:undefined;
      if(position&&(!best||position<best))best=position;
      if(continuous)for(const r of candidates){
        const place=old.get(r.key)?.rank;
        if(place&&place<=10)r.seen=true;
        if(place&&place<=3&&r.streak===i)r.streak++;
      }
    }
  }
  const risers=rows.filter(r=>r.gain&&r.gain>0).sort((a,b)=>b.gain!-a.gain!||a.rank-b.rank);
  return {peak,best,rows,full,verified,comparable,risers,tabs:[rows,risers,
    rows.filter(r=>verified&&r.rank<=10&&!r.seen),
    rows.filter(r=>r.streak>=2).sort((a,b)=>b.streak-a.streak||a.rank-b.rank)]};
}
export function changes(apps:Application[],p:Period,metric:string){
  const rows=apps.filter(a=>a.mode>=2&&(a.recordCount||a.rows.length)).map(app=>{
    const byDay:Record<string,Day>=Object.fromEntries(app.rows.map(r=>[r.date,r]));
    const a=summary(p.compared.map(d=>byDay[d]),metric),b=summary(p.previous.map(d=>byDay[d]),metric);
    const reason=app.conflict?'identity':!p.compared.length?'monday':
      !a.recorded&&!b.recorded?'empty':!a.recorded||!b.recorded?'missing':
      !a.full||!b.full?'partial':!b.total?'baseline':!a.total?'zero':'';
    const diff=reason?null:a.total!-b.total!;
    return {app,a,b,byDay,reason,diff,rate:diff==null?null:100*diff/b.total!,today:value(byDay[p.end],metric),
      points:null as number|null,share:0,previousShare:0};
  });
  const present=rows.filter(r=>r.a.recorded||r.b.recorded);
  if(metric==='keys'&&present.every(r=>r.a.full&&r.b.full&&!r.app.conflict)){
    const x=sum(present.map(r=>r.a.total!)),y=sum(present.map(r=>r.b.total!));
    if(x&&y)for(const r of present)if(!r.reason){
      r.share=r.a.total!*100/x;r.previousShare=r.b.total!*100/y;r.points=r.share-r.previousShare;
    }
  }
  const magnitude=(a:typeof rows[number],b:typeof rows[number])=>Number(!!a.reason)-Number(!!b.reason)||
    Math.abs(b.diff??0)-Math.abs(a.diff??0)||(b.a.total??0)-(a.a.total??0)||cmp(a.app.id,b.app.id);
  const ordered=rows.filter(r=>r.diff).sort(magnitude);
  return {rows,magnitude,up:ordered.find(r=>r.diff!>0),down:ordered.find(r=>r.diff!<0)};
}
export class InvalidRange extends Error {}
export async function readInsights(q:Query,request:Request,old?:Snapshot):Promise<Snapshot>{
  const global=['weekly','board','keyWeek','distribution'].includes(q.page);
  const read=async(page:string,extra:object={})=>{
    const r=await request({action:'read',page,...extra});
    if(r.protected||r.wipePending!=null||!r.today||r.fault&&r.fault!=='permission')throw Error('Unavailable');
    return r;
  };
  const meta=await read(global?'week':'calendar');
  const same=(s:Snapshot,checkHistory=false)=>{
    if(s.today!==meta.today||s.revision!==meta.revision||checkHistory&&s.history!==meta.history)throw Error('Scope changed');
    return s;
  };
  const p=period(meta.today,q.pinned);
  if(['changes','changeDay'].includes(q.page))return same(await read('apps',{rangeStart:at(p.start,-7),rangeEnd:p.end,weeklyTotals:true}));
  if(q.page==='distribution'){
    if(!q.id)throw Error('Missing key');
    const range={rangeStart:p.start,rangeEnd:p.end};
    const data=same(await read('reverse',{...range,weeklyKey:q.id}));
    return {...data,days:same(await read('week',range),true).days};
  }
  const reuse=old&&old.today===meta.today&&old.revision===meta.revision;
  if(global){
    if(reuse&&old.history===meta.history&&old.days){
      if(!p.live)return old;
      const today=same(await read('week',{rangeStart:p.end,rangeEnd:p.end}),true);
      const fresh={...old.days};
      delete fresh[p.end];
      return {...meta,days:Object.assign(fresh,today.days)};
    }
    const data:Record<string,Day>={};
    let end=p.end;
    for(;;){
      const start=q.scan?at(end,-181):at(p.start,-7);
      const part=same(await read('week',{rangeStart:start,rangeEnd:end,scan:q.scan}),true);
      if(!part.days)throw Error('Incomplete');
      Object.assign(data,part.days);
      if(!q.scan||!part.earlier)break;
      end=at(start,-1);
    }
    return {...meta,days:data};
  }
  const [from,to]=dates(q,meta.today);
  if(q.period!=='all'&&(!validDate(from)||!validDate(to)||from>to||to>meta.today))throw new InvalidRange();
  if(q.page!=='compare')return same(await read(q.page,{detailId:q.id,...(q.period==='all'?{}:
    q.period==='today'?{currentDay:true}:{rangeStart:from,rangeEnd:to})}));
  if(dayCount(from,to)>366||q.ids.length>4||new Set(q.ids).size!==q.ids.length)throw new InvalidRange();
  const byApp=new Map<string,Day[]>();
  if(reuse)for(const a of old.apps??[])byApp.set(a.id,a.rows.filter(d=>d.date!==meta.today));
  let end=reuse||!q.ids.length?meta.today:to;
  while(true){
    const first=end.slice(0,7)+'-01',start=reuse||!q.ids.length?end:first>from?first:from;
    const result=same(await read('compare',{rangeStart:start,rangeEnd:end,compareIds:end>to?[]:q.ids}));
    for(const app of result.apps??[])byApp.set(app.id,[...(byApp.get(app.id)??[]),...app.rows]);
    if(reuse||!q.ids.length||start===from)return {...result,apps:result.apps?.map(app=>({...app,rows:byApp.get(app.id)??[]}))};
    end=at(start,-1);
  }
}
