# BPMN skill: the throwaway code the numbers came from

Not code to keep: unreadable on purpose-built samples, regex over XML, no error handling. It is here because the plan's
values (pins, costs, gaps) were measured with it. The process files are the samples behind the numbers in flow.md.

## Arrow routing (libavoid-js 0.5.0)

Two things cost time: two pins on the same spot with the same direction silently lose one (the arrow is then drawn
straight across), and an exclusive pin takes one arrow, so a step needs at least as many pins as arrows.

```js
// THROWAWAY: keep the library's boxes, route every arrow with libavoid
import fs from 'node:fs';
import {AvoidLib} from '../lay4/node_modules/libavoid-js/dist/index-node.mjs';
await AvoidLib.load();const A=AvoidLib.getInstance();const D=A.ConnDirFlag,P=A.RoutingParameter,O=A.RoutingOption;
for(const a of process.argv.slice(2)){const[i,o]=a.split(':');let x=fs.readFileSync(`out/${i}.laid.bpmn`,'utf8');const t0=performance.now();
const att=new Map([...x.matchAll(/<bpmn:boundaryEvent [^>]*>/g)].map(m=>[/ id="([^"]+)"/.exec(m[0])[1],/attachedToRef="([^"]+)"/.exec(m[0])[1]]));
const kind=id=>new RegExp(`<bpmn:(\\w+) [^>]*\\bid="${id}"`).exec(x)?.[1]??'';
const S=new Map(),L=[];
for(const m of x.matchAll(/<bpmndi:BPMNShape [^>]*bpmnElement="([^"]+)"[^>]*>([\s\S]*?)<\/bpmndi:BPMNShape>/g)){const b=[...m[2].matchAll(/Bounds x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map(q=>({x:+q[1],y:+q[2],width:+q[3],height:+q[4]}));
 const k=kind(m[1]);if(/participant|lane/i.test(k))continue;S.set(m[1],{...b[0],k,lab:b[1]})}
const F=[...x.matchAll(/<bpmn:(sequenceFlow|messageFlow|association) [^>]*>/g)].map(m=>({id:/ id="([^"]+)"/.exec(m[0])[1],n:/ name="([^"]*)"/.exec(m[0])?.[1]??'',s:/sourceRef="([^"]+)"/.exec(m[0])[1],t:/targetRef="([^"]+)"/.exec(m[0])[1],msg:m[1][0]=='m',as:m[1][0]=='a'})).filter(f=>!f.as);
for(const[id,s]of S)if(/Gateway/.test(s.k)&&s.lab){s.lab={...s.lab,x:s.x+s.width/2-s.lab.width-8,y:s.y-s.lab.height+6};s.moved=1}
for(const[id,s]of S)if(/Event/.test(s.k)&&!att.has(id)&&s.lab&&s.lab.y>s.y&&F.some(f=>f.msg&&(f.s==id&&S.get(f.t).y>s.y||f.t==id&&S.get(f.s).y>s.y))){s.lab={...s.lab,x:s.x+s.width/2-s.lab.width/2,y:s.y-s.lab.height-6};s.moved=1}
const r=new A.Router(A.RouterFlag.OrthogonalRouting);
const set=(k,v)=>r.setRoutingParameter(P[k],v);
set('shapeBufferDistance',12);set('idealNudgingDistance',16);set('segmentPenalty',40);set('crossingPenalty',120);set('fixedSharedPathPenalty',300);set('portDirectionPenalty',100);
for(const k of['nudgeOrthogonalSegmentsConnectedToShapes','nudgeSharedPathsWithCommonEndPoint','penaliseOrthogonalSharedPathsAtConnEnds','performUnifyingNudgingPreprocessingStep'])if(k in O)r.setRoutingOption(O[k],k!='nudgeOrthogonalSegmentsConnectedToShapes');
const hasB=new Set(att.values());
for(const[id,s]of S){const h=s.ref=r.addShape({x:s.x,y:s.y,width:s.width,height:s.height});
 const nin=F.filter(f=>f.t==id&&!f.msg).length,nout=F.filter(f=>f.s==id&&!f.msg).length;
 const pin=(classId,px,py,d,cost,ex=true)=>{const p=h.addPin({classId,x:px,y:py,directions:D[d]});p.setExclusive(ex);if(cost)p.setConnectionCost(cost)};
 const U='ConnDirUp',W='ConnDirDown',R='ConnDirRight',Le='ConnDirLeft';
 if(att.has(id)){pin(2,.8,.9,W,0);pin(3,.2,.9,W,0);continue}
 const _=0,ev=/Event/.test(s.k),gw=/Gateway/.test(s.k),low=s.lab&&s.lab.y>s.y,up=s.lab&&s.lab.y<s.y;
 pin(1,0,.5,Le,0,nin<=3);pin(2,1,.5,R,0,nout<=3);
 if(gw){if(nout>1){pin(2,.5,0,U,10);pin(2,.5,1,W,10)}if(nin>1){pin(1,.5,0,U,20);pin(1,.5,1,W,20)}}
 else if(ev){if(!up)pin(1,.5,0,U,60);pin(3,.47,0,U,0,false);if(!low)pin(3,.47,1,W,0);pin(3,0,.35,Le,900);pin(3,1,.65,R,900)}
 else{pin(1,.5,0,U,40);if(hasB.has(id))pin(1,.1,1,W,40);else{pin(1,.5,1,W,40);pin(2,.5,1,W,80)}
  pin(2,.5,0,U,90);for(const q of[.2,.8]){pin(3,q,0,U,0);pin(3,q,1,W,0)}}}
for(const s of S.values())if(s.lab&&!/boundary/.test(s.k))r.addShape({x:s.lab.x,y:s.lab.y,width:s.lab.width,height:s.lab.height});
for(const f of F){const c=f.c=r.addConnector({shape:S.get(f.s).ref,pin:f.msg?3:2},{shape:S.get(f.t).ref,pin:f.msg?3:1});c.setHateCrossings?.(true)}
r.processTransaction();
const hit=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
for(const f of F)f.p=f.c.displayRoute().map(q=>[Math.round(q.x*10)/10,Math.round(q.y*10)/10]);
const segs=F.flatMap(f=>f.p.slice(1).map((q,j)=>({f,x:Math.min(q[0],f.p[j][0])-1,y:Math.min(q[1],f.p[j][1])-1,width:Math.abs(q[0]-f.p[j][0])+2,height:Math.abs(q[1]-f.p[j][1])+2})));
const taken=[...S.values()].flatMap(s=>[s,...(s.lab&&!/boundary/.test(s.k)?[s.lab]:[])]);
const place=(c)=>{let b;c.forEach((q,k)=>{const n=taken.filter(t=>hit(q,t)).length*5+segs.filter(t=>hit(q,t)).length*3+k*.05;if(!b||n<b.n)b={n,q}});taken.push(b.q);return b.q};
const E=new Map();
for(const f of F){let l='';if(f.n){const w=f.n.length*6.2+8,c=[];f.p.slice(1).forEach((q,j)=>{const p=f.p[j];if(p[1]==q[1]){const d=Math.sign(q[0]-p[0]);for(const g of[6,30,60])for(const dy of[-17,3])if(Math.abs(q[0]-p[0])>w+g)c.push({x:d>0?p[0]+g:p[0]-g-w,y:p[1]+dy,width:w,height:14})}else{const d=Math.sign(q[1]-p[1]);for(const g of[14,40,70])for(const dx of[5,-w-5])if(Math.abs(q[1]-p[1])>g+14)c.push({x:p[0]+dx,y:d>0?p[1]+g:p[1]-g-14,width:w,height:14})}});
 if(!c.length)c.push({x:f.p[0][0]+5,y:f.p[0][1]+8,width:w,height:14});const b=place(c);l=`<bpmndi:BPMNLabel><dc:Bounds x="${b.x}" y="${b.y}" width="${b.width}" height="14"/></bpmndi:BPMNLabel>`}
 E.set(f.id,f.p.map(q=>`<di:waypoint x="${q[0]}" y="${q[1]}"/>`).join('')+l)}
x=x.replace(/(<bpmndi:BPMNEdge [^>]*bpmnElement="([^"]+)"[^>]*>)([\s\S]*?)<\/bpmndi:BPMNEdge>/g,(m,a,id)=>E.has(id)?a+E.get(id)+'</bpmndi:BPMNEdge>':m);
for(const[id,s]of S)if(s.moved)x=x.replace(new RegExp(`(bpmnElement="${id}"[^>]*>\\s*<dc:Bounds[^>]*/>\\s*<bpmndi:BPMNLabel>\\s*<dc:Bounds )x="[^"]*" y="[^"]*"`),`$1x="${s.lab.x}" y="${s.lab.y}"`);
for(const[id]of att){const s=S.get(id);if(!s.lab)continue;const w=s.lab.width,q=place([[s.x-w-4,s.y+20],[s.x+s.width+4,s.y+20],[s.x-w-4,s.y+36],[s.x+s.width+4,s.y+36]].map(([x,y])=>({x,y,width:w,height:s.lab.height})));
 x=x.replace(new RegExp(`(bpmnElement="${id}"[^>]*>\\s*<dc:Bounds[^>]*/>\\s*<bpmndi:BPMNLabel>\\s*<dc:Bounds )x="[^"]*" y="[^"]*"`),`$1x="${q.x}" y="${q.y}"`)}
fs.writeFileSync(`out/${o}.laid.bpmn`,x);
let shared=0,cross=0;for(let a=0;a<segs.length;a++)for(let b=a+1;b<segs.length;b++){const s=segs[a],t=segs[b];if(s.f==t.f||!hit(s,t))continue;const sh=s.width>s.height,th=t.width>t.height;if(sh==th)shared++;else cross++}
console.log(o,'arrows',F.length,'crossings',cross,'shared stretches',shared,Math.round(performance.now()-t0)+'ms');r.delete()}
```

## Trying several orders, and the score

```js
import fs from 'node:fs';import {convert} from './conv.mjs';import {layoutProcess} from '../lay2/node_modules/bpmn-auto-layout/dist/index.js';
let seed=1;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function score(x){const E=[...x.matchAll(/<bpmndi:BPMNEdge [^>]*bpmnElement="([^"]+)"[^>]*>([\s\S]*?)<\/bpmndi:BPMNEdge>/g)].map(m=>[m[1],[...m[2].matchAll(/<di:waypoint x="([-\d.]+)" y="([-\d.]+)"/g)].map(p=>[+p[1],+p[2]])]);
let c=0,o=0,len=0,bends=0;const S=E.flatMap(([id,p])=>(bends+=p.length-2,p.slice(1).map((q,i)=>[id,p[i],q])));const R=(u,v)=>[Math.min(u,v),Math.max(u,v)];
for(const[,p,q]of S)len+=Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]);
for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const[a,p,q]=S[i],[b,r,s]=S[j];if(a===b)continue;const h1=p[1]===q[1],h2=r[1]===s[1];if(h1!==h2){const[H,V]=h1?[[p,q],[r,s]]:[[r,s],[p,q]];const[x0,x1]=R(H[0][0],H[1][0]),[y0,y1]=R(V[0][1],V[1][1]);if(V[0][0]>x0&&V[0][0]<x1&&H[0][1]>y0&&H[0][1]<y1)c++}else{const k=h1?1:0,l=1-k;if(p[k]===r[k]){const A=R(p[l],q[l]),B=R(r[l],s[l]);const d=Math.min(A[1],B[1])-Math.max(A[0],B[0]);if(d>20)o+=d/100}}}
return{c,o:Math.round(o*10)/10,bends,len:Math.round(len),t:c*3+o*2+bends*.3+len/1500}}
// vary only the order in which elements and flows are written into the XML
function vary(x){return x.replace(/(<bpmn:process [^>]*>)([\s\S]*?)(<\/bpmn:process>)/g,(_,a,b,z)=>{const lane=/<bpmn:laneSet[\s\S]*?<\/bpmn:laneSet>/.exec(b)?.[0]??'';b=b.replace(lane,'');const el=b.match(/<bpmn:(\w+) [^>]*\/>|<bpmn:(\w+) [^>]*>[\s\S]*?<\/bpmn:\2>/g);return a+lane+shuf(el).join('')+z})}
for(const[src,name]of[['out/ticket.json','ticket'],['../t/out/sonnet-B-P1.json','leave'],['../work/short.json','order'],['../t/out/haiku-A-P2.bpmn','haikuA2']]){const s=fs.readFileSync(src,'utf8');const base=src.endsWith('json')?convert(JSON.parse(s)):s.replace(/<!--[\s\S]*?-->/g,'');
const t=performance.now();let first,best,fail=0;for(let i=0;i<150;i++){try{const xml=(await layoutProcess(i?vary(base):base)).xml;const q=score(xml);first??=q;if(!best||q.t<best.q.t)best={q,xml,i}}catch(e){fail++}}
fs.writeFileSync(`out/best-${name}.laid.bpmn`,best.xml);console.log(name,'first',JSON.stringify(first),'best#'+best.i,JSON.stringify(best.q),'fail',fail,Math.round(performance.now()-t)+'ms')}
```

## Widening the gap between two pools

The router ran on layouts this script had already widened: 50 px plus 34 px per message.

```js
// THROWAWAY: give every message arrow its own track between two pools, label it on that track
import fs from 'node:fs';
for(const[i,o]of[['read-1','fix-1'],['read-3','fix-3']]){let x=fs.readFileSync(`out/${i}.laid.bpmn`,'utf8');
const pools=[...x.matchAll(/<bpmndi:BPMNShape [^>]*bpmnElement="(pool\d+|P_\w+)"[^>]*>\s*<dc:Bounds x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map(m=>({y:+m[3],b:+m[3]+ +m[5]})).sort((a,b)=>a.y-b.y);
const B=pools[0].b,T=pools[1].y;const names=new Map([...x.matchAll(/<bpmn:messageFlow id="([^"]+)"[^>]*>/g)].map(m=>[m[1],/ name="([^"]*)"/.exec(m[0])?.[1]??'']));
const step=34,gap=50+step*names.size,D=gap-(T-B);const sh=y=>y>=T-1?y+D:y;
// shift the lower pool and everything in it
x=x.replace(/(<dc:Bounds x="[-\d.]+" y=")([-\d.]+)"/g,(_,a,y)=>`${a}${sh(+y)}"`);
const re=/(<bpmndi:BPMNEdge [^>]*bpmnElement="([^"]+)"[^>]*>)([\s\S]*?)<\/bpmndi:BPMNEdge>/g;
const M=[];x.replace(re,(m,a,id,b)=>{if(names.has(id))M.push({id,p:[...b.matchAll(/waypoint x="([-\d.]+)" y="([-\d.]+)"/g)].map(q=>[+q[1],+q[2]])});return m});
const inGap=y=>y>B+1&&y<T-1;
const perms=a=>a.length<2?[a]:a.flatMap((v,k)=>perms([...a.slice(0,k),...a.slice(k+1)]).map(r=>[v,...r]));
const bent=M.filter(m=>m.p.some(q=>inGap(q[1])));
const path=(m,y)=>m.p.map(([px,py])=>[px,inGap(py)?y:sh(py)]);
const cross=ps=>{let c=0;const S=ps.flatMap((p,k)=>p.slice(1).map((q,j)=>[k,p[j],q]));for(const[a,p,q]of S)for(const[b,r,s]of S){if(a===b||p[1]!==q[1]||r[0]!==s[0])continue;const X=r[0],Y=p[1];if(X>Math.min(p[0],q[0])&&X<Math.max(p[0],q[0])&&Y>Math.min(r[1],s[1])&&Y<Math.max(r[1],s[1]))c++}return c};
let best;for(const pr of perms(bent.map((_,k)=>k))){const ps=bent.map((m,k)=>path(m,B+35+step*pr[k]));const c=cross(ps);if(!best||c<best.c)best={c,ps}}
const P=new Map(bent.map((m,k)=>[m.id,best.ps[k]]));for(const m of M)if(!P.has(m.id))P.set(m.id,m.p.map(([a,b])=>[a,sh(b)]));
x=x.replace(re,(m,a,id,b)=>{if(!names.has(id))return m.replace(/(waypoint x="[-\d.]+" y=")([-\d.]+)"/g,(_,q,y)=>`${q}${sh(+y)}"`);
const p=P.get(id),n=names.get(id),w=n.length*6.2+8;let lx,ly;const h=p.slice(1).map((q,j)=>[p[j],q]).find(([u,v])=>u[1]===v[1]&&u[1]>B&&u[1]<B+gap);
if(h){const dir=Math.sign(h[1][0]-h[0][0]);lx=dir>0?h[0][0]+10:h[0][0]-10-w;ly=h[0][1]-16}else{lx=p[0][0]+8;ly=B+gap/2-7}
return a+p.map(([u,v])=>`<di:waypoint x="${u}" y="${v}"/>`).join('')+`<bpmndi:BPMNLabel><dc:Bounds x="${lx}" y="${ly}" width="${w}" height="14"/></bpmndi:BPMNLabel></bpmndi:BPMNEdge>`});
fs.writeFileSync(`out/${o}.laid.bpmn`,x);console.log(o,'messages',M.length,'bent',bent.length,'message crossings',best?.c)}
```

## Samples

The key is `flows` here and became `arrows` in the plan.

Order:

```json
{
  "pools": [
    { "name": "Customer",
      "steps": {
        "need": "start: Goods needed",
        "send": "task: Send order",
        "wait": "wait",
        "goods": "message: Goods received",
        "rejected": "message: Rejection received",
        "done": "end: Order fulfilled",
        "failed": "end: Order rejected" },
      "flows": ["need > send > wait > goods > done", "wait > rejected > failed"] },
    { "name": "Supplier",
      "lanes": {
        "Sales": {
          "got": "message start: Order received",
          "check": "user: Check order",
          "ok": "xor: Order complete?",
          "fix": "user: Clarify missing details",
          "reject": "send: Reject order",
          "stop": "end: Order rejected" },
        "Warehouse": {
          "split": "and",
          "pick": "manual: Pick and pack goods",
          "join": "and",
          "ship": "send: Ship goods",
          "shipped": "end: Order shipped" },
        "Finance": { "invoice": "user: Create invoice" } },
      "flows": [
        "got > check > ok",
        "ok > split: Yes",
        "ok > fix: Details missing",
        "fix > check",
        "ok > reject: Not deliverable",
        "reject > stop",
        "split > pick > join > ship > shipped",
        "split > invoice > join"],
      "notes": { "pick": "Express orders are packed first" } }
  ],
  "messages": ["send > got: Order", "reject > rejected: Rejection", "ship > goods: Goods and invoice"]
}
```

Support ticket:

```json
{
  "pools": [
    {
      "name": "Customer",
      "steps": {
        "need": "start: Problem occurred",
        "report": "send: Report problem",
        "got": "receive: Receive solution",
        "test": "task: Test solution",
        "works": "xor: Does the solution work?",
        "confirm": "send: Confirm solution",
        "solved": "end: Solved",
        "again": "send: Report problem again",
        "delay": "continuing message on got: Delay notice",
        "noted": "end: Delay noted"
      },
      "flows": [
        "need > report > got > test > works",
        "works > confirm: Yes",
        "confirm > solved",
        "works > again: No",
        "again > got",
        "delay > noted"
      ]
    },
    {
      "name": "Service provider",
      "lanes": {
        "First level": {
          "in": "message start: Report received",
          "record": "task: Record ticket",
          "known": "xor: Known solution?",
          "send": "send: Send solution",
          "w": "wait",
          "conf": "message: Confirmation received",
          "renew": "message: Renewed report received",
          "tmo": "timer: 5 days without answer",
          "close": "task: Close ticket",
          "done": "end: Ticket closed"
        },
        "Second level": {
          "analyse": "task: Analyse fault",
          "late": "continuing timer on analyse: 8 hours",
          "inform": "message end: Customer informed of delay",
          "fix": "task: Fix fault"
        }
      },
      "flows": [
        "in > record > known",
        "known > send: Yes",
        "known > analyse: No",
        "analyse > fix > send",
        "send > w",
        "w > conf",
        "w > renew",
        "w > tmo",
        "conf > close",
        "tmo > close",
        "renew > analyse",
        "close > done",
        "late > inform"
      ]
    }
  ],
  "messages": [
    "report > in: Report",
    "again > renew: Report again",
    "confirm > conf: Confirmation",
    "send > got: Solution",
    "inform > delay: Delay notice"
  ]
}
```

Leave request:

```json
{
  "pools": [
    {
      "name": "Company",
      "lanes": {
        "Employee": {
          "need": "start: Time off needed",
          "fill": "user: Fill in leave request",
          "fix": "user: Correct request",
          "standin": "task: Arrange stand-in",
          "rejEnd": "end: Rejected"
        },
        "Manager": {
          "review": "user: Review request",
          "decide": "xor: Decision?"
        },
        "HR": {
          "late": "timer on review: 3 days",
          "remind": "task: Remind manager",
          "inform": "task: Inform employee",
          "split": "and",
          "balance": "task: Update leave balance",
          "join": "and",
          "confirm": "task: Confirm leave",
          "confEnd": "end: Confirmed"
        }
      },
      "flows": [
        "need > fill > review > decide",
        "late > remind > review",
        "decide > fix: Needs changes",
        "fix > review",
        "decide > inform: Rejected",
        "inform > rejEnd",
        "decide > split: Approved",
        "split > balance",
        "split > standin",
        "balance > join",
        "standin > join",
        "join > confirm > confEnd"
      ],
      "notes": {
        "balance": "Part-time staff are calculated by hand"
      }
    }
  ],
  "messages": []
}
```
