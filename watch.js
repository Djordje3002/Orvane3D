/* ORVANE / Meridian 39. One scene unit is the case radius.
 * The dial occupies XY. Positive Z points toward the crystal. */
function makeWatch(canvas) {
  const T=THREE, PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-2,2,2,-2,.1,60);
  camera.position.z=15;
  function tex(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t;
  }
  // A cylindrical studio of reflected diffusion panels and black flags.
  const studio=tex(2048,1024,(g,w,h)=>{
    g.fillStyle='#101217';g.fillRect(0,0,w,h);
    function softbox(x,y,a,b,stops){
      let f=g.createLinearGradient(x*w,0,(x+a)*w,0);
      stops.forEach((v,i)=>f.addColorStop(i/(stops.length-1),v));
      g.fillStyle=f;g.fillRect(x*w,y*h,a*w,b*h);
    }
    softbox(0,.15,.136,.66,['#808589','#eee','#fbfbff','#33353d']);
    softbox(.16,.12,.058,.77,['#fff','#9eaabb','#45474d']);
    softbox(.27,.25,.17,.45,['#151619','#4f5559','#f6f8ff','#fff']);
    softbox(.465,.04,.1,.82,['#c1b4a8','#fff','#8d939a','#393d41']);
    softbox(.607,.09,.096,.7,['#222326','#868994','#fff','#fff']);
    softbox(.714,.33,.092,.42,['#242528','#616a72','#c2c9d2']);
    softbox(.829,.15,.11,.68,['#303336','#eeeae5','#fff','#a7abb2']);
    softbox(.975,.24,.025,.48,['#242932','#96999e']);
    g.fillStyle='#e4e8eb';g.fillRect(0,0,w,h*.116);
    g.fillStyle='#252831';g.fillRect(0,h*.88,w,h*.12);
    g.fillStyle='#090a0c';g.fillRect(0,h*.584,w,h*.03);
    g.fillStyle='#ffffff';g.fillRect(0,h*.257,w,h*.025);
  });
  studio.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(studio).texture;
  scene.environmentIntensity=1.15;pmrem.dispose();studio.dispose();
  function light(x,y,z,power,color){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
  light(-4,6,4,2.3,0xfff5e7);light(5,2,-4,3.2,0xe1efff);light(2,-4,1,.58,0xffeedc);
  let seed=431;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const brush=tex(512,512,(g,w,h)=>{
    g.fillStyle='#ececec';g.fillRect(0,0,w,h);
    for(let i=0;i<5800;i++){g.strokeStyle='rgba(20,25,30,'+rand()*.115+')';g.beginPath();let x=rand()*w,y=rand()*h;g.moveTo(x,y);g.lineTo(x,y+rand()*140);g.stroke()}
  });
  brush.wrapS=brush.wrapT=T.RepeatWrapping;
  const material=(color,metalness,roughness,opt)=>new T.MeshStandardMaterial({color,metalness,roughness,...opt});
  const steel=material(0xd8dfe8,.97,.205,{map:brush}),polish=material(0xf1f3f6,1,.105),satin=material(0xafbac6,.93,.31,{map:brush});
  const charcoal=material(0x33363a,.95,.36),gasket=material(0x12151b,.4,.43),black=material(0x060709,.15,.6);
  const gold=material(0xe4ac6b,.87,.2),platinum=material(0xe6d9c9,.9,.25),lume=material(0xfff8e4,.18,.34,{emissive:0x888271,emissiveIntensity:.5});
  const red=material(0x8f1233,.4,.12),blue=material(0x123f71,.72,.19);
  const glass=new T.MeshPhysicalMaterial({color:0xeff8ff,metalness:.35,roughness:.12,transparent:true,opacity:.05,depthWrite:false,clearcoat:1});
  const node=(parent,x=0,y=0,z=0)=>{let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
  const mesh=(parent,geometry,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geometry,m);o.position.set(x,y,z);parent.add(o);return o};
  const boxes=new Map();
  function box(parent,m,w,h,d,x,y,z,r=0){
    const key=[w,h,d,r].join('/');
    if(!boxes.has(key))boxes.set(key,r?new T.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));
    return mesh(parent,boxes.get(key),m,x,y,z);
  }
  function disk(parent,m,r,d,z,x=0,y=0,n=96){
    const o=mesh(parent,new T.CylinderGeometry(r,r,d,n).rotateX(PI/2),m,x,y,z);return o
  }
  function ring(parent,m,inner,outer,z,depth=.015,bevel=.004,n=144){
    const b=Math.min(bevel,(outer-inner)*.42,depth*.45),h=depth/2;
    const outline=[[inner,-h+b],[inner+b,-h],[outer-b,-h],[outer,-h+b],[outer,h-b],[outer-b,h],[inner+b,h],[inner,h-b],[inner,-h+b]];
    let geo=new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),n).rotateX(PI/2);
    return mesh(parent,geo,m,0,0,z)
  }
  function pipes(parent,m,r,b,z){return mesh(parent,new T.TorusGeometry(r,b,10,144),m,0,0,z)}
  function profile(parent,m,coords,z,d,bevel){
    let shape=new T.Shape(coords.map(p=>new T.Vector2(...p)));shape.closePath();
    return mesh(parent,new T.ExtrudeGeometry(shape,{depth:d,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3}),m,0,0,z)
  }
  // Bake static groups by material so grooves, applied markers and teeth stay inexpensive.
  function batch(group){
    const byMat=new Map();group.updateWorldMatrix(true,true);
    const inv=new T.Matrix4().copy(group.matrixWorld).invert();
    group.traverse(o=>{
      if(!o.isMesh)return;
      const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
      if(!byMat.has(o.material))byMat.set(o.material,[]);
      byMat.get(o.material).push(geo);
    });
    group.clear();
    byMat.forEach((list,m)=>{mesh(group,T.mergeGeometries(list),m);list.forEach(g=>g.dispose())});
  }
  const pivot=node(scene),watch=node(pivot),body=node(watch),bezel=node(watch),crystal=node(watch),face=node(watch),dialParts=node(face),hands=node(watch),works=node(watch),rear=node(watch);
  // Milled middle case, lug shoulders, case bands and knurled crown.
  ring(body,steel,.835,.998,0,.335,.043);
  ring(body,polish,.872,1,.112,.053,.014);
  ring(body,charcoal,.835,.978,-.142,.035,.012);
  ring(body,polish,.81,.97,-.171,.037,.012);
  for(const dir of [1,-1]){
    const lug=node(body);if(dir<0)lug.rotation.z=PI;
    profile(lug,steel,[[-.776,.561],[-.606,1.07],[-.548,1.11],[-.532,1.11],[-.532,.974],[.532,.974],[.532,1.11],[.548,1.11],[.606,1.07],[.776,.561]],-.14,.232,.026);
    for(const side of [-1,1]){
      const wing=node(lug);if(side<0){wing.rotation.y=PI;wing.position.z=.185}
      profile(wing,polish,[[.76,.601],[.598,1.08],[.569,1.081],[.697,.601]],.09,.005,.005)
    }
  }
  const crown=node(body,.999,0,0);crown.rotation.y=PI/2;
  disk(crown,charcoal,.114,.086,.002);
  disk(crown,polish,.148,.125,.09);
  ring(crown,steel,.09,.139,.151,.027,.008);
  disk(crown,charcoal,.093,.009,.165);
  for(let i=0;i<40;i++){
    const a=i*TAU/40;
    box(crown,steel,.011,.016,.104,.147*sin(a),.147*cos(a),.09,.003).rotation.z=-a
  }
  for(let d of [-1,1])box(crown,gold,.018,.102,.008,d*.021,0,.173,.002).rotation.z=-d*.43;
  batch(body);
  ring(bezel,gasket,.81,.958,.176,.044,.009);
  ring(bezel,polish,.812,.975,.207,.066,.021);
  ring(bezel,satin,.807,.951,.242,.03,.011);
  ring(bezel,polish,.795,.83,.252,.031,.01);
  ring(bezel,charcoal,.782,.81,.198,.115,.01);
  pipes(bezel,polish,.945,.006,.256);
  batch(bezel);
  disk(crystal,glass,.808,.031,.272);
  pipes(crystal,polish,.808,.005,.285);
  // The dial is a custom drawn lacquer and guilloché texture, with solid metal furniture.
  const finishes=[
    ['Atlantic','#4e96b9','#134467','#031227'],
    ['Graphite','#787a7b','#2f3033','#101113'],
    ['Juniper','#519288','#165148','#041f1b'],
    ['Bordeaux','#a04d53','#632532','#250819']
  ];
  function enamel([_,high,mid,low]){
    return tex(1536,1536,(g,w,h)=>{
      g.translate(w/2,h/2);
      let grad=g.createRadialGradient(-140,-360,20,0,0,795);
      grad.addColorStop(0,high);grad.addColorStop(.52,mid);grad.addColorStop(1,low);
      g.fillStyle=grad;g.fillRect(-768,-768,1536,1536);
      for(let i=0;i<9000;i++){
        let a=TAU*i/9000;
        g.strokeStyle=i%2?'rgba(255,255,255,'+rand()*.12+')':'rgba(0,0,0,'+rand()*.23+')';
        g.beginPath();g.moveTo(0,0);g.lineTo(1000*sin(a),1000*cos(a));g.stroke()
      }
      g.save();g.beginPath();g.arc(0,0,681,0,TAU);g.clip();
      for(let y=-706;y<720;y+=18){
        g.fillStyle='#0000004d';g.fillRect(-768,y,w,3);g.fillStyle='#ffffff1c';g.fillRect(-768,y+3,w,2)
      }g.restore();
      function arc(r,col,l){g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}
      arc(718,'#0000007d',66);arc(684,'#efe5c799',1.6);
      for(let i=0;i<300;i++){
        g.save();g.rotate(TAU*i/300);const big=i%25===0,med=i%5===0;
        g.fillStyle=med?'#f4eddf':'#b9cccf98';g.fillRect(big?-4:med?-2:-1,-735,big?8:med?4:2,big?37:med?24:10);g.restore()
      }
      g.textAlign='center';g.fillStyle='#fff5dd';g.font='600 58px Arial';g.letterSpacing='13px';g.fillText('ORVANE',6,-313);
      g.font='27px Arial';g.letterSpacing='7px';g.fillText('A U T O M A T I C',3,-251);
      g.strokeStyle='#f6e6c9';g.lineWidth=10;g.beginPath();g.moveTo(-54,-464);g.lineTo(0,-389);g.lineTo(54,-464);g.moveTo(-24,-464);g.lineTo(0,-432);g.lineTo(24,-464);g.stroke();
      g.font='25px Arial';g.letterSpacing='4px';g.fillText('M E R I D I A N',3,208);
      g.save();g.translate(0,424);g.fillStyle=low;g.beginPath();g.arc(0,0,164,0,TAU);g.fill();
      for(let i=0;i<40;i++)arc(1+i*4,'#ffffff1f',1.4);
      for(let i=0;i<60;i++){g.fillStyle='#eae7da';g.fillRect(-1,-158,2,i%5?8:18);g.rotate(TAU/60)}
      g.font='28px Arial';g.letterSpacing='1px';g.fillText('60',0,-99);g.fillText('30',0,119);g.restore();
      g.fillStyle='#101419';g.fillRect(460,-47,131,94);g.fillStyle='#fffbef';g.font='bold 67px Arial';g.letterSpacing='1px';g.fillText('24',524,24)
    })
  }
  const maps=[],dialMat=material(0xffffff,.18,.36,{map:maps[0]=enamel(finishes[0]),envMapIntensity:.3});
  disk(dialParts,gasket,.797,.036,.117);
  mesh(dialParts,new T.CircleGeometry(.797,180),dialMat,0,0,.137);
  ring(dialParts,platinum,.169,.177,.143,.009,.002).position.y=-.44;
  for(let i=0;i<12;i++){
    let tick=node(dialParts);tick.rotation.z=-TAU*i/12;
    const length=i===6||i===3?.065:.142;
    for(let x of i===0?[-.032,.032]:[0]){
      box(tick,polish,.05,length,.032,x,.702-length/2,.157,.006);
      box(tick,lume,.024,length-.025,.006,x,.702-length/2,.175,.002);
    }
  }
  for(const d of [1,-1]){
    box(dialParts,polish,.143,.008,.01,.546,.05*d,.143);
    box(dialParts,polish,.008,.107,.01,.546+.07*d,0,.143)
  }
  batch(dialParts);
  function hand(length,width,z,angle){
    const h=node(hands,0,0,z);h.rotation.z=angle;
    profile(h,polish,[[-width*.62,-.083],[-width,.085],[-width*.54,length-.048],[0,length],[width*.54,length-.048],[width,.085],[width*.62,-.083]],0,.012,.005);
    box(h,lume,width*.83,length-.161,.005,0,(length+.046)/2,.02,.002);
    batch(h); return h;
  }
  const hour=hand(.46,.037,.184,.956),minute=hand(.662,.029,.211,-1.047);
  disk(hands,polish,.057,.04,.231);disk(hands,gold,.036,.015,.252);disk(hands,charcoal,.013,.005,.261);
  const seconds=node(hands,0,-.44,.164);box(seconds,gold,.009,.194,.008,0,.052,0);disk(seconds,gold,.021,.013,.009);
  // Repeating links pivot around the adjoining pin, including when the bracelet opens.
  const bracelet=node(watch),links=[];
  const pattern=[.10,.34,.67,1,1.28,1.48,1.55,1.58,1.62,1.77,1.98,2.23,2.48,2.74,2.95,3.09,PI,PI];
  const pitch=1.006/-pattern.reduce((sum,a)=>sum+cos(a),0);
  const innerSteel=material(0x68727f,.94,.39,{map:brush});
  const variants=[];
  for(let k=0;k<4;k++){
    const base=new T.Group(),width=1.034-k*.057;
    box(base,innerSteel,width,pitch*.943,.116,0,0,0,.021);
    for(let d of [-1,1]){
      box(base,polish,.048,pitch*.914,.09,d*(width/2-.016),0,.004,.015);
      box(base,polish,.055,pitch*.95,.028,d*.198,0,.058,.009);
      box(base,satin,(width-.48)/2,pitch*.915,.034,d*(width+.44)/4,0,.052,.014)
    }
    box(base,polish,.359,pitch*.965,.063,0,pitch*.225,.068,.015);
    box(base,steel,.326,pitch*.93,.036,0,pitch*.225,.086,.008);
    box(base,satin,.339,pitch*.89,.023,0,0,-.059,.009);
    disk(base,charcoal,.027,width+.018,0,0,-pitch*.26,16).rotation.y=PI/2;
    batch(base);variants.push(base);
  }
  for(let dir of [-1,1]){
    const strap=node(bracelet);if(dir<0)strap.rotation.z=PI;
    for(let i=0;i<pattern.length;i++){
      const link=variants[Math.min(i,3)].clone();strap.add(link);links.push(link)
    }
  }
  let previousOpening=-1;
  function openBracelet(amount){
    if(previousOpening===amount)return;previousOpening=amount;
    let y=1.006,z=-.014;
    for(let i=0;i<pattern.length;i++){
      const a=pattern[i]*(1-amount),dy=cos(a)*pitch,dz=-sin(a)*pitch;
      for(const k of [i,i+pattern.length]){
        links[k].position.set(0,y+dy/2,z+dz/2);links[k].rotation.x=-a
      }
      y+=dy;z+=dz
    }
  }
  const mechanism=node(works),cogs=[];
  ring(mechanism,satin,.676,.842,-.061,.20,.024);
  // Open the front of the movement so the gear train reads from either side.
  ring(mechanism,charcoal,.577,.712,.052,.063);
  ring(mechanism,gold,.577,.59,.088,.011);
  for(const angle of [.37,2.58,4.61]){
    const arm=node(mechanism);
    arm.rotation.z=angle;
    box(arm,satin,.086,.54,.022,0,.34,.032,.01)
  }
  disk(mechanism,steel,.116,.04,.037);
  disk(mechanism,gold,.078,.021,.062);
  disk(mechanism,red,.034,.012,.076);
  ring(mechanism,polish,.61,.697,-.141,.019);
  ring(mechanism,gold,.705,.72,-.143,.016);
  function gear(x,y,z,r,teeth,metal,rate){
    let p=node(works,x,y,z);
    ring(p,metal,r*.78,r,0,.036,.004,64);
    for(let i=0;i<teeth;i++){
      const a=i*TAU/teeth;
      box(p,metal,r*2.95/teeth,.036,.028,r*sin(a),r*cos(a),0).rotation.z=-a
    }
    for(let i=0;i<3;i++)box(p,metal,r*.126,r*1.61,.025,0,0,0).rotation.z=i*PI/3;
    disk(p,steel,r*.265,.05,0,0,0,36);disk(p,red,r*.135,.056,0,0,0,20);
    batch(p);cogs.push({p,rate});
  }
  gear(-.32,.21,-.067,.267,42,gold,.16);
  gear(.108,.192,-.068,.15,25,platinum,-.267);
  gear(.384,-.002,-.069,.173,28,gold,.238);
  gear(.102,-.321,-.069,.235,36,gold,-.18);
  gear(-.32,-.235,-.072,.164,26,platinum,.266);
  for(let i=0;i<12;i++){
    const a=TAU*i/12,x=.752*sin(a),y=.752*cos(a);
    disk(mechanism,blue,.034,.018,-.163,x,y,24);
    box(mechanism,polish,.058,.006,.004,x,y,-.174).rotation.z=a*.7;
  }
  for(let a of [-.6,.64,2.31]){
    const bridge=node(mechanism);bridge.rotation.z=a;
    box(bridge,satin,.123,.38,.032,0,.472,-.124,.015);
    disk(bridge,polish,.063,.035,-.126,0,.289,36);
    disk(bridge,red,.028,.046,-.13,0,.289,28)
  }
  batch(mechanism);
  const rotor=node(works,0,0,-.188);
  function segment(m,r1,r2,from,to,z,h){
    let sh=new T.Shape();
    sh.absarc(0,0,r2,from,to,false);sh.absarc(0,0,r1,to,from,true);sh.closePath();
    mesh(rotor,new T.ExtrudeGeometry(sh,{depth:h,curveSegments:50,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),m,0,0,z)
  }
  segment(steel,.45,.65,PI+.07,TAU-.07,0,.03);
  segment(gold,.609,.644,PI+.105,TAU-.105,-.007,.01);
  segment(gold,.451,.466,PI+.105,TAU-.105,-.007,.01);
  for(let d of [-1,1])box(rotor,steel,.12,.575,.026,d*.186,-.184,.014,.012).rotation.z=d*PI/4;
  disk(rotor,polish,.128,.048,.007);
  ring(rotor,gold,.061,.104,-.021,.022);
  disk(rotor,blue,.047,.024,-.025);
  box(rotor,satin,.067,.009,.004,0,0,-.038);
  batch(rotor);
  ring(rear,steel,.641,.936,-.225,.081,.022);
  ring(rear,polish,.658,.681,-.262,.018,.006);
  ring(rear,charcoal,.688,.861,-.264,.01,.004);
  disk(rear,glass,.654,.025,-.248);
  const lettering=tex(1024,1024,(g,w,h)=>{
    g.translate(512,512);g.textAlign='center';g.fillStyle='#eee9d9';g.font='500 25px Arial';
    for(let j=0;j<4;j++){
      const str=['ORVANE','CAL.  O–39','MERIDIAN','Nº  0001'][j];
      for(let i=0;i<str.length;i++){
        g.save();g.rotate(j*PI/2+(i-(str.length-1)/2)*.075);g.fillText(str[i],0,-454);g.restore()
      }
    }
  });
  const engraving=new T.MeshBasicMaterial({map:lettering,transparent:true,depthWrite:false});
  mesh(rear,new T.RingGeometry(.69,.855,144),engraving,0,0,-.272).rotation.y=PI;
  for(let i=0;i<4;i++){
    let a=TAU*(i+.5)/4;
    disk(rear,steel,.04,.013,-.27,.781*sin(a),.781*cos(a),32);
    box(rear,black,.064,.009,.006,.781*sin(a),.781*cos(a),-.278).rotation.z=a;
  }
  batch(rear);
  // Cache static links in instances. Their transforms change together during the unfolding.
  const draws=[];
  variants.forEach((base,k)=>{
    const members=links.filter((_,i)=>Math.min(i%pattern.length,3)===k);
    base.children.forEach(part=>{
      const draw=new T.InstancedMesh(part.geometry,part.material,members.length);
      draw.frustumCulled=false;bracelet.add(draw);draws.push({draw,members});
    });
  });
  links.forEach(link=>link.visible=false);
  function setLinks(value){
    if(value===previousOpening)return;
    openBracelet(value);
    for(const {draw,members} of draws){
      members.forEach((link,i)=>{
        link.updateMatrix();link.parent.updateMatrix();
        draw.setMatrixAt(i,new T.Matrix4().multiplyMatrices(link.parent.matrix,link.matrix))
      });draw.instanceMatrix.needsUpdate=true
    }
  }
  function finish(i){
    if(!maps[i])maps[i]=enamel(finishes[i]);
    dialMat.map=maps[i]
  }
  let aspect;
  function resize(){
    aspect=innerWidth/innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,2400/innerWidth));
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize();
  function render(p,t){
    const size=p.size;
    camera.left=-size*aspect/2;camera.right=size*aspect/2;camera.top=size/2;camera.bottom=-size/2;
    camera.updateProjectionMatrix();
    pivot.position.set((p.x-.5)*size*aspect,(.5-p.y)*size,0);
    pivot.rotation.set(p.rx,p.ry,p.rz,'ZXY');
    watch.position.z=p.pivot;
    setLinks(p.open);
    const a=p.parts;
    crystal.position.z=a*1.86;bezel.position.z=a*1.19;
    hands.position.z=a*.82;face.position.z=a*.48;
    works.position.z=-a*.71;rear.position.z=-a*1.54;
    rotor.rotation.z=.33+.68*sin(t*.72)+p.ry*.72;
    cogs.forEach(({p,rate})=>p.rotation.z=rate*t);
    seconds.rotation.z=-TAU*(t/60+.115);
    minute.rotation.z=-TAU*(t/3600+10/60);
    hour.rotation.z=TAU*(1.834/12-t/43200);
    scene.environmentRotation.y=.45+.095*sin(t*.43);
    renderer.render(scene,camera)
  }
  return {render,resize,finish,finishes}
}
