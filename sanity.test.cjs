const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {join} = require('node:path');
const measure = {measureText: text => ({width:text.length*52})};
const element = {addEventListener(){}};
const document = {
  querySelectorAll:()=>[],
  getElementById:()=>element,
  createElement:()=>({getContext:()=>measure})
};
// Evaluate the geometry and markup with a minimal DOM stub, before UI startup.
const app = fs.readFileSync(join(__dirname,'app.js'),'utf8').split("$('new-btn').onclick")[0];
vm.runInNewContext(app + `
const eq=(a,b)=>assert.equal(JSON.stringify(a), JSON.stringify(b));
const close=(a,b)=>assert.ok(Math.abs(a-b)<.000001, a+' != '+b);
const rect=cleanType({name:'矩形',width:1170,depth:400,color:'#abc'});
eq(shapeOf(rect),'rect');
const tri=cleanType({...rect,shape:'triangle',variant:'right',width:1200,depth:800});
const circle=cleanType({...rect,shape:'circle',width:1200,depth:800});
const regular=regularPolygon(5,1200);
eq(regular[0],{x:0,y:-600});
const poly=cleanType({...rect,shape:'polygon',...centeredPolygon(regular)});
assert.throws(()=>cleanType({...tri,variant:'bad'}));
assert.throws(()=>cleanType({...poly,width:1}));
assert.throws(()=>cleanType({...poly,points:[...poly.points,{x:Infinity,y:0}]}));
assert.throws(()=>cleanType({...poly,points:[{x:-1,y:-1},{x:1,y:1},{x:-1,y:1},{x:1,y:-1}]}));
const copy=fixture(poly,0,0);
assert.notEqual(copy.points,poly.points);
eq(copy.points,poly.points);
const resized=resizedShape(poly,poly.width*2,poly.depth/2);
close(bounds(resized.points).right,poly.width);
close(bounds(resized.points).bottom,poly.depth/4);
const imported=cleanLibrary([{name:'组合',members:[{...poly,offsetX:0,offsetY:0},{...tri,offsetX:0,offsetY:900}]}]);
eq(imported[0].members.map(shapeOf),['polygon','triangle']);
eq(cleanType(parseCSV('name,width,depth,color,shape,variant,points\\n桌,500,400,#abc,triangle,right,bad')[0]).variant,'right');

// 新浏览器从空货架库开始。
eq(state.library,[]);
eq(plan().fixtures,[]);
const p=plan();
p.points=rectangle(8000,8000);
p.fixtures=[];
camera.scale=.15;
const base=fixture(rect,0,0);
close(snapPosition({x:590,y:502},base,[]).position.x,585);
p.fixtures=[fixture(rect,2015,1000)];
close(snapPosition({x:3182,y:1000},base,[]).position.x,3185);
close(snapPosition({x:3182,y:1000},base,[]).guides.x,2600);
const rotatedRect=fixture({...rect,width:800,depth:1200},0,0,90);
p.fixtures=[fixture({...rect,width:820},2800,1000)];
close(snapPosition({x:3805,y:1000},rotatedRect,[]).position.x,3810);
p.fixtures=[];
const rotatedTri=fixture(tri,0,0,45);
const asymmetric=rotatedBounds(rotatedTri);
assert.ok(Math.abs(asymmetric.left+asymmetric.right)>100);
const snap=snapPosition({x:-asymmetric.left+8,y:3000},rotatedTri,[]);
close(snap.position.x+asymmetric.left,0);
eq(snap.guides.x,0);
const ninety=rotatedBounds(fixture(tri,0,0,90));
close(ninety.left,-400);
close(ninety.right,400);
const ellipse=fixture(circle,0,0,45);
close(rotatedBounds(ellipse).right,Math.sqrt((600**2+400**2)/2));
assert.equal(fixtureOutline(ellipse).length,64);

const a=fixture({...rect,width:1000,depth:600},1500,1500);
const b=fixture({...rect,width:1000,depth:600},3700,1700);
const [ag,bg]=[a,b].map(gapGeometry);
const right=nearestGap(ag,[ag,bg],'x',1);
close(right.gap,1200);
close(right.level,1600);
const roundFixture=gapGeometry(fixture({...circle,width:1000,depth:1000},3700,2200));
assert.ok(nearestGap(ag,[roundFixture],'x',1).gap>1200);
const triangle=gapGeometry(fixture({...tri,variant:'isosceles'},1500,1500));
const shelf=gapGeometry(fixture({...rect,width:600,depth:200},3100,1200));
assert.ok(nearestGap(triangle,[shelf],'x',1).gap>700);
const wallPoints=[{x:0,y:0},{x:5000,y:0},{x:5000,y:1000},{x:2500,y:1000},
  {x:2500,y:2500},{x:5000,y:2500},{x:5000,y:4500},{x:0,y:4500}];
close(nearestGap(ag,[{wall:true,points:wallPoints,box:bounds(wallPoints)}],'x',1).gap,500);
b.x=2500;
close(nearestGap(ag,[gapGeometry(b)],'x',1).gap,0);
b.x=3700;
const corner=fixture({...rect,width:1000,depth:600},3700,2100);
assert.equal(nearestGap(ag,[gapGeometry(corner)],'x',1),undefined);
p.fixtures=[a,b];
p.showGaps=true;
selection=a.id;
assert.equal((planMarkup(p,5,true).match(/data-testid="gap-dim"/g)||[]).length,1);
assert.equal((planMarkup(p,5,false).match(/data-gap="1200"/g)||[]).length,2); // right shelf and top wall
assert.match(planMarkup(p,5,true), /data-gap="1200"/);
assert.equal((planGaps(p,70,false).match(/data-testid="gap-dim"/g)||[]).length,4);
assert.doesNotMatch(planGaps(p,100,false), /data-gap="1200"/);
gesture={kind:'move',item:a.id,moved:true};
assert.match(planGaps(p,100,false), /data-gap="1200"/);
gesture=null;
assert.doesNotMatch(planMarkup(p,40,true), /data-testid="gap-dim"/);
assert.equal(cleanPlan(JSON.parse(JSON.stringify(p))).showGaps,true);
assert.equal(cleanPlan({...p,showGaps:undefined}).showGaps,false);
assert.ok(validPolygon(setEdgeLength(rectangle(1000,1000),0,1200)));
assert.ok(validPolygon(setInteriorAngle(rectangle(1000,1000),1,100)));
assert.match(fixtureMarkup(ellipse,5,false,true), /<ellipse/);
assert.match(fixtureMarkup(copy,5,false,true), /<polygon/);
const payload=studioPayload(p,state.library);
assert.equal(payload.version,1);
assert.equal(payload.plan.fixtures.length,p.fixtures.length);
assert.deepEqual(Object.keys(payload.plan.fixtures[0]).slice(0,6),['name','width','depth','x','y','rotation']);
assert.equal(normalizeName(' 流水台 1组 '),'流水台1组');
assert.equal(normalizeName('ＺａａＧ饰品台'),normalizeName('zaag饰品台'));
const synced=missingModelEntries([{id:'a',name:'三层架',width:1200,depth:400},{id:'b',name:'收银台',width:800,depth:400},{id:'c',name:'无尺寸'}],[{name:' 三层架 '}]);
assert.equal(synced.length,1);
assert.equal(synced[0].name,'收银台');
console.log('Geometry, imports, snapping, gap rendering, and vertex editing passed.');
`, {document,assert,console,localStorage:{getItem:()=>null},crypto:require('node:crypto').webcrypto});
