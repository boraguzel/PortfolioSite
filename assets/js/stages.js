/* Interactive pieces for the CAD and Engineering sections. No build step; edit freely. */
(function(){
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,$=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const here=document.currentScript.src.replace(/[^/]*$/,'');
const load=u=>load[u]||(load[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)}));
const near=(el,f)=>{const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();f()}},{rootMargin:'700px'});o.observe(el)};
const watch=(el,f)=>new IntersectionObserver(e=>f(e[0].isIntersecting)).observe(el);
const bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a};
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>x*x*(3-2*x);

/* ================= 3D stages ================= */
function stage(box,data,opt){
  const T=THREE,cv=$('canvas',box),R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio,1.8));R.toneMapping=T.ACESFilmicToneMapping;R.localClippingEnabled=true;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,20),root=new T.Group(),spin=new T.Group();S.add(spin);spin.add(root);
  { // studio: a few soft boxes, baked to an environment
    const e=new T.Scene();e.background=new T.Color(opt.room);const b=(x,y,z,w,h,i,c=0xffffff)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
    b(0,6,1,7,4,9);b(-6,2,3,2,6,7);b(6,1,2,1.4,7,6,0xe9defc);b(0,1,-7,8,1.4,5);b(2,-5,2,7,5,.7);
    const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,.03).texture;p.dispose()}
  const key=new T.DirectionalLight(0xffffff,1.6);key.position.set(-2,4,4);S.add(key);
  const B=bytes(data.b).buffer,arr=(C,q)=>new C(B,q[0],q[1]),k=1/65000,plane=new T.Plane(new T.Vector3(-1,0,0),9),parts=[];
  const paper=new T.Color(opt.paper),lineC=new T.Color(opt.line),hot=new T.Color(opt.hot);
  for(const g of data.g){
    const P=arr(Uint16Array,g.p),pos=new Float32Array(P.length);for(let i=0;i<P.length;i++)pos[i]=P[i]*k;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(arr(Int8Array,g.k),3,true));const I=g.w===2?Uint16Array:Uint32Array;geo.setIndex(new T.BufferAttribute(arr(I,g.i),1));
    const m=opt.mat(g.m,T);m.side=T.DoubleSide;m.clippingPlanes=opt.cut?[plane]:null;const mesh=new T.Mesh(geo,m);
    const flat=new T.MeshBasicMaterial({color:paper,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2,clippingPlanes:m.clippingPlanes});
    const lg=new T.BufferGeometry();lg.setAttribute('position',geo.attributes.position);lg.setIndex(new T.BufferAttribute(arr(I,g.e),1));
    const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:lineC,transparent:true,opacity:.85,clippingPlanes:m.clippingPlanes}));ln.visible=false;
    const o=new T.Group();o.add(mesh,ln);root.add(o);geo.computeBoundingBox();parts.push({n:g.n,o,mesh,ln,m,flat,c0:m.color.clone(),on:1,c:geo.boundingBox.getCenter(new T.Vector3())})}
  const bb=new T.Box3().setFromObject(root),ce=bb.getCenter(new T.Vector3());root.position.copy(ce).negate();
  const st={yaw:opt.yaw,pitch:opt.pitch,ty:opt.yaw,tp:opt.pitch,pick:null,lines:false,cut:0,tc:0,x:0,tx:0,w:0,tw:0,h:0,th:0,idle:true,on:false,zoom:opt.zoom};
  opt.init&&opt.init({parts,root,T,bb});
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
  const half=bb.max.x-ce.x;
  function draw(){
    const a=cam.aspect,z=st.zoom(st,a);cam.position.set(0,0,z);cam.lookAt(0,0,0);if(opt.roll)cam.rotateZ(opt.roll(st,a));spin.rotation.set(st.pitch,st.yaw,0,'XYZ');
    if(opt.cut){plane.normal.set(1,0,0).applyEuler(spin.rotation);plane.constant=st.cut<.004?99:mix(half*1.02,0,st.cut)}
    opt.move&&opt.move(st,parts,root,ce);
    for(const p of parts){const want=!st.pick||p.n===st.pick?1:0;p.on=calm?want:mix(p.on,want,.16);p.mesh.material=st.lines?p.flat:p.m;p.ln.visible=st.lines;p.ln.material.color.copy(lineC);if(st.lines&&st.pick){p.ln.material.color.lerp(hot,want);p.ln.material.opacity=want?1:.28}else p.ln.material.opacity=.85;
      p.m.color.copy(p.c0).lerp(paper,(1-p.on)*.72);p.m.envMapIntensity=mix(.45,1,p.on)}
    R.render(S,cam)}
  const lim=opt.lim||1.3;let raf=0;const loop=()=>{raf=0;if(!st.on)return;if(st.idle&&!calm)st.ty+=.0032;const k=calm?1:.12;st.yaw=mix(st.yaw,st.ty,k);st.pitch=mix(st.pitch,st.tp,k);st.x=mix(st.x,st.tx,calm?1:.1);st.w=mix(st.w,st.tw,calm?1:.09);st.h=mix(st.h,st.th,calm?1:.05);st.cut=mix(st.cut,st.tc,calm?1:.12);draw();raf=requestAnimationFrame(loop)};
  const go=()=>{if(!raf&&st.on)raf=requestAnimationFrame(loop)};
  watch(cv,v=>{st.on=v;go()});new ResizeObserver(size).observe(cv);
  let d=null;cv.addEventListener('pointerdown',e=>{d=[e.clientX,e.clientY];st.idle=false;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!d)return;st.ty+=(e.clientX-d[0])*.009;st.tp=clamp(st.tp+(e.clientY-d[1])*.007,-lim,lim);d=[e.clientX,e.clientY]});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>d=null);
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];if(k){e.preventDefault();st.idle=false;st.ty+=k[0];st.tp=clamp(st.tp+k[1],-lim,lim)}});
  const say=$('.say',box),first=say.innerHTML;
  $$('[data-part]',box).forEach(b=>b.onclick=()=>{const n=b.dataset.part,on=st.pick!==n;st.pick=on?n:null;$$('[data-part]',box).forEach(x=>x.setAttribute('aria-pressed',on&&x===b));say.innerHTML='';if(on){say.textContent=b.dataset.say;opt.focus&&opt.focus(st);const v=(b.dataset.view||'').split(',').map(Number);if(v.length===2){st.idle=false;const t=Math.round((st.ty-v[0])/6.2832)*6.2832+v[0];st.ty=t;st.tp=v[1]}}else say.innerHTML=first});
  $$('[data-mode]',box).forEach(b=>b.onclick=()=>{st.lines=b.dataset.mode==='lines';$$('[data-mode]',box).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $$('[data-to]',box).forEach(b=>b.onclick=()=>{const v=b.dataset.to.split(',').map(Number);st.idle=false;st.ty=Math.round((st.ty-v[0])/6.2832)*6.2832+v[0];st.tp=v[1];if(v.length>2){st.tw=v[2];if(!v[2]){st.pick=null;st.tx=0;if(r)r.value=0;$$('[data-part]',box).forEach(x=>x.setAttribute('aria-pressed',false));say.innerHTML=first}}opt.to&&opt.to(st,box)});
  $$('[data-heat]',box).forEach(b=>b.onclick=()=>{const on=st.th<.5;st.th=on?1:0;b.setAttribute('aria-pressed',on);if(on){st.idle=false;st.tp=.05}});
  const r=$('input[type=range]',box);if(r){const f=()=>{opt.focus&&+r.value&&opt.focus(st);st[opt.cut?'tc':'tx']=r.value/100;if(+r.value)st.idle=opt.cut?false:st.idle;if(opt.cut&&+r.value&&!r.dataset.t){r.dataset.t=1;st.ty=Math.round((st.ty-1.05)/6.2832)*6.2832+1.05;st.tp=.18}};r.oninput=f}
  box.classList.add('live');size();return st}

const twill=m=>{m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader='varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vec2(vP.z+vP.x*.35,vP.y+vP.x*.35)*150.;vec2 c=floor(q);float w=step(2.,mod(c.x+c.y,4.));vec2 f=fract(q);float r=w>.5?f.x:f.y;float aa=clamp(1.4-fwidth(q.x)*1.6,0.,1.);diffuseColor.rgb*=mix(1.,mix(.55,1.75,w)*(.75+.5*sin(r*3.1416)),aa);')};return m};
const paint=(n,T)=>{const M=(c,r,m=0,x={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...x});let m;
  switch(n){case'red':m=M(0x9c0a22,.34,0,{clearcoat:1,clearcoatRoughness:.06});break;case'carbon':m=twill(M(0x4a4b50,.38,.35,{clearcoat:.8,clearcoatRoughness:.15}));break;case'dark':m=M(0x1c1b1f,.5);break;
   case'visor':m=M(0x1a0730,.07,.25,{clearcoat:1,transparent:true,opacity:.93});break;case'metal':m=M(0x8b8d94,.4,.85);break;case'rubber':m=M(0x454448,.72,.05);break;case'lining':m=M(0x6f6a78,.95);break;case'mesh':m=M(0x6a6b70,.7,.4);break;
   case'steel':m=M(0xb4bac4,.36,.95);break;case'bright':m=M(0xdfe3ea,.2,1);break;case'bred':m=M(0x7d1220,.36,0,{clearcoat:.7,clearcoatRoughness:.2});break;case'cyan':m=M(0x1fb9ba,.35,0,{clearcoat:.5});break;case'leather':m=M(0x3a393e,.72);break;case'weave':m=twill(M(0x5a5b61,.5,.25));break;case'bneck':m=M(0x4c4a4c,.6);break;
   case'cwhite':m=M(0xdcdad4,.42,0,{clearcoat:.35,clearcoatRoughness:.3});break;case'cdark':m=M(0x1c1d21,.5);break;case'cseam':m=M(0x0b0b0d,.7);break;case'glass':m=M(0x05070d,.05,.3,{clearcoat:1});break;case'ablator':m=M(0x2a211c,.9);break;case'skirt':m=M(0x141417,.6);break;
   case'slab':m=M(0xb9b6b0,.95);break;case'under':m=M(0x4a3425,.95);break;case'siding':m=M(0xb98a5c,.75);break;case'shingle':m=M(0x86302b,.85);break;case'shingle2':m=M(0xa0423a,.85);break;case'trim':m=M(0xf1ece0,.7);break;case'wglass':m=M(0x9fc4d6,.08,.2,{clearcoat:1});break;case'cy':m=M(0x6fa39c,.6);break;case'cydark':m=M(0x47736e,.65);break;case'timber':m=M(0x6a452a,.75);break;case'brace':m=M(0x7d5434,.75);break;case'deckb':m=M(0x9c7450,.85);break;case'rafter':m=M(0x7d5434,.85);break;case'iron':m=M(0x1b1b1e,.45,.8);break;
   default:m=M(0x2f2d35,.55)}return m};

const stages=window.stages={};
const helmet=$('#helmet'),truck=$('#truck'),lib=()=>window.THREE?Promise.resolve():load('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js');
const fail=b=>()=>b.classList.add('flatpic');
if(helmet)near(helmet,()=>lib().then(()=>load(here+'cad-helmet.js')).then(()=>{stages.helmet=stage(helmet,window.CAD_HELMET,{room:0x2b2436,paper:'#241d2e',line:'#d9cdea',hot:'#ff8a95',yaw:-.62,pitch:.16,cut:true,mat:paint,zoom:(s,a)=>a<1?2.9/Math.max(a,.72):2.5})}).catch(fail(helmet)));
// the deck, rebuilt from the two flat renders: outline, kicks, a little concave, and both printed sides
function deck(T,sc){const L=780,W=200,TH=11,R=100,f=x=>{const a=Math.max(0,Math.abs(x)-268);return-(a<45?a*a/210:45*45/210+(a-45)*45/105)},y=(x,z)=>f(x)-5*Math.pow(Math.abs(z)/R,2.4),hw=x=>{const a=Math.max(0,Math.abs(x)-290);return Math.sqrt(Math.max(0,R*R-a*a))};
  const nx=130,nz=18,k=1/1000/sc,P=[[],[]],U=[[],[]],I=[[],[]],id=(i,j)=>i*(nz+1)+j;
  for(let i=0;i<=nx;i++){const t=i/nx*2-1,x=Math.sign(t)*(1-Math.pow(1-Math.abs(t),1.6))*390,h=hw(x);for(let j=0;j<=nz;j++){const z=h*(j/nz*2-1),v=y(x,z);P[0].push(x*k,v*k,z*k);P[1].push(x*k,(v-TH)*k,z*k);U[0].push(x/L+.5,1-(z/W+.5));U[1].push(x/L+.5,z/W+.5);if(i<nx&&j<nz){const a=id(i,j),b=id(i+1,j),c=id(i+1,j+1),d=id(i,j+1);I[0].push(a,c,b,a,d,c);I[1].push(a,b,c,a,c,d)}}}
  const g=new T.Group(),mats=[],tl=new T.TextureLoader(),im=here.replace(/js\/$/,'images/cad/');
  ['deck-under','deck-grip'].forEach((n,q)=>{const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P[q],3));G.setAttribute('uv',new T.Float32BufferAttribute(U[q],2));G.setIndex(I[q]);G.computeVertexNormals();const t=tl.load(im+n+'.webp');t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshPhysicalMaterial({map:t,color:q?0xffffff:0x9a8f8c,roughness:q?.95:.6,clearcoat:q?0:.25,transparent:true});m.envMapIntensity=q?.55:.8;mats.push(m);g.add(new T.Mesh(G,m))});
  const ring=[];for(let i=0;i<=nx;i++)ring.push(id(i,0));for(let i=nx;i>=0;i--)ring.push(id(i,nz));const p=[],ix=[];ring.forEach((a,i)=>{for(const q of[0,1])p.push(P[q][a*3],P[q][a*3+1],P[q][a*3+2]);const b=(i+1)%ring.length;ix.push(i*2,b*2,b*2+1,i*2,b*2+1,i*2+1)});
  const E=new T.BufferGeometry();E.setAttribute('position',new T.Float32BufferAttribute(p,3));E.setIndex(ix);E.computeVertexNormals();const em=new T.MeshStandardMaterial({color:0xa9784a,roughness:.6,side:T.DoubleSide,transparent:true});mats.push(em);g.add(new T.Mesh(E,em));
  const bm=new T.MeshStandardMaterial({color:0xe8e8ea,roughness:.25,metalness:1,transparent:true});mats.push(bm);const bg=new T.SphereGeometry(4.6*k,16,8,0,6.2832,Math.PI*.5,Math.PI*.5);bg.scale(1,.3,1);for(const s of[-212.5,212.5])for(const a of[-27.5,27.5])for(const b of[-20,20]){const m=new T.Mesh(bg,bm);m.position.set((s+a)*k,(y(s+a,b)-TH)*k,b*k);g.add(m)}
  return{g,mats}}
if(truck)near(truck,()=>lib().then(()=>load(here+'cad-truck.js')).then(()=>{const D=window.CAD_TRUCK,K=[-.215,.977],V={plate:[-.46,0],pivot:[-.27,0],bushlo:[-.2,0],bushup:[.24,0],cup:[.38,0],nut:[.52,0],wheel:[0,-.32],bearing1:[0,-.56],bearing2:[0,-.15],washer:[0,-.06]};
  let extra,mats,twin=[],mid;const kC=(x,y,z)=>new THREE.Vector3((x/1000-D.lo[0])/D.sc,(y/1000-D.lo[1])/D.sc,(z/1000-D.lo[2])/D.sc);
  const st=stages.truck=stage(truck,D,{room:0xb9b0c6,paper:'#e2dbec',line:'#3a2f4d',hot:'#6d0f1f',yaw:-.3,pitch:.95,lim:1.5,mat:paint,roll:(s,a)=>(1-ease(clamp(s.w)))*(a<1.25?.62:.4),zoom:(s,a)=>mix(a<1?8.9:8.7,(a<1?3.1/Math.max(a,.72):2.65)*mix(1,1.55,s.x),ease(clamp(s.w))),
  focus:s=>{if(!s.tw){s.tw=1;s.ty=-.72;s.tp=.42;$$('[data-to]',truck).forEach(x=>x.setAttribute('aria-pressed',x.dataset.to.endsWith(',1')))}},to:(s,b)=>$$('[data-to]',b).forEach(x=>x.setAttribute('aria-pressed',+x.dataset.to.split(',')[2]===s.tw&&(s.tw===1||+x.dataset.to.split(',')[1]===s.tp))),
  init({parts,root,T}){for(const p of parts)if(p.n.startsWith('bearing'))p.n='bearing',p.v=V[p.c.z<.09?'bearing1':'bearing2'];else p.v=V[p.n]||[0,0];
    const zc=(.005234164+.08976584)/D.sc;for(const p of parts.slice())if(['wheel','bearing','washer'].includes(p.n)){const o=p.o.clone();const g=new THREE.Group();o.scale.z=-1;o.position.z=2*zc;g.add(o);root.add(g);const q={...p,o:g,mesh:o.children[0],ln:o.children[1],v:[p.v[0],-p.v[1]]};parts.push(q)}
    mid=kC(-18.2+212.5,-4.9,5.234);extra=new T.Group();const d=deck(T,D.sc);mats=d.mats;d.g.position.copy(mid);extra.add(d.g);const h=new T.Group();h.position.copy(mid);h.rotation.y=Math.PI;const inn=new T.Group();inn.position.copy(mid).negate();h.add(inn);for(const p of parts){const o=p.o.clone();const ms=o.children[0].isMesh?o:o.children[0],m=ms.children[0];m.material=p.m.clone();m.material.transparent=true;m.material.color.copy(p.c0);mats.push(m.material);ms.children[1].visible=false;inn.add(o)}extra.add(h);root.add(extra)},
  move(s,parts,root,ce){const x=ease(clamp(s.x)),w=ease(clamp(s.w));for(const p of parts)p.o.position.set(K[0]*p.v[0]*x,K[1]*p.v[0]*x,p.v[1]*x);root.position.set(-mix(mid.x,ce.x,w),-mix(mid.y,ce.y,w),-mix(mid.z,ce.z,w));extra.visible=w<.97;for(const m of mats)m.opacity=1-w}})}).catch(e=>{console.warn(e);fail(truck)()}));
const part3d=(id,file,go)=>{const b=$(id);b&&near(b,()=>lib().then(()=>load(here+file)).then(()=>go(b)).catch(e=>{console.warn(e);fail(b)()}))};
part3d('#bottle','cad-bottle.js',b=>stages.bottle=stage(b,window.CAD_BOTTLE,{room:0x5a2a34,paper:'#6d0f1f',line:'#ffe3e3',hot:'#4fe3e2',yaw:-2.2,pitch:.14,cut:true,mat:paint,zoom:(s,a)=>a<1?2.75/Math.max(a,.86):2.7}));
part3d('#capsule','cad-capsule.js',b=>{const u={value:0},tm={value:0};let plume;const warm=(n,T)=>{const m=paint(n,T);m.onBeforeCompile=s=>{s.uniforms.uH=u;s.uniforms.uT=tm;s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
    s.fragmentShader='varying vec3 vQ;uniform float uH,uT;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat q=pow(1.-smoothstep(0.,.3,vQ.y),2.2)*uH*(.86+.14*sin(uT*9.+vQ.x*30.+vQ.y*50.));totalEmissiveRadiance+=mix(vec3(1.,.12,.02),vec3(1.,.75,.42),q)*q*2.6;')};return m};
  const U={nose:[0,.34,0],shield:[0,-.3,0],hatch:[0,0,.0],windows:[0,0,0],jets:[0,0,0],pods:[0,-.0,0],hull:[0,0,0]};
  stages.capsule=stage(b,window.CAD_CAPSULE,{room:0x1a2036,paper:'#0b0e1c',line:'#c9d6ff',hot:'#ff8a95',yaw:-.5,pitch:.2,mat:warm,zoom:(s,a)=>(a<1?3.1/Math.max(a,.86):2.75)*mix(1,1.42,s.x),
  init({root,T}){const pts=[[0,-.05],[.2,-.045],[.36,-.02],[.45,.03],[.5,.12],[.53,.28],[.55,.55],[.57,1.0],[.6,1.7]].map(p=>new T.Vector2(...p)),g=new T.LatheGeometry(new T.SplineCurve(pts).getPoints(50),72);plume=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uH:u,uT:tm},vertexShader:'varying vec3 p,n,v;void main(){p=position;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying vec3 p,n,v;uniform float uH,uT;float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5);}float o(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float a=atan(p.z,p.x),e=1.-abs(dot(normalize(n),normalize(v)));float s=o(vec2(a*9.,p.y*3.-uT*4.))*.6+o(vec2(a*22.,p.y*6.-uT*7.))*.4;float k=pow(e,1.6)*(1.-smoothstep(-.05,1.6,p.y))*(.35+s)*uH;gl_FragColor=vec4(mix(vec3(1.,.16,.05),vec3(1.,.72,.4),k)*1.5,clamp(k,0.,1.));}'}));
    const c=new T.Box3().setFromObject(root.children[0]);plume.position.set(.4119,0,.4119);root.add(plume)},
  move(s,parts){u.value=s.h;tm.value=performance.now()/1000;const x=ease(clamp(s.x));plume.visible=s.h>.01&&s.x<.02;for(const p of parts){const v=U[p.n];if(v)p.o.position.set(0,v[1]*x,0)}}});
  const r=$('input[type=range]',b),h=$('[data-heat]',b);r.addEventListener('input',()=>{if(+r.value){stages.capsule.th=0;h.setAttribute('aria-pressed',false)}});h.addEventListener('click',()=>{if(stages.capsule.th){r.value=0;stages.capsule.tx=0}})});
part3d('#house','cad-house.js',b=>{const U={shingles:.62,roof:.36,glazing:0,door:0},F={porch:.2,door:.34};stages.house=stage(b,window.CAD_HOUSE,{room:0x51658f,paper:'#17305a',line:'#dbe8ff',hot:'#ffb3a7',yaw:-.62,pitch:.24,mat:(n,T)=>{const m=paint(n==='glass'?'wglass':n,T);m.color.multiplyScalar(.62);return m},zoom:(s,a)=>(a<1?3.5/Math.max(a,.9):3.25)*mix(1,1.3,s.x),
  move(s,parts){const x=ease(clamp(s.x));for(const p of parts)p.o.position.set(p.n==='glazing'?0:0,(U[p.n]||0)*x-.12*x,(F[p.n]||0)*x)}})});

/* ================= flow pieces ================= */
const hot=(v)=>{ // still green -> mint -> cream -> rose
  const s=[[4,64,48],[26,122,92],[122,196,160],[245,232,200],[231,120,120]],x=clamp(v)*3.999,i=x|0,f=x-i;return[mix(s[i][0],s[i+1][0],f),mix(s[i][1],s[i+1][1],f),mix(s[i][2],s[i+1][2],f)]};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const fitC=c=>{const d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;c.width=Math.round(w*d);c.height=Math.round(h*d);return d};
const runner=(cv,step)=>{let on=false,last=0;const f=t=>{if(!on)return;step(Math.min(.05,(t-last)/1000||.016),t/1000);last=t;requestAnimationFrame(f)};watch(cv,v=>{const w=on;on=v&&!calm;if(on&&!w){last=0;requestAnimationFrame(f)}})};

function wind(box){
  const F=window.FLOW.wind,cv=$('canvas',box),g=cv.getContext('2d'),CELL=5,PX=125,PY=88,W=Math.ceil((F.w+PX*2)/CELL),H=Math.ceil((F.h+PY*2-30)/CELL),N=W*H,solid=new Uint8Array(N);
  { const m=canvas(W,H),c=m.getContext('2d',{willReadFrequently:true});c.scale(1/CELL,1/CELL);c.translate(PX,PY-15);c.fillStyle='#fff';c.beginPath();for(const p of F.p){p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0],q[1]));c.closePath()}c.fill('evenodd');const d=c.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)solid[i]=d[i*4+3]>120?1:0 }
  // a small lattice-Boltzmann solver (D2Q9 with a simple eddy-viscosity term)
  const ex=[0,1,0,-1,0,1,-1,-1,1],ey=[0,0,1,0,-1,1,1,-1,-1],w=[4/9,1/9,1/9,1/9,1/9,1/36,1/36,1/36,1/36],op=[0,3,4,1,2,7,8,5,6];
  let A=ex.map(()=>new Float32Array(N)),B=ex.map(()=>new Float32Array(N));const U=new Float32Array(N),V=new Float32Array(N);let ux=0,uy=0,tx=0,ty=0;const u0=.085;
  const eq=(k,r,x,y)=>{const c=3*(ex[k]*x+ey[k]*y);return w[k]*r*(1+c+.5*c*c-1.5*(x*x+y*y))};
  for(let k=0;k<9;k++)A[k].fill(w[k]);
  const f=new Float32Array(9);
  const sim=()=>{ux+=(tx-ux)*.01;uy+=(ty-uy)*.01;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(solid[i]){U[i]=V[i]=0;continue}
      if(x===0||y===0||x===W-1||y===H-1){for(let k=0;k<9;k++)B[k][i]=eq(k,1,ux,uy);U[i]=ux;V[i]=uy;continue}
      let r=0,a=0,b=0;for(let k=0;k<9;k++){const j=i-ex[k]-ey[k]*W,q=solid[j]?A[op[k]][i]:A[k][j];f[k]=q;r+=q;a+=ex[k]*q;b+=ey[k]*q}
      a/=r;b/=r;const m=Math.hypot(a,b);if(m>.24){a*=.24/m;b*=.24/m}U[i]=a;V[i]=b;
      const uu=1.5*(a*a+b*b);let xx=0,yy=0,xy=0;for(let k=0;k<9;k++){const c=3*(ex[k]*a+ey[k]*b),e=w[k]*r*(1+c+.5*c*c-uu),n=f[k]-e;xx+=ex[k]*ex[k]*n;yy+=ey[k]*ey[k]*n;xy+=ex[k]*ey[k]*n;B[k][i]=e}
      const tau=.5*(.545+Math.sqrt(.545*.545+ .72*Math.sqrt(xx*xx+yy*yy+2*xy*xy)/r)),o=1/tau;for(let k=0;k<9;k++)B[k][i]+= (f[k]-B[k][i])*(1-o)}
    const t=A;A=B;B=t};
  const tile=canvas(W,H),tc=tile.getContext('2d'),im=tc.createImageData(W,H),lay=canvas(2,2),lc=lay.getContext('2d');let d=1,sc=1;
  const dots=[...Array(innerWidth<700?420:950)].map(()=>({x:Math.random()*W,y:Math.random()*H,a:Math.random()*4}));
  const at=(X,x,y)=>{const i=clamp(x|0,0,W-2),j=clamp(y|0,0,H-2),a=x-i,b=y-j,o=j*W+i;return(X[o]*(1-a)+X[o+1]*a)*(1-b)+(X[o+W]*(1-a)+X[o+W+1]*a)*b};
  const path=()=>{g.beginPath();for(const p of F.p){p.forEach((q,i)=>g[i?'lineTo':'moveTo'](q[0],q[1]));g.closePath()}};
  const spots=[[470,322,181,'worst entrance'],[182,150,121],[297,150,97],[414,150,77],[530,165,35]];
  let speed=1;const paintAll=(t)=>{
    for(let i=0;i<N;i++){const c=hot(Math.hypot(U[i],V[i])/(u0*2.5));im.data[i*4]=c[0];im.data[i*4+1]=c[1];im.data[i*4+2]=c[2];im.data[i*4+3]=255}tc.putImageData(im,0,0);
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(tile,0,0,W,H,0,0,W*CELL*sc,H*CELL*sc);g.drawImage(lay,0,0);
    const s=sc;for(let k=7;k>=0;k--){g.setTransform(s,0,0,s,(PX-k*.0)*s,(PY-15-k*2.1)*s+0);path();g.fillStyle=k===7?'#f9f7fa':'#8fa79c';if(k<7)g.fill('evenodd')}
    g.setTransform(s,0,0,s,PX*s,(PY-15-16)*s);path();g.fillStyle='#f9f7fa';g.fill('evenodd');g.strokeStyle='#00392a';g.lineWidth=1.2;g.stroke();
    const small=cv.clientWidth<620,fs=Math.max(15,13.5*d/s);for(const[x,y,n,l]of spots){if(small&&n<100)continue;g.setTransform(s,0,0,s,PX*s,(PY-15)*s);const p=calm?.5:(t*.6+n)%1;g.beginPath();g.arc(x,y,6+p*20,0,7);g.strokeStyle=`rgba(109,15,31,${1-p})`;g.lineWidth=3;g.stroke();const tx=l&&!small?`${n} days, ${l}`:`${n}`;g.font=`700 ${fs}px "B612",Verdana,sans-serif`;const wd=g.measureText(tx).width+fs;g.fillStyle='#6d0f1f';g.beginPath();g.roundRect?g.roundRect(x-wd/2,y-fs*.8,wd,fs*1.6,3):g.rect(x-wd/2,y-fs*.8,wd,fs*1.6);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(tx,x,y+fs*.04)}};
  const size=()=>{d=fitC(cv);sc=cv.width/(W*CELL);lay.width=cv.width;lay.height=cv.height;paintAll(0)};
  const step=(dt,t)=>{for(let i=0;i<(innerWidth<700?3:5);i++)sim();
    lc.globalCompositeOperation='destination-out';lc.fillStyle='rgba(0,0,0,.075)';lc.fillRect(0,0,lay.width,lay.height);lc.globalCompositeOperation='source-over';lc.strokeStyle='rgba(255,255,255,.75)';lc.lineWidth=1.25*d;lc.beginPath();const q=CELL*sc,k=dt*330;
    for(const p of dots){const a=at(U,p.x,p.y),b=at(V,p.x,p.y),X=p.x+a*k*speed,Y=p.y+b*k*speed;p.a-=dt;if(p.a<0||X<0||Y<0||X>=W||Y>=H||solid[(Y|0)*W+(X|0)]){p.x=Math.random()*W;p.y=Math.random()*H;p.a=1.5+Math.random()*4;continue}lc.moveTo(p.x*q,p.y*q);lc.lineTo(X*q,Y*q);p.x=X;p.y=Y}lc.stroke();paintAll(t)};
  const D={N:[0,1,5.57,10.3],NE:[-1,1,6.08,40.9],E:[-1,0,4.92,7.5],SE:[-1,-1,2.9,3.4],S:[0,-1,5.81,5.4],SW:[1,-1,6.48,19.6],W:[1,0,5.7,9.5],NW:[1,1,5.26,3.5]},names={N:'North',NE:'Northeast',E:'East',SE:'Southeast',S:'South',SW:'Southwest',W:'West',NW:'Northwest'};
  const set=n=>{const q=D[n],l=Math.hypot(q[0],q[1]);tx=q[0]/l*u0;ty=q[1]/l*u0;speed=q[2]/6.08;$$('[data-w]',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===n));$('.read',box).textContent=`${names[n]} wind: ${q[2].toFixed(1)} m/s on average, blowing ${q[3]}% of the time.`};
  $$('[data-w]',box).forEach(b=>b.onclick=()=>{set(b.dataset.w);if(calm){for(let i=0;i<500;i++)sim();paintAll(0)}});set('SW');ux=tx;uy=ty;for(let k=0;k<9;k++)for(let i=0;i<N;i++)A[k][i]=eq(k,1,ux,uy);
  for(let i=0;i<(calm?700:120);i++)sim();new ResizeObserver(size).observe(cv);runner(cv,step);window.windSim={sim,U,V,N,set,step}}

function park(box){
  const F=window.FLOW.park,cv=$('canvas',box),g=cv.getContext('2d'),W=F.w,H=F.h,A=H/W,floors=['B2','B3','B4'],ach={day:[16.75,11.76,3.98],fire:[38.75,27.39,9.12]},goal={day:6,fire:10};let mode='day',t0=0,d=1,s=1,off=[],small=false;
  const L=floors.map(n=>{const v=bytes(F[n][0]),a=bytes(F[n][1]),c=canvas(W,H),x=c.getContext('2d'),im=x.createImageData(W,H);for(let i=0;i<W*H;i++)if(v[i]){const q=hot(.12+.95*Math.pow((v[i]-1)/254,.8));im.data.set([q[0],q[1],q[2],255],i*4)}x.putImageData(im,0,0);const ok=[];for(let i=0;i<v.length;i++)if(v[i]>14)ok.push(i);return{v,a,c,ok,p:[],smoke:[]}});
  const born=l=>{const i=l.ok[Math.random()*l.ok.length|0];return{x:i%W,y:i/W|0,a:1+Math.random()*3,h:[]}};
  const crowd=()=>L.forEach((l,k)=>{const n=Math.round(ach[mode][k]*(mode==='day'?1:.75)*(small?9:20));while(l.p.length<n)l.p.push(born(l));l.p.length=n});
  const xf=(k,x,y)=>{const u=x/W,v=y/W;return[off[k][0]+(u*.92+v*.42)*s,off[k][1]+(v*.42-u*.13+.13)*s]};
  const size=()=>{d=fitC(cv);const w=cv.width;small=cv.clientWidth<760;if(small){s=w/1.31;off=[0,1,2].map(k=>[0,(34*d)+k*(.51*s+44*d)])}else{s=w*.445;off=[0,1,2].map(k=>[w*.012+k*w*.2,12*d+k*s*.27])}crowd();draw(0)};
  const FIRE=[.51*W,.60*W];
  const slab=k=>{const e=9*d;for(const[z,c]of[[e,'#00231a'],[e*.5,'#0b5a41'],[0,'#0a4a37']]){g.beginPath();F.o.forEach((q,i)=>{const p=xf(k,q[0]*W,q[1]*W);g[i?'lineTo':'moveTo'](p[0],p[1]+z)});g.closePath();g.fillStyle=c;g.fill()}
    g.save();g.setTransform(.92*s/W,-.13*s/W,.42*s/W,.42*s/W,off[k][0],off[k][1]+.13*s);g.imageSmoothingQuality='high';g.drawImage(L[k].c,0,0);g.restore()};
  function draw(t){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);const el=mode==='fire'?Math.min(180,(t-t0)*9):0;
    for(const k of small?[0,1,2]:[2,1,0]){const l=L[k];slab(k);g.lineCap='round';g.lineWidth=1.5*d;g.strokeStyle='rgba(255,255,255,.85)';g.beginPath();for(const p of l.p){if(p.h.length<2)continue;p.h.forEach((q,i)=>g[i?'lineTo':'moveTo'](q[0],q[1]))}g.stroke();
      if(k===2&&mode==='fire'){for(const q of l.smoke){const c=xf(k,q.x,q.y),r=q.r*s/W;g.fillStyle=`rgba(${q.c},${q.c},${q.c+6},${.17*q.o})`;g.beginPath();g.ellipse(c[0],c[1]-q.z*d,r*1.25,r*.8,0,0,7);g.fill()}
        const c=xf(k,...FIRE),f=.8+.2*Math.sin(t*14);for(const[r,col]of[[17,'rgba(239,59,70,.35)'],[9,'#ef3b46'],[4.5,'#ffd9a0']]){g.fillStyle=col;g.beginPath();g.ellipse(c[0],c[1]-4*d,r*d*f,r*d*f*.85,0,0,7);g.fill()}}
      // reading
      const a=ach[mode][k],ok=a>=goal[mode],X=small?2*d:off[k][0]+2*d,Y=small?off[k][1]-26*d+.0:off[k][1]+s*.40;g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#fff';
      if(small){g.font=`700 ${17*d}px "B612",Verdana,sans-serif`;g.fillText(`${floors[k]}: ${a} air changes an hour`,X,Y+14*d);g.font=`400 ${15*d}px "Instrument Sans",sans-serif`;g.fillStyle=ok?'#bfe3d3':'#ffb3b8';g.fillText(ok?`Clears the target of ${goal[mode]}`:`Misses the target of ${goal[mode]}`,X,Y+34*d)}
      else{g.font=`700 ${Math.max(26,cv.clientWidth*.03)*d}px "B612",Verdana,sans-serif`;g.fillText(floors[k],X,Y);const f=16*d;g.font=`400 ${f}px "Instrument Sans",sans-serif`;g.fillStyle='#d3e8df';g.fillText(`${a} air changes an hour`,X,Y+f*1.5);g.fillStyle=ok?'#bfe3d3':'#ffb3b8';g.font=`600 ${f}px "Instrument Sans",sans-serif`;g.fillText(ok?`Clears the target of ${goal[mode]}`:`Misses the target of ${goal[mode]}`,X,Y+f*2.85)}}
    if(mode==='fire'){const r=$('.read',box),x=el<180?`${Math.round(el)} seconds after a car fire starts on B4. Smoke spreads faster than the air is replaced.`:'180 seconds: smoke control switches on. In all three fire cases, the limits had already been passed.';if(r.textContent!==x)r.textContent=x}}
  const mv=(l,q,dt,sp)=>{const i=(q.y|0)*W+(q.x|0),v=l.v[i];if(!v)return false;const a=l.a[i]/64*6.28319,k=(.12+(v-1)/254)*sp*dt;q.x+=Math.cos(a)*k;q.y+=Math.sin(a)*k;return q.x>0&&q.y>0&&q.x<W-1&&q.y<H-1};
  const step=(dt,t)=>{if(!t0&&mode==='fire')t0=t;L.forEach((l,k)=>{const sp=34+ach[mode][k]*(mode==='day'?2.6:1.3);for(const p of l.p){p.a-=dt;if(p.a<0||!mv(l,p,dt,sp)){Object.assign(p,born(l));continue}p.h.push(xf(k,p.x,p.y));if(p.h.length>9)p.h.shift()}});
    if(mode==='fire'){const l=L[2];if(l.smoke.length<230&&Math.random()<dt*22)l.smoke.push({x:FIRE[0]+Math.random()*4,y:FIRE[1]+Math.random()*4,r:5,z:3,o:0,c:120+Math.random()*90|0,b:Math.random()*6.28});for(const q of l.smoke){q.o=Math.min(1,q.o+dt*.8);q.r=Math.min(30,q.r+dt*1.9);q.z=Math.min(16,q.z+dt*4);q.b+=(Math.random()-.5)*dt*5;const x=q.x+Math.cos(q.b)*dt*7,y=q.y+Math.sin(q.b)*dt*7;if(l.v[(y|0)*W+(x|0)]){q.x=x;q.y=y}else q.b+=2}}
    draw(t)};
  const day='Everyday mode. More lines means more fresh air: the two upper floors are flooded with it, and B4 is starved.';
  $$('[data-m]',box).forEach(b=>b.onclick=()=>{mode=b.dataset.m;t0=0;L[2].smoke=[];$$('[data-m]',box).forEach(x=>x.setAttribute('aria-pressed',x===b));$('.read',box).textContent=day;crowd();if(calm){if(mode==='fire'){t0=1;for(let i=0;i<900;i++)step(.05,1+i*.05)}else draw(0)}});
  $('.read',box).textContent=day;new ResizeObserver(size).observe(cv);if(calm)for(let i=0;i<12;i++)step(.05,0);runner(cv,step);window.parkSim={step,L}}
/* ================= the district: a 3D model with wind running through its streets =================
   Buildings and ground come from the original solid. The wind is a simplified flat simulation solved
   beforehand for eight directions on the same buildings, blended as the slider turns. */
function city(box){
  const T=THREE,D=window.CITY,cv=$('canvas',box),R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,1.8));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.5,900);S.fog=new T.Fog(0x00392a,190,430);
  S.add(new T.HemisphereLight(0xffffff,0x3f8a70,1.5));const sun=new T.DirectionalLight(0xfff1dc,2.6);sun.position.set(-70,95,60);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-105,right:105,top:75,bottom:-75,near:10,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;S.add(sun);
  const G=new Uint16Array(bytes(D.g).buffer),gh=(x,y)=>{const u=clamp(x+100,0,199.99)/2,v=clamp(y+100,0,199.99)/2,i=u|0,j=v|0,a=u-i,b=v-j,o=j*101+i;return((G[o]*(1-a)+G[o+1]*a)*(1-b)+(G[o+101]*(1-a)+G[o+102]*a)*b)/3200};
  // buildings
  const q=new Uint16Array(bytes(D.v).buffer),n=q.length/3,pos=new Float32Array(n*3),col=new Float32Array(n*3),lo=new T.Color(0x9fc4b5),hi=new T.Color(0xfbf8f2),c=new T.Color();
  for(let i=0;i<n;i++){const x=q[i*3]/320-100,y=q[i*3+1]/320-100,z=q[i*3+2]/3200;pos[i*3]=x;pos[i*3+1]=z-.08;pos[i*3+2]=-y;c.copy(lo).lerp(hi,clamp((z-gh(x,y))/6));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(pos,3));bg.setAttribute('color',new T.BufferAttribute(col,3));bg.setIndex(new T.BufferAttribute(new(D.w===2?Uint16Array:Uint32Array)(bytes(D.i).buffer),1));
  const town=new T.Mesh(bg,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85,side:T.DoubleSide}));town.castShadow=town.receiveShadow=true;S.add(town);
  // ground disc, painted with air speed
  const RR=99,rings=70,arcs=160,gp=[],uv=[],gi=[];for(let r=0;r<=rings;r++)for(let a=0;a<=arcs;a++){const t=a/arcs*Math.PI*2,x=Math.cos(t)*RR*r/rings,y=Math.sin(t)*RR*r/rings;gp.push(x,gh(x,y),-y);uv.push(x/200+.5,y/200+.5);if(r<rings&&a<arcs){const o=r*(arcs+1)+a;gi.push(o,o+arcs+1,o+1,o+1,o+arcs+1,o+arcs+2)}}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gg.setIndex(gi);gg.computeVertexNormals();
  const TX=256,tile=canvas(TX,TX),tc=tile.getContext('2d'),im=tc.createImageData(TX,TX),tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const land=new T.Mesh(gg,new T.MeshStandardMaterial({map:tex,roughness:1,side:T.DoubleSide}));land.receiveShadow=true;S.add(land);
  const wp=[],wi=[];for(let a=0;a<=arcs;a++){const t=a/arcs*Math.PI*2,x=Math.cos(t)*RR,y=Math.sin(t)*RR;wp.push(x,gh(x,y),-y,x,-4,-y);if(a<arcs){const o=a*2;wi.push(o,o+1,o+2,o+2,o+1,o+3)}}
  const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wp,3));wg.setIndex(wi);wg.computeVertexNormals();S.add(new T.Mesh(wg,new T.MeshStandardMaterial({color:0x0b5a41,roughness:1,side:T.DoubleSide})));
  // three chevrons on the rim show where the wind comes from
  const ar=new T.Group(),sh=new T.Shape([[0,0],[-9,8],[-9,3.6],[-4.6,0],[-9,-3.6],[-9,-8]].map(p=>new T.Vector2(...p))),am=[0,1,2].map(i=>{const m=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color:0xffffff,transparent:true,side:T.DoubleSide,fog:false,depthTest:false}));m.renderOrder=9;m.rotation.x=-Math.PI/2;m.position.set(i*-7,11,0);ar.add(m);return m});S.add(ar);
  // wind field: eight solved directions, turned and blended
  const FD=new Int8Array(bytes(D.f).buffer),W=D.fw,H=D.fh,N=W*H,U=new Float32Array(N),V=new Float32Array(N);
  const field=a=>{const p=((a/(Math.PI/4))%8+8)%8,i=Math.floor(p)%8,j=(i+1)%8,t=p-Math.floor(p),rot=(k,s)=>{const o=k*2*N,c=Math.cos(s),d=Math.sin(s);return[o,o+N,c,d]};
    const[A,A2,c1,s1]=rot(i,t*Math.PI/4),[B,B2,c2,s2]=rot(j,(t-1)*Math.PI/4);for(let k=0;k<N;k++){const a=FD[A+k],b=FD[A2+k],e=FD[B+k],f=FD[B2+k];U[k]=((a*c1-b*s1)*(1-t)+(e*c2-f*s2)*t)/40;V[k]=((a*s1+b*c1)*(1-t)+(e*s2+f*c2)*t)/40}};
  let fx=1,fy=0;const out=[0,0],vel=(x,y)=>{const u=x+96-.5,v=y+52-.5;const e=Math.min(clamp((96-Math.abs(x))/10),clamp((y+52)/10),clamp((44-y)/10));if(e<=0){out[0]=fx;out[1]=fy;return out}
    const i=clamp(u|0,0,W-2),j=clamp(v|0,0,H-2),a=clamp(u-i),b=clamp(v-j),o=j*W+i,g=X=>(X[o]*(1-a)+X[o+1]*a)*(1-b)+(X[o+W]*(1-a)+X[o+W+1]*a)*b;out[0]=mix(fx,g(U),e);out[1]=mix(fy,g(V),e);return out};
  const paintGround=()=>{for(let j=0;j<TX;j++)for(let i=0;i<TX;i++){const s=vel(i/TX*200-100,100-j/TX*200),c=hot(Math.pow(Math.hypot(s[0],s[1])/2.6,.95)),o=(j*TX+i)*4;im.data[o]=c[0]*.9;im.data[o+1]=c[1]*.9;im.data[o+2]=c[2]*.9;im.data[o+3]=255}tc.putImageData(im,0,0);tex.needsUpdate=true};
  // streaks
  const M=innerWidth<700?700:1700,Q=11,px=new Float32Array(M*Q*3),life=new Float32Array(M),lp=new Float32Array(M*(Q-1)*6),lc=new Float32Array(M*(Q-1)*6),sp=new Float32Array(M),lift=new Float32Array(M);
  const born=m=>{let x,y;do{x=Math.random()*190-95;y=m%4?Math.random()*92-50:Math.random()*190-95}while(x*x+y*y>94*94);lift[m]=.35+Math.random()*1.1;const z=gh(x,y)+lift[m];for(let k=0;k<Q;k++){px[(m*Q+k)*3]=x;px[(m*Q+k)*3+1]=z;px[(m*Q+k)*3+2]=-y}life[m]=1+Math.random()*4};
  for(let m=0;m<M;m++)born(m);
  const lg=new T.BufferGeometry(),la=new T.BufferAttribute(lp,3),lb=new T.BufferAttribute(lc,3);la.setUsage(T.DynamicDrawUsage);lb.setUsage(T.DynamicDrawUsage);lg.setAttribute('position',la);lg.setAttribute('color',lb);const ln=new T.LineSegments(lg,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));ln.frustumCulled=false;S.add(ln);
  const flow=dt=>{for(let m=0;m<M;m++){const o=m*Q*3;life[m]-=dt;const x=px[o],y=-px[o+2],s=vel(x,y),v=Math.hypot(s[0],s[1]);if(life[m]<0||v<.03||x*x+y*y>97*97){born(m);sp[m]=0;continue}
      px.copyWithin(o+3,o,o+(Q-1)*3);const X=x+s[0]*dt*13,Y=y+s[1]*dt*13;px[o]=X;px[o+1]=gh(X,Y)+lift[m];px[o+2]=-Y;sp[m]=mix(sp[m],1,.08);
      for(let k=0;k<Q-1;k++){const a=(m*(Q-1)+k)*6,b=o+k*3;for(let z=0;z<6;z++)lp[a+z]=px[b+z];const f=(1-k/(Q-1))*sp[m]*clamp(life[m])*clamp(.3+v*.55),r=v>1.5?1:.86,h=v>1.5?.72:1,l=v>1.5?.7:.95;lc[a]=f*r;lc[a+1]=f*h;lc[a+2]=f*l;const g=f*(1-1/(Q-k));lc[a+3]=g*r;lc[a+4]=g*h;lc[a+5]=g*l}}la.needsUpdate=lb.needsUpdate=true};
  // camera: yaw, pitch, distance, target
  const views={sky:[.42,.5,205,0,3,2],top:[0,1.5,265,0,0,4],street:[-1.02,.085,44,6,6.2,9]},st={y:.42,p:.5,d:205,x:0,h:3,z:2},to={...st};let idle=true,ang=0,want=0,drawn=9,dead=0,narrow=1;
  const pick=n=>{const v=views[n];[to.y,to.p,to.d,to.x,to.h,to.z]=v;to.y+=Math.round((st.y-to.y)/6.2832)*6.2832;idle=n!=='top';$$('[data-v]',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n))};
  $$('[data-v]',box).forEach(b=>b.onclick=()=>{pick(b.dataset.v);calm&&one()});
  const turn=()=>{fx=Math.cos(ang);fy=Math.sin(ang);field(ang);paintGround();ar.rotation.y=ang;ar.position.set(-fx*76,0,fy*50);drawn=ang};
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;narrow=clamp(1.75/cam.aspect,1,1.42);cam.updateProjectionMatrix();render(0)};
  const render=dt=>{const k=calm?1:1-Math.exp(-dt*3.4);if(idle&&!calm)to.y+=dt*.035;for(const n in st)st[n]=mix(st[n],to[n],k||0);const d=st.d*(st.d>90?narrow:1);S.fog.near=d+15;S.fog.far=d+260;cam.position.set(st.x+Math.sin(st.y)*Math.cos(st.p)*d,st.h+Math.sin(st.p)*d,st.z+Math.cos(st.y)*Math.cos(st.p)*d);cam.lookAt(st.x,st.h,st.z);
    if(Math.abs(want-ang)>.002){ang=mix(ang,want,calm?1:clamp(dt*7));if(Math.abs(want-ang)<=.002)ang=want;turn()}
    dead+=dt;am.forEach((m,i)=>m.material.opacity=calm?.9:.35+.65*Math.max(0,Math.sin(dead*4+i*.9)));R.render(S,cam)};
  const one=()=>{render(1);for(let i=0;i<60;i++)flow(.03);render(1)};
  const r=$('input',box);r.oninput=()=>{want=r.value/180*Math.PI;calm&&one()};
  let dr=null;cv.addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY];idle=false;try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(!dr)return;to.y-=(e.clientX-dr[0])*.006;to.p=clamp(to.p+(e.clientY-dr[1])*.005,.06,1.52);dr=[e.clientX,e.clientY];calm&&one()});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>dr=null);
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[.2,0],ArrowRight:[-.2,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(k){e.preventDefault();idle=false;to.y+=k[0];to.p=clamp(to.p+k[1],.06,1.52);calm&&one()}});
  turn();R.shadowMap.needsUpdate=true;for(let i=0;i<60;i++)flow(.03);box.classList.add('live');size();new ResizeObserver(size).observe(cv);runner(cv,dt=>{flow(dt);render(dt)});window.citySim={render,flow,R}}
const flow=(id,f)=>{const b=$(id);b&&near(b,()=>load(here+'flows.js').then(()=>f(b)).catch(()=>b.classList.add('flatpic')))};flow('#park',park);flow('#wind',wind);
{const c=$('#city');c&&near(c,()=>lib().then(()=>load(here+'city.js')).then(()=>city(c)).catch(e=>{console.warn(e);c.classList.add('flatpic')}))}
})();
