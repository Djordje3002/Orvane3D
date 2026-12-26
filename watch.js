/* ORVANE / Meridian 39. One scene unit is the case radius.
 * The dial occupies XY. Positive Z points toward the crystal. */
function makeWatch(canvas) {
  const T=THREE, PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(25,1,.1,60);
  // Shift the film gate for each composition, keeping the dial on the optical axis.
  camera.position.z=11.8;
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
    g.save();
    // Raked flags break up reflections across the wide flat faces of the links.
    g.transform(1,0,-.26,1,.12*w,0);
    for(const offset of [-1,0,1]){
      softbox(offset+.005,.12,.115,.8,['#191c25','#788899','#fafcff','#fff','#191c25']);
      softbox(offset+.15,.04,.062,.76,['#c6cede','#fff','#647085','#15191e']);
      softbox(offset+.24,.24,.163,.58,['#080b12','#393f4a','#909db0','#ffffff','#fff']);
      softbox(offset+.411,.11,.012,.78,['#fff','#878989']);
      softbox(offset+.47,.08,.113,.80,['#484540','#fff6e9','#fff','#aaa59f','#18191f']);
      softbox(offset+.603,.072,.074,.76,['#131823','#3b4454','#d6e6ff','#fff']);
      softbox(offset+.736,.24,.07,.5,['#191d23','#707c8e','#cfd2ce']);
      softbox(offset+.833,.13,.132,.7,['#161820','#fff','#f2f4ff','#61646a','#161d2a']);
    }
    g.restore();
    const ceiling=g.createLinearGradient(0,0,0,h);
    [[0,'#f9f9ff'],[.18,'#b5c9e744'],[.26,'#13203100'],[.65,'#181d2600'],[.8,'#05070aca'],[1,'#10131a']].forEach(([a,b])=>ceiling.addColorStop(a,b));
    g.fillStyle=ceiling;g.fillRect(0,0,w,h);
    g.fillStyle='#080a0f';g.fillRect(0,h*.596,w,h*.04);
    g.fillStyle='#fcfcff';g.fillRect(0,h*.277,w,h*.015);
  });
  studio.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(studio).texture;
  scene.environmentIntensity=1.42;pmrem.dispose();studio.dispose();
  function light(x,y,z,power,color){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
  light(-4,6,4,2.55,0xfff6e8);light(5,2,-4,4.2,0xd2e8ff);light(2,-4,1,.41,0xffeedc);
  let seed=431;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const brush=tex(1024,512,(g,w,h)=>{
    g.fillStyle='#efefef';g.fillRect(0,0,w,h);
    for(let i=0;i<10500;i++){
      g.strokeStyle='rgba(18,25,38,'+rand()*.095+')';
      g.beginPath();let x=rand()*w,y=rand()*h;
      g.moveTo(x,y);g.lineTo(x,y+rand()*120);g.stroke()
    }
  });
  brush.wrapS=brush.wrapT=T.RepeatWrapping;
  const material=(color,metalness,roughness,opt)=>new T.MeshStandardMaterial({color,metalness,roughness,...opt});
  const steel=material(0xe6ebf2,.98,.23,{map:brush}),polish=material(0xfffcf9,1,.092),satin=material(0xc7d0de,.97,.285,{map:brush});
  const charcoal=material(0x494d56,.95,.34),gasket=material(0x10141a,.65,.36),black=material(0x060709,.15,.6);
  const gold=material(0xffbf69,.91,.197),platinum=material(0xffe7cb,.94,.22);
  const lume=material(0xfff6dc,.11,.33,{emissive:0xcabfae,emissiveIntensity:.41});
  const red=material(0xb0153f,.38,.1),blue=material(0x135381,.79,.15);
  const glass=new T.MeshPhysicalMaterial({color:0xeff8ff,metalness:.35,roughness:.105,transparent:true,opacity:.043,depthWrite:false,clearcoat:1});
  // Polished sapphire catches a broad studio reflection as the case rolls.
  const crystalLight={value:new T.Vector2()};
  const sapphire=new T.MeshBasicMaterial({transparent:true,depthWrite:false, color:0xc9eaff,toneMapped:false});
  sapphire.onBeforeCompile=shader=>{
    shader.uniforms.uSweep=crystalLight;
    shader.vertexShader='varying vec2 vDisk;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDisk=uv*2.-1.;');
    shader.fragmentShader='uniform vec2 uSweep; varying vec2 vDisk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float d=dot(vDisk,vec2(.58,.815))+uSweep.x*.68+uSweep.y*.56;
      float rim=pow(min(1.,length(vDisk)),16.);
      float streak=smoothstep(.265,.34,d)*(1.-smoothstep(.34,.86,d));
      diffuseColor.a=.011+.085*rim+.084*streak+.038*smoothstep(.62,.93,d);
      #include <opaque_fragment>`);
  };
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
  ring(bezel,satin,.807,.951,.242,.03,.009);
  ring(bezel,steel,.847,.927,.256,.005,.002);
  ring(bezel,gasket,.831,.841,.257,.006,.002);
  pipes(bezel,platinum,.837,.0028,.259);
  pipes(bezel,polish,.929,.0022,.259);
  ring(bezel,polish,.795,.83,.252,.031,.01);
  ring(bezel,charcoal,.782,.81,.198,.115,.01);
  pipes(bezel,polish,.945,.006,.256);
  batch(bezel);
  disk(crystal,glass,.808,.031,.272,0,0,192);
  mesh(crystal,new T.CircleGeometry(.806,192),sapphire,0,0,.288);
  pipes(crystal,polish,.808,.005,.285);
  // The dial is a custom drawn lacquer and guilloché texture, with solid metal furniture.
  const finishes=[
    ['Atlantic','#348ebb','#125789','#031326'],
    ['Graphite','#787a7b','#2f3033','#101113'],
    ['Juniper','#519288','#165148','#041f1b'],
    ['Bordeaux','#a04d53','#632532','#250819']
  ];
  function enamel([_,high,mid,low]){
    return tex(2560,2560,(g,w,h)=>{
      g.translate(w/2,h/2);g.scale(w/1536,h/1536);
      let grad=g.createRadialGradient(-74,-156,16,0,0,785);
      grad.addColorStop(0,high);grad.addColorStop(.54,mid);grad.addColorStop(.97,low);
      g.fillStyle=grad;g.fillRect(-768,-768,1536,1536);
      for(let i=0;i<5600;i++){
        let a=TAU*i/5600;
        g.strokeStyle=i%2?'rgba(255,255,255,'+rand()*.09+')':'rgba(0,0,0,'+rand()*.26+')';
        g.beginPath();g.moveTo(0,0);g.lineTo(1000*sin(a),1000*cos(a));g.stroke()
      }
      g.save();g.beginPath();g.arc(0,0,681,0,TAU);g.clip();
      for(let y=-706;y<720;y+=17){
        g.fillStyle='#00000046';g.fillRect(-768,y,1536,2.5);g.fillStyle='#ffffff1c';g.fillRect(-768,y+2.5,1536,1.5)
      }g.restore();
      function arc(r,col,l){g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}
      arc(718,'#010711a6',72);arc(683,'#dbc598cc',1.5);
      arc(741,'#eee5d877',1.25);arc(752,'#030815bf',20);
      // Contact shadows under each polished baton, independent of dial colour.
      g.save();g.shadowColor='#000d';g.shadowBlur=17;g.shadowOffsetY=8;
      for(let i=0;i<12;i++){
        g.save();g.rotate(i*TAU/12);g.fillStyle='#01060c';
        for(const c of i===0?[-31,31]:[0])g.fillRect(c-23,-673,46,i===6||i===3?59:130);
        g.restore();
      }g.restore();
      for(let i=0;i<300;i++){
        g.save();g.rotate(TAU*i/300);const big=i%25===0,med=i%5===0;
        g.fillStyle=med?'#f4eddf':'#b9cccf98';g.fillRect(big?-4:med?-2:-1,-735,big?8:med?4:2,big?37:med?24:10);g.restore()
      }
      g.textAlign='center';g.fillStyle='#fff5dd';g.font='600 65px Arial';g.letterSpacing='12px';g.fillText('ORVANE',6,-309);
      g.font='500 24px Arial';g.letterSpacing='10px';g.fillText('AUTOMATIC',5,-249);
      g.strokeStyle='#f8d69e';g.lineWidth=12;g.beginPath();g.moveTo(-54,-464);g.lineTo(0,-389);g.lineTo(54,-464);g.moveTo(-24,-464);g.lineTo(0,-432);g.lineTo(24,-464);g.stroke();
      g.font='500 27px Arial';g.letterSpacing='10px';g.fillText('MERIDIAN',5,211);
      g.save();g.translate(0,424);
      const azurage=g.createLinearGradient(0,-164,0,164);
      azurage.addColorStop(0,'#030914');azurage.addColorStop(.42,low);azurage.addColorStop(.89,mid);azurage.addColorStop(1,low);
      g.fillStyle=azurage;g.beginPath();g.arc(0,0,164,0,TAU);g.fill();
      for(let i=0;i<52;i++)arc(1+i*3,'#ffffff22',1);
      arc(135,'#f4e4bd88',1);arc(155,'#0006',8);
      for(let i=0;i<60;i++){g.fillStyle='#fff1d6';g.fillRect(i%5?-1:-2.5,-157,i%5?2:5,i%5?9:18);g.rotate(TAU/60)}
      g.font='28px Arial';g.letterSpacing='1px';g.fillText('60',0,-99);g.fillText('30',0,119);g.restore();
      g.fillStyle='#101419';g.fillRect(460,-47,131,94);g.fillStyle='#fffbef';g.font='bold 67px Arial';g.letterSpacing='1px';g.fillText('24',524,24)
    })
  }
  const maps=[],dialMat=material(0xffffff,.25,.4,{map:maps[0]=enamel(finishes[0]),envMapIntensity:.16});
  // A pair of broad radial highlights follows the dial's local light vector.
  // Preserve white printing, the date, and the concentric subsidiary dial.
  const beam={value:new T.Vector2()};
  dialMat.onBeforeCompile=shader=>{
    shader.uniforms.uBeam=beam;
    shader.fragmentShader='uniform vec2 uBeam;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=vMapUv*2.-1.;
      float r=length(q);
      float spoke=abs(dot(q/max(.001,r),uBeam));
      float flash=pow(spoke,7.)+.68*pow(spoke,53.);
      float mask=(1.-smoothstep(.79,.895,r))*smoothstep(.20,.232,length(q+vec2(0.,.552)));
      mask*=smoothstep(.0,.013, max(abs(q.x-.684)-.09,abs(q.y)-.069));
      mask*=1.-smoothstep(.32,.6,diffuseColor.r);
      vec3 enamel=outgoingLight*(.60+1.02*flash)+diffuseColor.rgb*.07+vec3(.045,.065,.1)*flash;
      outgoingLight=mix(outgoingLight,enamel,mask);
      #include <opaque_fragment>`);
  };
  disk(dialParts,gasket,.797,.036,.117);
  mesh(dialParts,new T.CircleGeometry(.797,180),dialMat,0,0,.137);
  ring(dialParts,polish,.168,.181,.143,.009,.002).position.y=-.44;
  pipes(dialParts,gold,.168,.0026,.148).position.y=-.44;
  ring(dialParts,polish,.772,.788,.145,.016,.005);
  pipes(dialParts,platinum,.705,.00135,.139);
  for(let i=0;i<12;i++){
    let tick=node(dialParts);tick.rotation.z=-TAU*i/12;
    const length=i===6||i===3?.065:.142;
    for(let x of i===0?[-.032,.032]:[0]){
      box(tick,polish,.051,length,.031,x,.702-length/2,.157,.006);
      box(tick,platinum,.039,length-.013,.006,x,.702-length/2,.172,.002);
      box(tick,polish,.03,length-.02,.005,x,.702-length/2,.175,.001);
      box(tick,lume,.0215,length-.029,.004,x,.702-length/2,.178,.001);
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
    box(h,platinum,width*1.14,length-.14,.004,0,(length+.046)/2,.016,.001);
    box(h,lume,width*.81,length-.162,.005,0,(length+.046)/2,.02,.001);
    batch(h); return h;
  }
  const hour=hand(.46,.037,.184,.956),minute=hand(.662,.029,.211,-1.047);
  disk(hands,polish,.057,.04,.231);disk(hands,gold,.036,.015,.252);disk(hands,charcoal,.013,.005,.261);
  const seconds=node(hands,0,-.44,.164);box(seconds,gold,.011,.205,.008,0,.056,0);
  ring(seconds,gold,.012,.019,.002,.007,.001,40).position.y=-.049;
  disk(seconds,gold,.023,.013,.009);disk(seconds,polish,.011,.009,.017);
  // Repeating links pivot around the adjoining pin, including when the bracelet opens.
  const bracelet=node(watch),links=[];
  const pattern=[.10,.34,.67,1,1.28,1.48,1.55,1.58,1.62,1.77,1.98,2.23,2.48,2.74,2.95,3.09,PI,PI];
  const pitch=1.006/-pattern.reduce((sum,a)=>sum+cos(a),0);
  const innerSteel=material(0x505a69,.96,.34,{map:brush});
  // Feathered edge shading picks out the small air gap between each pair of links.
  const linkBrush=tex(512,256,(g,w,h)=>{
    g.drawImage(brush.image,0,0,w,h);
    for(const [x,y] of [[w,0],[0,h]]){
      const falloff=g.createLinearGradient(0,0,x,y);
      [[0,.60],[.04,.18],[.15,.005],[.7,0],[.92,.06],[1,.5]].forEach(([u,a])=>falloff.addColorStop(u,'rgba(0,4,15,'+a+')'));
      g.fillStyle=falloff;g.fillRect(0,0,w,h)
    }
  });
  const centreSteel=material(0xf0f4fa,.975,.2,{map:linkBrush});
  const sideSteel=material(0xccd2da,.976,.275,{map:linkBrush});
  const variants=[];
  for(let k=0;k<4;k++){
    const base=new T.Group(),width=1.034-k*.057;
    box(base,innerSteel,width,pitch*.943,.116,0,0,0,.021);
    for(let d of [-1,1]){
      box(base,polish,.048,pitch*.914,.09,d*(width/2-.016),0,.004,.015);
      box(base,polish,.055,pitch*.95,.028,d*.198,0,.058,.009);
      box(base,sideSteel,(width-.48)/2,pitch*.89,.034,d*(width+.44)/4,0,.052,.012);
      box(base,polish,.024,pitch*.875,.017,d*(width/2-.021),0,.047,.007);
    }
    box(base,polish,.359,pitch*.965,.063,0,pitch*.225,.068,.015);
    box(base,centreSteel,.326,pitch*.908,.036,0,pitch*.225,.086,.01);
    box(base,sideSteel,.339,pitch*.89,.023,0,0,-.059,.009);
    for(const d of [-1,1])box(base,innerSteel,(width-.42)/2,pitch*.856,.022,d*(width+.335)/4,0,-.053,.009);
    disk(base,charcoal,.028,width+.019,0,0,-pitch*.26,24).rotation.y=PI/2;
    disk(base,steel,.018,width+.021,0,0,-pitch*.26,24).rotation.y=PI/2;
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
    disk(p,steel,r*.264,.05,0,0,0,36);disk(p,red,r*.135,.056,0,0,0,28);
    disk(p,platinum,r*.056,.061,0,0,0,16);
    ring(p,polish,r*.169,r*.238,0,.055,.002,40);
    ring(p,metal,r*.827,r*.941,-.019,.005,.002,80);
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
  for(let i=0;i<37;i++){
    const a=PI+.16+i*(PI-.32)/36;
    box(rotor,platinum,.004,i%3?.052:.095,.004,.535*cos(a),.535*sin(a),-.002).rotation.z=a-PI/2
  }
  batch(rotor);
  ring(rear,steel,.641,.936,-.225,.081,.022);
  ring(rear,polish,.658,.681,-.262,.018,.006);
  ring(rear,charcoal,.688,.861,-.264,.01,.004);
  disk(rear,glass,.654,.025,-.248);
  const lettering=tex(2048,2048,(g,w,h)=>{
    g.scale(2,2);
    g.translate(512,512);g.textAlign='center';g.fillStyle='#eee9d9';g.font='500 31px Arial';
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
  const draws=[],pinMatrix=new T.Matrix4();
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
        draw.setMatrixAt(i,pinMatrix.multiplyMatrices(link.parent.matrix,link.matrix))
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
    const density=Math.max(window.devicePixelRatio||1,1.65);
    const cap=Math.sqrt(4700000/(innerWidth*innerHeight));
    renderer.setPixelRatio(Math.min(density,2.75,cap,4096/Math.max(innerWidth,innerHeight)));
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize();
  function render(p,t){
    const size=p.size;
    // Suppress tiny floating-point changes once the links have settled.
    camera.fov=Math.atan(size/(2*camera.position.z))*360/PI;
    camera.setViewOffset(aspect,1,(.5-p.x)*aspect,.5-p.y,aspect,1);
    const sun=-.84-p.rz-.65*sin(p.ry)+.43*sin(p.rx)+.14*cos(.56*t);
    beam.value.set(cos(sun),sin(sun));
    crystalLight.value.set(sin(p.ry)+.18*sin(t*.56),sin(p.rx));
    pivot.rotation.set(p.rx,p.ry,p.rz,'ZXY');
    watch.position.z=p.pivot;
    setLinks(Math.round(p.open*50000)/50000);
    const a=p.parts;
    crystal.position.z=a*1.86;bezel.position.z=a*1.19;
    hands.position.z=a*.82;face.position.z=a*.48;
    works.position.z=-a*.71;rear.position.z=-a*1.54;
    rotor.rotation.z=.33+.68*sin(t*.72)+p.ry*.72;
    cogs.forEach(({p,rate})=>p.rotation.z=rate*t);
    seconds.rotation.z=-TAU*(t/60+.115);
    minute.rotation.z=-TAU*(t/3600+10/60);
    hour.rotation.z=TAU*(1.834/12-t/43200);
    scene.environmentRotation.y=.39+.105*sin(t*.43);
    renderer.render(scene,camera)
  }
  // Export the current angle without CSS, navigation or the studio backdrop.
  // The snapshot is taken inside the render pass, before WebGL clears its buffer.
  function snapshot(){
    const limit=Math.min(3840,renderer.capabilities.maxTextureSize);
    const w=Math.round(limit*Math.min(aspect,1)),h=Math.round(limit*Math.min(1/aspect,1));
    try{
      renderer.setDrawingBufferSize(w,h,1);
      renderer.render(scene,camera);
      return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    }finally{
      resize();
      renderer.render(scene,camera)
    }
  }
  return {render,resize,finish,finishes,snapshot}
}
