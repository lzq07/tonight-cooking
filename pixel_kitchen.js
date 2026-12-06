/* 今晚自己做 — 原生 WebGL1 高清暖色卡通厨房；构建时内嵌到 index.html。 */
(function(){
'use strict';
if(!document.createElement) return;
var ui=document.getElementById('c'), view=document.createElement('canvas');
view.id='scene3d'; view.width=1280; view.height=720;
view.style.width=ui.style.width||'1280px'; view.style.height=ui.style.height||'720px';
var gl;
try{gl=view.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false});}
catch(e){return;} // 受限设备上退回 2D，不中断本局
if(!gl) return;
function shader(type,src){ var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))return null;return s; }
var vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;varying vec3 v;void main(){gl_Position=vec4(p,1.0);v=c;}');
var fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.0);}');
if(!vs||!fs)return;
var program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
ui.parentNode.insertBefore(view,ui);
gl.useProgram(program);var buffer=gl.createBuffer(),locP=gl.getAttribLocation(program,'p'),locC=gl.getAttribLocation(program,'c');
gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(locP);gl.enableVertexAttribArray(locC);
gl.vertexAttribPointer(locP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(locC,3,gl.FLOAT,false,24,12);
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
var verts=[], zoom=1, cx=0, cz=0, yaw=0, ox=0, oy=0, oz=0, eyeY=2.15, pitch=.62;
function shade(hex){hex=hex.replace('#','');return [parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255];}
function camera(q){var dx=q[0]+ox-cx,dz=q[2]+oz-cz,co=Math.cos(yaw),si=Math.sin(yaw),rx=co*dx-si*dz,forward=-si*dx-co*dz,up=q[1]+oy-eyeY,cp=Math.cos(pitch),sp=Math.sin(pitch);return {right:rx,vertical:cp*up+sp*forward,depth:cp*forward-sp*up};}
function pos(q){var c=camera(q),d=Math.max(.12,c.depth),f=zoom*1.12;return [c.right*f/d*(view.height/view.width),c.vertical*f/d,Math.min(.995,Math.max(-.995,.99-1.98/(d+1)))];}
function project(q){var c=camera(q);if(c.depth<=.15)return null;var f=zoom*1.12/c.depth;return {x:640+c.right*f*360,y:(1-c.vertical*f)*360,depth:c.depth};}
function ground(x,y){var u=((x-640)/360)/(zoom*1.12),v=(1-y/360)/(zoom*1.12),cp=Math.cos(pitch),sp=Math.sin(pitch),den=sp-cp*v;if(den<.05)return null;var depth=eyeY/den,forward=(cp+sp*v)*depth,right=u*depth,co=Math.cos(yaw),si=Math.sin(yaw);return {x:cx+co*right-si*forward,z:cz-si*right-co*forward};}
function tri(a,b,c,color){
 var da=camera(a).depth,db=camera(b).depth,dc=camera(c).depth,near=.16;
 if(Math.min(da,db,dc)>=near){emitTri(a,b,c,color);return;}
 if(Math.max(da,db,dc)<near)return;
 var pts=[a,b,c],depth=[da,db,dc],out=[];
 for(var i=0;i<3;i++){var j=(i+1)%3,inside=depth[i]>=near;
  if(inside)out.push(pts[i]);
  if(inside!==(depth[j]>=near)){var t=(near-depth[i])/(depth[j]-depth[i]);out.push(pts[i].map(function(v,k){return v+(pts[j][k]-v)*t;}));}
 }
 for(var k=1;k+1<out.length;k++)emitTri(out[0],out[k],out[k+1],color);
}
function emitTri(a,b,c,color){var ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
 var nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,d=Math.hypot(nx,ny,nz)||1;
 var light=Math.max(.67,Math.min(1.13,.82+(.27*nx+.73*ny+.31*nz)/d*.29));
 var col=shade(color).map(function(v){return Math.min(1,v*light)});
 [a,b,c].forEach(function(q){var t=pos(q);verts.push(t[0],t[1],t[2],col[0],col[1],col[2]);});}
function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color);}
function box(x,y,z,w,h,d,col){var a=x-w/2,b=x+w/2,lo=y-h/2,hi=y+h/2,f=z+d/2,k=z-d/2;
 quad([a,hi,f],[b,hi,f],[b,hi,k],[a,hi,k],col);
 quad([a,lo,k],[b,lo,k],[b,lo,f],[a,lo,f],col);
 quad([a,lo,f],[b,lo,f],[b,hi,f],[a,hi,f],col);
 quad([b,lo,k],[a,lo,k],[a,hi,k],[b,hi,k],col);
 quad([a,lo,k],[a,lo,f],[a,hi,f],[a,hi,k],col);
 quad([b,lo,f],[b,lo,k],[b,hi,k],[b,hi,f],col);}
function cyl(x,y,z,r,h,col,n){n=n||24;for(var i=0;i<n;i++){var a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;var p=[x+Math.cos(a)*r,y-h/2,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y-h/2,z+Math.sin(b)*r],t=[q[0],y+h/2,q[2]],u=[p[0],y+h/2,p[2]];quad(p,q,t,u,col);tri([x,y+h/2,z],u,t,col);}}
function ring(x,y,z,outer,inner,col){var n=32;for(var i=0;i<n;i++){var a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad([x+Math.cos(a)*inner,y,z+Math.sin(a)*inner],[x+Math.cos(a)*outer,y,z+Math.sin(a)*outer],[x+Math.cos(b)*outer,y,z+Math.sin(b)*outer],[x+Math.cos(b)*inner,y,z+Math.sin(b)*inner],col);}}
function ball(x,y,z,r,col){var lat=10,lon=20;for(var j=0;j<lat;j++){var v0=-Math.PI/2+j*Math.PI/lat,v1=-Math.PI/2+(j+1)*Math.PI/lat;for(var i=0;i<lon;i++){var u=i*2*Math.PI/lon,w=(i+1)*2*Math.PI/lon;function p(v,a){return [x+r*Math.cos(v)*Math.cos(a),y+r*Math.sin(v),z+r*Math.cos(v)*Math.sin(a)];}quad(p(v0,u),p(v0,w),p(v1,w),p(v1,u),col);}}}
function ellipsoid(x,y,z,rx,ry,rz,col){var lat=10,lon=20;for(var j=0;j<lat;j++){var v0=-Math.PI/2+j*Math.PI/lat,v1=-Math.PI/2+(j+1)*Math.PI/lat;for(var i=0;i<lon;i++){var u=i*2*Math.PI/lon,w=(i+1)*2*Math.PI/lon;function p(v,a){return [x+rx*Math.cos(v)*Math.cos(a),y+ry*Math.sin(v),z+rz*Math.cos(v)*Math.sin(a)];}quad(p(v0,u),p(v0,w),p(v1,w),p(v1,u),col);}}}
// Soft silhouettes use a central fill and rounded corner caps.
function softBox(x,y,z,w,h,d,r,col){r=Math.min(r,w/2,d/2);
 box(x,y,z,w-2*r,h,d,col);box(x,y,z,w,h,d-2*r,col);
 for(var sx=-1;sx<=1;sx+=2)for(var sz=-1;sz<=1;sz+=2)cyl(x+sx*(w/2-r),y,z+sz*(d/2-r),r,h,col,8);
}
function kitchen(){
 // 高低错落的出租屋、夜窗、磁砖、灶柜；全部是实际有厚度的网格。
 box(0,-1.22,0,15,.15,10,'#d7a377');box(0,1,-3.62,15,6,.20,'#f4dcc0');box(-7.05,.7,-.1,.18,6,8,'#dfa981');
  box(0,1.10,-3.49,12,1.12,.08,'#edc7ac');for(var tile=-5;tile<=5;tile+=.8)box(tile,1.10,-3.438,.018,1.10,.018,'#fff0d5');
 box(0,-.08,-2.15,12,1.45,2.45,'#83a38b');softBox(0,.74,-1.55,12.1,.21,3.2,.18,'#b87b65');softBox(0,.85,-1.55,11.98,.08,3.07,.16,'#ffe3b5');
 for(var i=-5;i<=5;i+=2){softBox(i,-.18,-.865,1.85,1.05,.09,.045,'#638b79');box(i,-.14,-.815,1.67,.87,.014,'#a7c4a2');softBox(i+.64,-.12,-.79,.20,.12,.08,.04,'#f8d994');}
 for(var k=0;k<8;k++)box(-6+k*1.55,1.08,-3.46,.025,.7,.025,'#ddc6ab');
 softBox(-3.55,2.32,-3.47,2.54,1.96,.12,.06,'#b87d6b');box(-3.55,2.36,-3.40,2.2,1.65,.02,'#9bcbd0');
 box(-3.55,2.36,-3.34,.10,1.7,.05,'#fff0d5');box(-3.55,2.36,-3.34,2.25,.10,.05,'#fff0d5');
 softBox(3.85,2.8,-3.35,2.75,1.1,.58,.15,'#ab7968');box(3.85,2.85,-3.046,2.51,.88,.018,'#f4d6a7');softBox(3.85,2.15,-3.35,2.8,.12,.62,.06,'#bd8870');
 softBox(-5.3,1.05,-2.48,.58,.62,.56,.09,'#77a28b');softBox(-5.3,1.53,-2.48,.8,.13,.8,.08,'#a8cda4');
 // A continuous working counter ends at z=2.78, ahead of the walking aisle.
 box(0,-.16,1.18,12.55,1.80,2.98,'#83a38b');softBox(0,.76,1.18,12.7,.10,3.20,.12,'#e5ba89');
 softBox(-5.25,.84,1.38,1.18,.10,1.08,.08,'#f6dba5');
 softBox(-2.56,.85,1.84,.58,.12,.52,.06,'#ecd4ad');
 softBox(4.04,.92,2.18,1.10,.07,.53,.06,'#ba876c');
 rod([2.85,.99,2.49],[3.34,1.01,2.57],.042,'#ab8267');ellipsoid(2.85,.98,2.49,.16,.046,.105,'#dfc4a1');
 // 暖色小灯
 softBox(1.7,3.62,-3.2,3.4,.11,.16,.07,'#bc8169');cyl(1.7,3.45,-3.06,.34,.12,'#ffe6ad',12);ball(1.7,3.37,-3.06,.16,'#fff0bf');
 // 窗外楼房与暖黄窗灯，橱柜上的茶壶和一盆葱。
 for(var b=0;b<3;b++){var xx=-4.58+b*.96,hh=.55+b*.22;box(xx,1.79,-3.25,.68,hh,.025,'#7d9e9f');box(xx-.11,1.90,-3.205,.12,.15,.02,'#fff0ad');}
 cyl(-4.45,1.08,-1.35,.36,.45,'#7aa99a',12);ball(-4.45,1.33,-1.35,.26,'#b9d6bc');cyl(-4.45,1.52,-1.35,.21,.08,'#ffdda8',10);
 cyl(5.25,1.01,-1.62,.38,.38,'#c98770',10);ring(5.25,1.21,-1.62,.38,.26,'#f7d6a7');
 for(var leaf=0;leaf<5;leaf++)ellipsoid(5.25+(leaf-2)*.14,1.40+(leaf%2)*.08,-1.62,.085,.27-(leaf%3)*.04,.08,'#75a785');
  softBox(-.6,2.68,-3.42,1.42,1.21,.12,.1,'#b77e6b');box(-.6,2.68,-3.35,1.22,1.01,.014,'#fff0cf');
  ball(-.6,2.68,-3.31,.25,'#e88774');ellipsoid(-.6,2.98,-3.30,.12,.065,.03,'#77aa7e');
}
var TOMATO_RADIUS=.49;
function wholeTomato(x,y,z){
 ball(x,y,z,TOMATO_RADIUS,'#e8735b');
 ellipsoid(x,y+TOMATO_RADIUS+.015,z,.16,.045,.14,'#7fa978');
}
function tomatoSlice(a,b,col,shift,tilt,settle){
 var n=20,z=.82,co=Math.cos(tilt),si=Math.sin(tilt),mid=(a+b)/2;
 // Lowest point of the tilted spherical section rests on the board.
 var foot=Math.max(a,Math.min(b,-TOMATO_RADIUS*si));
 var restY=.96-(foot-mid)*si+Math.sqrt(Math.max(0,TOMATO_RADIUS*TOMATO_RADIUS-foot*foot))*co;
 var top=1.45+(restY-1.45)*settle;
 function point(x,y,d){return [mid+shift+(x-mid)*co-y*si,top+(x-mid)*si+y*co,z+d];}
 function rad(x){return Math.sqrt(Math.max(0,1-Math.pow(x/TOMATO_RADIUS,2)));}
 for(var k=0;k<5;k++){var l=a+(b-a)*k/5,r=a+(b-a)*(k+1)/5;
  for(var i=0;i<n;i++){var t=i*2*Math.PI/n,u=(i+1)*2*Math.PI/n;
   function pt(x,v){var rr=rad(x);return point(x,TOMATO_RADIUS*rr*Math.cos(v),TOMATO_RADIUS*rr*Math.sin(v));}
   quad(pt(l,t),pt(r,t),pt(r,u),pt(l,u),col);
  }
 }
 for(var side=0;side<2;side++){var x=side?b:a,rr=rad(x);for(var j=0;j<n;j++){var t0=j*2*Math.PI/n,t1=(j+1)*2*Math.PI/n;
  tri(point(x,0,0),point(x,TOMATO_RADIUS*rr*Math.cos(t0),TOMATO_RADIUS*rr*Math.sin(t0)),point(x,TOMATO_RADIUS*rr*Math.cos(t1),TOMATO_RADIUS*rr*Math.sin(t1)),'#f4a879');
 }}
}
function cutTomatoes(S){
 var edges=[300].concat((S.cuts||[]).slice().sort(function(a,b){return a-b})).concat([900]);
 for(var j=0;j<edges.length-1;j++){
  var left=Math.max(-TOMATO_RADIUS,(edges[j]-600)/500),right=Math.min(TOMATO_RADIUS,(edges[j+1]-600)/500);
  if(right-left<=.014)continue;
  var spread=0,settle=0;
  for(var k=1;k<edges.length-1;k++){
   var cut=edges[k],stamp=S.cutTimes&&S.cutTimes[cut];
   var age=stamp==null?2:Math.max(0,S.t-stamp);
   var progress=1-(1+8*age)*Math.exp(-8*age);
   spread+=(k<=j?1:-1)*progress;
   settle=Math.max(settle,progress);
  }
  var shift=.36*Math.tanh(.23*spread);
  tomatoSlice(left,right,j%3===0?'#d75d4b':'#e8735b',shift,-shift*.9,settle);
 }
}
function board(S,r){
 softBox(0,.865,.82,2.05,.14,1.65,.15,'#a16d5a');softBox(0,.935,.82,1.92,.04,1.51,.12,'#ecc18b');
 for(var i=0;i<4;i++)box(-.83+i*.56,.958,.82,.015,.004,1.4,'#d9a772');
 if(S.carry==='tomatoes'||S.phase==='intro'||['tomato','combine','season','plate','result'].indexOf(S.phase)>=0)return;
 if(S.phase==='cut'&&(!S.cuts||!S.cuts.length)){
  wholeTomato(0,1.45,.82);
 }else{
  cutTomatoes(S);
 }
 // Blade is clearly above the tomato before a cut and follows the recorded down-stroke.
 if(S.phase==='cut'){
  var held=!!r&&r.held==='cut',cutting=(S.cutAnim||0)>0;
  var stroke=Math.max(0,Math.min(1,S.cutStroke||0));
  var knifeX=(held?r.cutN:cutting?S.lastCut:800)-600;
  knifeX/=500;
  var knifeY=held?2.10-stroke*.86:cutting?1.25+Math.min(1,S.cutAnim/.42)*.72:1.87;
  box(knifeX,knifeY,.82,.038,.72,.87,'#dbe7df');
  box(knifeX,knifeY-.30,.82,.043,.065,.87,'#f8f7dd');
  softBox(knifeX,knifeY+.48,1.14,.15,.33,.24,.06,'#956956');
  if(cutting)ring(knifeX,1.02,.82,.17,.11,'#f8d2a1');
 }
}
function rod(a,b,r,col){var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],side=Math.hypot(dx,dz)||1,nx=-dz/side*r,nz=dx/side*r;
 quad([a[0]+nx,a[1],a[2]+nz],[a[0]-nx,a[1],a[2]-nz],[b[0]-nx,b[1],b[2]-nz],[b[0]+nx,b[1],b[2]+nz],col);
 quad([a[0],a[1]+r,a[2]],[a[0],a[1]-r,a[2]],[b[0],b[1]-r,b[2]],[b[0],b[1]+r,b[2]],col);
}
function bowl(S,r,carried){
 var x=0,z=.92,hasEgg=carried||!!S.beatStarted&&(S.phase==='beat'||S.phase==='heat');
 cyl(x,.98,z,.73,.23,'#bd8270',32);cyl(x,1.025,z,.665,.14,hasEgg?'#fff0d6':'#e9daca',32);
 ring(x,1.105,z,.755,.58,'#fff5dd');ring(x,1.12,z,.76,.69,'#e7b999');
 if(hasEgg){
  cyl(x,1.107,z,.56,.018,'#f3b855',32);
  for(var i=0;i<4;i++){var a=i*Math.PI/2+(S.whiskVisualAngle||0),dist=.21+i*.08;
   ellipsoid(x+Math.cos(a)*dist,1.129,z+Math.sin(a)*dist,.18,.012,.046,i%2?'#ffe39a':'#fff1bd');
  }
 }
 if(!carried&&S.phase==='beat'&&S.beatStarted){
  var spin=S.whiskVisualAngle||0;
  for(var j=0;j<2;j++){var theta=spin+j*.42,px=x+Math.cos(theta)*(.19+j*.12),pz=z+Math.sin(theta)*(.19+j*.12);
   rod([px,1.12,pz],[px+.53,1.90,pz+.22],.022,j?'#a66640':'#b87e4a');
   ball(px+.53,1.90,pz+.22,.038,'#e8b77c');
  }
 }
}
function bowlStand(){cyl(2.35,.99,1.62,.35,.25,'#ab7869',16);cyl(2.35,1.10,1.62,.30,.06,'#ffe5b9',16);
}
function foodFrame(x,y,z,angle,size){
 var c=Math.cos(angle)*size,s=Math.sin(angle)*size;
 return function(u,h,v){return [x+c*u-s*v,y+size*h,z+s*u+c*v];};
}
function tomatoWedge(x,y,z,angle,size,piece){
 var point=foodFrame(x,y,z,angle,size),burnt=piece.B>25,cooked=piece.D>65;
 var skin=burnt?'#85543b':cooked?'#be4733':'#d75d43',flesh=burnt?'#ab7354':cooked?'#ed8056':'#ff986d';
 function section(i){var t=i*Math.PI/8,u=-Math.cos(t),r=Math.sin(t);
  return [point(u,.08,-.42*r),point(u,.08+.62*r,.06*r),point(u,.08+.35*r,.54*r),point(u,.08,.49*r)];}
 var last=section(0);
 for(var i=1;i<=8;i++){
  var row=section(i);
  for(var k=0;k<4;k++){var next=(k+1)%4;quad(last[k],row[k],row[next],last[next],k===0?flesh:skin);}
  last=row;
 }
 for(var j=-1;j<=1;j++){var u=j*.38,r=Math.sqrt(1-u*u);tri(point(u-.07,.28*r+.085,-.25*r),point(u+.07,.28*r+.085,-.25*r),point(u,.4*r+.085,-.16*r),burnt?'#c59a69':'#ffd397');}
}
function eggFold(x,y,z,angle,size,egg){
 var point=foodFrame(x,y,z,angle,size),base=egg.B>25?'#95633b':egg.D>105?'#bc8e4e':'#efbf54';
 var crest=egg.B>25?'#b88b54':egg.D>105?'#dcaf65':'#ffda7a';
 function row(i){var t=i/8,u=2*t-1,w=.12+.88*Math.sin(Math.PI*t),bend=.23*Math.sin(2*Math.PI*t);
  return [point(u,.01,bend-.54*w),point(u,.18*w,bend-.32*w),point(u,.48*w,bend+.05*w),point(u,.20*w,bend+.19*w),point(u,.31*w,bend+.42*w),point(u,.02,bend+.57*w)];}
 var a=row(0);
 for(var i=1;i<=8;i++){var b=row(i);for(var k=0;k<5;k++)quad(a[k],a[k+1],b[k+1],b[k],k===1||k===3?crest:base);a=b;}
}
function easeFood(value){var t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);}
function stove(S){
 softBox(.35,.80,1.07,5.8,.13,3.42,.18,'#ae7c6c');softBox(.3,.87,1.05,5.4,.035,3.08,.14,'#f5dfc3');
 var x=.55,z=.93,t=S.zones.reduce(function(a,b){return a+b},0)/5;
 cyl(x,.98,z,1.50,.13,'#816b68',16);ring(x,1.07,z,1.48,1.17,t>190?'#eda86e':'#c8ada0');
 if(S.fire>0)ring(x,.90,z,1.27,.99,S.fire>2?'#f48463':'#f6bf76');
 cyl(x,1.13,z,1.31,.28,'#719b91',16);ring(x,1.29,z,1.34,1.16,'#d0e2d1');
 cyl(x,1.30,z,1.12,.018,t>165?'#a2735b':'#b99073',16);
 softBox(2.35,1.16,.92,1.75,.14,.28,.09,'#ad806c');cyl(3.08,1.18,.92,.22,.19,'#f4cea0',10);
 for(var q=0;q<4;q++)cyl(-2.25+q*.62,.96,2.38,.17,.12,q<S.fire?'#edaa73':'#b69b8b',8);
 var hasEgg=(S.phase==='egg'&&!S.eggRemoved)||['combine','season'].indexOf(S.phase)>=0;var hasTom=['tomato','combine','season'].indexOf(S.phase)>=0;
 var toss=(S.stir||0),turn=S.t*5*toss;
 var dishX=-1.58,dishZ=.90;
 cyl(dishX,.93,dishZ,.64,.09,'#af897c',24);cyl(dishX,.985,dishZ,.61,.032,'#fff1d6',24);ring(dishX,1.01,dishZ,.63,.52,'#9cbeb0');
 var age=S.t-S.scoopStart,scooping=S.eggRemoved&&S.scoopStart!=null&&age>=0&&age<=1.15;
 var inDish=S.eggRemoved&&!hasEgg&&['egg','tomato'].indexOf(S.phase)>=0;
 var gather=scooping?easeFood(age/.26):1,travel=scooping?easeFood((age-.22)/.73):1;
 var lift=.44*Math.sin(Math.PI*travel),bladeX=x+(dishX-x)*travel,bladeZ=z+(dishZ-z)*travel;
 var bladeY=1.32-.31*travel+lift;
 if(scooping){
  var retract=easeFood((age-.95)/.2),bx=bladeX+.54*retract,by=bladeY+.20*retract;
  softBox(bx,by,bladeZ,.74,.047,.58,.09,'#b5ccc5');
  rod([bx+.28,by,bladeZ],[bx+.86,by+.35,bladeZ+.28],.035,'#c9d8ce');
  rod([bx+.79,by+.30,bladeZ+.24],[bx+1.12,by+.50,bladeZ+.42],.065,'#aa7855');
 }
 if(hasEgg||scooping||inDish){for(var i=0;i<7;i++){
  var a=i*2.399+(hasEgg?turn:0),r=.34+.17*(i%3),compact=scooping||inDish;
  var dist=compact?r*(1-.66*gather):r,ex=compact?bladeX:x,ez=compact?bladeZ:z;
  var ey=compact?bladeY+.033+gather*(i%3)*.035:1.32+toss*.07*Math.abs(Math.sin(S.t*10+i));
  eggFold(ex+Math.cos(a)*dist,ey,ez+Math.sin(a)*dist,a+.35,.31+(i%2)*.045,S.egg);
 }}
 if(hasTom){var ps=S.pieces.length?S.pieces:[{w:2.5,D:0,B:0}];for(var j=0;j<ps.length;j++){var a2=j*2.399+.7+turn,r2=.57+.20*(j%2),pc=ps[j];tomatoWedge(x+Math.cos(a2)*r2,1.31+toss*.10*Math.abs(Math.sin(S.t*10+j)),z+Math.sin(a2)*r2,a2+.55,.25+Math.min(.19,pc.w*.045),pc);}}
 if(t>85&&['egg','tomato','combine','season'].indexOf(S.phase)>=0){
  for(var s=0;s<5;s++){var rise=(S.t*.47+s*.33)%1.25;ball(x+Math.sin(s*2.1+S.t*.4)*.45,1.52+rise,z+.14*Math.cos(s*2.1),.055+rise*.035,'#c7c5ac');}
 }
 // 火力旋钮与锅中蒸汽均由实际烹饪状态驱动。
}
function plate(S){
 cyl(0,.95,1.12,.70,.12,'#aa796d',32);cyl(0,1.025,1.12,.67,.05,'#fff4de',32);ring(0,1.055,1.12,.70,.54,'#f7ddad');
 var ps=S.pieces.length?S.pieces:[{D:0,B:0}];
 if(S.phase!=='plate'&&S.phase!=='result')return;
 for(var k=0;k<12;k++){
  var ang=k*2.399,rad=.12+.08*(k%4),tom=k%3!==0,p=ps[k%ps.length];
  var px=Math.cos(ang)*rad,pz=1.12+Math.sin(ang)*rad,py=1.055+.035*(k%3);
  if(tom)tomatoWedge(px,py,pz,ang+.65,.22,p);
  else eggFold(px,py,pz,ang,.26,S.egg);
 }
}
// Rotate each jar around its own centre; the grain stream starts at its lid.
function seasoningJar(id,x,S,r){
 var pouring=S.phase==='season'&&r&&r.held===id,salt=id==='salt';
 var z=pouring?1.28:2.18,y=pouring?2.14:1.18;
 if(pouring)x=3.62;
 var angle=pouring?2.10+.12*Math.sin(S.t*12):0,cs=Math.cos(angle),sn=Math.sin(angle);
 function point(u,v,w){return [x+u*cs-v*sn,y+u*sn+v*cs,z+w];}
 function band(base,top,radius,color){
  for(var i=0;i<12;i++){
   var a=i*Math.PI/6,b=(i+1)*Math.PI/6,u=radius*Math.cos(a),w=radius*Math.sin(a),v=radius*Math.cos(b),t=radius*Math.sin(b);
   quad(point(u,base,w),point(v,base,t),point(v,top,t),point(u,top,w),color);
   tri(point(0,top,0),point(u,top,w),point(v,top,t),color);
  }
 }
 band(-.22,.16,.165,salt?'#f9efdd':'#ebbc78');band(-.10,.045,.17,salt?'#83aba6':'#cf9077');band(.16,.23,.18,salt?'#83a8af':'#c18460');
 if(pouring){
  var mouth=point(0,.24,0);
  for(var j=0;j<16;j++){
   var f=(S.t*1.65+j/16)%1,spread=.025+.085*f;
   box(mouth[0]-.25*f+spread*Math.cos(j*2.4),mouth[1]-.58*f*f,mouth[2]+spread*Math.sin(j*2.4),.031,.041,.031,salt?'#fff9e7':'#f9d18b');
  }
 }
}
function render(S){var r=window.__game&&window.__game.roam,p=S.phase;
 if(r){zoom=r.zoom;yaw=r.yaw;pitch=r.pitch;cx=r.x;cz=r.z;}
 else{zoom=.9;yaw=0;cx=-2.8;cz=2.9;}
 verts=[];ox=0;oz=0;kitchen();
 ox=-3.7;board(S,r);ox=-1.5;bowlStand();if(S.carry!=='eggBowl')bowl(S,r,false);ox=2.4;stove(S);ox=5.55;oz=.89;plate(S);ox=oz=0;
 seasoningJar('salt',3.76,S,r);seasoningJar('sugar',4.32,S,r);
 if(r){
  if(S.carry==='eggBowl'||S.carry==='tomatoes'){
   var carryingBowl=S.carry==='eggBowl',forward=1.48,right=.55,down=.46;
   var depth=forward*Math.cos(pitch)+down*Math.sin(pitch);
   ox=cx+right*Math.cos(yaw)-depth*Math.sin(yaw);
   oz=cz-right*Math.sin(yaw)-depth*Math.cos(yaw)-(carryingBowl?.92:.82);
   oy=eyeY-forward*Math.sin(pitch)-down*Math.cos(pitch)-(carryingBowl?1.08:1.45);
   if(carryingBowl)bowl(S,r,true);else cutTomatoes(S);
   ox=oy=oz=0;
  }
  if(p==='intro'){
   if(!r.gotTomato)wholeTomato(-5.25,1.39,1.38);
   else{
    var co=Math.cos(yaw),si=Math.sin(yaw),handX=cx+.18*co-.82*si,handZ=cz-.18*si-.82*co;
    // Bring the same whole tomato onto the board as the viewer approaches it.
    var near=Math.max(0,Math.min(1,(2.8-Math.hypot(cx+3.7,cz-.82))/1.15));
    wholeTomato(handX+(-3.7-handX)*near,1.45,handZ+(.82-handZ)*near);
   }
  }
  if(p==='beat'&&!r.gotEgg&&!S.beatStarted)ellipsoid(-2.56,1.17,1.84,.21,.27,.21,'#fff0d8');
  if(p==='beat'&&r.gotEgg&&!S.beatStarted){
   var c=Math.cos(yaw),s=Math.sin(yaw);
   ellipsoid(cx+.18*c-.82*s,1.40,cz-.18*s-.82*c,.21,.27,.21,'#fff0d8');
  }
 }
 gl.viewport(0,0,view.width,view.height);gl.clearColor(.95,.82,.70,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
}
window.__scene3d={draw:render,canvas:view,project:project,ground:ground,vertices:function(){return verts.length/6;}};
if(view.addEventListener)view.addEventListener('webglcontextlost',function(e){
 if(e.preventDefault)e.preventDefault();
 view.style.display='none';
 window.__scene3d=null; // 继续以 2D 后备画面操作；无需重新加载本局
});
})();
