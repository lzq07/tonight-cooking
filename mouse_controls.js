/* 第一人称厨房：WASD 行走、鼠标视角、左键操作。此源码内嵌在 index.html。 */
var roam={x:-2.8,z:3.4,tx:-2.8,tz:3.4,yaw:0,pitch:.62,zoom:1.14,held:null,object:null,queued:null,gotTomato:false,gotEgg:false,mouseX:640,mouseY:360,dragged:false,locked:false,cutN:0,cutTravel:0};
var pickObjects=[
 {id:'tomato',label:'拿起番茄',x:-5.25,y:1.39,z:1.38},
 {id:'egg',label:'拿起鸡蛋',x:-2.56,y:1.17,z:1.84},
 {id:'board',label:'案板 / 下刀',x:-3.7,y:.955,z:.82},
 {id:'bowl',label:'碗 / 打蛋',x:-1.5,y:1.11,z:.92},
 {id:'stove',label:'炒锅 / 翻炒',x:2.95,y:1.4,z:.93},
 {id:'dial',label:'火力旋钮',x:1.39,y:1.02,z:2.38},
 {id:'salt',label:'盐罐',x:3.76,y:1.18,z:2.18},
 {id:'sugar',label:'糖罐',x:4.32,y:1.18,z:2.18},
 {id:'spoon',label:'尝一口',x:2.85,y:.98,z:2.49},
 {id:'plate',label:'装盘',x:5.55,y:1.07,z:2.01}
];
function allowed(o){var p=S.phase;
 if(p==='intro')return (!roam.gotTomato&&o.id==='tomato')||o.id==='board';
 if(p==='cut')return o.id==='board';
 if(p==='beat')return (!roam.gotEgg&&o.id==='egg')||o.id==='bowl';
 if(p==='egg'&&S.eggRemoved&&o.id==='board')return !S.carry;
 if(p==='heat'||p==='egg'||p==='tomato'||p==='combine')return o.id==='dial'||o.id==='stove';
 if(p==='season')return ['salt','sugar','spoon','plate'].indexOf(o.id)>=0;
 return p==='plate'&&o.id==='plate';
}
function screenOf(o){return window.__scene3d&&window.__scene3d.project([o.x,o.y,o.z]);}
function nearby(o){return Math.hypot(roam.x-o.x,roam.z-o.z)<2.7;}
function nextObjective(){var p=S.phase,id=p==='intro'?(roam.gotTomato?'board':'tomato'):p==='cut'?'board':p==='beat'?(roam.gotEgg?'bowl':'egg'):p==='heat'?(S.fire===0?'dial':'stove'):p==='egg'||p==='tomato'||p==='combine'?'stove':p==='season'?(S.season.salt<35?'salt':S.season.sugar<22?'sugar':!S.season.msg?'spoon':'plate'):'plate';return pickObjects.find(function(o){return o.id===id;});}
function doObject(o){var p=S.phase;
 if(o.id==='tomato'&&p==='intro'){roam.gotTomato=true;flash('拿起番茄：走到案板前放下');return;}
 if(o.id==='board'&&p==='intro'){if(!roam.gotTomato){flash('先拿起番茄');return;}roam.gotTomato=false;setPhase('cut');flash('瞄准番茄，按住左键向下划四刀');return;}
 if(o.id==='board'&&p==='cut'){if(pieces().length>=5){setPhase('beat');flash('拿起鸡蛋，再到碗边搅拌');}else flash('至少切成五块');return;}
 if(o.id==='egg'&&p==='beat'){roam.gotEgg=true;flash('拿起鸡蛋，按住碗搅拌');return;}
 if(o.id==='bowl'&&p==='beat'){if(!roam.gotEgg){flash('先拿起鸡蛋');return;}if(S.beatQ!==null){roam.gotEgg=false;S.carry='eggBowl';setPhase('heat');flash('端起蛋液碗，热锅后左键点锅倒入');}else flash('按住碗，绿区时松手');return;}
 if(o.id==='dial'&&['heat','egg','tomato','combine'].indexOf(p)>=0){S.fire=(S.fire+1)%5;flash('火力：'+FIRE_NAME[S.fire]);return;}
 if(o.id==='stove'&&p==='heat'){if(T()<150){flash('蛋液还在手中，等锅温达到 150℃ 再倒入');return;}S.carry=null;setPhase('egg');flash('蛋液下锅；拖动锅翻炒，熟后点锅盛出');return;}
 if(o.id==='board'&&p==='egg'&&S.eggRemoved){S.carry='tomatoes';flash('已拿起番茄块，走到锅边点击投料');return;}
 if(o.id==='stove'&&p==='egg'){
  if(!S.eggRemoved){
   if(S.egg.D<55){flash('蛋液还没凝住');return;}
   S.egg.inPan=false;S.eggRemoved=true;S.scoopStart=S.t;flash('炒蛋已盛出，回案板取番茄块');return;
  }
  if(S.carry!=='tomatoes'){flash('先回案板取番茄块');return;}
  S.carry=null;setPhase('tomato');flash('番茄入锅，调小火收汁');return;
 }
 if(o.id==='stove'&&p==='tomato'){if(S.tomato.m>88||S.tomato.D<70){flash('还需收汁、炒熟番茄');return;}setPhase('combine');flash('鸡蛋回锅，拖动锅合炒');return;}
 if(o.id==='stove'&&p==='combine'){setPhase('season');flash('离火后取盐与糖，用勺试味');return;}
 if(o.id==='spoon'&&p==='season'){if(!S.tasting){S.tasting=true;S.tasteT=1.2;S.season.msg='';flash('尝一口，等 1.2 秒');}return;}
 if(o.id==='plate'&&p==='season'){setPhase('plate');flash('点击盘子完成上桌');return;}
 if(o.id==='plate'&&p==='plate')setPhase('result');
}
function aimPoint(e){return roam.locked?{x:640,y:360}:pos(e);}
function cursorPick(q){if(!window.__scene3d)return null;var best=null,dist=roam.locked?86:54;
 pickObjects.forEach(function(o){if(!allowed(o))return;var v=screenOf(o);if(!v||v.depth>8)return;var d=Math.hypot(v.x-q.x,v.y-q.y);if(d<dist){best=o;dist=d;}});return best;
}
function cutPosition(q){if(!window.__scene3d)return q.x;
 var a=window.__scene3d.project([-4.19,1.88,.82]),b=window.__scene3d.project([-3.21,1.88,.82]);
 if(!a||!b)return -999;var dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
 if(den<180)return -999;return 355+490*((q.x-a.x)*dx+(q.y-a.y)*dy)/den;
}
function cutLine(n){var x=-3.7+(n-600)/500,top=window.__scene3d.project([x,1.88,.82]),bottom=window.__scene3d.project([x,1.03,.82]);return top&&bottom?{top:top,bottom:bottom}:null;}
function onMouseDown(e){if(e.button!==0)return;
 var q=aimPoint(e);roam.mouseX=q.x;roam.mouseY=q.y;
 if(S.phase==='result'){reset();roam.x=-2.8;roam.z=3.4;roam.yaw=0;roam.pitch=.62;roam.gotTomato=false;roam.gotEgg=false;flash('瞄准番茄并点击');return;}
 if(!roam.locked&&canvas.requestPointerLock){try{var lock=canvas.requestPointerLock();if(lock&&lock.catch)lock.catch(function(){flash('当前浏览器无法锁定鼠标');});}catch(err){flash('当前浏览器无法锁定鼠标');}}
 if(S.phase==='cut'){var n=cutPosition(q),line=cutLine(n);if(n>355&&n<845&&line){var ax=line.bottom.x-line.top.x,ay=line.bottom.y-line.top.y,t=clamp(((q.x-line.top.x)*ax+(q.y-line.top.y)*ay)/(ax*ax+ay*ay),0,1),d=Math.hypot(q.x-line.top.x-t*ax,q.y-line.top.y-t*ay);if(d<(roam.locked?80:38)&&t<.32){roam.held='cut';roam.cutN=n;roam.cutY=q.y;roam.cutX=q.x;roam.cutTravel=0;return;}}}
 var o=cursorPick(q);if(!o){flash('用 WASD 靠近物件，把准星对准目标再点左键');return;}
 if(!nearby(o)){flash('距离'+o.label+'太远，用 WASD 走近');return;}
 roam.object=o;roam.held=o.id;
 if(o.id==='bowl'&&S.phase==='beat'&&roam.gotEgg&&S.beatQ===null){S.beatStarted=true;S.beatHeld=true;S.whiskMotion=0;roam.lastWhiskDirection=null;flash('按住左键，移动鼠标让筷子在碗里搅拌');return;}
 if(o.id==='salt'||o.id==='sugar'){keys[o.id==='salt'?'1':'2']=true;flash('按住'+o.label+'，松开停止');return;}
 if(o.id==='stove'&&['egg','tomato','combine'].indexOf(S.phase)>=0){roam.held='stir';roam.dragged=false;return;}
 doObject(o);
}
function onMouseMove(e){var mx=e.movementX||0,my=e.movementY||0;
 if(roam.held==='bowl'&&S.beatHeld){
  if(!roam.locked){var cursor=pos(e);mx=cursor.x-roam.mouseX;my=cursor.y-roam.mouseY;roam.mouseX=cursor.x;roam.mouseY=cursor.y;}
  if(Math.hypot(mx,my)<1)return;
  var direction=Math.atan2(my,mx);
  if(roam.lastWhiskDirection!==null){
   var delta=direction-roam.lastWhiskDirection,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
   if(Math.abs(turn)<1.8){S.whiskAngle+=turn;S.beat=Math.min(100,S.beat+Math.abs(turn)*4.4);S.whiskMotion=Math.min(1,Math.abs(turn)*4);}
  }
  roam.lastWhiskDirection=direction;return;
 }
 if(roam.held==='cut'){var q=roam.locked?null:pos(e);roam.cutTravel+=roam.locked?my:(q.y-roam.cutY-roam.cutTravel);var line=cutLine(roam.cutN),needed=line?Math.max(22,(line.bottom.y-line.top.y)*.42):34;
  S.cutStroke=clamp(roam.cutTravel/needed,0,1);
  if((roam.locked||Math.abs(q.x-roam.cutX)<68)&&roam.cutTravel>needed){tryCut(roam.cutN);roam.held='cutDone';}return;}
 if(roam.held==='stir'){if(Math.hypot(mx,my)>3||(!roam.locked&&Math.hypot(pos(e).x-roam.mouseX,pos(e).y-roam.mouseY)>8)){roam.dragged=true;keys[' ']=true;S.stir=1;}return;}
 if(roam.locked){roam.yaw=(roam.yaw-mx*.004+Math.PI*3)%(Math.PI*2)-Math.PI;roam.pitch=clamp(roam.pitch+my*.003,-.3,1.05);}else{var q=pos(e);roam.mouseX=q.x;roam.mouseY=q.y;}
}
function onMouseUp(){if(roam.held==='stir'&&!roam.dragged&&roam.object)doObject(roam.object);
 if(roam.held==='bowl'&&S.beatHeld){if(S.beat>=72){onRelease(' ');flash('蛋液打好了，再点碗继续');}else{S.beatHeld=false;flash('蛋黄还未打散，继续画圈');}}
 keys['1']=false;keys['2']=false;keys[' ']=false;roam.held=null;roam.object=null;roam.cutTravel=0;
}
function updateRoam(dt){if(!window.__scene3d)return;
 var f=(keys.w?1:0)-(keys.s?1:0),r=(keys.d?1:0)-(keys.a?1:0),len=Math.hypot(f,r);
 if(len){var speed=3.25*Math.min(dt,.05)/len,si=Math.sin(roam.yaw),co=Math.cos(roam.yaw);
  roam.x=clamp(roam.x+(-si*f+co*r)*speed,-5.9,5.9);
  // The counter front is at z=2.78. Leave clearance for the player's body.
  roam.z=clamp(roam.z+(-co*f-si*r)*speed,3.05,4.8);
 }roam.tx=roam.x;roam.tz=roam.z;
}
if(canvas.addEventListener){canvas.addEventListener('pointerdown',onMouseDown);canvas.addEventListener('pointermove',onMouseMove);canvas.addEventListener('contextmenu',function(e){if(e.preventDefault)e.preventDefault();});canvas.addEventListener('wheel',function(e){roam.zoom=clamp(roam.zoom*(e.deltaY<0?1.08:.92),.72,1.45);if(e.preventDefault)e.preventDefault();},{passive:false});}
if(window.addEventListener)window.addEventListener('pointerup',onMouseUp);
if(document.addEventListener)document.addEventListener('pointerlockchange',function(){roam.locked=document.pointerLockElement===canvas;});
