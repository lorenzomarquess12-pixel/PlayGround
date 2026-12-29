import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');
app.innerHTML=`<canvas id=c></canvas><div id=vignette></div><div id=damage></div>
<div id=hud><div id=logo>LAST<span>NIGHT</span></div><div id=stats><div><b id=healthText>100</b><small>HEALTH</small><div class=bar><i id=healthBar></i></div></div><div><b id=ammoText>12 / 48</b><small>AMMO</small></div><div><b id=waveText>WAVE 1</b><small id=scoreText>0 KILLS</small></div></div></div>
<div id=crosshair><i></i><i></i><i></i><i></i></div><div id=message></div>
<div id=menu><div class=eyebrow>THE DEAD WALK</div><h1>LAST<br><em>NIGHT</em></h1><p>Survive the swarm. Move fast. Save the last bullet.</p><button id=start>ENTER THE NIGHT</button><div class=controls>WASD / ARROWS <b>MOVE</b> &nbsp;&nbsp; MOUSE <b>AIM</b> &nbsp;&nbsp; CLICK <b>SHOOT</b><br>R <b>RELOAD</b> &nbsp;&nbsp; SHIFT <b>SPRINT</b></div></div>
<div id=gameover><div class=eyebrow>CONNECTION LOST</div><h1>YOU DID<br><em>DIE</em></h1><p id=final>0 KILLS SURVIVED</p><button id=restart>TRY AGAIN</button></div>
<div id=touch><div id=stick><i></i></div><button id=shootBtn>FIRE</button></div>`;

const canvas=document.querySelector('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x090a0b); scene.fog=new THREE.FogExp2(0x090a0b,.018);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.05,160); camera.position.set(0,1.7,8);
scene.add(new THREE.HemisphereLight(0x6c7d91,.08,.42));
const moon=new THREE.DirectionalLight(0xbad1e8,1.8); moon.position.set(-12,18,8); moon.castShadow=true; moon.shadow.mapSize.set(1024,1024); scene.add(moon);
const red=new THREE.PointLight(0xff2b12,14,18); red.position.set(0,1,-18); scene.add(red);

// World
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x1a1c1b,roughness:.9})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
const grid=new THREE.GridHelper(100,50,0x343936,0x232624); grid.position.y=.008; scene.add(grid);
const wallMat=new THREE.MeshStandardMaterial({color:0x303431,roughness:.85});
for(let i=0;i<16;i++){const side=i%2?1:-1; const z=(i>>1)*9-45; const x=side*(22+(i%3)); const h=3+Math.random()*4; const wall=new THREE.Mesh(new THREE.BoxGeometry(7,h,1),wallMat);wall.position.set(x,h/2,z);wall.castShadow=wall.receiveShadow=true;scene.add(wall);}
// road markings & wrecks
for(let z=-45;z<45;z+=7){const line=new THREE.Mesh(new THREE.PlaneGeometry(.12,3.5),new THREE.MeshBasicMaterial({color:0x77735f}));line.rotation.x=-Math.PI/2;line.position.set(0,.012,z);scene.add(line)}
for(let i=0;i<7;i++){const car=new THREE.Mesh(new THREE.BoxGeometry(3.2,.8,5.8),new THREE.MeshStandardMaterial({color:i%2?0x18232b:0x3b1d1b,roughness:.65,metalness:.3}));car.position.set(i%2?-8:9,.5,-34+i*11);car.rotation.y=(i%2?-.2:.2);car.castShadow=true;scene.add(car);}

// Weapon
const gun=new THREE.Group();const gunMat=new THREE.MeshStandardMaterial({color:0x151719,metalness:.7,roughness:.28});
const barrel=new THREE.Mesh(new THREE.BoxGeometry(.16,.14,1.1),gunMat); barrel.position.set(.48,-.42,-.9); gun.add(barrel);
const slide=new THREE.Mesh(new THREE.BoxGeometry(.28,.22,.72),gunMat);slide.position.set(.48,-.23,-.65);gun.add(slide);
const grip=new THREE.Mesh(new THREE.BoxGeometry(.22,.55,.28),gunMat);grip.position.set(.48,-.55,-.42);grip.rotation.x=-.18;gun.add(grip);
camera.add(gun);scene.add(camera);

const keys={},enemies=[],particles=[],pickups=[];let running=false,health=100,ammo=12,reserve=48,kills=0,wave=1,gameTime=0,reloading=false,yaw=0,pitch=0,moveX=0,moveZ=0,spawnTimer=0;
document.querySelector('#hud').style.opacity='0';

function zombie(){const g=new THREE.Group(); const skin=new THREE.MeshStandardMaterial({color:0x66705a,roughness:.72});
for(let i=0;i<3;i++){const gore=new THREE.Mesh(new THREE.SphereGeometry(.09+Math.random()*.07,8,6),new THREE.MeshStandardMaterial({color:i%2?0x590707:0x8f1612,roughness:.35}));gore.scale.set(.35,1.8,.18);gore.position.set((Math.random()-.5)*.65,.95+Math.random()*1.2,.27);gore.castShadow=true;g.add(gore)}
const body=new THREE.Mesh(new THREE.BoxGeometry(.85,1.35,.48),skin);body.position.y=1.35;body.castShadow=true;g.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),skin);head.position.y=2.35;head.scale.y=1.12;head.castShadow=true;g.add(head);
for(let i=0;i<5;i++){const wound=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.035,7,5),new THREE.MeshStandardMaterial({color:i%2?0x220202:0x9b1714,roughness:.22,metalness:.05}));wound.position.set((Math.random()-.5)*.55,2.15+Math.random()*.45,.34);wound.scale.set(1,1.8,.25);g.add(wound)}
const jaw=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.18),new THREE.MeshStandardMaterial({color:0x45100d,roughness:.7}));jaw.position.set(.12,2.05,.38);jaw.rotation.z=.32;g.add(jaw);
for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.24,1.25,.25),skin);arm.position.set(s*.62,1.35,.2);arm.rotation.z=s*.18;arm.castShadow=true;g.add(arm);}
for(const s of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.34,1.15,.38),skin);leg.position.set(s*.27,.55,0);leg.castShadow=true;g.add(leg);}
const eyeMat=new THREE.MeshBasicMaterial({color:0xff3b20});for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),eyeMat);eye.position.set(s*.13,2.42,.31);g.add(eye);const socket=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0x120202}));socket.position.set(s*.13,2.42,.28);g.add(socket);eye.position.z=.34}
for(let i=0;i<4;i++){const stream=new THREE.Mesh(new THREE.CylinderGeometry(.018,.035,.3+Math.random()*.35,6),new THREE.MeshStandardMaterial({color:0x70090a,roughness:.25}));stream.position.set((Math.random()-.5)*.38,1.95-Math.random()*.25,.38);stream.rotation.z=(Math.random()-.5)*.35;g.add(stream)}
const a=Math.random()*Math.PI*2,r=24+Math.random()*12;g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.userData={hp:2+Math.floor(wave/3),speed:.045+Math.min(wave*.006,.03),phase:Math.random()*6};scene.add(g);enemies.push(g)}

function spawnWave(){document.querySelector('#waveText').textContent=`WAVE ${wave}`;for(let i=0;i<5+wave*2;i++)setTimeout(zombie,i*180)}
function shoot(){if(!running||reloading)return;if(ammo<=0){reload();return}ammo--;document.querySelector('#ammoText').textContent=`${ammo} / ${reserve}`;gun.position.z=.08;setTimeout(()=>gun.position.z=0,50);
scene.traverse(o=>{if(o.isPointLight&&o===red){} });
const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);let best=null,dist=999;
for(const z of enemies){if(!z.parent)continue;const d=ray.ray.distanceToPoint(z.position.clone().add(new THREE.Vector3(0,1.2,0)));if(d<1.05&&z.position.distanceTo(camera.position)<dist){best=z;dist=z.position.distanceTo(camera.position)}}
if(best){best.userData.hp--;for(let i=0;i<7;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.025,4,4),new THREE.MeshBasicMaterial({color:i%3?0x9b0d09:0x2c0504}));p.position.copy(best.position).add(new THREE.Vector3(0,1.4,0));p.userData.v=new THREE.Vector3((Math.random()-0.5)*.16,Math.random()*.11,(Math.random()-0.5)*.16);p.userData.life=1;scene.add(p);particles.push(p)}if(best.userData.hp<=0){kills++;const pos=best.position.clone();scene.remove(best);enemies.splice(enemies.indexOf(best),1);document.querySelector('#scoreText').textContent=`${kills} KILLS`;if(kills%7===0){health=Math.min(100,health+15);updateHealth()}}}
}
function reload(){if(reloading||ammo===12||reserve<=0)return;reloading=true;document.querySelector('#message').textContent='RELOADING';setTimeout(()=>{const n=Math.min(12-ammo,reserve);ammo+=n;reserve-=n;reloading=false;document.querySelector('#ammoText').textContent=`${ammo} / ${reserve}`;document.querySelector('#message').textContent=''},900)}
function updateHealth(){document.querySelector('#healthText').textContent=Math.ceil(health);document.querySelector('#healthBar').style.width=health+'%'}

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR')reload()});addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousemove',e=>{if(running&&document.pointerLockElement===canvas){yaw-=e.movementX*.002;pitch-=e.movementY*.002;pitch=Math.max(-1.25,Math.min(.8,pitch))}});
canvas.addEventListener('click',()=>{if(running)canvas.requestPointerLock()});addEventListener('mousedown',e=>{if(e.button===0&&running)shoot()});

function setRunning(v){running=v;document.querySelector('#menu').classList.toggle('hidden',v);document.querySelector('#hud').style.opacity=v?'1':'0';document.querySelector('#crosshair').style.opacity=v?'1':'0';document.querySelector('#gameover').classList.remove('show');if(v){canvas.requestPointerLock();spawnWave()}}
document.querySelector('#start').onclick=()=>startGame();document.querySelector('#restart').onclick=()=>location.reload();
function startGame(){health=100;ammo=12;reserve=48;kills=0;wave=1;gameTime=0;updateHealth();document.querySelector('#ammoText').textContent='12 / 48';setRunning(true)}

function damage(){health-=7;updateHealth();document.querySelector('#damage').classList.add('flash');setTimeout(()=>document.querySelector('#damage').classList.remove('flash'),120);if(health<=0){running=false;document.exitPointerLock?.();document.querySelector('#final').textContent=`${kills} KILLS · WAVE ${wave}`;document.querySelector('#gameover').classList.add('show')}}

// Touch
let stickVector={x:0,y:0},stickTouch=null;
const stick=document.querySelector('#stick'),stickBase=stick.parentElement;
stickBase.addEventListener('touchstart',e=>{stickTouch=e.changedTouches[0].identifier},{passive:true});stickBase.addEventListener('touchmove',e=>{const t=[...e.changedTouches].find(x=>x.identifier===stickTouch);if(!t)return;const r=stickBase.getBoundingRect(),dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.width/2),l=Math.min(42,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);stickVector={x:Math.cos(a)*l/42,y:Math.sin(a)*l/42};stick.style.transform=`translate(${Math.cos(a)*l}px,${Math.sin(a)*l}px)`},{passive:false});stickBase.addEventListener('touchend',()=>{stickVector={x:0,y:0};stick.style.transform=''},{passive:true});
document.querySelector('#shootBtn').addEventListener('touchstart',e=>{e.preventDefault();shoot()},{passive:false});

let last=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min(.033,(now-last)/1000);last=now;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera.rotation.set(pitch,yaw,0,'YXZ');
if(running){gameTime+=dt;if(kills>=(wave*7)){wave++;spawnWave()}spawnTimer-=dt;if(spawnTimer<=0&&enemies.length<5+wave*2){zombie();spawnTimer=Math.max(.25,1.1-wave*.07)}
let f=(keys.KeyW||keys.ArrowUp)?1:(keys.KeyS||keys.ArrowDown)?-1:-stickVector.y;let s=(keys.KeyD||keys.ArrowRight)?1:(keys.KeyA||keys.ArrowLeft)?-1:stickVector.x;const sprint=keys.ShiftLeft||keys.ShiftRight?1.7:1;const speed=(sprint*8)*dt;const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));camera.position.addScaledVector(forward,f*speed).addScaledVector(right,s*speed);camera.position.x=Math.max(-21,Math.min(21,camera.position.x));camera.position.z=Math.max(-48,Math.min(48,camera.position.z));
for(const z of [...enemies]){const dir=camera.position.clone().sub(z.position);dir.y=0;const d=dir.length();dir.normalize();z.rotation.y=Math.atan2(dir.x,dir.z);if(d>1.25)z.position.addScaledVector(dir,z.userData.speed);else if(Math.random()<.025)damage();z.userData.phase+=dt*5;z.rotation.z=Math.sin(z.userData.phase)*.025}
for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.position.add(p.userData.v);p.userData.v.y-=.006;p.userData.life-=dt;if(p.userData.life<=0){scene.remove(p);particles.splice(i,1)}}}
renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)});
renderer.setSize(innerWidth,innerHeight,false);animate(performance.now());
