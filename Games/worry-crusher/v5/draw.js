const $=id=>document.getElementById(id),stage=$('stage'),ctx=stage.getContext('2d');
let c=ctx;
const {sin,cos,PI,abs,min,max,hypot,floor}=Math,TAU=PI*2;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,u)=>a+(b-a)*u;
const smooth=t=>t*t*(3-2*t);
const rand=(a,b)=>lerp(a,b,Math.random());
function sequence(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function at(x,y,r,fn,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore()}
function group(fn){c.save();fn();c.restore()}
function shape(p,f,s,w=1){
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
  return p;
}
function path(p,...a){return shape(new Path2D(p),...a)}
function line(p,s,w){return path(p,null,s,w)}
function rect(x,y,w,h,f,r=0,s,l){const p=new Path2D();p.roundRect(x,y,w,h,r);return shape(p,f,s,l)}
function oval(x,y,w,h,f,s,l){const p=new Path2D();p.ellipse(x,y,w,h,0,0,TAU);return shape(p,f,s,l)}
function cut(p,fn){group(()=>{c.clip(p);fn()})}
function grad(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
function v(y,h,...a){return grad(c.createLinearGradient(0,y,0,y+h),a)}
function u(x,w,...a){return grad(c.createLinearGradient(x,0,x+w,0),a)}
function glow(x,y,r,...a){return grad(c.createRadialGradient(x,y,0,x,y,r),a)}
function shadow(x,y,blur,fn,color='#080e0dc9'){
  group(()=>{const scale=hypot(c.getTransform().a,c.getTransform().b);
    c.shadowBlur=blur*scale;c.shadowOffsetX=x*scale;c.shadowOffsetY=y*scale;c.shadowColor=color;fn()})
}
const sans='"PingFang SC","Microsoft YaHei",system-ui,sans-serif',mono='Menlo,Consolas,monospace',song='"Songti SC","STSong","SimSun",serif';
function label(t,x,y,sz,fill,weight=600,align='left',font=sans){
  c.font=weight+' '+sz+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;c.fillText(t,x,y);
}
function baked(w,h,fn,z=1.5){
  const el=document.createElement('canvas');el.width=Math.ceil(w*z);el.height=Math.ceil(h*z);
  const prev=c;c=el.getContext('2d');c.scale(z,z);fn();c=prev;return el;
}
const grain=baked(224,224,()=>{
  const data=c.createImageData(224,224),r=sequence(57);
  for(let i=0;i<data.data.length;i+=4){
    const tone=r()>.54?28:247;
    data.data.set([tone,tone,tone,floor(100*r())],i);
  }
  c.putImageData(data,0,0);
},1);
function texture(x,y,w,h,opacity=.16){group(()=>{
  c.globalAlpha*=opacity;c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(x,y,w,h)
})}
function screw(x,y,r){
  at(x,y,r,()=>{
    oval(0,1,6.7,6.7,'#a1a69b');
    oval(0,0,6.8,6.8,'#161817');
    oval(0,0,5.5,5.5,u(-5,10,'#606354','#ebdec7','#555a57'));
    rect(-4,-1,8,2,'#252825',1);
  })
}
function striped(x,y,w,h,color){
  cut(rect(x,y,w,h,'#191c1b',1),()=>{
    for(let i=x-h;i<x+w;i+=h*1.44)path('M'+i+' '+(y+h)+'l'+h+' -'+h+'h'+(h*.72)+'l-'+h+' '+h+'Z',color)
  })
}
