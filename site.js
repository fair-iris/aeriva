'use strict';
const one = (s, el=document) => el.querySelector(s);
const all = (s, el=document) => Array.from(el.querySelectorAll(s));
const menu = one('.menu'), nav = one('#navigation');
function menuState(open) {
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
  nav.classList.toggle('visible',open);
}
menu.onclick=()=>{
 const open=menu.getAttribute('aria-expanded')!=='true'; menuState(open);
 if(open)one('a',nav).focus({preventScroll:true});
};
document.addEventListener('click',event=>{if(!menu.contains(event.target))menuState(false)});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('visible')){menuState(false);menu.focus()}
});
one('#mast').addEventListener('focusout',event=>{if(event.relatedTarget && !one('#mast').contains(event.relatedTarget))menuState(false)});
const links=all('a',nav);
const viewed=links.map(a=>one(a.hash)).sort((a,b)=>a.offsetTop-b.offsetTop);
function activeSection(){
 const span=document.documentElement.scrollHeight-innerHeight;one('.reading').style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/(span||1)))+')';
 const visible=viewed.filter(v=>v.getBoundingClientRect().top<=innerHeight*.37);
 const id=visible.at(-1)?.id;
 for(const link of links) {
  if(link.hash==='#'+id)link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
}
window.addEventListener('scroll',activeSection,{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>900)menuState(false);activeSection()});
activeSection();

function select(buttons,n){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',n===i))}
const reel=all('.reel button'),frames=all('.frame'),sports=['Running','Climbing','Dance'];
let sceneIndex=0;
function scene(n){
  sceneIndex=(n+frames.length)%frames.length;
  select(reel,sceneIndex);
  frames.forEach((el,i)=>{el.classList.toggle('showing',i===sceneIndex);el.setAttribute('aria-hidden',i!==sceneIndex)});
  one('#sport').textContent=sports[sceneIndex];
}
const minimal=matchMedia('(prefers-reduced-motion: reduce)');
const pauseAll=one('#motion-control');
let motionOn=!minimal.matches;
let heroSeen=false,activeTime=0,lastTime=0,loop=0,manual=false;
let updateLabMotion=()=>{},posterBusy=false;
const duration=6800;
function setIcon(button,on,action){
 button.classList.toggle('idle',!on);
 button.setAttribute('aria-label',(on?'Pause ':'Play ')+action);
 button.title=button.getAttribute('aria-label');
}
function setMotion(value){
 motionOn=value;
 document.dispatchEvent(new CustomEvent("aeriva-motion",{detail:value}));
 document.documentElement.classList.toggle('still',!value);
 setIcon(pauseAll,value,'motion');
 if(!value){
  document.getAnimations().forEach(anim=>{ if(!anim.effect?.target?.matches('.reel *'))anim.cancel() });
 }
 reschedule();
 updateLabMotion();
}
function reschedule(){
 cancelAnimationFrame(loop);lastTime=0;
 if(heroSeen && motionOn && !document.hidden && !manual && !nav.classList.contains('visible') && !document.querySelector('dialog[open]')){
   loop=requestAnimationFrame(advance);
 }
}
function advance(now){
 if(lastTime)activeTime+=Math.min(85,now-lastTime);
 lastTime=now;
 if(activeTime>=duration){
  const pic=one('img',frames[(sceneIndex+1)%frames.length]);
  if(pic.complete && pic.naturalWidth){scene(sceneIndex+1);activeTime=0}
  else if(!posterBusy){posterBusy=true;pic.loading='eager';pic.decode().catch(()=>{manual=true;reschedule()}).finally(()=>posterBusy=false)}
 }
 one('.reel').style.setProperty('--progress',Math.min(1,activeTime/duration));
 if(!manual && motionOn)loop=requestAnimationFrame(advance);
}
function choose(n){
 manual=true;activeTime=0;
 one('#sport').setAttribute('aria-live','polite');
 one('.reel').style.setProperty('--progress',1);
 scene(n);reschedule();
}
reel.forEach((b,i)=>{
 b.onclick=()=>choose(i);
 b.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();choose(i+(e.key==='ArrowLeft'?-1:1));reel[sceneIndex].focus({preventScroll:true})}
 };
});
one('.hero').addEventListener('focusin',()=>{manual=true;reschedule()});
one('.reel').addEventListener('mouseenter',()=>{manual=true;reschedule()});
one('.reel').addEventListener('mouseleave',()=>{if(!one('.reel').contains(document.activeElement)&& one('#sport').getAttribute('aria-live')==='off'){manual=false;reschedule()}});
pauseAll.onclick=()=>{
 if(!motionOn){manual=false;one('#sport').setAttribute('aria-live','off')}
 setMotion(!motionOn);
};
minimal.addEventListener('change',()=>setMotion(!minimal.matches));
const monitor=new MutationObserver(()=>{reschedule();updateLabMotion()});
monitor.observe(nav,{attributes:true,attributeFilter:['class']});
all('dialog').forEach(d=>monitor.observe(d,{attributes:true,attributeFilter:['open']}));
document.addEventListener('visibilitychange',()=>{reschedule();updateLabMotion()});
scene(0);
setMotion(motionOn);
new IntersectionObserver(entries=>{heroSeen=entries[0].isIntersecting;reschedule()},{threshold:.25}).observe(one('.hero'));
let tx=0,ty=0;
one('.hero').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
one('.hero').addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
 if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)choose(sceneIndex+(dx>0?-1:1));
},{passive:true});
function reveal(el,imageMode=false,delay=0){
 if(!motionOn||!el?.animate)return;
 el.getAnimations().forEach(a=>a.cancel());
 el.animate(imageMode?
 [{opacity:.26,clipPath:'inset(0 0 80% 0)'},{opacity:1,clipPath:'inset(0 0 0% 0)'}]:
 [{opacity:.05,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],
 {duration:imageMode?620:525,easing:'cubic-bezier(.15,.7,.24,1)',fill:'backwards',delay});
}
const scales=all('[data-scale]'),lensImages=all('.macro img');
const studies=['A single stretch jersey for the whole top.','Each loop of yarn interlocks with the next. Gold highlights one row.','A yarn contains many fibers. The gold strand illustrates the PI we plan to blend in.'];
let scaleIndex=0;
function seeDetail(n){
 scaleIndex=n;select(scales,n);one('.macro').dataset.detail=n;
 lensImages.forEach((img,k)=>{img.setAttribute('aria-hidden',k!==n)});
 one('#scale-note').textContent=studies[n];reveal(one('#scale-note'));
}
scales.forEach((b,i)=>b.onclick=()=>seeDetail(i));
seeDetail(0);
const start=new IntersectionObserver(list=>{
 for(const ent of list)if(ent.isIntersecting){
  const e=ent.target;
  start.unobserve(e);
  if(e.matches('.recipe'))e.classList.add('measured');
  else if(e.matches('.macro,.pack,.story-photo,.runway figure'))e.classList.add('entered');
  else if(!e.matches('.pitch'))reveal(e,false,Number(e.dataset.wait||0));
 }
},{threshold:.08});
all('.phase,.people>div,.runway figure').forEach(el=>el.dataset.wait=70*Array.from(el.parentNode.children).indexOf(el));
all('main section h2,.recipe,.macro,.pack,.story-photo,.runway figure,.phase,.people>div,.question .figure,.takeaway,.lab-top p').forEach(el=>start.observe(el));

const photo=one('#preview'),cap=one('#caption');
const views=[
 [photo.getAttribute('src'),photo.alt,cap.textContent,one('#view-title').textContent,one('#view-desc').textContent],
 ['assets/front-gold.svg','Technical drawing of the front of a long sleeve in a single knit.','Fresh / Front design','One fabric across the front.','The next build would use one stretch jersey for the torso, sleeves, underarms, neckband and cuffs. Matching the cloth lets a factory test the blend on an existing pattern.'],
 ['assets/back-gold.svg','Technical drawing of the back, collar, sleeves and cuffs in the same knit.','Fresh / Back design','The blend continues across the back.','We’ll check the upper back after a workout and record whether the collar and cuffs spring back after washing. Whole-shirt coverage describes where the knit goes. Its effect still needs testing.']
];
let photoTicket=0;
const toggles=all('.modes button');
toggles.forEach((b,i)=>b.onclick=()=>{
 select(toggles,i);
 const [src,alt,label,head,body]=views[i];
 const last=photo.getAttribute('src');
 photo.src=src;
 if(last!==src){
   const candidate=++photoTicket;
   photo.decode().then(()=>{if(candidate===photoTicket)reveal(photo,1);}).catch(()=>{});
   reveal(one('#view-title'));reveal(one('#view-desc'));
 }
 photo.style.mixBlendMode=i===0?'multiply':'normal';photo.style.width=i===0?'':'86%';photo.style.height=i===0?'':'77%';photo.style.top=i===0?'':'7%';photo.alt=alt;cap.textContent=label;one('#view-title').textContent=head;one('#view-desc').textContent=body;
});
const matchButtons=all('[data-vs]');
const tests={
 A:['0% PI','0 g PI','Baseline','Does adding PI help?','Compare C with the same knit made without functional PI. If C misses its lab targets, we’ll revise the blend before cutting the full set of trial tops.'],
 B:['2% PI','3.60 g PI','Dose','Is another 1.80 g worth it?','If 2% and 3% perform equally well, we’ll retest the lower dose against both the zero-PI knit and the brand’s current fabric.'],
 D:['Brand fabric','To verify','Switching','Should a brand switch?','Use the buyer’s fabric on the same pattern. This comparison captures all the differences between fabrics. If D wins, we’ll recommend keeping it.']
};
matchButtons.forEach((b,i)=>b.onclick=()=>{
 const letter=b.dataset.vs;select(matchButtons,i);
 const [vs,grams,trial,q,ans]=tests[letter];
 one('#opponent').textContent=letter;one('#against').textContent=vs;one('#pi-grams').textContent=grams;
 one('#match-id').textContent='C vs '+letter+'  /  '+trial;
 reveal(one('.pair figure:last-child'),1); reveal(one('.rationale')); one('#q-title').textContent=q;one('#q-answer').textContent=ans;
});
function show(id) {
 const dialog=document.getElementById(id);dialog.showModal();dialog.scrollTop=0;
}
all('[data-modal]').forEach(b=>b.onclick=()=>show(b.dataset.modal));
all('[data-gallery]').forEach(b=>b.onclick=()=>{
 const isProduct=b.dataset.gallery==='prototype';
 const img=isProduct?photo:all('.macro img')[scaleIndex];
 const full=one('#full-img');full.src=img.src;full.alt=img.alt;full.classList.toggle('diagram',img.src.includes('image/svg')||img.src.endsWith('.svg'));
 one('#full-cap').textContent=isProduct?cap.textContent:'AI textile study / '+scales[scaleIndex].textContent;
 show('gallery');
});
all('dialog').forEach(d=>{
 one('.close',d).onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()}};
});

const form=one('#calc'),fields=form.elements;
const fixed=(amount,n=2)=>amount.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const money=(amount,n=2)=>'RMB '+fixed(amount,n);
function signed(amount) {
 const result=Math.round(amount*100)/100;
 if(Math.abs(result)<.01&&amount!==0)return amount>0?'Under RMB 0.01 more':'Under RMB 0.01 less';
 return (result>0?'+':result<0?'−':'')+money(Math.abs(result));
}
function recalc(){
 const ok=fields.tops.validity.valid&&fields.current.validity.valid;
 one('#save-cost').disabled=!ok;
 one('#invalid').textContent=ok?'':'Enter 1 to 1,000,000 whole tops and a current fabric cost of 0 to 100,000 RMB with up to two decimal places.';
 if(!ok){all('output',form).forEach(o=>o.value='—');return null}
 const count=Number(fields.tops.value),kg=count*210/1000,fee=fields.kind.value==='new'?1000:0;
 const total=21*count+fee,inc=fields.current.value===''?null:Math.round(Number(fields.current.value)*100);
 const net=inc===null?null:(100*total-inc*count)/100;
 one('#kg').value=kg.toLocaleString('en-US',{maximumFractionDigits:2})+' kg';
 one('#total').value=money(total,0);one('#unit').value=money(total/count);
 one('#delta').value=net===null?'Enter current cost':signed(net/count);
 one('#run-delta').value=net===null?'—':signed(net);
 return {count,kg,fee,total,inc,net};
}
form.oninput=recalc;
form.onreset=()=>setTimeout(recalc,0);
form.onsubmit=e=>e.preventDefault();
recalc();
one('#save-cost').onclick=()=>{
 const c=recalc();if(!c)return;
 const rows=[
 ['AERIVA Fresh','Planning estimate in RMB'],['Tops in run',c.count],['Purchased grams per top',210],['Fresh price per kg',100],
 ['Required kg',c.kg.toFixed(2)],['One-time style fee',c.fee],['Fresh fabric and fee',c.total],['Fresh cost per top',(c.total/c.count).toFixed(2)],
 ['Current fabric cost per top',c.inc===null?'':(c.inc/100).toFixed(2)],['Change per top',c.net===null?'':(c.net/c.count).toFixed(4)],
 ['Change for run',c.net===null?'':c.net.toFixed(2)],['Assumptions','Reference size with 180 g net. Sewing and trims unchanged. Confirm yield and quote.']
 ];
 const csv=rows.map(row=>row.join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='AERIVA-Fresh-estimate.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};

// Coordinates are recentered for display. See Research & credits for molecular sources.
(()=>{
 const models=[{"atoms":[[0.4215,2.3136,-0.2817,"O"],[0.4218,-2.3139,0.2817,"O"],[-0.0909,-0.0002,-0.0001,"N"],[2.0854,0.6869,-0.0685,"C"],[2.0854,-0.6871,0.0676,"C"],[0.6977,1.1386,-0.1198,"C"],[0.6978,-1.1389,0.1196,"C"],[-1.5243,-0.0003,0.0002,"C"],[3.2576,1.4132,-0.1429,"C"],[3.2578,-1.4132,0.1416,"C"],[-2.226,1.1031,0.4918,"C"],[-2.2256,-1.1035,-0.4919,"C"],[4.4577,0.7008,-0.0717,"C"],[4.4578,-0.7007,0.0696,"C"],[-3.6209,1.1033,0.4909,"C"],[-3.6205,-1.1034,-0.4929,"C"],[-4.3181,0.0,-0.0014,"C"],[3.2577,2.4915,-0.2525,"H"],[3.2582,-2.4915,0.2512,"H"],[-1.717,1.967,0.908,"H"],[-1.7163,-1.9675,-0.908,"H"],[5.404,1.2327,-0.126,"H"],[5.4041,-1.2325,0.1233,"H"],[-4.1646,1.9596,0.8792,"H"],[-4.1638,-1.9597,-0.8818,"H"],[-5.4041,0.0002,-0.0021,"H"]],"links":[[0,5,2],[1,6,2],[2,5,1],[2,6,1],[2,7,1],[3,4,1],[3,5,1],[3,8,2],[4,6,1],[4,9,2],[7,10,2],[7,11,1],[8,12,1],[8,17,1],[9,13,1],[9,18,1],[10,14,1],[10,19,1],[11,15,2],[11,20,1],[12,13,2],[12,21,1],[13,22,1],[14,16,2],[14,23,1],[15,16,1],[15,24,1],[16,25,1]]},{"atoms":[[0.0779,0.141,0.4533,"N"],[-0.8065,-0.366,0.4691,"H"],[0.8065,-0.5722,0.4691,"H"],[0.1331,0.5722,-0.4691,"H"]],"links":[[0,1,1],[0,2,1],[0,3,1]]},{"atoms":[[1.0725,-0.0925,0.5974,"C"],[-0.2068,-0.943,0.5549,"C"],[0.8226,1.3912,0.7679,"C"],[-1.0218,-0.6726,-0.7183,"C"],[0.1412,-2.4326,0.6844,"C"],[1.9422,2.1157,0.5103,"O"],[-0.216,1.911,1.1143,"O"],[1.7108,-0.3985,1.4392,"H"],[1.6809,-0.242,-0.3037,"H"],[-0.8202,-0.6512,1.4169,"H"],[-1.9422,-1.2679,-0.7242,"H"],[-1.3044,0.3819,-0.7908,"H"],[-0.4481,-0.94,-1.6159,"H"],[-0.7662,-3.0472,0.6779,"H"],[0.6811,-2.6416,1.616,"H"],[0.7727,-2.7663,-0.1494,"H"],[1.7013,3.0472,0.6741,"H"]],"links":[[0,1,1],[0,2,1],[1,3,1],[1,4,1],[2,5,1],[2,6,2],[0,7,1],[0,8,1],[1,9,1],[3,10,1],[3,11,1],[3,12,1],[4,13,1],[4,14,1],[4,15,1],[5,16,1]]}];
 const pane=one('#molecular'),ctx=pane.getContext('2d',{alpha:true});
 const choices=all('[data-lens]'),play=one('#lab-run'),range=one('#lab-time input');
 const copy=[
 ['Polyimide  /  Structure','An imide group','–C(=O)–N(R)–C(=O)–','Polyimides contain repeating imide groups. Find the blue nitrogen between two carbons, each double-bonded to a red oxygen. This small molecule shows that connection.','N-phenylphthalimide illustrates the linkage. The complete chemistry of the fiber in Fresh may differ.','Explore ammonia','N-phenylphthalimide'],
 ['Odor test  /  Inorganic','Ammonia','NH₃','Three hydrogen atoms surround one nitrogen in a shallow pyramid. We’ll test whether less ammonia remains in the air above a PI blend than above a matched knit with no PI.','A published ammonia sensor used a PI film. A fiber blend in a shirt needs a separate test.','Explore isovaleric acid','Ammonia'],
 ['Odor test  /  Organic acid','Isovaleric acid','C₅H₁₀O₂','This branched molecule has a carboxyl group. Look for the two red oxygens at one end. It can behave differently from ammonia, so we’ll measure it separately.','Both tests will compare samples before washing and after 30 washes.','Play surface demo','Isovaleric acid'],
 ['Surface interaction  /  Hypothesis','What might happen?','NH₃  /  illustrative path','If a fiber holds an odor molecule, less of it may reach the air we breathe. Follow one possible path.','A simplified model, not to scale. Binding, timing and odor reduction in Fresh have yet to be measured.','Back to the imide group','An illustrative ammonia molecule approaching and leaving a fiber surface.']
 ];
 const phases=['Contact','Hold','Release'];
 const help=['A molecule in the air approaches the surface of a fiber.','Attraction to a surface could keep the molecule there for a time.','The molecule may return to the air. The odor could become noticeable again.'];
 const spec={
   O:['#ffc7b6','#fa4430','#99160b','#440f14',.435],C:['#f5f9ff','#909eaf','#424f65','#161925',.47],
   N:['#d4f4ff','#3f69ff','#1328ab','#080c41',.486],H:['#fff','#fbfbf8','#a5b5cc','#3e5676',.305]
 };
 const sprites={};
 for(const [kind,def] of Object.entries(spec)){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=252;const c=sheet.getContext('2d');
  const fill=c.createRadialGradient(84,64,1,126,126,125);
  [[0,def[0]],[.31,def[1]],[.67,def[2]],[.88,def[3]],[.985,def[2]],[1,def[1]]].forEach(e=>fill.addColorStop(...e));
  c.fillStyle=fill;c.beginPath();c.arc(126,126,125,0,Math.PI*2);c.fill();
  c.save();c.translate(82,54);c.rotate(-.55);c.scale(1,.49);
  const light=c.createRadialGradient(0,0,0,0,0,63);
  light.addColorStop(0,'rgba(255,255,255,.94)');light.addColorStop(.26,'rgba(255,255,255,.58)');light.addColorStop(.62,'rgba(240,251,255,.15)');light.addColorStop(1,'rgba(235,241,255,0)');
  c.fillStyle=light;c.fillRect(-66,-66,132,132);c.restore();
  c.strokeStyle='#abc5ff9b';c.lineWidth=2;c.beginPath();c.arc(126,126,122,0,1.37);c.stroke();
  sprites[kind]=sheet;
 }
 const orgPose=[[.17,.24,-.11],[.48,-.38,-.22],[-.23,.33,1.74]];
 let gas=1,highlight=false,id=0,ax=0,ay=0,az=0,time=0,part=-1,last=0,loop=0,auto=true,inside=false;
 let localPlay=false,held=false,px=0,py=0,w=0,h=0,dpr=1;
 const tau=Math.PI*2;
 const next=one('#next-model');
 function modelCard(i){
  const data=copy[i],demo=i===3;
  select(choices,i);
  if(i===1||i===2)gas=i;
  select(all('[data-gas]'),gas-1);
  one('#formula').hidden=demo;one('#gases').hidden=!demo;
  one('#highlight').hidden=i!==0;
  ['#model-label','#model-name','#formula','#model-copy','#model-note'].forEach((sel,j)=>one(sel).textContent=data[j]);
  next.firstChild.nodeValue=data[5];
  one('#lab-marker').textContent=demo?'Surface demo':'3D model';
  one('#rotate').hidden=one('#reset-pose').hidden=demo;
  one('#lab-time').hidden=one('#demo-control').hidden=!demo;
  all('.legend-atoms span').forEach(e=>{e.hidden=demo||!models[i].atoms.some(a=>a[3]===e.dataset.el)});
  pane.setAttribute('aria-label',(demo?copy[gas][1]+' approaching and leaving a fiber surface.':data[6])+(demo?' Use left and right keys to select a stage.':'. Rotate using the arrow keys or drag.'));
  pane.style.cursor=demo?'default':'grab';
 }
 function selectLab(i,manual=true){
  id=i;auto=true;localPlay=false;held=false;time=0;part=-1;mark(false);
  [ax,ay,az]=orgPose[i]||orgPose[1];modelCard(i);
  if(manual)reveal(one('.lab-text'));
  if(!motionOn&&i===3)time=1.6;
  resize();refresh();
 }
 const mult=(t)=>t*t*(3-2*t);
 const crop=t=>Math.max(0,Math.min(1,t));
 function mol(i,cx,cy,scale,rx,ry,rz){
  const {atoms,links}=models[i],S=Math.sin,C=Math.cos;
  const points=atoms.map(([ox,oy,oz,kind])=>{
    const dy=oy*C(rx)-oz*S(rx),dz=oy*S(rx)+oz*C(rx);
    const dx=ox*C(ry)+dz*S(ry),z=-ox*S(ry)+dz*C(ry);
    const x=dx*C(rz)-dy*S(rz),y=dx*S(rz)+dy*C(rz);
    const projection=scale*(1+z*[.023,.068,.033][i]);
    return {x:cx+x*projection,y:cy-y*projection,z,kind,r:spec[kind][4]*projection};
  });
  if(id!==3){
    const fit=Math.min(1,...points.map(p=>Math.min(w*.459/(Math.abs(p.x-cx)+p.r),h*.457/(Math.abs(p.y-cy)+p.r))));
    points.forEach(p=>{p.x=cx+(p.x-cx)*fit;p.y=cy+(p.y-cy)*fit;p.r*=fit});
    scale*=fit;
  }else{
    const bottom=Math.max(...points.map(p=>p.y+p.r)),top=Math.min(...points.map(p=>p.y-p.r));
    const pickup=mult(crop(time/3))*mult(crop((9-time)/3));
    const yShift=Math.max(h*.026-top,(h*.657-bottom)*pickup);
    points.forEach(p=>p.y+=yShift);
  }
  const draw=[];
  const core=new Set([0,1,2,5,6]);
  if(highlight&&id===0){
    ctx.save();ctx.strokeStyle='#ffcf08';ctx.lineWidth=2;ctx.fillStyle='#ffce0826';
    for(const j of core){
      const p=points[j];
      ctx.beginPath();ctx.arc(p.x,p.y,p.r+Math.max(3,scale*.085),0,tau);ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  for(const [a,b,order] of links){
    const A=points[a],B=points[b];
    const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy);
    if(len<.05)continue;
    const ux=-dy/len,uy=dx/len;
    const ww=scale*(order===2?.055:.085);
    for(const shift of order===2?[-.111*scale,.111*scale]:[0]){
      const x=A.x+shift*ux,y=A.y+shift*uy;
      const stroke=ctx.createLinearGradient(x-ux*ww,y-uy*ww,x+ux*ww,y+uy*ww);
      stroke.addColorStop(0,'#515e73');stroke.addColorStop(.29,'#dbe8f9');stroke.addColorStop(.45,'#e4ebf4');stroke.addColorStop(1,'#263043');
      draw.push({z:(A.z+B.z)*.5-.02,fn:()=>{
        ctx.strokeStyle=stroke;ctx.lineWidth=ww*2;ctx.lineCap='round';
        const sa=Math.sqrt(Math.max(0,A.r*A.r-shift*shift))*.92/len;
        const sb=Math.sqrt(Math.max(0,B.r*B.r-shift*shift))*.92/len;
        if(sa+sb>=1)return;
        if(highlight&&id===0&&core.has(a)&&core.has(b))ctx.strokeStyle='#ffcf08';
        ctx.beginPath();ctx.moveTo(x+dx*sa,y+dy*sa);ctx.lineTo(x+dx*(1-sb),y+dy*(1-sb));ctx.stroke();
      }});
    }
  }
  for(const [j,{x,y,z,kind,r}] of points.entries()){
    draw.push({z:z+.22,fn:()=>{ctx.globalAlpha=highlight&&id===0&&!core.has(j)?.34:1;ctx.drawImage(sprites[kind],x-r,y-r,r*2,r*2);ctx.globalAlpha=1}});
  }
  draw.sort((a,b)=>a.z-b.z);for(const a of draw)a.fn();
 }
 let background;
 function fiber(){
  background=document.createElement('canvas');background.width=pane.width;background.height=pane.height;
  const c=background.getContext('2d');c.scale(dpr,dpr);
  c.lineCap='round';
  const golden=['#63410b','#b37510','#f8bc24','#fbc638','#fff3ad','#ad731c','#ffcf59','#7a5613'];
  const thick=Math.max(1,h/320);
  for(let j=0;j<28;j++){
    const y=h*(.58+j*.022);
    let tint=.7+.27*Math.cos(j/2);
    for(let k=0;k<16;k++){
      let v=k*.55*thick;
      c.beginPath();c.moveTo(-w*.03,y+.13*h+v);
      c.bezierCurveTo(.23*w,y-.02*h+v,.65*w,y+.205*h+v,1.04*w,y-.108*h+v);
      c.strokeStyle=golden[(k*17+j*3)%8];c.globalAlpha=tint*(k===0?.97:.7);
      c.lineWidth=(k===0?3:.9)*thick;c.stroke();
    }
  }
  c.globalAlpha=1;
  const mask=c.createLinearGradient(0,h*.59,0,h);
  mask.addColorStop(0,'rgba(6,9,14,0)');mask.addColorStop(.35,'rgba(13,14,19,.27)');mask.addColorStop(1,'rgba(10,15,23,.84)');
  c.fillStyle=mask;c.fillRect(0,0,w,h);
 }
 function surface(){
  if(!background)fiber();ctx.drawImage(background,0,0,w,h);
  const stage=time<3?0:time<6?1:2;
  if(part!==stage){
   part=stage;
   one('#phase-note').textContent=help[part];
   select(all('[data-point]'),part);
   one('#lab-marker').textContent=copy[gas][2]+'  /  '+phases[part];
   range.setAttribute('aria-valuetext',phases[part]);
  }
  range.value=Math.round(time*1000/9);
  const approach=mult(crop(time/3)),release=mult(crop((time-6)/3));
  const x=w*(.224+.255*approach+.285*release)+Math.sin(time*3)*.006*w;
  const y=h*(.236+.28*approach-.32*release)+Math.sin(time*4)*.008*h;
  const path=(p,q)=>{
    ctx.beginPath();ctx.moveTo(p[0]*w,p[1]*h);ctx.lineTo(q[0]*w,q[1]*h);ctx.stroke();
  };
  ctx.save();ctx.lineWidth=1.5;ctx.setLineDash([4,7]);ctx.strokeStyle='#c0d5ff88';
  path([.224,.236],[.479,.516]);path([.479,.516],[.764,.196]);ctx.restore();
  const glow=crop(approach*1.85-.85)*crop(1-release*2);
  if(glow>0){
    const spot=ctx.createRadialGradient(x,.66*h,1,x,.66*h,h*.31);spot.addColorStop(0,'rgba(255,210,79,'+glow*.47+')');spot.addColorStop(1,'#fed34400');ctx.fillStyle=spot;ctx.fillRect(0,0,w,h);
  }
  const size=Math.min(w*.118,h*.113);
  if(gas===2)mol(2,x,y,Math.min(w*.056,h*.059),-.22+.12*Math.cos(time*1.3),.1+.38*approach+.17*release,1.52+.12*Math.sin(time*2));
  else mol(1,x,y,size,.4+.13*Math.cos(time*1.35),-.49+.7*approach+.69*release,-.3+.18*Math.sin(time*2));
  ctx.font='500 '+Math.min(16,Math.max(12,w/50))+'px "IBM Plex Mono",monospace';
  ctx.fillStyle='#fff';ctx.textBaseline='middle';
  ctx.fillText('AIR',.055*w,h*.1);ctx.fillText('FIBER',.055*w,h*.89);
 }
 function draw(){
   if(w<1||h<1)return;
   ctx.clearRect(0,0,w,h);
   if(id===3){surface();return}
   const ratio=[Math.min(w/12.7,h/6.68),Math.min(w/3.2,h/3.12),Math.min(w/7.4,h/6.6)][id];
   const shrink=id===0?1/(1+Math.min(1,Math.abs(Math.sin(az)))*.08):1;
   mol(id,w/2,h/2,ratio*shrink,ax,ay,az);
 }
 function resize(){
  w=pane.clientWidth;h=pane.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
  pane.width=Math.round(w*dpr);pane.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  background=null;draw();
 }
 function animate(ts){
  if(!last)last=ts;
  const dt=Math.min(.08,(ts-last)/1000);
  if(dt>=.026){
    time+=dt;last=ts;
    if(id===3){if(time>=9){time=9;auto=false;draw();refresh();return}}
    else{
     const phase=time*.73;
     ay=orgPose[id][1]+.53*Math.sin(phase);ax=orgPose[id][0]+.27*Math.sin(phase*.72);
    }
    draw();
  }
  loop=requestAnimationFrame(animate);
 }
 function refresh(){
   last=0;cancelAnimationFrame(loop);
   const running=(motionOn||localPlay)&&auto;
   setIcon(play,running,id===3?'surface demo':'model');
   if(!running || !inside || document.hidden || held || nav.classList.contains('visible') || one('dialog[open]'))return;
   loop=requestAnimationFrame(animate);
 }
 updateLabMotion=()=>{localPlay=false;refresh()};
 function mark(value){
   highlight=value;
   const b=one('#highlight');
   b.textContent=value?'Hide group':'Show group';b.setAttribute('aria-pressed',value);
 }
 one('#highlight').onclick=()=>{mark(!highlight);draw()};
 all('[data-gas]').forEach((b,i)=>b.onclick=()=>{gas=i+1;selectLab(3)});
 next.onclick=()=>{
   selectLab((id+1)%4);
   if(one('.switch-row').getBoundingClientRect().top < -30)one('.specimen').scrollIntoView({block:'start',behavior:motionOn?'smooth':'instant'});
 };
 choices.forEach((b,i)=>b.onclick=()=>selectLab(i));
 one('#reset-pose').onclick=()=>selectLab(id);
 play.onclick=()=>{
  if(!motionOn&&!localPlay){auto=true;localPlay=true}else auto=!auto;
  if(auto && id===3 && time>=8.98)time=0;
  refresh();
 };
 function seek(t){auto=false;time=Math.min(9,Math.max(0,t));draw();refresh()}
 all('[data-point]').forEach((b,i)=>b.onclick=()=>seek([1.35,4.5,8.25][i]));
 range.oninput=()=>seek(+range.value*.009);
 pane.onpointerdown=e=>{
   if(id===3 || !e.isPrimary)return;
   held=true;auto=false;refresh();px=e.clientX;py=e.clientY;
   pane.setPointerCapture(e.pointerId);
 };
 pane.onpointermove=e=>{
   if(!held||!e.isPrimary||id===3)return;
   ay+=(e.clientX-px)*.013;ax+=(e.clientY-py)*.013;px=e.clientX;py=e.clientY;draw();
 };
 pane.onlostpointercapture=pane.onpointercancel=pane.onpointerup=()=>{held=false};
 pane.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home',' '].includes(e.key))return;
  e.preventDefault();
  if(e.key===' '){play.click();return}
  if(e.key==='Home'){selectLab(id);return}
  const val=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;
  if(id===3){seek([1.35,4.5,8.25][Math.max(0,Math.min(2,part+val))]);return}
  auto=false;refresh();
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')ay+=val*.25;else ax+=val*.25;
  draw();
 };
 selectLab(0,false);
 new ResizeObserver(resize).observe(pane);
 new IntersectionObserver(list=>{inside=list[0].isIntersecting;refresh()},{threshold:.02}).observe(pane);
})();

/* Offer playback only on an explicit request. Native controls stay available without JavaScript. */
(()=>{
 const player=one('#film-player'),film=one('#inside-fresh'),launch=one('.watch-film');
 const ui=one('.film-controls'),cover=one('.film-overlay'),play=one('#film-toggle'),full=one('#film-full');
 const range=one('#film-range'),now=one('#film-now'),end=one('#film-end'),fallback=one('.film-fallback');
 let watch=0,pausedBySite=false,request=0,fullInProgress=false;
 const zero=n=>String(n).padStart(2,'0');
 const clock=sec=>zero(Math.floor(sec/60))+':'+zero(Math.floor(sec%60));
 const elapsed=()=>Number.isFinite(film.currentTime)?film.currentTime:0;
 function time(){
   if(!(film.duration>0 && Number.isFinite(film.duration)))return;
   const at=elapsed(),total=film.duration;
   range.max=String(total);range.disabled=false;
   range.value=String(at);
   range.style.setProperty('--elapsed',Math.min(100,100*at/total)+'%');
   const txt=clock(film.ended?Math.round(total):at);if(now.textContent!==txt)now.textContent=txt;
   const duration=clock(Math.round(total));if(end.textContent!==duration)end.textContent=duration;
   const t=txt+' of '+duration;
   if(range.getAttribute('aria-valuetext')!==t)range.setAttribute('aria-valuetext',t);
 }
 function poll(){
   time();
   if(!film.paused&&!film.ended&&!document.hidden)watch=requestAnimationFrame(poll);
 }
 function mode(){
   const name=film.ended?'ended':film.paused?'paused':'playing';
   player.dataset.mode=name;
   player.toggleAttribute("data-still",name==="paused"&&elapsed()>.03);
   const label=film.ended?'Replay film':film.paused?'Play film':'Pause film';
   play.setAttribute('aria-label',label);play.title=label;
   cancelAnimationFrame(watch);poll();
 }
 function visible(){
   if(document.fullscreenElement===player||film.webkitDisplayingFullscreen)return true;
   const rect=one('.film-screen').getBoundingClientRect();
   const h=one('#mast').getBoundingClientRect().bottom;
   return Math.min(rect.bottom,innerHeight)-Math.max(h,rect.top)>Math.min(rect.height,innerHeight-h)*.24;
 }
 function interrupt(){
   if(!film.paused){film.pause();request++}
   pausedBySite=false;
 }
 function check(){
   if(document.hidden || nav.classList.contains('visible') || document.querySelector('dialog[open]') || !visible())interrupt();
 }
 function broken(){
   if(!film.error && !fallback.hidden)return;
   interrupt();ui.hidden=cover.hidden=true;
   fallback.hidden=false;
   one('a',fallback).href=film.currentSrc||film.src;
   film.controls=true;
 }
 function startFilm(){
   if(film.error){broken();return}
   const pos=player.getBoundingClientRect();
   if(!player.classList.contains('is-full') && (pos.top<one('#mast').getBoundingClientRect().bottom-1 || pos.bottom>innerHeight+1)){
     player.scrollIntoView({behavior:'instant',block:'center'});
   }
   pausedBySite=false;
   if(film.ended)film.currentTime=0;
   const ticket=++request;
   film.muted=true;
   const result=film.play();
   if(result)result.catch(error=>{
     if(ticket!==request || error.name==='AbortError')return;
     if(film.error||error.name==='NotSupportedError'){broken();return}
     mode();
   });
 }
 function toggle(){if(film.paused||film.ended)startFilm();else interrupt()}
 function jump(){
   player.scrollIntoView({behavior:'instant',block:'center'});
   if(!ui.hidden)play.focus({preventScroll:true});
   if(film.paused||film.ended)startFilm();
 }
 launch.onclick=e=>{e.preventDefault();jump()};
 play.onclick=cover.onclick=toggle;
 cover.ondblclick=e=>{e.preventDefault();if(!full.hidden)full.click()};
 range.oninput=()=>{
   if(!Number.isFinite(film.duration))return;
   film.currentTime=Math.min(film.duration,Math.max(0,Number(range.value)));
   time();
 };
 range.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;
   e.preventDefault();
   if(e.key===' '){toggle();return}
   const sign=e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1;
   range.value=String(elapsed()+sign*(e.shiftKey?5:1));range.oninput();
 };
 function fullState(){
   const active=document.fullscreenElement===player||document.webkitFullscreenElement===player||!!film.webkitDisplayingFullscreen;
   player.classList.toggle('is-full',active);
   const label=active?'Exit full screen':'Enter full screen';
   full.setAttribute('aria-label',label);full.title=label;
 }
 full.onclick=async()=>{
   if(fullInProgress)return;fullInProgress=true;
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.webkitFullscreenElement)await document.webkitExitFullscreen();
    else if(player.requestFullscreen && document.fullscreenEnabled!==false)await player.requestFullscreen();
    else if(player.webkitRequestFullscreen && document.webkitFullscreenEnabled!==false)await player.webkitRequestFullscreen();
    else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
    else full.hidden=true;
   }catch(_){
    if(film.webkitEnterFullscreen){try{film.webkitEnterFullscreen()}catch(e){full.hidden=true}}
   }finally{fullInProgress=false;fullState()}
 };
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,fullState);
 for(const type of ['webkitbeginfullscreen','webkitendfullscreen'])film.addEventListener(type,fullState);
 full.hidden=!(player.requestFullscreen&&document.fullscreenEnabled!==false || player.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false || film.webkitEnterFullscreen);
 for(const type of ['play','pause','ended','playing','seeked'])film.addEventListener(type,mode);
 for(const type of ['timeupdate','loadedmetadata','durationchange'])film.addEventListener(type,time);
 film.addEventListener('error',broken);
 let scheduled=false;
 function queueCheck(){
   if(film.paused||scheduled)return;
   scheduled=true;requestAnimationFrame(()=>{scheduled=false;check()});
 }
 window.addEventListener('scroll',queueCheck,{passive:true});
 window.addEventListener('resize',queueCheck,{passive:true});
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('visibilitychange',check);
 const observe=new MutationObserver(check);
 observe.observe(nav,{attributes:true,attributeFilter:['class']});
 all('dialog').forEach(el=>observe.observe(el,{attributes:true,attributeFilter:['open']}));
 document.addEventListener('aeriva-motion',e=>{
   if(!e.detail&&!film.paused){film.pause();request++;pausedBySite=true}
   else if(e.detail&&pausedBySite){
     pausedBySite=false;
     if(visible()&&!document.hidden&&!minimal.matches)startFilm();
   }
 });
 film.controls=false;
 ui.hidden=cover.hidden=false;
 mode();
 if(film.error)broken();
})();
