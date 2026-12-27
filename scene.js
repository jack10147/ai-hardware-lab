/* Orthographic 3D schematic, not a mechanical CAD fit check. */
function setupScene(cfg,a){
 let el=document.getElementById('rigScene');if(!el)return;let ctx=el.getContext('2d'),yaw=+.72,pitch=.64,zoom=1,exploded=false,showCase=true,drag=null,selected=null,nodes=[],faces=[],W,H,ratio,hit=[];
 const palette={board:'#193d3b',cpu:'#b0c3c9',ram:'#65ac66',gpu:'#343f4a',psu:'#68747e',ssd:'#63b3bc',cooler:'#82999c',case:'#566a70',mac:'#bdc3c5'};
 function rgb(hex,f){let h=hex.replace('#','');let v=[0,2,4].map(i=>clamp(Math.round(parseInt(h.slice(i,i+2),16)*f),0,255));return 'rgb('+v.join(',')+')'}
 function box(x,y,z,sx,sy,sz,col,id,tag,extra={}){nodes.push({x,y,z,sx,sy,sz,col,id,tag,...extra})}
 function make(){
  nodes=[];const e=exploded?20:0;
  if(a.mac){if(a.mac.mini){box(0,0,0,70,28,70,'#bdc3c5',a.mac.id,a.mac.name);for(let j=0;j<2;j++)box(-18+j*12,4,35.5,7,3,1,'#172027',null,null);box(22,4,35.5,3,3,1,'#20272b',null,null);return;}if(a.mac.amd){box(0,0,0,94,32,94,'#343d44',a.mac.id,a.mac.name);for(let j=0;j<9;j++)box(-37+j*9.2,16.5,0,2,1,76,'#57666e',null,null);for(let j=0;j<5;j++)box(-35+j*15,0,47.6,8,4,1,'#151d22',null,null);return;}if(a.mac.cuda){box(0,0,0,88,30,88,'#b29b70',a.mac.id,a.mac.name);for(let j=0;j<9;j++)box(-35+j*8.5,15.5,0,2,1,74,'#544b38',null,null);for(let j=0;j<6;j++)box(-30+j*12,0,-44.6,7,4,1,'#20272b',null,null);return;}box(0,0,0,94,23,91,palette.mac,a.mac.id,a.mac.name);for(let j=0;j<5;j++)box(-34+j*15,8,46,9,3,1,'#172027',null,null);return;}
  let z0=-8, count=a.gCount;let width=130,depth=120,height=count>2?75:52;
  if(showCase){for(let x of [-68,68])for(let z of [-58,58])box(x,height/2-7,z,3,height+15,3,palette.case,null,null);
   for(let y of [-15,height]){for(let x of [-68,68])box(x,y,0,3,3,117,palette.case,null,null);for(let z of [-58,58])box(0,y,z,136,3,3,palette.case,null,null);}
  }
  box(-9,-8,3,110,2,95,palette.board,a.b.id,a.b.name);
  box(-16,-1,6-e*.6,27,9,28,'#bcc4cb',a.c.id,a.c.name);box(-16,5+e,6-e*.6,33,7,35,'#687b85',a.co.id,a.co.name);
  for(let i=0;i<6;i++)box(-16,9+e,-7-e*.6+i*5,31,1.2,2,'#a2b1b9',null,null);
  if(a.cpus===2){box(18,-1,27+e,27,9,28,'#bcc4cb',a.c.id,'CPU 2');box(18,5+e,27+e,32,7,34,'#879da6',a.co.id,a.co.name)}
  let slots=a.b.dimms;let left=Math.floor(slots/2);
  for(let i=0;i<Math.min(slots,16);i++){let side=i<left?-1:1;let ix=i%left,x= -16+side*(25+ix*4.6),z=-2;box(x,-4,z,2.6,3,41,'#101a1c',null,null);if(i<a.sticks){box(x,4+e*.35,z,2.9,15,40,palette.ram,a.r.id,i===0?a.r.name:null);for(let j=0;j<5;j++)box(x-1.8,6+e*.35,-17+j*7,1.2,6,5,'#182624',null,null);}}
  // I/O heatsinks and PCIe slots.
  for(let i=0;i<Math.min(a.b.slots,7);i++)box(-10,-5,40-i*5,65,2,1.9,'#b2c0c3',null,null);
  box(28,-4,-31,23,3,8,palette.ssd,a.ss.id,a.ss.name);box(28,-2,-31,6,1,6,'#254e5c',null,null);
  box(45,-1,36,39,17,37,palette.psu,a.ps.id,a.ps.name);for(let i=0;i<5;i++)box(45,8,24+i*5,29,.6,1.5,'#1d313c',null,null);
  let gindex=0;
  for(let gr of a.g){for(let i=0;i<gr.n;i++){let pos=gindex++,row=pos>=3?1:0,j=pos%3;let x=-37+j*37,z=-29+row*51,y=22+(count>2?row*16:0)+e*(1+pos*.12);let col=gr.p.vendor==='Intel'?'#395c80':gr.p.vendor==='AMD'?'#743d42':'#34444c';box(x,y,z,30,9,72,col,gr.p.id,gr.p.name,{fan:true});box(x,y-5,z,29,1.5,67,'#578b60',null,null);box(x-16,y,z,1.5,10,73,'#8d9ba1',null,null);}}
 }
 function project(x,y,z){let X=x*Math.cos(yaw)-z*Math.sin(yaw),Z=x*Math.sin(yaw)+z*Math.cos(yaw),Y=y*Math.cos(pitch)-Z*Math.sin(pitch),D=y*Math.sin(pitch)+Z*Math.cos(pitch);return [W/2+X*ratio,H/2-Y*ratio+(a.mac?0:17),D]}
 const corners=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
 const defs=[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7],[0,1,5,4]];
 function draw(){
  let rect=el.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);W=rect.width;H=rect.height;if(!W||!H)return;
  if(el.width!==Math.round(W*d)||el.height!==Math.round(H*d)){el.width=Math.round(W*d);el.height=Math.round(H*d)}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H);ratio=Math.min(W/235,H/180)*zoom;hit=[];faces=[];
  // Floor grid.
  ctx.strokeStyle='#31545b55';ctx.lineWidth=.7;for(let i=-90;i<=90;i+=15){let x=project(i,-18,-90),y=project(i,-18,90),u=project(-90,-18,i),v=project(90,-18,i);ctx.beginPath();ctx.moveTo(x[0],x[1]);ctx.lineTo(y[0],y[1]);ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.stroke()}
  nodes.forEach(n=>{let p=corners.map(v=>project(n.x+v[0]*n.sx/2,n.y+v[1]*n.sy/2,n.z+v[2]*n.sz/2));defs.forEach((ids,i)=>{let pts=ids.map(j=>p[j]);let depth=pts.reduce((s,t)=>s+t[2],0)/4;faces.push({pts,depth,col:rgb(n.col,[.72,.78,.65,.85,1.15,.46][i]),n,face:i})})});
  faces.sort((a,b)=>a.depth-b.depth);for(let f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.col;ctx.fill();ctx.strokeStyle=selected&&f.n.id===selected?'#b9fb57':'#0e2229';ctx.lineWidth=selected&&f.n.id===selected?1.6:.7;ctx.stroke();if(f.n.id)hit.push({n:f.n,pts:f.pts});
   if(f.face===4&&f.n.fan){let n=f.n;for(let j=0;j<3;j++){let cen=project(n.x,n.y+n.sy/2+.1,n.z-23+j*23),r=11*ratio;ctx.fillStyle='#17212a';ctx.beginPath();ctx.ellipse(cen[0],cen[1],r,r*Math.sin(pitch),0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#90a2ad';ctx.stroke();ctx.fillStyle='#53636c';ctx.beginPath();ctx.arc(cen[0],cen[1],r*.23,0,Math.PI*2);ctx.fill();for(let q=0;q<7;q++){let phi=q*Math.PI*2/7+yaw;ctx.strokeStyle='#657983';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(cen[0]+Math.cos(phi)*r*.3,cen[1]+Math.sin(phi)*r*.14);ctx.lineTo(cen[0]+Math.cos(phi+.5)*r*.84,cen[1]+Math.sin(phi+.5)*r*.45);ctx.stroke()}}}
  }
  let seen=new Set(),labels=nodes.filter(n=>n.tag&&n.id&&(selected===n.id||!seen.has(n.id)&&seen.add(n.id))).slice(0,8);
  ctx.font='600 10px Manrope, sans-serif';labels.forEach((n,i)=>{let p=project(n.x,n.y+n.sy/2+2,n.z),text=n.tag.length>23?n.tag.slice(0,21)+'…':n.tag;let ww=ctx.measureText(text).width+13;let side=p[0]<W/2?-1:1,x=clamp(p[0]+side*28-ww/2,6,W-ww-6),y=clamp(p[1]-17-(i%2)*7,48,H-28);ctx.strokeStyle=selected&&n.id===selected?'#b9fb57':'#7798a1';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(x+ww/2,y+9);ctx.stroke();ctx.fillStyle='#0b141cdd';ctx.fillRect(x,y,ww,18);ctx.strokeRect(x,y,ww,18);ctx.fillStyle=selected&&n.id===selected?'#b9fb57':'#d7e4e9';ctx.fillText(text,x+6,y+12)});
  ctx.font='11px Manrope';ctx.fillStyle='#91a9b0';ctx.fillText('СХЕМА · НЕ В МАСШТАБЕ',14,H-13);
 }
 function inside(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if(((p[i][1]>y)!==(p[j][1]>y))&&(x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]))c=!c}return c;}
 el.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,xx:e.clientX,yy:e.clientY};el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.012;pitch=clamp(pitch+(e.clientY-drag.y)*.01,.18,1.3);drag.x=e.clientX;drag.y=e.clientY;draw()};
 el.onpointerup=e=>{if(drag&&Math.abs(e.clientX-drag.xx)+Math.abs(e.clientY-drag.yy)<7){let r=el.getBoundingClientRect(),f=[...hit].reverse().find(f=>inside(e.clientX-r.left,e.clientY-r.top,f.pts));if(f){selected=f.n.id;draw();showPart(selected)}}drag=null};
 el.onpointercancel=()=>drag=null;
 el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom-e.deltaY*.001,.55,1.8);draw()};
 let bind=(id,fn)=>{let b=document.getElementById(id);if(b)b.onclick=()=>{fn();make();draw()}};
 bind('explode',()=>{exploded=!exploded;document.getElementById('explode').classList.toggle('selected',exploded)});
 bind('caseToggle',()=>{showCase=!showCase;document.getElementById('caseToggle').classList.toggle('selected',!showCase)});
 bind('reset3d',()=>{yaw=.72;pitch=.64;zoom=1;exploded=false;showCase=true});
 bind('rotleft',()=>yaw+=.3);bind('rotright',()=>yaw-=.3);
 bind('zoomin',()=>zoom=clamp(zoom+.14,.55,1.8));bind('zoomout',()=>zoom=clamp(zoom-.14,.55,1.8));
 make();draw();let ro=new ResizeObserver(()=>{if(el.isConnected)draw();else ro.disconnect()});ro.observe(el);
}
