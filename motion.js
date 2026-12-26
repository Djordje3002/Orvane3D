'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const media=matchMedia('(prefers-reduced-motion:reduce)');
const chapters=all('.chapter'),links=all('nav a'),stage=$('#stage'),turn=$('#turn'),details=$('dialog');
const names=['Atlantic Blue','Graphite Black','Juniper Green','Bordeaux Red'];
const accents=['102,144,180','156,149,138','79,156,129','174,97,112'];
let watch;
try{watch=makeWatch($('#watch'))}catch(e){
 console.warn('WebGL unavailable. Using the illustrated dial.',e);
 $('#poster').hidden=false;$('#watch').hidden=true;$('#inspect').hidden=true;
}
let position=0,target=0,index=-1,finishIndex=0,view=false,mode='front',viewMix=0;
let orbitX=0,orbitY=0,dragX=0,dragY=0,hoverX=0,hoverY=0,spin=0;
let zoom=1,separate=1,opening=0,spread=0,tilt=0,faceAngle=0,mag=1;
let macroMix=0;
let time=0,last=0,intro=media.matches?1:0,flourish=1,dirty=true,portrait;
const announce=t=>$('#announcement').textContent=t;
const chapterOffset=i=>(document.documentElement.scrollHeight-innerHeight)*i/4;
function hideMenu(){ $('nav').classList.remove('visible');$('#menu').setAttribute('aria-expanded','false') }
function resetRotation(){dragX=dragY=hoverX=hoverY=spin=0}
function go(i){
 hideMenu();resetRotation();i=clamp(i,0,4);
 if(i===3){separate=1;$('.slider input').value=100}
 window.scrollTo({top:chapterOffset(i),behavior:media.matches?'instant':'smooth'})
}
function selection(i){
 if(index===i)return;
 index=i;
 chapters.forEach((s,n)=>{
  s.classList.toggle('current',n===i);s.inert=n!==i;
  if(i===n)links[n].setAttribute('aria-current','page');else links[n].removeAttribute('aria-current')
 });
 $('.page b').textContent='0'+(i+1);
 $('#next span').textContent=i===4?'Back to top':'Scroll to explore';
 $('#next').setAttribute('aria-label',i===4?'Back to top':'Next chapter');
 if(!view){$('.vertical').hidden=i!==0}
 announce(links[i].textContent);
}
function choose(i,animate=true){
 finishIndex=i;
 if(watch)watch.finish(i);
 stage.style.setProperty('--light',accents[i]);
 const [name,color]=names[i].split(' ');
 $('#edition').innerHTML=name+'<br><em>'+color+'</em>';
 $('#dialLabel').textContent=names[i];
 all('.choices button').forEach((el,j)=>el.setAttribute('aria-pressed',j%4===i));
 if(animate&&!media.matches){
  flourish=0;
  $('#edition').animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:550,easing:'cubic-bezier(.17,.9,.26,1)'})
 }
 $('#poster').style.filter=['none','grayscale(1)','hue-rotate(-46deg)','hue-rotate(143deg)'][i];
 announce(names[i]);dirty=true
}
all('.choices').forEach(group=>{
 names.forEach((name,i)=>{
  const b=document.createElement('button');
  const [,hi,,lo]=watch?.finishes[i]||['',['#639ebe','#a7a7a7','#42a481','#ca6a79'][i],0,'#111'];
  b.setAttribute('aria-label',name);b.title=name;b.style.cssText='--hi:'+hi+';--lo:'+lo;
  b.innerHTML='<span>'+name+'</span>';b.onclick=()=>choose(i);
  group.append(b)
 })
});
// Let an unfinished scroll settle on a readable chapter without moving the scrollbar.
let settle;
function track(){
 if(view)return;
 target=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*4,0,4);
 clearTimeout(settle);
 if(!media.matches)settle=setTimeout(()=>{target=Math.round(target);dirty=true},360);
 if(Math.abs(target-position)>.07)resetRotation();
 dirty=true
}
function resize(){portrait=innerWidth<=innerHeight;watch?.resize();track();dirty=true}
window.addEventListener('resize',resize);
window.addEventListener('scroll',track,{passive:true});
links.forEach((l,i)=>l.onclick=e=>{e.preventDefault();go(i)});
$('#logo').onclick=e=>{e.preventDefault();go(0)};
$('#next').onclick=()=>go(index===4?0:index+1);
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('visible'));
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))hideMenu()});
all('.specs').forEach(b=>b.onclick=()=>details.showModal());
$('#details .close').onclick=()=>details.close();
$('#custom').onclick=()=>{details.close();go(4)};
details.addEventListener('click',e=>{if(e.target===details&&e.clientX<details.getBoundingClientRect().left)details.close()});
$('.slider input').oninput=e=>{separate=+e.target.value/100;dirty=true};
$('#save').onclick=()=>{
 const a=document.createElement('a');
 const data=['ORVANE    /    MERIDIAN 39','','Dial finish     '+names[finishIndex],'Case            39 mm, brushed steel','Movement        O–39 automatic','Bracelet        Integrated steel','Display         Date and small seconds','','View your configuration','https://djordje3002.github.io/Orvane3D/?finish='+finishIndex,'','A watch design concept.'].join('\n');
 a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download='Orvane-Meridian-39-'+names[finishIndex].split(' ')[0]+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 $('#save').textContent='Configuration saved';setTimeout(()=>$('#save').textContent='Save configuration',2000)
};
function preset(name){
 mode=name;resetRotation();zoom=1;dirty=true;
 all('.tools button').slice(0,4).forEach(b=>b.setAttribute('aria-pressed',b.id===name))
}
function inspect(on){
 if(!watch)return;
 view=on;dirty=true;hideMenu();
 document.body.classList.toggle('viewing',on);
 $('#viewer').hidden=!on;
 for(const s of ['header','footer','#copy'])$(s).inert=on;
 $('.vertical').hidden=!on&&index!==0;
 if(on){preset(index===3?'split':index===2?'back':index===1?'macro':'front');$('#exit').focus({preventScroll:true})}
 else{resetRotation();$('#inspect').focus({preventScroll:true});track()}
}
$('#inspect').onclick=()=>inspect(true);$('#exit').onclick=()=>inspect(false);
$('#macro').onclick=()=>preset('macro');
$('#export').onclick=async()=>{
 const b=$('#export');b.disabled=true;
 try{
  const png=await watch.snapshot();
  if(!png)throw new Error('Image encoding failed');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(png);
  a.download='Orvane-Meridian-39-'+names[finishIndex].split(' ')[0]+'-'+mode+'.png';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  announce('PNG saved')
 }catch(error){
  announce('Image unavailable');b.title='Try saving again';console.warn(error)
 }finally{b.disabled=false;dirty=true}
};
$('#front').onclick=()=>preset('front');$('#back').onclick=()=>preset('back');
$('#split').onclick=()=>preset(mode==='split'?'front':'split');$('#reset').onclick=()=>preset('front');
function scaleBy(factor){zoom=clamp(zoom*factor,.62,2.75);dirty=true}
$('#zoomOut').onclick=()=>scaleBy(.82);$('#zoomIn').onclick=()=>scaleBy(1.22);
$('#rotate').onclick=()=>{dragY+=Math.PI*2;dirty=true};
window.addEventListener('wheel',e=>{if(view&&!e.ctrlKey){e.preventDefault();scaleBy(Math.exp(-e.deltaY*.0014))}},{passive:false});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){hideMenu();if(view)inspect(false);return}
 if(details.open||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(view){
  if(e.key==='ArrowLeft')dragY-=.45;if(e.key==='ArrowRight')dragY+=.45;
  if(e.key==='ArrowUp')dragX-=.3;if(e.key==='ArrowDown')dragX+=.3;dirty=true;return
 }
 if(['ArrowDown','PageDown','ArrowRight','ArrowUp','PageUp','ArrowLeft','Home','End'].includes(e.key)){
  e.preventDefault();go(e.key==='Home'?0:e.key==='End'?4:index+(['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:-1))
 }
});
let pointer=null,px=0,py=0;
turn.addEventListener('pointerdown',e=>{
 if(pointer!==null||e.button!==0)return;
 pointer=e.pointerId;turn.setPointerCapture(pointer);px=e.clientX;py=e.clientY;spin=0
});
turn.addEventListener('pointermove',e=>{
 if(pointer===e.pointerId){
  const factor=5/Math.min(innerWidth,innerHeight);
  const dx=(e.clientX-px)*factor;dragY+=dx;spin=clamp(dx*23,-2,2);
  dragX=clamp(dragX+(e.clientY-py)*factor,-1.35,1.35);px=e.clientX;py=e.clientY;dirty=true;
 }else if(e.pointerType==='mouse'&&!media.matches){
  hoverX=(e.clientY/innerHeight-.5)*.17;hoverY=(e.clientX/innerWidth-.5)*.24
 }
});
turn.onpointerleave=()=>{hoverX=hoverY=0};
turn.onlostpointercapture=()=>{pointer=null};
const keys=['x','y','size','rx','ry','rz','pivot','open','parts'];
function pose(...values){return Object.fromEntries(keys.map((key,i)=>[key,values[i]]))}
function mix(a,b,t){const result={};for(const key of keys)result[key]=lerp(a[key],b[key],t);return result}
function poses(){
 const ratio=innerWidth/innerHeight;
 // Zoom is limited by both display height and available space beside the text.
 const p=portrait;
 const fit=(height,width)=>Math.max(height,width/ratio);
 return [
  pose(p?.475:.671,p?.346:.492,p?fit(8.9,4.16):fit(5.37,6.83),.175,-.40,-.36,1.11,0,0),
  pose(p?.5:.281,p?.345:.51,p?fit(4.92,2.51):fit(2.03,3.73),-.115,.17,.27,0,.27,0),
  pose(p?.50:.683,p?.34:.5,p?fit(5.22,2.62):fit(2.88,4.7),.15,Math.PI+.30,-.37,0,1,0),
  pose(p?.5:.318,p?.35:.495,p?fit(7.1,5.16):fit(4.68,7.38),-.22,Math.PI*2-1.06,p?-.25:-.42,0,.98,separate),
  pose(p?.5:.666,p?.34:.49,p?fit(9.1,4.25):fit(5.7,6.9),-.17,Math.PI*2+.35,.255,1.18,0,0)
 ]
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=last?Math.min(.065,(now-last)/1000):0;last=now;
 if(document.hidden)return;
 const still=media.matches;
 if(still&&!dirty)return;
 dirty=false;
 const follow=(a,b,k=8)=>still||Math.abs(a-b)<.00001?b:damp(a,b,k,dt);
 if(!still){time+=dt;intro=clamp(intro+dt*.66);flourish=clamp(flourish+dt*1.28)}
 position=follow(position,target,10);
 if(Math.abs(position-target)<.001)position=target;
 const section=Math.round(position);
 selection(section);
 const gap=Math.abs(position-index),rise=1-Math.pow(1-intro,4);
 const fade=still?1:1-smooth((gap-.13)/.35);
 const active=chapters[index];
 active.style.opacity=String(fade*rise);
 active.style.transform='translateY(calc(-50% + '+((index-position)*(still?0:80)+28*(1-rise))+'px))';
 $('.rail i').style.width=(position+1)*20+'%';
 const list=poses(),n=Math.floor(position),f=position-n;
 let p=mix(list[n],list[Math.min(4,n+1)],smooth(f));
 const transition=sinus(f);
 p.size+=transition*.42;p.rz-=transition*.21;
 viewMix=follow(viewMix,view?1:0,7);
 mag=follow(mag,zoom);opening=follow(opening,mode==='front'||mode==='macro'?0:1,6);
 macroMix=follow(macroMix,mode==='macro'?1:0,6);
 spread=follow(spread,mode==='split'?1:0,6);faceAngle=follow(faceAngle,mode==='back'?(index>=3?-Math.PI:Math.PI):mode==='split'?-1.08:0,5);
 const focusSize=lerp(Math.max(5.68,lerp(3.4,5.25,spread)*innerHeight/innerWidth),
    Math.max(2.19,2.49*innerHeight/innerWidth),macroMix);
 const focus=pose(.5-(portrait?.022:0)*macroMix,portrait?.46:.488,focusSize/mag,-.18*spread+.115*macroMix,faceAngle+(index>=3?Math.PI*2:0)-.14*macroMix,-.2*spread-.19*macroMix,1.45*(1-opening)*(1-macroMix),opening,spread);
 p=mix(p,focus,viewMix);
 if(pointer===null){dragY+=spin*dt;spin=follow(spin,0,6)}
 orbitX=follow(orbitX,dragX+hoverX);orbitY=follow(orbitY,dragY+hoverY,10);
 p.rx+=orbitX+(still?0:Math.sin(time*.56)*.021);
 p.ry+=orbitY+(still?0:Math.sin(time*.46)*.053)+Math.sin(flourish*Math.PI)*.21+(1-rise)*1.09;
 p.rz+=(1-rise)*.52;p.y+=(1-rise)*.12+(still?0:Math.sin(time*.92)*.004);
 p.size+=.62*(1-rise);
 stage.style.setProperty('--at',p.x*100+'%');
 $('.shadow').style.opacity=String((1-p.open)*.92);
 if(watch)watch.render(p,time);
 else{
   $('#poster').style.backgroundPosition=(portrait?'50% 20%':p.x<.5?'7% 50%':'88% 50%');
   $('#poster').style.transform='rotate('+p.rz+'rad) scale('+(1+.1*Math.sin(p.ry))+')'
 }
}
function sinus(f){return Math.pow(Math.sin(Math.PI*f),2)}
const initial=Number(new URLSearchParams(location.search).get('finish'));
choose(Number.isInteger(initial)&&initial>=0&&initial<4?initial:0,false);
resize();position=target;requestAnimationFrame(frame);
media.addEventListener('change',()=>{intro=flourish=1;dirty=true});
