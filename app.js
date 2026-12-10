'use strict';

const $ = id => document.getElementById(id);
const compactQuery = typeof matchMedia==='function' ? matchMedia('(max-width:820px), (max-height:500px) and (pointer:coarse)') : {matches:false,addEventListener(){}};
const isCompact = () => compactQuery.matches;
const icons = {
  layout:'M3 3h18v18H3zM3 9h18m-7 0v12', folder:'M3 6h7l2 2h9v12H3z',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',undo:'M9 5 4 10l5 5m-5-5h10a6 6 0 0 1 0 12',
  redo:'m15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18m6-18v18',
  magnet:'M4 5h5v8a3 3 0 0 0 6 0V5h5v8a8 8 0 0 1-16 0zM4 9h5m6 0h5',
  fit:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M9 9h6v6H9z',
  rotate:'M3 11a9 9 0 1 1 3 8m-3-8V4m0 7h7',copy:'M8 8h12v12H8zM16 8V4H4v12h4',
  trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-8 4v5m4-5v5',
  settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  edit:'m4 15-1 6 6-1L21 8l-5-5zM13 6l5 5',close:'m6 6 12 12M18 6 6 18',
  shelf:'M4 5h16v14H4zM4 10h16M4 15h16',
  cube:'M12 3 20 7.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5',
  menu:'M4 6h16M4 12h16M4 18h16',
  sync:'M20 11a8 8 0 0 0-14.3-4.9L4 8m0-5v5h5M4 13a8 8 0 0 0 14.3 4.9L20 16m0 5v-5h-5'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
const clone = value => JSON.parse(JSON.stringify(value));
const round = n => Math.round(n * 1000) / 1000;
const number = n => n !== 0 && Math.abs(n)<.001 ? n.toExponential(2) : Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
const shapeNames={rect:'矩形',triangle:'三角形',circle:'圆形',polygon:'多边形'};
const shapeOf=type=>type.shape??'rect';
function shapeFields(type){
  const shape=shapeOf(type);
  return {
    ...(type.shape===undefined ? {} : {shape}),
    ...(shape==='triangle' ? {variant:type.variant} : {}),
    ...(shape==='polygon' ? {points:type.points.map(point=>({...point}))} : {})
  };
}
const colors = ['#b3c9fc','#a2e5d0','#fbd2a4','#d5c0fa','#f5bcca','#f3df94','#a6dbe9','#536682'];
const PRESET_VERSION = 3;
// 仅用于清理浏览器中此前保存的内置预设。
const retiredPresetIds = new Set(["p-rear","p-front","p-sugan1","p-sugan2","p-dangan","p-shuanggan","p-shelf","p-shelf-empty","p-bags","p-bagtable","p-bagtable-kk","p-cart-tee","p-cart-rk","p-cart-dwd","p-zaag-stand","p-zaag-corner","p-counter","p-fitting","p-lightbox","g-baiT-1","g-baiT-2"]);
const retiredPresetNames = new Set(["白t流水台-后桌","白t流水台-前桌","速干单杆","速干双杆","单杆","双杆","三层架","三层架-空","包包三层架","包包流水台","包包流水台亚庇","白t花车","包包rk花车","包包dwd花车","zaag展台","收银台","试衣间","灯箱","白t流水台1组","白t流水台2组","zaag转角","流水台","流水台后桌","流水台前桌","流水台1组","流水台2组","流水台3组","zaag饰品台","花车","单杆-速干","双杆-速干"]);
function rectangle(width,length){
  return [{x:0,y:0},{x:width,y:0},{x:width,y:length},{x:0,y:length}];
}
function createPlan(name,points,kind){
  return {id:uid(),name,points,kind,fixtures:[],grid:true,snap:true,step:100,showGaps:false,...(kind==='polygon' ? {showAngles:true} : {})};
}
function fixture(type,x,y,rotation=0){
  return {id:uid(),name:type.name,width:type.width,depth:type.depth,color:type.color,...shapeFields(type),...(type.modelId?{modelId:type.modelId}:{}),x,y,rotation};
}
function initialState(){
  const sample = createPlan('示例卖场',rectangle(14000,9000),'rect');
  sample.draft=true;
  return {plans:[sample],active:sample.id};
}
const storageKey = 'retail-floor-plan-v1';
let state;
try {
  state = JSON.parse(localStorage.getItem(storageKey));
} catch {
  state = null;
}
if (!Array.isArray(state?.plans) || !state.plans.some(p => p.id === state.active)) {
  state={...initialState(),library:state?.library};
}
let presetsMigrated=false;
if (!Array.isArray(state.library)) {
  state.library=[];
  state.presetVersion=PRESET_VERSION;
} else if (state.presetVersion!==PRESET_VERSION) {
  state.library=state.library.filter(entry=>{
    const name=String(entry.name??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
    return !retiredPresetIds.has(entry.id) &&
      !((Number(state.presetVersion)<2 || state.presetVersion==null || String(entry.id).startsWith('model-')) && retiredPresetNames.has(name));
  });
  state.presetVersion=PRESET_VERSION;
  presetsMigrated=true;
}
const plan = () => state.plans.find(p => p.id === state.active);
let selection = null;
let addingAnchor = false;
let cutAnchors = null;
let categories = [], categoryModels = [];
let categoryChannel = null;
let draw = null;
let toastTimer;
const past = [], future = [];
const svg = $('plan');
const dialog = $('dialog');
const camera = {x:0,y:0,scale:1,base:1};
function toast(message){
  if (dialog.open) {
    const status=dialog.querySelector('.modal-status');
    status.textContent=message;
    status.hidden=false;
    return;
  }
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true,3200);
}
function save(){
  try {
    localStorage.setItem(storageKey,JSON.stringify(state));
    $('save-status').textContent = plan().draft ? '草稿已保存到本机' : '已保存到本机';
    return true;
  } catch {
    $('save-status').textContent = '本机保存失败，请导出备份';
  }
}
function remember(before){
  past.push(before);
  if (past.length > 60) past.shift();
  future.length = 0;
  save();
}
function change(action,fit=false){
  const before = clone(state);
  action();
  remember(before);
  if (fit) fitView();
  refresh();
}
function history(from,to){
  if (!from.length || draw || pointers.size) return;
  const active = state.active;
  to.push(clone(state));
  state = from.pop();
  if (active !== state.active) {
    selection = null;
    fitView();
  }
  save();
  refresh();
}
function bounds(points){
  const x = points.map(p => p.x), y = points.map(p => p.y);
  return {left:Math.min(...x),top:Math.min(...y),right:Math.max(...x),bottom:Math.max(...y)};
}
function signedArea(points){
  return points.reduce((sum,p,i) => {
    const next=points[(i+1)%points.length];
    return sum+p.x*next.y-next.x*p.y;
  },0)/2;
}
function area(points){
  return Math.abs(signedArea(points))/1e6;
}
const radians=degrees=>degrees*Math.PI/180;
const degrees=angle=>angle*180/Math.PI;
const wrapAngle=angle=>((angle%360)+360)%360;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const validLength=length=>Number.isFinite(length) && length>=.001;
const validAngle=angle=>Number.isFinite(angle) && angle>0 && angle<360;
function headingFrom(a,b){
  return wrapAngle(degrees(Math.atan2(b.y-a.y,b.x-a.x)));
}
function interiorAngle(points,i,winding=Math.sign(signedArea(points))){
  const n=points.length;
  if (n<3) return NaN;
  const a=points[(i+n-1)%n], b=points[i], c=points[(i+1)%n];
  if (!winding || !distance(a,b) || !distance(b,c)) return NaN;
  return wrapAngle(winding*(headingFrom(b,a)-headingFrom(b,c)));
}
function validGeometry(points){
  return points.every((p,i)=>Number.isFinite(p.x) && Number.isFinite(p.y) &&
    Number.isFinite(distance(p,points[(i+1)%points.length]))) &&
    Number.isFinite(signedArea(points)) && validPolygon(points);
}
function setEdgeLength(points,i,length,fixStart=true){
  const j=(i+1)%points.length, a=points[i], b=points[j], old=distance(a,b);
  if (!validLength(length) || !Number.isFinite(old) || !old) return null;
  const shift=(length-old)/old*(fixStart?1:-1);
  const dx=(b.x-a.x)*shift, dy=(b.y-a.y)*shift;
  // The chain wraps around the boundary until it reaches the fixed endpoint.
  const result=points.map((p,k)=>k===(fixStart?i:j) ? {...p} : {x:p.x+dx,y:p.y+dy});
  if (points.length===2) return result.every(p=>Number.isFinite(p.x) && Number.isFinite(p.y)) ? result : null;
  return validGeometry(result) ? result : null;
}
function setInteriorAngle(points,i,angle){
  const winding=Math.sign(signedArea(points)), old=interiorAngle(points,i,winding);
  if (!validAngle(angle) || !validAngle(old)) return null;
  const previous=(i+points.length-1)%points.length, pivot=points[i];
  const turn=radians(winding*(old-angle)), cos=Math.cos(turn), sin=Math.sin(turn);
  const result=points.map((p,k)=>{
    if (k===i || k===previous) return {...p};
    const dx=p.x-pivot.x,dy=p.y-pivot.y;
    return {x:pivot.x+dx*cos-dy*sin,y:pivot.y+dx*sin+dy*cos};
  });
  // A winding flip would make the result's interior angle 360° minus the requested angle.
  return validGeometry(result) && Math.sign(signedArea(result))===winding ? result : null;
}
function nextPointFromLengthAngle(points,length,angle){
  const last=points.at(-1);
  const heading=points.length===1 ? angle%360 : headingFrom(points.at(-2),last)+180-angle;
  return {x:last.x+length*Math.cos(radians(heading)),y:last.y+length*Math.sin(radians(heading))};
}
function normalize(points,fixtures=[]){
  const {left,top} = bounds(points);
  points.forEach(p => {p.x-=left;p.y-=top;});
  fixtures.forEach(f => {f.x-=left;f.y-=top;});
  return {left,top};
}
function nearestBoundaryPoint(points,position,maxDistance){
  let closest=null;
  let best=maxDistance;
  for (let i=0;i<points.length;i++) {
    const a=points[i], b=points[(i+1)%points.length];
    const dx=b.x-a.x, dy=b.y-a.y;
    const ratio=Math.max(0,Math.min(1,((position.x-a.x)*dx+(position.y-a.y)*dy)/(dx*dx+dy*dy)));
    const point={x:a.x+dx*ratio,y:a.y+dy*ratio};
    const gap=distance(position,point);
    if (gap<=best) { closest={i,point,a,b}; best=gap; }
  }
  return closest;
}
function insertBoundaryAnchor(points,position,maxDistance){
  const closest=nearestBoundaryPoint(points,position,maxDistance);
  if (!closest || distance(closest.a,closest.point)<.001 || distance(closest.b,closest.point)<.001) return null;
  const result=points.slice();
  result.splice(closest.i+1,0,closest.point);
  return validPolygon(result)?result:null;
}
function clipVenue(points,start,end,keep){
  const side=p=>(end.x-start.x)*(p.y-start.y)-(end.y-start.y)*(p.x-start.x);
  const keepSide=Math.sign(side(keep));
  if (!keepSide) return null;
  const clipped=[];
  const append=point=>{if (!clipped.length || distance(clipped.at(-1),point)>.001) clipped.push(point);};
  let removed=false;
  points.forEach((current,i)=>{
    const next=points[(i+1)%points.length];
    const a=side(current)*keepSide,b=side(next)*keepSide;
    if (a>=0) append({...current});
    else removed=true;
    if ((a>0 && b<0)||(a<0 && b>0)) {
      const t=a/(a-b);
      append({x:current.x+(next.x-current.x)*t,y:current.y+(next.y-current.y)*t});
    }
  });
  if (clipped.length>1 && distance(clipped[0],clipped.at(-1))<=.001) clipped.pop();
  return removed && validPolygon(clipped)?clipped:null;
}
function validPolygon(points){
  if (points.length < 3 || points.length > 500 || area(points) <= 0) return false;
  const cross = (a,b,c) => Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
  const on = (a,b,c) => c.x>=Math.min(a.x,b.x) && c.x<=Math.max(a.x,b.x) && c.y>=Math.min(a.y,b.y) && c.y<=Math.max(a.y,b.y);
  return points.every((a,i) => {
    const b=points[(i+1)%points.length];
    if (a.x===b.x && a.y===b.y) return false;
    const previous=points[(i+points.length-1)%points.length];
    if (!cross(previous,a,b) && ((previous.x-a.x)*(b.x-a.x)+(previous.y-a.y)*(b.y-a.y))>0) return false;
    return points.every((c,j) => {
      if (j<=i+1 || (i===0 && j===points.length-1)) return true;
      const d=points[(j+1)%points.length];
      const abC=cross(a,b,c), abD=cross(a,b,d), cdA=cross(c,d,a), cdB=cross(c,d,b);
      return !((abC*abD<0 && cdA*cdB<0) || (!abC && on(a,b,c)) || (!abD && on(a,b,d)) || (!cdA && on(c,d,a)) || (!cdB && on(c,d,b)));
    });
  });
}
function localOutline(f){
  const x=f.width/2,y=f.depth/2;
  switch (shapeOf(f)) {
    case 'triangle': return [{x:f.variant==='right'?-x:0,y:-y},{x,y},{x:-x,y}];
    case 'circle': return Array.from({length:64},(_,i)=>{
      const angle=i*2*Math.PI/64;
      return {x:x*Math.cos(angle),y:y*Math.sin(angle)};
    });
    case 'polygon': return f.points;
    default: return [{x:-x,y:-y},{x,y:-y},{x,y},{x:-x,y}];
  }
}
function rotateOutline(points,rotation){
  const angle=radians(rotation),cos=Math.cos(angle),sin=Math.sin(angle);
  return points.map(({x,y})=>({x:x*cos-y*sin,y:x*sin+y*cos}));
}
function fixtureOutline(f){
  return rotateOutline(localOutline(f),f.rotation).map(({x,y})=>({x:x+f.x,y:y+f.y}));
}
function rotatedBounds(f){
  const angle=radians(f.rotation),cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
  if (shapeOf(f)==='circle') {
    const x=Math.hypot(f.width*cos,f.depth*sin)/2,y=Math.hypot(f.width*sin,f.depth*cos)/2;
    return {left:-x,right:x,top:-y,bottom:y};
  }
  if (shapeOf(f)==='rect') {
    const x=(f.width*cos+f.depth*sin)/2,y=(f.width*sin+f.depth*cos)/2;
    return {left:-x,right:x,top:-y,bottom:y};
  }
  return bounds(rotateOutline(localOutline(f),f.rotation));
}
function fixtureBounds(f){
  const {left,right,top,bottom}=rotatedBounds(f);
  return {left:f.x+left,right:f.x+right,top:f.y+top,bottom:f.y+bottom};
}
function centeredPolygon(points){
  const {left,right,top,bottom}=bounds(points);
  return {width:right-left,depth:bottom-top,
    points:points.map(({x,y})=>({x:x-(left+right)/2,y:y-(top+bottom)/2}))};
}
function regularPolygon(sides,diameter){
  return Array.from({length:sides},(_,i)=>{
    const angle=i*2*Math.PI/sides;
    return {x:diameter*Math.sin(angle)/2,y:-diameter*Math.cos(angle)/2};
  });
}
function resizedShape(f,width,depth){
  const shape=shapeFields(f);
  if (shape.points) {
    shape.points=shape.points.map(({x,y})=>({x:x*(width/f.width),y:y*(depth/f.depth)}));
  }
  return {...shape,width,depth};
}
function fixtureSize(f){
  return shapeOf(f)==='circle' && f.width===f.depth ? 'Ø '+number(f.width) : number(f.width)+' × '+number(f.depth);
}
function boxCorners(box){
  return [{x:box.left,y:box.top},{x:box.right,y:box.bottom}];
}
function contentBounds(p){
  return bounds([...p.points,...p.fixtures.flatMap(f=>boxCorners(fixtureBounds(f)))]);
}
function fitView(){
  const b = draw ? bounds([...rectangle(draw.width,draw.length),...draw.points]) : contentBounds(plan());
  const width = Math.max(svg.clientWidth,1), height = Math.max(svg.clientHeight,1);
  camera.scale = Math.min(width*.76/Math.max(b.right-b.left,1),height*.73/Math.max(b.bottom-b.top,1));
  camera.base = camera.scale;
  camera.x = (b.left+b.right)/2-width/2/camera.scale;
  camera.y = (b.top+b.bottom)/2-height/2/camera.scale;
  render();
}
function world(point){
  return {x:camera.x+point.x/camera.scale,y:camera.y+point.y/camera.scale};
}
const snapAxes=['x','y'];
const axisSides={x:['left','right'],y:['top','bottom']};
const axisRange=(box,axis)=>axisSides[axis].map(side=>box[side]);
const crossAxis={x:'y',y:'x'};
const snapEpsilon=1e-7;
let snapGuides={};

function intervalGap(a,b,c,d){
  return Math.max(0,c-b,a-d);
}
function closerSnap(best,candidate){
  if (!best) return candidate;
  const difference=candidate.distance-best.distance;
  if (difference < -snapEpsilon ||
      (Math.abs(difference)<=snapEpsilon && candidate.gap<best.gap)) return candidate;
  return best;
}
function snapPosition(raw,fixture,vertices){
  const p=plan(), result={x:round(raw.x),y:round(raw.y)};
  if (!p.snap) return {position:result,guides:{}};

  const threshold=Math.min(480,Math.max(8,16/camera.scale));
  const box=fixture ? rotatedBounds(fixture) : {left:0,right:0,top:0,bottom:0};
  const edges=axis=>axisRange(box,axis);
  const offsets=axis=>fixture ? [...edges(axis),0] : [0];
  const matches={};
  const candidate=(axis,offset,target,gap=0)=>{
    const value=target-offset;
    return {value,target,gap,distance:Math.abs(value-raw[axis])};
  };
  const offer=(axis,offset,target,gap=0)=>{
    const match=candidate(axis,offset,target,gap);
    if (match.distance<=threshold) matches[axis]=closerSnap(matches[axis],match);
  };
  const gapTo=(axis,min,max)=>{
    const [low,high]=edges(axis);
    return intervalGap(raw[axis]+low,raw[axis]+high,min,max);
  };
  let diagonal;
  if (fixture) {
    for (const other of p.fixtures) {
      if (other===fixture) continue;
      const otherBox=fixtureBounds(other);
      for (const axis of snapAxes) {
        const cross=crossAxis[axis];
        const gap=gapTo(cross,...axisRange(otherBox,cross));
        offer(axis,0,other[axis],gap);
        for (const offset of edges(axis)) {
          for (const target of axisRange(otherBox,axis)) offer(axis,offset,target,gap);
        }
      }
    }
    p.points.forEach((a,i)=>{
      const b=p.points[(i+1)%p.points.length];
      if (a.x===b.x || a.y===b.y) {
        const axis=a.x===b.x?'x':'y', cross=crossAxis[axis];
        const gap=gapTo(cross,Math.min(a[cross],b[cross]),Math.max(a[cross],b[cross]));
        if (gap<=threshold) {
          for (const offset of edges(axis)) offer(axis,offset,a[axis],gap);
        }
        return;
      }
      const dx=b.x-a.x,dy=b.y-a.y;
      for (const ox of edges('x')) {
        for (const oy of edges('y')) {
          const fraction=((raw.x+ox-a.x)*dx+(raw.y+oy-a.y)*dy)/(dx*dx+dy*dy);
          const t=Math.max(0,Math.min(1,fraction));
          const x=candidate('x',ox,a.x+t*dx),y=candidate('y',oy,a.y+t*dy);
          const distance=Math.hypot(x.distance,y.distance);
          if (x.distance<=threshold && y.distance<=threshold &&
              (!diagonal || distance<diagonal.distance-snapEpsilon)) {
            diagonal={x,y,distance};
          }
        }
      }
    });
  } else {
    for (const vertex of vertices) {
      for (const axis of snapAxes) {
        const cross=crossAxis[axis];
        offer(axis,0,vertex[axis],Math.abs(raw[cross]-vertex[cross]));
      }
    }
  }
  // A diagonal wall needs both coordinates to put the corner on the segment.
  if (diagonal && snapAxes.every(axis=>closerSnap(matches[axis],diagonal[axis])===diagonal[axis])) {
    Object.assign(matches,{x:diagonal.x,y:diagonal.y});
  }
  const guides={};
  for (const axis of snapAxes) {
    if (!matches[axis]) {
      for (const offset of offsets(axis)) {
        const target=Math.round((raw[axis]+offset)/p.step)*p.step;
        offer(axis,offset,target);
      }
    }
    if (matches[axis]) {
      result[axis]=matches[axis].value;
      guides[axis]=matches[axis].target;
    }
  }
  return {position:result,guides};
}
function guideMarkup(u){
  if (!plan().snap || !Object.keys(snapGuides).length) return '';
  const b=bounds(draw ? [...rectangle(draw.width,draw.length),...draw.points] : plan().points);
  const pad=14*u;
  const {x,y}=snapGuides;
  const path=(x===undefined?'':'M'+x+' '+(b.top-pad)+'V'+(b.bottom+pad))+
    (y===undefined?'':'M'+(b.left-pad)+' '+y+'H'+(b.right+pad));
  return '<g class="snap-guide" data-testid="snap-guide" data-guide="true" aria-hidden="true">'+
    '<path class="snap-guide-halo" d="'+path+'"/><path d="'+path+'"/></g>';
}
function zoomAt(point,factor){
  const anchor = world(point);
  setZoom(anchor,point,camera.scale*factor);
  render();
}
function setZoom(anchor,point,scale){
  camera.scale = Math.min(camera.base*160,Math.max(camera.base*.025,scale));
  camera.x = anchor.x-point.x/camera.scale;
  camera.y = anchor.y-point.y/camera.scale;
}
const path = points => points.map(p => p.x+','+p.y).join(' ');
function niceLength(value){
  const power = 10**Math.floor(Math.log10(value));
  return ([5,2,1].find(n => n*power<=value) ?? 1)*power;
}
function scaleMark(x,y,u){
  const length = niceLength(96*u);
  const label = length >= 1000 ? number(length/1000)+' m' : number(Math.round(length))+' mm';
  return '<g transform="translate('+x+' '+y+')" fill="#435775"><path d="M0 '+(-5*u)+'V0H'+length+'V'+(-5*u)+'" fill="none" stroke="#435775" stroke-width="'+1.5*u+'"/><text x="'+length/2+'" y="'+(-8*u)+'" text-anchor="middle" font-size="'+12*u+'">'+label+'</text></g>';
}
function dimension(a,b,u,side=1,gap=15,rotation=0,edge){
  const dx=b.x-a.x,dy=b.y-a.y, length=Math.hypot(dx,dy);
  if (!length) return '';
  const offsetX=side*dy/length*u*gap, offsetY=-side*dx/length*u*gap;
  let angle=Math.atan2(dy,dx)*180/Math.PI;
  const orientation=((angle+rotation)%360+360)%360;
  if (orientation>90 && orientation<=270) angle+=180;
  const x=(a.x+b.x)/2+offsetX,y=(a.y+b.y)/2+offsetY;
  const label=number(length)+' mm';
  const hit=edge===undefined ? '' :
    '<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" fill="none" stroke="transparent" stroke-width="'+44*u+'" pointer-events="stroke"/>'+
    labelHit(x,y,u,label,angle);
  return '<g '+(edge===undefined?'pointer-events="none"':'data-edge="'+edge+'" data-testid="edge-'+edge+'" pointer-events="none"')+'>'+hit+'<path d="M'+(a.x+offsetX)+' '+(a.y+offsetY)+'L'+(b.x+offsetX)+' '+(b.y+offsetY)+' M'+a.x+' '+a.y+'l'+offsetX*1.22+' '+offsetY*1.22+' M'+b.x+' '+b.y+'l'+offsetX*1.22+' '+offsetY*1.22+'" fill="none" stroke="#7084a5" stroke-width="'+u+'"/><text transform="translate('+x+' '+y+') rotate('+angle+')" y="'+(-3*u)+'" text-anchor="middle" font-size="'+12*u+'" fill="#425778" stroke="#fff" stroke-width="'+3*u+'" paint-order="stroke">'+label+'</text></g>';
}
function labelHit(x,y,u,label,angle=0){
  const halfWidth=Math.max(22,label.length*4+7)*u;
  return '<rect transform="translate('+x+' '+y+') rotate('+angle+')" x="'+(-halfWidth)+'" y="'+(-22*u)+'" width="'+2*halfWidth+'" height="'+44*u+'" fill="transparent" pointer-events="all"/>';
}
function angleMarkup(points,i,u,winding,exporting){
  const angle=interiorAngle(points,i,winding);
  if (!validAngle(angle)) return '';
  const n=points.length,p=points[i],next=points[(i+1)%n],previous=points[(i+n-1)%n];
  const heading=headingFrom(p,next), r=Math.min(18*u,distance(p,next)*.35,distance(p,previous)*.35);
  const at=(a,radius)=>({x:p.x+radius*Math.cos(radians(a)),y:p.y+radius*Math.sin(radians(a))});
  const start=at(heading,r),end=at(heading+winding*angle,r);
  const {x,y}=at(heading+winding*angle/2,r+15*u);
  const label=number(angle)+'°';
  return '<g pointer-events="none"'+(exporting?'':' data-angle="'+i+'" data-testid="angle-'+i+'"')+'>'+
    '<path d="M'+path([start])+' A'+r+' '+r+' 0 '+(angle>180?1:0)+' '+(winding>0?1:0)+' '+path([end])+'" fill="none" stroke="#2859e9" stroke-width="'+1.4*u+'"/>'+
    (exporting?'':labelHit(x,y,u,label))+
    '<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+12*u+'" fill="#214dbf" stroke="#fff" stroke-width="'+3*u+'" paint-order="stroke">'+label+'</text></g>';
}
function contrast(color){
  const rgb = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255).map(x => x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179 ? '#000000' : '#ffffff';
}
const measure = document.createElement('canvas').getContext('2d');
const svgFont = 'system-ui, sans-serif';
function fitText(text,width,maxSize,weight){
  measure.font = weight+' 100px '+svgFont;
  const metrics = measure.measureText(text);
  const halfWidth = Math.max(metrics.width/2,metrics.width/2+(metrics.actualBoundingBoxLeft || 0),
    (metrics.actualBoundingBoxRight || 0)-metrics.width/2);
  return Math.min(maxSize,width*50/Math.max(halfWidth,.01));
}
function shapeMarkup(f,attributes,radius=0){
  if (shapeOf(f)==='circle') return '<ellipse rx="'+f.width/2+'" ry="'+f.depth/2+'" '+attributes+'/>';
  if (shapeOf(f)!=='rect') return '<polygon points="'+path(localOutline(f))+'" '+attributes+'/>';
  return '<rect x="'+(-f.width/2)+'" y="'+(-f.depth/2)+'" width="'+f.width+'" height="'+f.depth+'" rx="'+radius+'" '+attributes+'/>';
}
function shapePreview(f){
  const pad=Math.max(f.width,f.depth)*.08;
  return '<svg viewBox="'+[-f.width/2-pad,-f.depth/2-pad,f.width+2*pad,f.depth+2*pad].join(' ')+'" aria-hidden="true">'+
    shapeMarkup(f,'fill="'+f.color+'" stroke="#405880" stroke-width="1" vector-effect="non-scaling-stroke"')+'</svg>';
}
function labelBox(f){
  if (shapeOf(f)==='circle') return {x:0,y:0,width:f.width*.65,height:f.depth*.65};
  const points=localOutline(f);
  let x=0,y=0;
  for (const [i,a] of points.entries()) {
    const b=points[(i+1)%points.length], cross=a.x*b.y-b.x*a.y;
    x+=(a.x+b.x)*cross;
    y+=(a.y+b.y)*cross;
  }
  const divisor=6*signedArea(points);
  x/=divisor;
  y/=divisor;
  if (!axisSections(points,'x',y,true).some(([left,right])=>left<x && x<right)) {
    // A concave polygon can have its centroid outside its own outline.
    const levels=[...new Set(points.map(p=>p.y))].sort((a,b)=>a-b);
    let widest=0;
    for (let i=1;i<levels.length;i++) {
      const level=(levels[i-1]+levels[i])/2;
      for (const [left,right] of axisSections(points,'x',level,true)) {
        if (right-left>widest) {
          widest=right-left;
          x=(left+right)/2;
          y=level;
        }
      }
    }
  }
  let ratio=.33;
  for (const [i,a] of points.entries()) {
    const b=points[(i+1)%points.length], dx=b.x-a.x,dy=b.y-a.y;
    // Measure in bbox units so long, narrow shapes can still use their width.
    const ax=(a.x-x)/f.width, ay=(a.y-y)/f.depth;
    const bx=dx/f.width,by=dy/f.depth;
    const normalizedT=Math.max(0,Math.min(1,-(ax*bx+ay*by)/(bx*bx+by*by)));
    ratio=Math.min(ratio,Math.hypot(ax+bx*normalizedT,ay+by*normalizedT)*.68);
  }
  return {x,y,width:2*ratio*f.width,height:2*ratio*f.depth};
}
function shapedLabel(f,u,angle){
  const {x,y,width,height}=labelBox(f);
  const dimensions=fixtureSize(f);
  const details=height>=28*u && width>=60*u && fitText(dimensions,width,11*u,400)>=8*u;
  const size=fitText(f.name,width,Math.min(height*(details ? .42 : .82),22*u),600);
  const detailSize=fitText(dimensions,width,Math.min(height*.30,11*u),400);
  return '<g transform="translate('+x+' '+y+') rotate('+angle+')" fill="'+contrast(f.color)+'" text-anchor="middle" pointer-events="none">'+
    '<text dominant-baseline="central" font-size="'+size+'" font-weight="600">'+esc(f.name)+'</text>'+
    (details?'<text y="'+height*.32+'" dominant-baseline="central" font-size="'+detailSize+'">'+dimensions+'</text>':'')+'</g>';
}
function rectangleLabel(f,u,angle,exporting){
  measure.font = '600 100px '+svgFont;
  const textWidth = Math.max(measure.measureText(f.name).width/100,.01);
  const size = exporting ? fitText(f.name,f.width*.84,Math.min(f.depth*.34,22*u),600) :
    Math.min(f.depth*.43,f.width*.9/textWidth,22*u);
  const details = exporting || (f.depth>42*u && f.width>90*u && size>=10*u);
  const dimensions = details ? number(f.width)+' × '+number(f.depth) : '';
  const detailSize = exporting ? fitText(dimensions,f.width*.84,Math.min(f.depth*.23,12*u),400) :
    Math.min(10*u,f.width*.085);
  return '<g transform="rotate('+angle+')" fill="'+contrast(f.color)+'" text-anchor="middle" pointer-events="none">'+
    '<text y="'+(exporting?-size*.6:details?-7*u:0)+'" dominant-baseline="central" font-size="'+size+'" font-weight="600">'+esc(f.name)+'</text>'+
    (details?'<text y="'+(exporting?detailSize*.6:11*u)+'" dominant-baseline="central" font-size="'+detailSize+'">'+dimensions+'</text>':'')+'</g>';
}
function fixtureMarkup(f,u,isSelected,exporting){
  const turn = ((f.rotation%360)+360)%360;
  const angle = turn>90 && turn<=270 ? 180 : 0;
  return '<g data-testid="fixture" data-item="'+f.id+'" transform="translate('+f.x+' '+f.y+') rotate('+f.rotation+')" aria-label="'+esc(f.name)+'">'+
    shapeMarkup(f,'fill="'+f.color+'" stroke="'+(isSelected?'#2859e9':'#405880')+'" stroke-opacity="'+(isSelected?1:.55)+'" stroke-width="'+(isSelected?2.5:1)*u+'"',Math.min(f.depth*.1,f.width*.1,5*u))+
    (shapeOf(f)==='rect' ? rectangleLabel(f,u,angle,exporting) : shapedLabel(f,u,angle))+
    (isSelected && !exporting ?
      dimension({x:-f.width/2,y:-f.depth/2},{x:f.width/2,y:-f.depth/2},u,1,10,f.rotation)+
      dimension({x:f.width/2,y:-f.depth/2},{x:f.width/2,y:f.depth/2},u,1,10,f.rotation) : '')+'</g>';
}
function gridMarkup(x,y,w,h,u){
  const step=plan().step;
  let visual=step;
  while(visual<11*u) visual*=5;
  const major=visual*5;
  return '<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="'+visual+'" height="'+visual+'"><path d="M'+visual+' 0H0V'+visual+'" fill="none" stroke="#ccd9ed" stroke-width="'+u+'"/></pattern><pattern id="major" patternUnits="userSpaceOnUse" width="'+major+'" height="'+major+'"><path d="M'+major+' 0H0V'+major+'" fill="none" stroke="#afc3e1" stroke-width="'+1.2*u+'"/></pattern></defs>'+
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#grid)"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#major)"/>';
}
function axisSections(points,axis,level,interior=false){
  const cross=crossAxis[axis], crossings=[], edges=[];
  for (const [i,a] of points.entries()) {
    const b=points[(i+1)%points.length];
    const low=Math.min(a[cross],b[cross]), high=Math.max(a[cross],b[cross]);
    if (level<low || level>high) continue;
    if (low===high) {
      if (!interior) edges.push([Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis])]);
      continue;
    }
    const at=a[axis]+(b[axis]-a[axis])*(level-a[cross])/(b[cross]-a[cross]);
    if (level<high) crossings.push(at);
    else if (!interior) edges.push([at,at]);
  }
  crossings.sort((a,b)=>a-b);
  for (let i=0;i<crossings.length;i+=2) edges.push([crossings[i],crossings[i+1]]);
  return edges;
}
function gapGeometry(f){
  return {f,box:fixtureBounds(f),points:fixtureOutline(f)};
}
function fixtureSections(geometry,axis,level){
  const {f,points}=geometry;
  if (shapeOf(f)!=='circle') return axisSections(points,axis,level);
  const cross=crossAxis[axis], offset=level-f[cross], angle=radians(f.rotation);
  const cos=Math.cos(angle),sin=Math.sin(angle), rx=f.width/2,ry=f.depth/2;
  const xRadius=Math.hypot(rx*cos,ry*sin), yRadius=Math.hypot(rx*sin,ry*cos);
  const crossRadius=axis==='x'?yRadius:xRadius;
  const t=offset/crossRadius;
  if (Math.abs(t)>1+snapEpsilon) return [];
  // The rotated ellipse has a shifted chord center away from its central axis.
  const covariance=(rx*rx-ry*ry)*sin*cos;
  const center=f[axis]+covariance*t/crossRadius;
  const half=rx*ry/crossRadius*Math.sqrt(Math.max(0,1-t*t));
  return [[center-half,center+half]];
}
function gapSamples(a,b,cross,low,high){
  const middle=(low+high)/2;
  const samples=new Set([middle,low,high]);
  for (let i=1;i<32;i++) samples.add(low+(high-low)*i/32);
  // Include corners so a narrow tip has a chance to produce the minimum.
  for (const geometry of [a,b]) {
    if (geometry.f && shapeOf(geometry.f)==='circle') continue;
    for (const point of geometry.points) {
      if (point[cross]>low && point[cross]<high) samples.add(point[cross]);
    }
  }
  return samples;
}
function gapBetween(a,b,axis,sign){
  const cross=crossAxis[axis], end=sign>0?1:0;
  const [al,ah]=axisRange(a.box,cross), [bl,bh]=axisRange(b.box,cross);
  const low=Math.max(al,bl),high=Math.min(ah,bh);
  if (high-low<=snapEpsilon) return;
  const [aMin,aMax]=axisRange(a.box,axis), [bMin,bMax]=axisRange(b.box,axis);
  if (!b.wall && (sign>0 ? bMax<=aMin : bMin>=aMax)) return;
  const forward=sign*(bMin+bMax-aMin-aMax)>=0;
  if (!b.wall && shapeOf(a.f)==='rect' && shapeOf(b.f)==='rect') {
    if (!forward) return;
    const start=end?aMax:aMin, stop=end?bMin:bMax;
    return {start,stop,level:(low+high)/2,gap:Math.max(0,sign*(stop-start))};
  }
  let best;
  for (const level of gapSamples(a,b,cross,low,high)) {
    const spans=fixtureSections(a,axis,level);
    if (!spans.length) continue;
    const start=sign*Math.max(...spans.map(span=>sign*span[end]));
    const stops=b.wall ? axisSections(b.points,axis,level,true).flat().filter(value=>sign*(value-start)>=-snapEpsilon) :
      fixtureSections(b,axis,level).filter(span=>sign*(span[1-end]-start)>=-snapEpsilon ||
        (forward && sign*(span[end]-start)>=-snapEpsilon)).map(span=>span[1-end]);
    if (!stops.length) continue;
    const stop=sign*Math.min(...stops.map(value=>sign*value));
    const gap=Math.max(0,sign*(stop-start));
    if (!best || gap<best.gap-snapEpsilon) best={start,stop,level,gap};
    if (gap===0) break;
  }
  return best;
}
function nearestGap(source,obstacles,axis,sign,maxGap=Infinity){
  let nearest;
  const start=axisRange(source.box,axis)[sign>0?1:0];
  for (const target of obstacles) {
    if (target===source) continue;
    const edge=axisRange(target.box,axis)[sign>0?0:1];
    if (!target.wall && sign*(edge-start)>(nearest?.gap??maxGap)) continue;
    const result=gapBetween(source,target,axis,sign);
    if (result && result.gap<=(nearest?.gap??maxGap)) {
      nearest={...result,axis,source:source.f.id,target:target.f?.id};
      if (nearest.gap===0) break;
    }
  }
  return nearest;
}
function gapsFor(source,obstacles,all){
  const directions=all ? [['x',1],['y',1]] : [['x',-1],['x',1],['y',-1],['y',1]];
  return directions.map(([axis,sign])=>nearestGap(source,obstacles,axis,sign,all?6000:Infinity)).filter(Boolean);
}
function gapLabel(distance){
  return number(distance>=10?Math.round(distance):Math.round(distance*10)/10)+' mm';
}
function gapMarkup(g,u,selected){
  const label=gapLabel(g.gap), horizontal=g.axis==='x';
  const {start,stop,level}=g, mid=(start+stop)/2;
  const color=selected?'#0f766e':'#428782', tick=(selected?4:3)*u;
  const [x,y]=horizontal?[mid,level-5*u]:[level+5*u,mid];
  const line=horizontal?
    'M'+start+' '+level+'H'+stop+'M'+start+' '+(level-tick)+'v'+2*tick+'M'+stop+' '+(level-tick)+'v'+2*tick:
    'M'+level+' '+start+'V'+stop+'M'+(level-tick)+' '+start+'h'+2*tick+'M'+(level-tick)+' '+stop+'h'+2*tick;
  return '<g pointer-events="none" data-testid="gap-dim" data-gap="'+g.gap+'">'+
    '<path d="'+line+'" stroke="white" stroke-width="'+3*u+'" fill="none"/>'+
    '<path d="'+line+'" stroke="'+color+'" stroke-width="'+1.1*u+'" fill="none"/>'+
    '<text x="'+x+'" y="'+y+'" text-anchor="'+(horizontal?'middle':'start')+'" dominant-baseline="central" font-size="'+
    (selected?12:10)*u+'" font-weight="600" fill="'+color+'" stroke="white" stroke-width="'+3*u+'" paint-order="stroke">'+label+'</text></g>';
}
function planGaps(p,u,exporting){
  const selected=exporting ? null : p.fixtures.find(f=>f.id===selection);
  if (!selected && !p.showGaps) return '';
  const entries=p.fixtures.map(gapGeometry), source=entries.find(entry=>entry.f===selected);
  const pairKey=g=>g.axis+':'+JSON.stringify([g.source,g.target].sort());
  const dragging=!exporting && gesture?.kind==='move' && gesture.item && gesture.moved;
  const active=source ? gapsFor(source,[...entries,{wall:true,points:p.points,box:bounds(p.points)}],false)
    .filter(g=>g.gap>=.5 && (dragging || g.gap>=14*u)) : [];
  const seen=new Set(active.filter(g=>g.target!==undefined).map(pairKey));
  const whole=p.showGaps ? entries.flatMap(entry=>gapsFor(entry,entries,true)).filter(g=>{
    const minimum=exporting ? Math.max(12,gapLabel(g.gap).length*6)*u : 24*u;
    if (g.gap<.5 || g.gap<minimum || seen.has(pairKey(g))) return false;
    seen.add(pairKey(g));
    return true;
  }) : [];
  return whole.map(g=>gapMarkup(g,u,false)).join('')+active.map(g=>gapMarkup(g,u,true)).join('');
}
function planMarkup(p,u,exporting=false){
  const venueSelected=!exporting && selection==='venue';
  const outline='<polygon data-venue="true" points="'+path(p.points)+'" fill="'+(exporting?'#fff':'#ffffffac')+'" stroke="'+(venueSelected?'#2859e9':'#405880')+'" stroke-width="'+2*u+'"/>';
  const polygon=p.kind==='polygon', winding=Math.sign(signedArea(p.points));
  const dimensions=p.kind==='circle'?dimension({x:bounds(p.points).left,y:bounds(p.points).top},{x:bounds(p.points).right,y:bounds(p.points).top},u,1,15): (polygon?(p.points.length<=24?p.points.map((_,i)=>i):[]):[0,3]).map(i =>
    dimension(p.points[i],p.points[(i+1)%p.points.length],u,winding,15,0,polygon && !exporting ? i : undefined)).join('');
  const angles=polygon && p.showAngles!==false ? p.points.map((_,i)=>angleMarkup(p.points,i,u,winding,exporting)).join('') : '';
  const handles=venueSelected && polygon ? p.points.map((point,i) =>
    '<g data-vertex="'+i+'"><circle cx="'+point.x+'" cy="'+point.y+'" r="'+17*u+'" fill="transparent"/><circle cx="'+point.x+'" cy="'+point.y+'" r="'+8*u+'" fill="#fff" stroke="#2859e9" stroke-width="'+2*u+'"/></g>').join('') : '';
  const cutting=!exporting && cutAnchors?.length
    ? (cutAnchors.length===2?'<polyline points="'+path(cutAnchors)+'" fill="none" stroke="#bd4b00" stroke-dasharray="'+6*u+' '+4*u+'" stroke-width="'+2*u+'"/>':'')+
      cutAnchors.map(point=>'<circle cx="'+point.x+'" cy="'+point.y+'" r="'+6*u+'" fill="#bd4b00"/>').join('')
    : '';
  return outline+dimensions+p.fixtures.map(f=>fixtureMarkup(f,u,!exporting && selection===f.id,exporting)).join('')+angles+planGaps(p,u,exporting)+handles+cutting;
}
function drawPreview(u){
  const last=draw.points.at(-1), next=draw.preview;
  $('draw-info').textContent='';
  if (!last || !next || !validLength(distance(last,next))) return '';
  const heading=headingFrom(last,next), previous=draw.points.at(-2);
  const angle=previous ? wrapAngle(headingFrom(last,previous)-heading) : heading;
  const info=number(distance(last,next))+' mm · '+(previous?'内角 ':'方向 ')+number(angle)+'°';
  $('draw-info').textContent=info;
  const x=(last.x+next.x)/2,y=(last.y+next.y)/2-10*u;
  return '<g pointer-events="none"><path d="M'+path([last])+' L'+path([next])+'" fill="none" stroke="#2859e9" stroke-width="'+1.5*u+'" stroke-dasharray="'+6*u+' '+4*u+'"/>'+
    '<text data-testid="live-draw-info" x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+12*u+'" fill="#214dbf" stroke="#fff" stroke-width="'+3*u+'" paint-order="stroke">'+info+'</text></g>';
}
function render(){
  $('draw-bar').hidden = !draw;
  const u=1/camera.scale,w=Math.max(svg.clientWidth,1)*u,h=Math.max(svg.clientHeight,1)*u;
  svg.setAttribute('viewBox',[camera.x,camera.y,w,h].join(' '));
  svg.setAttribute('font-family',svgFont);
  let scene = plan().grid || draw ? gridMarkup(camera.x,camera.y,w,h,u) : '';
  if (draw) {
    scene += '<polyline points="'+path(draw.points)+'" fill="none" stroke="#2859e9" stroke-width="'+2*u+'"/>';
    scene += draw.points.map((point,i) => '<circle data-draw-point="'+i+'" cx="'+point.x+'" cy="'+point.y+'" r="'+8*u+'" fill="'+(i?'#2859e9':'#fff')+'" stroke="#2859e9" stroke-width="'+2*u+'"/>').join('');
    scene+=drawPreview(u);
    const hasPoint=draw.points.length>0;
    $('draw-angle-label').textContent=draw.points.length>1?'内角 °':'方向 °';
    for (const control of $('draw-bar').querySelectorAll('.draw-controls:first-child input, .draw-controls:first-child button')) {
      control.disabled=!hasPoint || draw.points.length>=500;
    }
    $('draw-back').disabled=!hasPoint;
    $('draw-count').textContent = draw.points.length+' 个顶点';
    $('draw-close').disabled = draw.points.length<3;
  } else {
    scene += planMarkup(plan(),u);
  }
  svg.innerHTML = scene+guideMarkup(u)+scaleMark(camera.x+15*u,camera.y+h-19*u,u);
  $('selection-bar').hidden = !!draw || !selectedFixture();
  $('zoom-value').textContent = Math.round(camera.scale/camera.base*100)+'%';
}
function selectedFixture(){
  return plan().fixtures.find(f => f.id===selection);
}
function field(label,id,value,options=''){
  return '<label class="field">'+label+'<input id="'+id+'" value="'+esc(value)+'" '+options+'></label>';
}
const positive='type="number" min="0.001" max="1000000000" step="any" required';
function properties(){
  const p=plan(), f=selectedFixture(), b=bounds(p.points);
  const head = title => '<div class="panel-heading"><h2>'+title+'</h2><button id="properties-close" aria-label="关闭属性">'+icon('close')+'</button></div>';
  const metric = (label,value) => '<div class="metric"><span>'+label+'</span><strong>'+value+'</strong></div>';
  $('properties').innerHTML = f ? head('货架属性')+'<form id="properties-form" class="property-content"><div class="fields">'+
    '<label class="field full">名称<input id="placed-name" maxlength="100" required value="'+esc(f.name)+'"></label>'+
    field('X · mm','placed-x',f.x,'type="number" step="any" required')+
    field('Y · mm','placed-y',f.y,'type="number" step="any" required')+
    '<div class="field full">形状<span class="muted">'+shapeNames[shapeOf(f)]+'</span></div>'+
    field('宽 · mm','placed-w',f.width,positive)+field('深 · mm','placed-d',f.depth,positive)+
    field('旋转 · °','placed-r',f.rotation,'type="number" step="any" required')+field('颜色','placed-c',f.color,'type="color"')+
    '</div><p class="hint">坐标以形状外接框中心为准。选中货架显示四向间距，底部「间距」可查看全场相邻货架。</p><button class="primary">应用属性</button></form>' :
    head('场地信息')+'<div class="property-content"><p class="muted">'+(p.kind==='rect'?'矩形场地':p.kind==='circle'?'圆形场地':'多边形场地')+'</p><div class="metrics">'+
    metric('场地面积',number(area(p.points))+' m²')+metric('已放货架',p.fixtures.length+' 件')+
    metric('外接宽度',number(b.right-b.left)+' mm')+metric('外接长度',number(b.bottom-b.top)+' mm')+
    '</div><p class="hint">'+(p.kind==='polygon'?'点击边长可改长度，点击顶点可改内角。选中场地后可拖动顶点。':'点击货架后，可拖动调整位置。')+' 选中货架显示四向间距，底部「间距」可查看全场相邻货架。</p>'+
    '<button id="select-venue" class="outline">'+(p.kind==='polygon'?'选择场地顶点':'选择场地')+'</button> <button id="add-anchor" class="outline" aria-pressed="'+addingAnchor+'">'+(addingAnchor?'取消新增锚点':'新增锚点')+'</button> <button id="cut-venue" class="outline" aria-pressed="'+!!cutAnchors+'">'+(cutAnchors?'取消裁剪':'直线裁剪')+'</button> <button id="venue-home">回到首页</button><div class="venue-rebuild"><button id="rebuild-venue" class="outline">重建场地图</button></div></div>';
  $('properties-close').onclick = () => {
    $('properties').classList.remove('open');
    if (isCompact()) return;
    selection=null;
    render();
    properties();
  };
  if (!f) {
    $('select-venue').onclick=()=>{addingAnchor=false;cutAnchors=null;selection='venue';$('properties').classList.remove('open');properties();render();};
    $('add-anchor').onclick=()=>{
      if (draw) return toast('请先完成或取消当前绘制');
      cutAnchors=null;
      addingAnchor=!addingAnchor;
      selection='venue';
      $('properties').classList.remove('open');
      properties();
      render();
      if (addingAnchor) toast('点击场地边线新增锚点，再拖动锚点改变轮廓');
    };
    $('cut-venue').onclick=()=>{
      if (draw) return toast('请先完成或取消当前绘制');
      addingAnchor=false;
      cutAnchors=cutAnchors?null:[];
      selection='venue';
      $('properties').classList.remove('open');
      properties();
      render();
      if (cutAnchors) toast('在场地边线上依次点两个裁剪锚点');
    };
    $('rebuild-venue').onclick=()=>newVenue(true);
    $('venue-home').onclick=()=>{location.assign(location.pathname.startsWith('/plan/')?'/':STUDIO_ORIGIN+'/');};
    return;
  }
  $('properties-form').onsubmit = event => {
    event.preventDefault();
    const name=$('placed-name').value.trim(), values=['x','y','w','d','r'].map(key=>$('placed-'+key).valueAsNumber);
    if (!name || values.some(value=>!Number.isFinite(value)||Math.abs(value)>1e9)) return toast('请检查名称和数值');
    const [x,y,width,depth,angle]=values;
    if (!validLength(width) || !validLength(depth)) return toast('请输入有效尺寸');
    change(()=>Object.assign(f,{name,x,y,...resizedShape(f,width,depth),rotation:angle%360,color:$('placed-c').value}));
    if (isCompact()) $('properties').classList.remove('open');
  };
}
function library(){
  const filter=$('library-category-filter')?.value;
  const byName=new Map(categoryModels.map(model=>[normalizeName(model.name),model]));
  const byId=new Map(categoryModels.map(model=>['model-'+model.id,model]));
  const entries=filter?state.library.filter(type=>((byId.get(type.modelId?'model-'+type.modelId:type.id)||byName.get(normalizeName(type.name)))?.categoryId||'-')===filter):state.library;
  $('library-list').innerHTML=entries.map(type=>{
    const id=esc(type.id);
    const color=type.members?type.members[0].color:type.color;
    const shape=shapeOf(type), custom=shape!=='rect';
    const prefix=shape==='triangle'?'三角形 ':shape==='polygon'?type.points.length+' 边形 ':'';
    const detail=type.members?type.members.length+' 件组合':prefix+fixtureSize(type)+' mm';
    const preview=custom?shapePreview(type):icon('shelf');
    return '<div class="library-card"><button data-place="'+id+'" title="'+esc(type.name)+'"><span class="preview" style="--tile:'+(custom?'transparent':esc(color))+'">'+preview+'</span><span class="library-card-text"><strong>'+esc(type.name)+'</strong><small>'+detail+'</small></span></button>'+
      '<button data-edit="'+id+'" aria-label="编辑 '+esc(type.name)+'">编辑</button>'+
      '<button data-delete="'+id+'" class="danger" aria-label="删除 '+esc(type.name)+'">删除</button></div>';
  }).join('')||'<p class="muted">货架库为空</p>';
}
function refresh(){
  const p=plan();
  if (selection!=='venue' && !selectedFixture()) selection=null;
  $('plan-name').textContent=p.name;
  $('plan-area').textContent=number(area(p.points))+' m²';
  $('grid-btn').setAttribute('aria-pressed',p.grid);
  $('snap-btn').setAttribute('aria-pressed',p.snap);
  $('btn-toggle-gaps').setAttribute('aria-pressed',p.showGaps===true);
  $('btn-toggle-angles').hidden=p.kind!=='polygon';
  $('btn-toggle-angles').setAttribute('aria-pressed',p.kind==='polygon' && p.showAngles!==false);
  $('snap-size').value=p.step;
  $('undo').disabled=!past.length || !!draw;
  $('redo').disabled=!future.length || !!draw;
  properties();
  library();
  render();
}
function modal(title,body,footer=''){
  dialog.innerHTML='<div class="modal-head"><h2>'+title+'</h2><button id="modal-close" type="button" aria-label="关闭">'+icon('close')+'</button></div>'+body+footer+'<p class="modal-status" role="status" hidden></p>';
  $('modal-close').onclick=()=>dialog.close();
  if (!dialog.open) dialog.showModal();
}
const foot=content=>'<div class="modal-foot">'+content+'</div>';
function geometryEditor(index,edge){
  const p=plan(), input=edge?'edge-length':'vertex-angle';
  const value=edge?distance(p.points[index],p.points[(index+1)%p.points.length]):interiorAngle(p.points,index);
  selection='venue';
  render();
  properties();
  modal(edge?'边长 · mm':'内角 · °','<form id="geometry-form" novalidate><div class="modal-body">'+
    field(edge?'长度 · mm':'角度 · °',input,value,'type="number" step="any" inputmode="decimal" data-testid="'+input+'"')+
    (edge?'<fieldset class="edge-anchor"><legend>固定端点</legend><label><input type="radio" name="anchor" id="edge-fix-start" data-testid="edge-fix-start" checked>固定起点</label><label><input type="radio" name="anchor" id="edge-fix-end" data-testid="edge-fix-end">固定终点</label></fieldset>':'')+
    '</div>'+foot('<button type="button" id="geometry-cancel">取消</button><button class="primary" data-testid="btn-apply-'+(edge?'edge':'angle')+'">应用</button>')+'</form>');
  $('geometry-cancel').onclick=()=>dialog.close();
  $('geometry-form').onsubmit=event=>{
    event.preventDefault();
    const value=$(input).valueAsNumber;
    if (edge ? !validLength(value) : !validAngle(value)) {
      return toast(edge?'请输入至少 0.001 mm 的有限边长':'请输入大于 0° 且小于 360° 的内角');
    }
    const points=edge?setEdgeLength(p.points,index,value,$('edge-fix-start').checked):setInteriorAngle(p.points,index,value);
    if (!points) return toast('调整后场地无效，请检查边线是否过短、重叠或交叉');
    dialog.close();
    change(()=>{
      p.points=points;
      const {left,top}=normalize(points,p.fixtures);
      camera.x-=left;
      camera.y-=top;
    });
  };
}
const shapes={
  L:[[0,0],[9000,0],[9000,4500],[5000,4500],[5000,9000],[0,9000]],
  T:[[2500,0],[6500,0],[6500,2500],[9000,2500],[9000,7500],[0,7500],[0,2500],[2500,2500]]
};
function activate(p){
  state.active=p.id;
  addingAnchor=false;
  cutAnchors=null;
  selection=null;
  draw=null;
  $('properties').classList.remove('open');
}
function addPlan(name,points,kind){
  normalize(points);
  const p=createPlan(name,points,kind);
  p.draft=true;
  change(()=>{state.plans.push(p);activate(p);},true);
}
function vertexEditor(table,prefix,limit,onUpdate=()=>{}){
  const rows=()=>[...table.rows];
  const inputs=row=>[...row.querySelectorAll('input')];
  const coordinates=()=>rows().map(row=>{
    const [x,y]=inputs(row);
    return {x:x.valueAsNumber,y:y.valueAsNumber};
  });
  function updateMeasures(){
    const points=coordinates(), n=points.length;
    const winding=points.every(p=>Number.isFinite(p.x) && Number.isFinite(p.y))?Math.sign(signedArea(points)):0;
    rows().forEach((row,i)=>{
      const lengths=i+1<n || n>=3;
      const length=lengths?distance(points[i],points[(i+1)%n]):NaN;
      const angle=interiorAngle(points,i,winding);
      const fields=inputs(row);
      fields.forEach((input,j)=>input.dataset.testid=prefix+'-'+['x','y','length','angle'][j]+'-'+i);
      fields[2].disabled=!Number.isFinite(length) || length<=0;
      fields[3].disabled=!validAngle(angle);
      fields[2].value=Number.isFinite(length)?round(length):'';
      fields[3].value=validAngle(angle)?round(angle):'';
    });
    onUpdate();
  }
  function editMeasure(row,input,edge){
    const points=coordinates(), i=row.rowIndex-1;
    const result=edge?setEdgeLength(points,i,input.valueAsNumber):setInteriorAngle(points,i,input.valueAsNumber);
    const status=dialog.querySelector('.modal-status');
    status.hidden=true;
    if (result) {
      rows().forEach((row,j)=>{
        const [x,y]=inputs(row);
        x.value=result[j].x;
        y.value=result[j].y;
      });
    } else {
      toast(edge?'请输入至少 0.001 mm 的有效边长，调整后边线不能重叠或交叉':'请输入大于 0° 且小于 360° 的有效内角，调整后边线不能重叠或交叉');
    }
    updateMeasures();
  }
  function appendRow(x='',y=''){
    if (table.children.length>=limit) return toast('最多可添加 '+limit+' 个顶点');
    const row=table.insertRow();
    row.innerHTML=['顶点 X','顶点 Y','边长','内角'].map(label=>'<td><input type="number" step="any" inputmode="decimal" aria-label="'+label+'"></td>').join('')+
      '<td><button type="button" aria-label="移除顶点">'+icon('trash')+'</button></td>';
    const [xInput,yInput,length,angle]=inputs(row);
    xInput.value=x;
    yInput.value=y;
    xInput.oninput=yInput.oninput=updateMeasures;
    length.onchange=()=>editMeasure(row,length,true);
    angle.onchange=()=>editMeasure(row,angle,false);
    length.onkeydown=angle.onkeydown=event=>{
      if (event.key==='Enter') {
        event.preventDefault();
        event.currentTarget.blur();
      }
    };
    row.querySelector('button').onclick=()=>{row.remove();updateMeasures();};
  }
  return {coordinates,appendRow,updateMeasures};
}
function rebuildVenue(points,kind){
  const p=plan();
  normalize(points);
  change(()=>{
    p.points=points;
    p.kind=kind;
    p.showAngles=kind==='polygon' && points.length<=24;
    addingAnchor=false;
    cutAnchors=null;
    selection=null;
    $('properties').classList.remove('open');
  },true);
  toast('场地图已重建，可撤销');
}
function newVenue(rebuild=false){
  rebuild=rebuild===true;
  if (draw) return toast('请先完成或取消当前绘制');
  const current=plan(), box=bounds(current.points);
  modal(rebuild?'重建场地图':'建立新场地','<form id="venue-form"><div class="modal-body"><div class="tabs"><button type="button" id="tab-rect" class="active">矩形</button><button type="button" id="tab-circle">圆形</button><button type="button" id="tab-poly" data-testid="tab-polygon">多边形</button></div>'+
    (rebuild?'<p class="hint">重新绘制当前方案的场地边界。已摆放的货架会留在原位置。</p>':field('场地名称','venue-name','新卖场','maxlength="100" required data-testid="venue-name"'))+
    '<div id="circle-fields" hidden>'+field('直径 · mm','venue-diameter',rebuild?Math.round(box.right-box.left):4000,positive)+'</div><div id="rect-fields" class="fields">'+field('宽 · mm','venue-width',rebuild?Math.round(box.right-box.left):9000,positive+' data-testid="venue-width"')+field('长 · mm','venue-length',rebuild?Math.round(box.bottom-box.top):14000,positive+' data-testid="venue-length"')+'</div>'+
    '<div id="poly-fields" hidden><p class="hint">按边界顺序输入坐标，或在画布上点选顶点。</p><div class="row-actions"><button type="button" id="shape-l" class="outline">L形</button><button type="button" id="shape-t" class="outline">凸形</button><button type="button" id="draw-start" class="outline">在画布上绘制</button></div><div class="vertex-scroll"><table class="vertex-table"><thead><tr><th>顶点 X</th><th>Y</th><th>边长 mm</th><th>内角 °</th><th></th></tr></thead><tbody id="vertex-rows"></tbody></table></div><button type="button" id="add-vertex">'+icon('plus')+'添加顶点</button></div></div>'+
    foot('<button type="submit" class="primary" data-testid="btn-create-venue">'+(rebuild?'确认重建':'建立场地')+'</button>')+'</form>');
  let kind='rect';
  const {coordinates,appendRow,updateMeasures}=vertexEditor($('vertex-rows'),'vertex',500);
  function applyShape(shape){
    $('vertex-rows').replaceChildren();
    shape.forEach(([x,y])=>appendRow(x,y));
    updateMeasures();
  }
  applyShape(rebuild && current.kind==='polygon'?current.points.map(({x,y})=>[x,y]):shapes.L);
  function tab(next){
    kind=next;
    const polygon=kind==='polygon';
    $('rect-fields').hidden=kind!=='rect';
    $('circle-fields').hidden=kind!=='circle';
    $('venue-diameter').disabled=kind!=='circle';
    $('poly-fields').hidden=!polygon;
    $('venue-width').disabled=kind!=='rect';
    $('venue-length').disabled=kind!=='rect';
    $('tab-rect').classList.toggle('active',kind==='rect');
    $('tab-circle').classList.toggle('active',kind==='circle');
    $('tab-poly').classList.toggle('active',polygon);
  }
  tab(rebuild?current.kind:'rect');
  $('tab-rect').onclick=()=>tab('rect');
  $('tab-circle').onclick=()=>tab('circle');
  $('tab-poly').onclick=()=>tab('polygon');
  $('shape-l').onclick=()=>applyShape(shapes.L);
  $('shape-t').onclick=()=>applyShape(shapes.T);
  $('add-vertex').onclick=()=>{appendRow();updateMeasures();};
  $('draw-start').onclick=()=>{
    const name=rebuild?current.name:$('venue-name').value.trim();
    if (!name) return toast('请输入场地名称');
    $('draw-length').value='';
    $('draw-angle').value='';
    draw={name,rebuild,points:[],width:9000,length:9000,savedCamera:{...camera}};
    $('library-panel').classList.remove('open');
    $('properties').classList.remove('open');
    dialog.close();
    refresh();
    fitView();
    toast('点击画布添加顶点，拖动空白处可平移');
  };
  $('venue-form').onsubmit=event=>{
    event.preventDefault();
    const name=rebuild?current.name:$('venue-name').value.trim();
    if (!name) return toast('请输入场地名称');
    const radius=$('venue-diameter').valueAsNumber/2;
    const points=kind==='circle'?Array.from({length:64},(_,i)=>({x:radius*Math.cos(i*Math.PI/32),y:radius*Math.sin(i*Math.PI/32)})):kind==='rect' ? rectangle($('venue-width').valueAsNumber,$('venue-length').valueAsNumber) : coordinates();
    if (!points.every(p=>[p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e9)) || !validPolygon(points)) return toast('请输入有效坐标，边线不能交叉');
    dialog.close();
    if (rebuild) rebuildVenue(points,kind);
    else addPlan(name,points,kind);
  };
}
function typeOptions(labels,prefix,active){
  return '<div class="shape-options" role="group">'+Object.entries(labels).map(([key,label])=>
    '<button type="button" data-testid="'+prefix+key+'" data-choice="'+key+'" aria-pressed="'+(key===active)+'">'+label+'</button>').join('')+'</div>';
}
function typeEditor(type){
  let shape=shapeOf(type??{}), variant=type?.variant??'isosceles';
  let ellipse=shape==='circle' && type.width!==type.depth, mode=shape==='polygon'?'custom':'regular';
  let vertices=type?.points?.map(point=>({...point}))??regularPolygon(5,1200);
  let table;
  const values={'fixture-width':type?.width??1200,'fixture-depth':type?.depth??450,
    'circle-diameter':type?.width??1200,'polygon-size':1200,'polygon-sides':5};
  modal(type?'编辑货架':'新增货架','<form id="type-form"><div class="modal-body"><div id="fixture-shapes">'+
    typeOptions(shapeNames,'shape-',shape)+'</div><div class="fields">'+
    field('货架名称','fixture-name',type?.name??'','required maxlength="100" data-testid="fixture-name"')+
    field('颜色','fixture-color',type?.color??colors[0],'type="color" data-testid="fixture-color"')+
    '</div><p class="hint">常用颜色</p><div class="swatches">'+colors.map(color=>'<button type="button" data-swatch="'+color+'" aria-label="颜色 '+color+'"><span style="--swatch:'+color+'"></span></button>').join('')+
    '</div><div id="fixture-shape-fields"></div><div id="fixture-shape-preview"></div></div>'+
    foot((type?'<button type="button" id="remove-type" class="danger">删除货架</button>':'')+'<button type="submit" class="primary" data-testid="btn-save-fixture">保存货架</button>')+'</form>');
  const numeric=(label,id,options=positive)=>field(label,id,values[id],options+' data-testid="'+id+'"');
  const sizeFields=()=>'<div class="fields">'+numeric('宽 · mm','fixture-width')+numeric('深 · mm','fixture-depth')+'</div>';
  function draft(){
    const color=$('fixture-color').value;
    if (shape==='polygon') {
      let points;
      if (mode==='regular') {
        const sides=$('polygon-sides').valueAsNumber;
        if (!Number.isInteger(sides) || sides<3 || sides>64) throw Error();
        points=regularPolygon(sides,finite($('polygon-size').valueAsNumber,.001));
      } else {
        points=table.coordinates();
        if (points.length<3 || points.length>64 || points.some(p=>!Number.isFinite(p.x) || !Number.isFinite(p.y) ||
          Math.abs(p.x)>1e9 || Math.abs(p.y)>1e9) || !validPolygon(points)) throw Error();
      }
      return {shape,color,...centeredPolygon(points)};
    }
    const width=shape==='circle' && !ellipse ? $('circle-diameter').valueAsNumber : $('fixture-width').valueAsNumber;
    const depth=shape==='circle' && !ellipse ? width : $('fixture-depth').valueAsNumber;
    return {shape,color,width,depth,...(shape==='triangle' ? {variant} : {})};
  }
  function preview(){
    try {
      const entry=draft();
      finite(entry.width,.001);
      finite(entry.depth,.001);
      $('fixture-shape-preview').innerHTML=shapePreview(entry);
    } catch {
      $('fixture-shape-preview').textContent='请输入有效尺寸或顶点';
    }
  }
  function rebuild(){
    const container=$('fixture-shape-fields');
    if (shape==='polygon') {
      container.innerHTML=typeOptions({regular:'正多边形',custom:'自定义顶点'},'polygon-mode-',mode)+
        (mode==='regular' ? '<div class="fields">'+numeric('边数','polygon-sides','type="number" min="3" max="64" step="1" required')+
          numeric('外接直径 · mm','polygon-size')+'</div>' :
          '<div class="vertex-scroll"><table class="vertex-table"><thead><tr><th>顶点 X</th><th>Y</th><th>边长 mm</th><th>内角 °</th><th></th></tr></thead><tbody id="fixture-vertex-rows"></tbody></table></div>'+
          '<button type="button" id="poly-add-vertex" data-testid="poly-add-vertex">'+icon('plus')+'添加顶点</button>');
      if (mode==='custom') {
        table=vertexEditor($('fixture-vertex-rows'),'poly',64,preview);
        vertices.forEach(({x,y})=>table.appendRow(Number.isFinite(x)?x:'',Number.isFinite(y)?y:''));
        $('poly-add-vertex').onclick=()=>{table.appendRow();table.updateMeasures();};
        table.updateMeasures();
      }
    } else if (shape==='circle') {
      container.innerHTML='<label class="ellipse-option"><input type="checkbox" id="circle-ellipse" data-testid="circle-ellipse"'+
        (ellipse?' checked':'')+'> 椭圆</label>'+(ellipse?sizeFields():numeric('直径 · mm','circle-diameter'));
    } else {
      container.innerHTML=(shape==='triangle'?typeOptions({isosceles:'等腰',right:'直角'},'triangle-',variant):'')+sizeFields();
    }
    preview();
  }
  function saveDraft(){
    for (const id of Object.keys(values)) if ($(id)) values[id]=$(id).value;
    if (shape==='polygon' && mode==='custom') vertices=table.coordinates();
  }
  $('fixture-shapes').onclick=event=>{
    const next=event.target.closest('[data-choice]');
    if (!next || next.dataset.choice===shape) return;
    saveDraft();
    shape=next.dataset.choice;
    for (const button of $('fixture-shapes').querySelectorAll('button')) button.setAttribute('aria-pressed',button===next);
    rebuild();
  };
  $('fixture-shape-fields').onclick=event=>{
    const button=event.target.closest('[data-choice]');
    if (!button) return;
    saveDraft();
    if (shape==='triangle') variant=button.dataset.choice;
    else mode=button.dataset.choice;
    rebuild();
    $('fixture-shape-fields').querySelector('[data-choice="'+button.dataset.choice+'"]').focus();
  };
  $('fixture-shape-fields').onchange=event=>{
    if (event.target.id!=='circle-ellipse') return;
    saveDraft();
    ellipse=event.target.checked;
    if (ellipse) values['fixture-width']=values['fixture-depth']=values['circle-diameter'];
    else values['circle-diameter']=values['fixture-width'];
    rebuild();
    $('circle-ellipse').focus();
  };
  $('type-form').oninput=preview;
  dialog.querySelector('.swatches').onclick=event=>{
    const color=event.target.closest('[data-swatch]')?.dataset.swatch;
    if (color) {
      $('fixture-color').value=color;
      preview();
    }
  };
  if (type) $('remove-type').onclick=()=>{
    if (deleteType(type)) dialog.close();
  };
  $('type-form').onsubmit=event=>{
    event.preventDefault();
    let entry;
    try {
      entry={...cleanType({...draft(),name:$('fixture-name').value}),id:type?.id??uid()};
    } catch {
      return toast('请检查货架名称、尺寸和顶点，边线不能重叠或交叉');
    }
    change(()=>{
      if (type) state.library[state.library.indexOf(type)]=entry;
      else state.library.push(entry);
    });
    dialog.close();
  };
  rebuild();
}
function deleteType(type){
  if (!confirm('删除“'+type.name+'”？')) return false;
  change(()=>state.library=state.library.filter(entry=>entry.id!==type.id));
  return true;
}
function groupEditor(type){
  const options=state.library.filter(entry=>!entry.members);
  const offset='type="number" min="-1000000000" max="1000000000" step="any" required';
  modal(type?'编辑组合货架':'新建组合货架','<form id="group-form"><div class="modal-body">'+
    field('组合名称','fixture-name',type?.name??'','required maxlength="100" data-testid="fixture-name"')+
    '<p class="hint">至少添加 2 件成员。偏移以组合摆放点为原点，X 向右、Y 向下。</p>'+
    '<div class="group-picker"><select id="member-picker" aria-label="选择库内货架">'+
    (options.map(entry=>'<option value="'+esc(entry.id)+'">'+esc(entry.name)+'</option>').join('')||
      '<option value="">请先新增单件货架</option>')+
    '</select><button type="button" id="add-member">添加成员</button></div><div id="group-members"></div></div>'+
    foot('<button type="submit" class="primary" data-testid="btn-save-fixture">保存货架</button>')+'</form>');
  let nextMember=0;
  const originalMembers=new WeakMap();
  function appendMember(member){
    const key='member-'+nextMember++;
    const row=document.createElement('fieldset');
    row.className='group-member';
    originalMembers.set(row,member);
    row.innerHTML='<div class="fields">'+
      field('名称',key+'-name',member.name,'required maxlength="100"')+
      field('颜色',key+'-color',member.color,'type="color"')+
      field('宽 · mm',key+'-width',member.width,positive)+
      field('深 · mm',key+'-depth',member.depth,positive)+
      field('X 偏移 · mm',key+'-x',member.offsetX,offset)+
      field('Y 偏移 · mm',key+'-y',member.offsetY,offset)+
      '</div><button type="button" class="danger">移除成员</button>';
    row.querySelector('button').onclick=()=>row.remove();
    $('group-members').append(row);
  }
  type?.members.forEach(appendMember);
  $('add-member').disabled=!options.length;
  $('add-member').onclick=()=>{
    const member=options.find(entry=>entry.id===$('member-picker').value);
    const last=$('group-members').lastElementChild;
    let offsetY=0;
    if (last) {
      const inputs=last.querySelectorAll('input');
      offsetY=(Number(inputs[5].value)||0)+(Number(inputs[3].value)+member.depth)/2;
    }
    appendMember({...member,offsetX:0,offsetY});
  };
  $('group-form').onsubmit=event=>{
    event.preventDefault();
    const name=$('fixture-name').value.trim();
    const members=[...$('group-members').children].map(row=>{
      const [name,color,width,depth,x,y]=row.querySelectorAll('input');
      return {name:name.value.trim(),color:color.value,...resizedShape(originalMembers.get(row),width.valueAsNumber,depth.valueAsNumber),
        offsetX:x.valueAsNumber,offsetY:y.valueAsNumber};
    });
    if (!name || members.some(member=>!member.name)) return toast('请输入组合和成员名称');
    if (members.length<2) return toast('请添加至少 2 件成员');
    change(()=>{
      if (type) Object.assign(type,{name,members});
      else state.library.push({id:uid(),name,members});
    });
    dialog.close();
  };
}
function offsetToFreeSpot(entries){
  const p=plan(), venue=bounds(p.points);
  const box=bounds(entries.flatMap(f=>boxCorners(fixtureBounds(f))));
  const occupied=p.fixtures.map(fixtureBounds);
  const free=(x,y)=>occupied.every(other=>
    box.right+x<=other.left+snapEpsilon || box.left+x>=other.right-snapEpsilon ||
    box.bottom+y<=other.top+snapEpsilon || box.top+y>=other.bottom-snapEpsilon);
  if (free(0,0)) return;
  const inside=(x,y)=>box.left+x>=venue.left && box.right+x<=venue.right &&
    box.top+y>=venue.top && box.bottom+y<=venue.bottom;
  const step=Math.max(150,Math.ceil(Math.max(box.right-box.left,box.bottom-box.top)/16));
  let fallback;
  function move(x,y){
    entries.forEach(f=>{f.x+=x;f.y+=y;});
  }
  for (let ring=1;ring<=20;ring++) {
    for (let i=-ring;i<=ring;i++) {
      for (const [x,y] of [[ring,i],[i,ring],[-ring,-i],[-i,-ring]]) {
        const dx=x*step,dy=y*step;
        if (!free(dx,dy)) continue;
        if (inside(dx,dy)) return move(dx,dy);
        fallback ??= [dx,dy];
      }
    }
  }
  if (fallback) return move(...fallback);
  const right=occupied.reduce((max,other)=>Math.max(max,other.right),box.left);
  move(right-box.left+50,0);
}
function place(id){
  if (draw) return toast('请先完成或取消当前绘制');
  const center=world({x:svg.clientWidth/2,y:svg.clientHeight/2});
  const {x,y}=snapPosition(center,null,[]).position;
  const type=state.library.find(entry=>entry.id===id);
  if (!type) return;
  const entries=type.members
    ? type.members.map(member=>fixture(member,x+member.offsetX,y+member.offsetY))
    : [fixture(type,x,y)];
  offsetToFreeSpot(entries);
  change(()=>{
    plan().fixtures.push(...entries);
    selection=entries[0].id;
  });
  $('library-panel').classList.remove('open');
}
function savePlan(){
  if (draw) return toast('请先完成或取消当前绘制');
  const p=plan();
  modal('保存方案','<form id="save-plan-form"><div class="modal-body">'+field('方案名称','save-plan-name',p.name,'required maxlength="100"')+'</div>'+foot('<button class="primary">保存</button>')+'</form>');
  $('save-plan-form').onsubmit=event=>{
    event.preventDefault();
    const name=$('save-plan-name').value.trim();
    if (!name) return toast('请输入方案名称');
    const previous={...p};
    Object.assign(p,{name,draft:false,savedAt:Date.now()});
    if (!save()) {
      Object.assign(p,{name:previous.name,draft:previous.draft,savedAt:previous.savedAt});
      return toast('本机保存失败，请导出备份');
    }
    dialog.close();
    refresh();
    toast('已保存到方案');
  };
}
function planList(){
  if (draw) return toast('请先完成或取消当前绘制');
  const saved=state.plans.filter(p=>!p.draft).reverse().sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
  modal('方案管理','<div class="modal-body plan-list" tabindex="0" aria-label="已保存的方案">'+(saved.map(p=>'<div class="plan-row" data-plan="'+p.id+'"><button data-op="open" class="'+(state.active===p.id?'outline':'')+'">'+esc(p.name)+'</button><button data-op="rename" aria-label="重命名" title="重命名">'+icon('edit')+'</button><button data-op="copy" aria-label="复制" title="复制">'+icon('copy')+'</button><button data-op="delete" aria-label="删除" title="删除">'+icon('trash')+'</button></div>').join('')||'<p class="muted">还没有已保存的方案</p>')+'</div>',
    foot('<button id="plans-new" class="primary">'+icon('plus')+'新建场地</button>'));
  $('plans-new').onclick=newVenue;
  for (const row of dialog.querySelectorAll('.plan-row')) row.onclick=event=>{
    const p=state.plans.find(entry=>entry.id===row.dataset.plan);
    const op=event.target.closest('[data-op]')?.dataset.op;
    if (op==='open') {
      if (state.active!==p.id) change(()=>activate(p),true);
      dialog.close();
    } else if (op==='copy') {
      const copy={...clone(p),id:uid(),name:(p.name.slice(0,95)+' 副本')};
      change(()=>{state.plans.push(copy);activate(copy);},true);
      dialog.close();
    } else if (op==='rename') {
      modal('重命名方案','<form id="rename-form"><div class="modal-body">'+field('方案名称','rename-value',p.name,'required maxlength="100"')+'</div>'+foot('<button class="primary">保存名称</button>')+'</form>');
      $('rename-form').onsubmit=e=>{
        e.preventDefault();
        const name=$('rename-value').value.trim();
        if (!name) return toast('请输入方案名称');
        change(()=>p.name=name);
        planList();
      };
    } else if (op==='delete') {
      modal('删除方案','<div class="modal-body">删除「'+esc(p.name)+'」？</div>',foot('<button id="delete-cancel">取消</button><button id="delete-confirm" class="danger">删除方案</button>'));
      $('delete-cancel').onclick=planList;
      $('delete-confirm').onclick=()=>{
        const active=state.active===p.id;
        change(()=>{
          state.plans=state.plans.filter(entry=>entry.id!==p.id);
          if (!state.plans.length) state.plans.push({...createPlan('新卖场',rectangle(9000,14000),'rect'),draft:true});
          if (active) activate(state.plans[0]);
        },active);
        planList();
      };
    }
  };
}
const pointers=new Map();
let gesture=null;
let gestureBefore=null;
let edited=false;
function localPoint(event){
  const b=svg.getBoundingClientRect();
  return {x:event.clientX-b.left,y:event.clientY-b.top};
}
function pair(){
  const [a,b]=pointers.values();
  return {mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
}
function startPinch(){
  if (draw) draw.preview=null;
  const {mid,distance}=pair();
  gesture={kind:'pinch',anchor:world(mid),distance,scale:camera.scale};
  snapGuides={};
  render();
}
svg.addEventListener('pointerdown',event=>{
  if (event.button!==0 || pointers.size>=2) return;
  const point=localPoint(event);
  svg.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,point);
  if (pointers.size===2) {
    startPinch();
    return;
  }
  const target=event.target;
  const item=target.closest('[data-item]')?.dataset.item;
  const vertex=target.closest('[data-vertex]')?.dataset.vertex;
  const edge=target.closest('[data-edge]')?.dataset.edge;
  const angle=target.closest('[data-angle]')?.dataset.angle;
  const fixture=plan().fixtures.find(f=>f.id===item);
  const touchPan=event.pointerType==='touch' && !draw && fixture && selection!==fixture.id;
  const node=touchPan ? undefined : vertex===undefined ? fixture : plan().points[Number(vertex)];
  gesture={
    tapItem:touchPan?fixture.id:undefined,
    kind:draw?'draw':node && !cutAnchors?'move':'pan', point, start:world(point),
    origin:node?{x:node.x,y:node.y}:{x:camera.x,y:camera.y},
    vertex, edge, angle, item, node, venue:!!target.closest('[data-venue]'),
    first:target.dataset.drawPoint==='0', moved:false
  };
  gestureBefore=null;
  edited=false;
  if (node && !draw) {
    selection=fixture?item:'venue';
    render();
    properties();
  }
});
function drawTapPoint(raw){
  const last=draw.points.at(-1);
  if (!last) return snapPosition(raw,null,[]);
  const heading=Math.round(headingFrom(last,raw)/15)*15;
  return {position:nextPointFromLengthAngle([last],distance(last,raw),heading),guides:{}};
}
function previewDraw(raw){
  const {position,guides}=drawTapPoint(raw);
  draw.preview=position;
  snapGuides=guides;
  render();
}
function appendDrawPoint(point){
  if (draw.points.length>=500) return toast('最多可添加 500 个顶点');
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return toast('请输入有效的长度和角度');
  if (draw.points.some(p=>distance(p,point)<.001)) return toast('新顶点不能与已有顶点重合');
  draw.points.push(point);
  draw.preview=null;
  snapGuides={};
}
svg.addEventListener('pointermove',event=>{
  const point=localPoint(event);
  const pos=world(point);
  $('coordinate').textContent='X '+Math.round(pos.x)+' · Y '+Math.round(pos.y)+' mm';
  if (!pointers.has(event.pointerId)) {
    if (draw && !pointers.size) previewDraw(pos);
    return;
  }
  pointers.set(event.pointerId,point);
  if (pointers.size===2) {
    const {mid,distance}=pair();
    setZoom(gesture.anchor,mid,gesture.scale*distance/gesture.distance);
  } else {
    const g=gesture;
    if (!g.moved && Math.hypot(point.x-g.point.x,point.y-g.point.y)<4) {
      if (g.kind==='draw') previewDraw(pos);
      return;
    }
    g.moved=true;
    if (g.kind==='move') {
      const raw={x:g.origin.x+pos.x-g.start.x,y:g.origin.y+pos.y-g.start.y};
      const vertices=g.item ? [] : plan().points.filter(vertex=>vertex!==g.node);
      const {position,guides}=snapPosition(raw,g.item?g.node:null,vertices);
      snapGuides=guides;
      if (position.x!==g.node.x || position.y!==g.node.y) {
        if (!gestureBefore) gestureBefore=clone(state);
        Object.assign(g.node,position);
        edited=true;
      }
    } else {
      if (draw) draw.preview=null;
      snapGuides={};
      camera.x=g.origin.x-(point.x-g.point.x)/camera.scale;
      camera.y=g.origin.y-(point.y-g.point.y)/camera.scale;
    }
  }
  render();
});
function closeDraw(){
  if (!draw || !validPolygon(draw.points)) return toast('至少需要 3 个顶点，边线不能交叉');
  const {name,points,rebuild}=draw;
  snapGuides={};
  draw=null;
  $('draw-bar').hidden=true;
  if (rebuild) rebuildVenue(points,'polygon');
  else addPlan(name,points,'polygon');
}
function endPointer(event){
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  snapGuides={};
  if (pointers.size) {
    const [point]=pointers.values();
    gesture={kind:'pan',point,origin:{x:camera.x,y:camera.y},moved:true};
    render();
    return;
  }
  const g=gesture;
  gesture=null;
  if (edited) {
    if (event.type!=='pointerup') {
      state=gestureBefore;
    } else if (!validPolygon(plan().points)) {
      state=gestureBefore;
      toast('顶点调整会使边线重叠或交叉');
    } else {
      const b=normalize(plan().points,plan().fixtures);
      camera.x-=b.left;
      camera.y-=b.top;
      remember(gestureBefore);
    }
    refresh();
  } else if (!g.moved && event.type==='pointerup') {
    if (draw) {
      if (g.first && draw.points.length>=3) {
        closeDraw();
      } else {
        appendDrawPoint(drawTapPoint(g.start).position);
      }
    } else if (cutAnchors) {
      const p=plan();
      if (cutAnchors.length<2) {
        const anchor=nearestBoundaryPoint(p.points,g.start,22/camera.scale)?.point;
        if (!anchor || cutAnchors.some(point=>distance(point,anchor)<.001)) return toast('请在边线上选两个不同的锚点');
        cutAnchors.push(anchor);
        if (cutAnchors.length===2) toast('点击场地内要保留的一侧');
      } else {
        if (!g.venue) return toast('请点击场地内要保留的一侧');
        const points=clipVenue(p.points,...cutAnchors,g.start);
        if (!points) return toast('无法按此直线裁剪，请重选两个锚点');
        cutAnchors=null;
        change(()=>{
          p.points=points;
          p.kind='polygon';
          p.showAngles=points.length<=24;
          const {left,top}=normalize(points,p.fixtures);
          camera.x-=left;
          camera.y-=top;
        });
        toast('裁剪完成，可撤销');
      }
    } else if (addingAnchor) {
      const p=plan(),points=insertBoundaryAnchor(p.points,g.start,22/camera.scale);
      if (!points) { toast('请点击边线中间，避开已有锚点'); }
      else {
        addingAnchor=false;
        change(()=>{p.points=points;p.kind='polygon';if(points.length>24)p.showAngles=false;selection='venue';});
        toast('已新增锚点，可拖动调整场地边界');
      }
    } else if (g.vertex!==undefined || g.angle!==undefined) {
      geometryEditor(Number(g.vertex??g.angle),false);
    } else if (g.edge!==undefined) {
      geometryEditor(Number(g.edge),true);
    } else if (g.kind==='pan') {
      selection=g.tapItem??(g.venue?'venue':null);
      properties();
    }
  }
  render();
}
['pointerup','pointercancel','lostpointercapture'].forEach(type=>svg.addEventListener(type,endPointer));
svg.addEventListener('pointerleave',()=>{
  if (draw && !pointers.size) {
    draw.preview=null;
    snapGuides={};
    render();
  }
});
svg.addEventListener('wheel',event=>{
  event.preventDefault();
  if (!pointers.size) zoomAt(localPoint(event),Math.exp(-Math.max(-130,Math.min(130,event.deltaY))*.0025));
},{passive:false});
function centerZoom(factor){
  if (!pointers.size) zoomAt({x:svg.clientWidth/2,y:svg.clientHeight/2},factor);
}
function download(blob,name){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function jsonDownload(value,name){
  download(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),name+'.json');
}
function png(){
  const p=plan(), b=contentBounds(p), w=Math.max(b.right-b.left,.001),h=Math.max(b.bottom-b.top,.001);
  const u=Math.max(w/1480,h/1460);
  const view=[b.left-110*u,b.top-125*u,w+220*u,h+225*u];
  const [x,y,width,height]=view;
  // Leave room for rounding and keep well within 4096px canvas dimensions.
  const longestSide=Math.max(1600,Math.min(3000,4096));
  const scale=longestSide/Math.max(width,height);
  const outputWidth=Math.round(width*scale),outputHeight=Math.round(height*scale);
  const titleSize=fitText(p.name,w+85*u,31*u,700);
  const markup='<svg xmlns="http://www.w3.org/2000/svg" width="'+outputWidth+'" height="'+outputHeight+'" viewBox="'+view.join(' ')+'" font-family="'+svgFont+'">'+
    '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="#fff"/>'+
    '<text x="'+b.left+'" y="'+(b.top-62*u)+'" font-size="'+titleSize+'" fill="#192944" font-weight="700">'+esc(p.name)+'</text>'+
    planMarkup(p,u,true)+scaleMark(b.left,b.bottom+63*u,u)+'</svg>';
  const url=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml;charset=utf-8'}));
  const image=new Image();
  image.onload=()=>{
    try {
      const canvas=document.createElement('canvas');
      canvas.width=outputWidth;
      canvas.height=outputHeight;
      const context=canvas.getContext('2d');
      context.fillStyle='#fff';
      context.fillRect(0,0,outputWidth,outputHeight);
      context.drawImage(image,0,0);
      canvas.toBlob(blob=>{
        if (blob) download(blob,p.name+'.png');
        else toast('PNG 导出失败');
      },'image/png');
    } catch {
      toast('PNG 导出失败');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  image.onerror=()=>{URL.revokeObjectURL(url);toast('PNG 导出失败');};
  image.src=url;
}
function exportMenu(){
  if (draw) return toast('请先完成或取消当前绘制');
  modal('导出当前方案','<div class="modal-body"><p class="hint">PNG 适合分享和打印。JSON 包含方案及货架库，可再次导入编辑。「导入建模设计」会把场地和货架送到三维建模，与模型库同名的货架自动换成真实模型。</p></div>',
    foot('<button id="json-export" data-testid="btn-export-json" class="outline">'+icon('download')+'导出 JSON</button><button id="png-export" data-testid="btn-export-png" class="primary">'+icon('download')+'导出 PNG</button><button id="model-export" data-testid="btn-export-3d" class="primary studio">'+icon('cube')+'导入建模设计</button>'));
  $('model-export').onclick=()=>sendToStudio($('model-export'));
  $('json-export').onclick=()=>{
    jsonDownload({version:1,plan:plan(),library:state.library},plan().name);
    dialog.close();
  };
  $('png-export').onclick=()=>{dialog.close();png();};
}
function finite(value,min=-1e9,max=1e9){
  if ((typeof value!=='number' && typeof value!=='string') || String(value).trim()==='') throw Error();
  const n=Number(value);
  if (!Number.isFinite(n) || n<min || n>max) throw Error();
  return n;
}
function cleanName(value){
  if (typeof value!=='string' || !value.trim() || value.trim().length>100) throw Error();
  return value.trim();
}
function cleanType(type){
  let color=typeof type.color==='string'?type.color.trim().toLowerCase():'';
  if (/^#[\da-f]{3}$/.test(color)) color='#'+[...color.slice(1)].map(c=>c+c).join('');
  if (!/^#[\da-f]{6}$/.test(color)) throw Error();
  const shape=type.shape===undefined?'rect':type.shape;
  const width=finite(type.width,.001),depth=finite(type.depth,.001);
  const entry={id:uid(),name:cleanName(type.name),width,depth,color};
  if (typeof type.modelId==='string' && /^[a-f0-9-]{36}$/i.test(type.modelId)) entry.modelId=type.modelId;
  if (!Object.hasOwn(shapeNames,shape)) throw Error();
  if (type.shape!==undefined) entry.shape=shape;
  if (shape==='triangle') {
    if (!['isosceles','right'].includes(type.variant)) throw Error();
    entry.variant=type.variant;
  }
  if (shape==='polygon') {
    if (!Array.isArray(type.points) || type.points.length<3 || type.points.length>64) throw Error();
    const points=type.points.map(point=>({x:finite(point.x),y:finite(point.y)}));
    if (!validPolygon(points)) throw Error();
    const centered=centeredPolygon(points);
    const {left,right,top,bottom}=bounds(points);
    const close=(a,b)=>Math.abs(a-b)<=Math.max(1e-8,Math.abs(b)*1e-10);
    if (!close(centered.width,width) || !close(centered.depth,depth) ||
        !close(left,-width/2) || !close(right,width/2) ||
        !close(top,-depth/2) || !close(bottom,depth/2)) throw Error();
    Object.assign(entry,centered);
  }
  return entry;
}

function cleanLibrary(entries){
  if (!Array.isArray(entries)) throw Error();
  return entries.map(entry=>{
    if (!Object.hasOwn(entry,'members')) return cleanType(entry);
    if (!Array.isArray(entry.members) || entry.members.length<2) throw Error();
    const members=entry.members.map(member=>{
      const {id,...fixtureType}=cleanType(member);
      return {...fixtureType,offsetX:finite(member.offsetX),offsetY:finite(member.offsetY)};
    });
    return {id:uid(),name:cleanName(entry.name),members};
  });
}
function sameLibraryEntry(a,b){
  const sameType=(left,right)=>shapeOf(left)===shapeOf(right) &&
    ['name','width','depth','color','variant'].every(key=>left[key]===right[key]) &&
    JSON.stringify(left.points)===JSON.stringify(right.points);
  if (!a.members && !b.members) return sameType(a,b);
  return a.name===b.name && a.members && b.members && a.members.length===b.members.length &&
    a.members.every((member,index)=>{
      const other=b.members[index];
      return sameType(member,other) && member.offsetX===other.offsetX && member.offsetY===other.offsetY;
    });
}
function mergeLibrary(entries){
  for (const entry of entries) {
    if (!state.library.some(type=>sameLibraryEntry(type,entry))) state.library.push(entry);
  }
}
function cleanPlan(entry){
  if (!Array.isArray(entry.points) || !Array.isArray(entry.fixtures)) throw Error();
  let points=entry.points.map(p=>({x:finite(p.x),y:finite(p.y)}));
  if (!validPolygon(points)) throw Error();
  const b=bounds(points);
  const rect=rectangle(b.right-b.left,b.bottom-b.top);
  const kind=entry.kind==='rect' && points.length===4 && rect.every(c=>points.some(p=>c.x+b.left===p.x && c.y+b.top===p.y))?'rect':entry.kind==='circle' && points.length===64 && Math.abs((b.right-b.left)-(b.bottom-b.top))<.01?'circle':'polygon';
  if (kind==='rect') points=rect.map(p=>({x:p.x+b.left,y:p.y+b.top}));
  const p=createPlan(cleanName(entry.name),points,kind);
  p.fixtures=entry.fixtures.map(f=>({...cleanType(f),x:finite(f.x),y:finite(f.y),rotation:finite(f.rotation??0)%360}));
  normalize(points,p.fixtures);
  p.grid=entry.grid!==false;
  p.snap=entry.snap!==false;
  p.showGaps=entry.showGaps===true;
  if (kind==='polygon') p.showAngles=entry.showAngles!==false;
  if ([10,50,100,500].includes(entry.step)) p.step=entry.step;
  return p;
}
function parseCSV(text){
  const rows=[];
  let row=[],value='',quoted=false;
  for (let i=0;i<text.length;i++) {
    const c=text[i];
    if (quoted) {
      if(c==='"' && text[i+1]==='"') {value+='"';i++;}
      else if(c==='"') quoted=false;
      else value+=c;
    } else if(c==='"' && !value) quoted=true;
    else if(c===',') {row.push(value);value='';}
    else if(c==='\r'||c==='\n') {
      if(c==='\r' && text[i+1]==='\n') i++;
      row.push(value);
      rows.push(row);
      row=[];
      value='';
    } else value+=c;
  }
  if (quoted) throw Error();
  row.push(value);
  rows.push(row);
  const headers=rows.shift().map(name=>name.trim().toLowerCase());
  if (!['name','width','depth','color'].every(name=>headers.includes(name))) throw Error();
  return rows.filter(cells=>cells.some(value=>value.trim())).map(cells=>{
    const row=Object.fromEntries(headers.map((key,i)=>[key,cells[i]]));
    row.shape=row.shape?.trim().toLowerCase() || undefined;
    row.variant=row.variant?.trim().toLowerCase() || undefined;
    delete row.points;
    return row;
  });
}
async function readFile(input,libraryOnly){
  const file=input.files[0];
  input.value='';
  if (!file) return;
  try {
    const text=(await file.text()).replace(/^\uFEFF/,'');
    if (draw) return toast('请先完成或取消当前绘制');
    if (libraryOnly) {
      const value=/\.csv$/i.test(file.name)?parseCSV(text):JSON.parse(text);
      const entries=cleanLibrary(value.library??value);
      change(()=>mergeLibrary(entries));
      toast('货架库已导入');
    } else {
      const value=JSON.parse(text);
      const imported=cleanPlan(value.plan??value);
      const entries=cleanLibrary(value.library??[]);
      change(()=>{mergeLibrary(entries);state.plans.push(imported);activate(imported);},true);
      toast('方案已导入');
    }
  } catch {
    toast(libraryOnly?'货架库格式无效，请检查名称、尺寸和颜色':'方案文件格式无效');
  }
}
// ---- 建模设计（卖场设计工作台）联动 ----
const STUDIO_ORIGIN='https://studio.nearbr.com';
const normalizeName=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
function studioPayload(p,libraryEntries){
  const fixtures=p.fixtures.map(f=>({
    name:f.name,width:f.width,depth:f.depth,x:round(f.x),y:round(f.y),rotation:round(((f.rotation%360)+360)%360),color:f.color,
    ...(f.modelId ? {modelId:f.modelId} : {}),
    ...(f.shape && f.shape!=='rect' ? {shape:f.shape} : {}),
    ...(f.shape==='triangle' ? {variant:f.variant} : {}),
    ...(f.shape==='polygon' ? {points:f.points.map(({x,y})=>({x,y}))} : {})
  }));
  return {version:1,source:'floor-plan',plan:{name:p.name,kind:p.kind,points:p.points.map(({x,y})=>({x,y})),fixtures},library:libraryEntries};
}
function base64url(text){
  const bytes=new TextEncoder().encode(text);
  let binary='';
  for (let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function missingModelEntries(models,libraryEntries){
  const known=new Set(libraryEntries.map(type=>normalizeName(type.name)));
  const added=[];
  const ids=new Set(libraryEntries.map(type=>type.id));
  for (const model of models) {
    const key=normalizeName(model.name);
    if (!key || ids.has('model-'+model.id) || (!model.categoryId && known.has(key)) || !(model.width>0) || !(model.depth>0)) continue;
    known.add(key);
    added.push({id:'model-'+model.id,modelId:model.id,name:String(model.name).slice(0,60),width:Math.round(model.width),depth:Math.round(model.depth),color:colors[(libraryEntries.length+added.length)%colors.length]});
  }
  return added;
}
$('new-btn').onclick=newVenue;
$('plans-btn').onclick=planList;
$('save-plan-btn').onclick=savePlan;
$('export-btn').onclick=exportMenu;
$('import-btn').onclick=()=>draw?toast('请先完成或取消当前绘制'):$('plan-file').click();
$('plan-file').onchange=()=>readFile($('plan-file'),false);
$('import-library').onclick=()=>$('library-file').click();
$('library-file').onchange=()=>readFile($('library-file'),true);
$('export-library').onclick=()=>jsonDownload(state.library,'卖场货架库');
$('add-type').onclick=()=>typeEditor();
$('add-group').onclick=()=>groupEditor();
$('library-list').onclick=event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const {place:placeId,edit,delete:remove}=button.dataset;
  if (placeId) return place(placeId);
  const type=state.library.find(entry=>entry.id===(edit??remove));
  if (!type) return;
  if (remove) deleteType(type);
  else if (type.members) groupEditor(type);
  else typeEditor(type);
};
$('library-btn').onclick=()=>{
  const panel=$('library-panel');
  panel.classList.toggle('open');
  $('properties').classList.remove('open');
  if (!isCompact()) $('add-type').focus();
};
$('selection-bar').onclick=event=>{
  const f=selectedFixture();
  const action=event.target.closest('[data-action]')?.dataset.action;
  if (!f || !action || pointers.size) return;
  if (action==='properties') {
    $('library-panel').classList.remove('open');
    $('properties').classList.add('open');
    if (!isCompact()) $('placed-name').focus();
  } else if (action==='rotate') change(()=>f.rotation=(f.rotation+90)%360);
  else if (action==='duplicate') change(()=>{
    const copy=fixture(f,f.x,f.y,f.rotation);
    offsetToFreeSpot([copy]);
    plan().fixtures.push(copy);
    selection=copy.id;
  });
  else if (action==='delete') change(()=>{
    plan().fixtures=plan().fixtures.filter(item=>item.id!==f.id);
    selection=null;
    $('properties').classList.remove('open');
  });
};
$('btn-toggle-angles').onclick=()=>change(()=>plan().showAngles=plan().showAngles===false);
$('btn-toggle-gaps').onclick=()=>change(()=>plan().showGaps=!plan().showGaps);
$('grid-btn').onclick=()=>change(()=>plan().grid=!plan().grid);
$('snap-btn').onclick=()=>change(()=>{
  plan().snap=!plan().snap;
  snapGuides={};
});
$('snap-size').onchange=event=>change(()=>plan().step=Number(event.target.value));
$('undo').onclick=()=>history(past,future);
$('redo').onclick=()=>history(future,past);
$('fit').onclick=()=>{if (!pointers.size) fitView();};
$('zoom-in').onclick=()=>centerZoom(1.25);
$('zoom-out').onclick=()=>centerZoom(.8);
for (const button of $('draw-bar').querySelectorAll('[data-quick-angle]')) {
  button.onclick=()=>$('draw-angle').value=button.dataset.quickAngle;
}
$('draw-add').onclick=()=>{
  if (!draw?.points.length) return;
  const length=$('draw-length').valueAsNumber, angle=$('draw-angle').valueAsNumber;
  if (!validLength(length)) return toast('请输入至少 0.001 mm 的有限长度');
  if (draw.points.length===1 ? !Number.isFinite(angle) : !validAngle(angle)) {
    return toast(draw.points.length===1?'请输入有效的方向角':'请输入大于 0° 且小于 360° 的内角');
  }
  appendDrawPoint(nextPointFromLengthAngle(draw.points,length,angle));
  render();
};
$('draw-back').onclick=()=>{
  if (!draw) return;
  draw.points.pop();
  draw.preview=null;
  snapGuides={};
  render();
};
$('draw-close').onclick=closeDraw;
$('draw-cancel').onclick=()=>{
  if (!draw) return;
  snapGuides={};
  Object.assign(camera,draw.savedCamera);
  draw=null;
  refresh();
  lastSize=svg.clientWidth+'x'+svg.clientHeight;
};
document.addEventListener('keydown',event=>{
  if (dialog.open || event.target.matches('input,select,textarea')) return;
  if (event.key==='Escape' && (addingAnchor || cutAnchors)) {addingAnchor=false;cutAnchors=null;properties();render();}
  if ((event.ctrlKey || event.metaKey) && ['z','y'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    if (event.shiftKey || event.key.toLowerCase()==='y') history(future,past);
    else history(past,future);
  }
});
let lastSize='';
new ResizeObserver(()=>{
  const size=svg.clientWidth+'x'+svg.clientHeight;
  if (size!==lastSize) {
    lastSize=size;
    fitView();
  }
}).observe(svg);
save();
refresh();
fitView();

async function fetchWithTimeout(url,options={},ms=8000){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),ms);
  try { return await fetch(url,{...options,signal:controller.signal}); }
  finally { clearTimeout(timer); }
}
let studioBase=null;
async function detectStudio(){
  if (studioBase!==null) return studioBase;
  if (location.protocol.startsWith('http') && !location.hostname.endsWith('github.io')) {
    try {
      const res=await fetchWithTimeout('/api/health',{cache:'no-store'},3000);
      if (res.ok && (await res.json()).ok) return studioBase='';
    } catch {}
  }
  return studioBase=STUDIO_ORIGIN;
}
async function sendToStudio(button){
  if (draw) return toast('请先完成或取消当前绘制');
  const payload=studioPayload(plan(),state.library);
  button.disabled=true;
  toast('正在打开建模设计…');
  const base=await detectStudio();
  try {
    const res=await fetchWithTimeout(base+'/api/plans',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},12000);
    const body=await res.json().catch(()=>({}));
    if (!res.ok || !body.url) throw new Error(body.message||'上传失败');
    location.assign(base+body.url);
  } catch {
    // 离线或跨域失败时，把方案放在网址里直接带过去
    location.assign((base||STUDIO_ORIGIN)+'/model/#plan='+base64url(JSON.stringify(payload)));
  } finally {
    button.disabled=false;
  }
}
async function loadCategories(){
  const response=await fetchWithTimeout('/api/model-categories',{cache:'no-store'});
  if (!response.ok) throw new Error('无法读取分类');
  categories=await response.json();
  const select=$('library-category-filter'), active=select.value;
  select.replaceChildren(new Option('全部国家',''),new Option('未分国家','-'),...categories.map(c=>new Option(c.name,c.id)));
  if ([...select.options].some(option=>option.value===active)) select.value=active;
}
async function createCategory(){
  if (await detectStudio()!=='') return toast('请在卖场设计工作台中新增国家');
  modal('新增国家','<form id="category-form"><div class="modal-body">'+field('国家名称','category-name','','required maxlength="60"')+'</div>'+foot('<button class="primary">保存分类</button>')+'</form>');
  $('category-form').onsubmit=async event=>{
    event.preventDefault();
    const name=$('category-name').value.trim();
    if (!name) return toast('请输入分类名称');
    const button=event.submitter;
    if (button) button.disabled=true;
    try {
      const res=await fetchWithTimeout('/api/model-categories',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})});
      const category=await res.json();
      if (!res.ok) return toast(category.message||'新增分类失败');
      categoryChannel?.postMessage('changed');
      await loadCategories();
      $('library-category-filter').value=category.id;
      dialog.close();
      library();
      toast('已新增国家');
    } catch { toast('无法同步分类，请检查连接'); }
    finally { if (button) button.disabled=false; }
  };
}
async function syncModelLibrary(manual){
  try {
    const base=await detectStudio();
    if (base!=='') { if (manual) toast('只有在卖场设计工作台网站里才能同步模型库'); return; }
    const res=await fetchWithTimeout('/api/models?kind=fixture',{cache:'no-store'});
    if (!res.ok) throw new Error();
    categoryModels=await res.json();
    const activeIds=new Set(categoryModels.map(model=>'model-'+model.id));
    const library=state.library.filter(type=>!String(type.id).startsWith('model-')||activeIds.has(type.id));
    const added=missingModelEntries(categoryModels,library);
    if (added.length || library.length!==state.library.length) change(()=>{state.library=[...library,...added];});
    await loadCategories().catch(()=>{});
    library();
    if (manual || added.length) toast(added.length?'已从模型库同步 '+added.length+' 个货架':'货架库已包含模型库里的全部模型');
  } catch {
    if (manual) toast('同步模型库失败，请检查网络');
  }
}
$('sync-library').onclick=()=>syncModelLibrary(true);
$('add-category').onclick=createCategory;
$('library-category-filter').onchange=library;
if (typeof BroadcastChannel==='function') {
  categoryChannel=new BroadcastChannel('studio-model-categories');
  categoryChannel.onmessage=()=>syncModelLibrary(false);
}
window.addEventListener('focus',()=>syncModelLibrary(false));
// ---- 手机端：底部抽屉、菜单、遮罩 ----
const sheets=[$('library-panel'),$('properties')];
function syncSheets(opened){
  if (isCompact() && opened?.classList.contains('open')) sheets.forEach(s=>s!==opened&&s.classList.remove('open'));
  const any=isCompact() && sheets.some(s=>s.classList.contains('open'));
  $('sheet-backdrop').hidden=!any;
  document.body.classList.toggle('sheet-open',any);
}
const sheetObserver=new MutationObserver(records=>syncSheets(records.map(r=>r.target).find(t=>t.classList.contains('open'))));
sheets.forEach(s=>sheetObserver.observe(s,{attributes:true,attributeFilter:['class']}));
compactQuery.addEventListener('change',()=>{ closeMenu(); syncSheets(); });
function closeSheets(){ sheets.forEach(s=>s.classList.remove('open')); }
$('sheet-backdrop').onclick=closeSheets;
$('library-close').onclick=closeSheets;
$('info-btn').onclick=()=>{
  const open=$('properties').classList.contains('open');
  $('library-panel').classList.remove('open');
  $('properties').classList.toggle('open',!open);
};
function closeMenu(){
  $('top-menu').classList.remove('open');
  $('menu-btn').setAttribute('aria-expanded','false');
}
$('menu-btn').onclick=event=>{
  event.stopPropagation();
  const open=$('top-menu').classList.toggle('open');
  $('menu-btn').setAttribute('aria-expanded',String(open));
};
$('top-menu').addEventListener('click',closeMenu);
document.addEventListener('click',event=>{
  if (!event.target.closest('#top-menu,#menu-btn')) closeMenu();
});
document.addEventListener('keydown',event=>{
  if (event.key!=='Escape' || dialog.open) return;
  closeMenu();
  closeSheets();
});
detectStudio().then(base=>{
  if (base!=='') return;
  $('sync-library').hidden=false;
  syncModelLibrary(false);
});
if (presetsMigrated) { save(); toast('已移除旧的内置货架预设'); }
