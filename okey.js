(()=> {
const COLORS=['red','blue','black','yellow'], NAMES=['Ali','Ayşe','Mehmet'];
const $=id=>document.getElementById(id);
let wall=[], hands=[[],[],[],[]], indicator, joker, discardPile=[], table=[], selected=new Set(), turn=0, canDiscard=false, hasDrawn=false, opened=[false,false,false,false], finished=false;
const face=t=>t.fake?indicator.n:t.n;
const color=t=>t.fake?indicator.c:t.c;
const isJoker=t=>!t.fake&&t.c===joker.c&&t.n===joker.n;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function makeWall(){const a=[];for(let d=0;d<2;d++)for(const c of COLORS)for(let n=1;n<=13;n++)a.push({c,n});a.push({fake:true,c:'fake',n:0},{fake:true,c:'fake',n:0});return shuffle(a)}
function tileName(t){return t.fake?'★':String(t.n)}
function tileClass(t){return t.fake?'fake':t.c}
function points(t){return face(t)}
function say(s){$('message').textContent=s}
function drawFromWall(){return wall.pop()||null}
function render(){
 const h=hands[0];$('rackCount').textContent=h.length+' TAŞ';
 $('hand').innerHTML=h.map((t,i)=>'<button type="button" class="piece '+tileClass(t)+(selected.has(i)?' selected':'')+'" data-i="'+i+'">'+tileName(t)+'</button>').join('');
 let dragFrom=null;
 $('hand').querySelectorAll('[data-i]').forEach(b=>{
   b.onclick=()=>{if(turn!==0||finished)return;const i=Number(b.dataset.i);selected.has(i)?selected.delete(i):selected.add(i);render()};
   b.addEventListener('pointerdown',e=>{dragFrom=Number(b.dataset.i);b.setPointerCapture(e.pointerId)});
   b.addEventListener('pointerup',e=>{
     if(dragFrom===null)return;
     const target=document.elementFromPoint(e.clientX,e.clientY);
     const tile=target&&target.closest('#hand [data-i]');
     if(tile){const to=Number(tile.dataset.i);if(to!==dragFrom){const moved=hands[0].splice(dragFrom,1)[0];hands[0].splice(to,0,moved);selected.clear();render()}}
     dragFrom=null;
   });
 });
 $('indicator').className='tile '+indicator.c;$('indicator').textContent=indicator.n;
 const top=discardPile[discardPile.length-1];$('last').className='tile '+(top?tileClass(top):'');$('last').textContent=top?tileName(top):'—';
 $('melds').innerHTML=table.map(g=>'<div class="meld">'+g.map(t=>'<div class="piece '+tileClass(t)+'">'+tileName(t)+'</div>').join('')+'</div>').join('');
 $('draw').disabled=turn!==0||hasDrawn||finished;
 $('discard').disabled=turn!==0||!canDiscard||selected.size!==1||finished;
 $('open').disabled=turn!==0||selected.size<3||finished;
 $('turn').textContent=finished?'EL BİTTİ':turn===0?'SIRA: SEN':'SIRA: '+NAMES[turn-1].toUpperCase();
 for(let i=1;i<=3;i++){const p=$('p'+i);p.classList.toggle('active',turn===i);p.innerHTML='<div class="player-name">🤖 '+NAMES[i-1].toUpperCase()+' · '+hands[i].length+' TAŞ</div><div class="opponent-rack">'+Array.from({length:Math.min(hands[i].length,12)},()=>'<i class="back-tile"></i>').join('')+'</div>'}
 $('indicatorText').textContent='OKEY: '+joker.n+' '+joker.c.toUpperCase();
}
function sortHand(){
 const h=hands[0], candidates=[];
 const add=ids=>{if(ids.length<3)return;const score=validGroup(ids.map(i=>h[i]));if(score!==null)candidates.push({ids:[...ids],score})};
 // Tüm olası ardışık renk serilerini bul.
 for(const c of COLORS){
  const byNum=new Map();
  h.forEach((t,i)=>{if(!t.fake&&!isJoker(t)&&t.c===c){if(!byNum.has(t.n))byNum.set(t.n,[]);byNum.get(t.n).push(i)}});
  for(let start=1;start<=13;start++){
   let paths=[[]];
   for(let n=start;n<=13;n++){
    const choices=byNum.get(n)||[];if(!choices.length)break;
    paths=paths.flatMap(path=>choices.map(i=>[...path,i]));
    if(paths.length>256)paths=paths.slice(0,256);
    if(n-start+1>=3)paths.forEach(add);
   }
  }
 }
 // Aynı sayıdan, farklı renklerle oluşan gruplar.
 for(let n=1;n<=13;n++){
  const byColor=new Map();
  h.forEach((t,i)=>{if(!t.fake&&!isJoker(t)&&t.n===n){if(!byColor.has(t.c))byColor.set(t.c,[]);byColor.get(t.c).push(i)}});
  const colors=[...byColor.keys()];
  function choose(pos,ids){
   if(ids.length>=3)add(ids);
   if(ids.length===4||pos>=colors.length)return;
   for(let k=pos;k<colors.length;k++)for(const i of byColor.get(colors[k]))choose(k+1,[...ids,i]);
  }
  choose(0,[]);
 }
 // Önce en uzun perleri yerleştir; taşlar çakışmasın.
 candidates.sort((a,b)=>b.ids.length-a.ids.length||b.score-a.score);
 const used=new Set(),groups=[];
 for(const g of candidates)if(g.ids.every(i=>!used.has(i))){g.ids.forEach(i=>used.add(i));groups.push(g.ids)}
 const ordered=[];
 groups.forEach(ids=>ids.forEach(i=>ordered.push(h[i])));
 h.map((t,i)=>({t,i})).filter(x=>!used.has(x.i)).sort((a,b)=>{
  const ca=COLORS.indexOf(a.t.c),cb=COLORS.indexOf(b.t.c);
  return ca-cb||(a.t.n||0)-(b.t.n||0);
 }).forEach(x=>ordered.push(x.t));
 hands[0]=ordered;selected.clear();render();
}
function start(){
 wall=makeWall();hands=[[],[],[],[]];for(let i=0;i<22;i++)hands[0].push(wall.pop());for(let p=1;p<4;p++)for(let i=0;i<21;i++)hands[p].push(wall.pop());
 indicator=wall.pop();if(indicator.fake){indicator=wall.pop()}joker={c:indicator.c,n:indicator.n===13?1:indicator.n+1};
 discardPile=[];table=[];selected.clear();turn=0;hasDrawn=true;canDiscard=true;opened=[false,false,false,false];finished=false;
 sortHand();say('Taşlar dağıtıldı. Sen 22 taşla başlıyorsun; ilk hamlende taş çekmeden bir taş atabilirsin.');
}
function validGroup(g){
 if(g.length<3||g.length>13)return null;
 const wild=g.filter(isJoker).length, fixed=g.filter(t=>!isJoker(t));
 if(fixed.some(t=>t.fake)){} 
 if(fixed.length===0)return null;
 const nums=fixed.map(face), cols=fixed.map(color);
 let setScore=null,runScore=null;
 if(new Set(nums).size===1&&new Set(cols).size===fixed.length&&fixed.length<=4&&g.length<=4){
   setScore=nums[0]*g.length;
 }
 if(new Set(cols).size===1){
   const sorted=[...nums].sort((a,b)=>a-b);
   if(new Set(sorted).size===sorted.length){
     for(let start=1;start<=14-g.length;start++){
       const seq=Array.from({length:g.length},(_,i)=>start+i);
       if(sorted.every(n=>seq.includes(n))&&seq.filter(n=>!sorted.includes(n)).length===wild){
         runScore=seq.reduce((a,b)=>a+b,0);break;
       }
     }
   }
 }
 if(setScore===null&&runScore===null)return null;
 if(setScore!==null&&runScore!==null)return Math.max(setScore,runScore);
 return setScore??runScore;
}
function partitionSelected(tiles){
 const n=tiles.length;if(n>14){say('Açılış için en fazla 14 taşı aynı anda seç. Perlerini parça parça açabilirsin.');return null;}
 const memo=new Map();
 function solve(mask){
  if(mask===0)return {score:0,groups:[]};
  if(memo.has(mask))return memo.get(mask);
  let first=0;while(!(mask&(1<<first)))first++;
  let best=null;
  const rest=mask&~(1<<first);
  for(let sub=mask;sub;sub=(sub-1)&mask){
   if(!(sub&(1<<first)))continue;
   const ids=[];for(let i=0;i<n;i++)if(sub&(1<<i))ids.push(i);
   if(ids.length<3)continue;
   const group=ids.map(i=>tiles[i]),score=validGroup(group);
   if(score===null)continue;
   const tail=solve(mask^sub);if(!tail)continue;
   const candidate={score:score+tail.score,groups:[group,...tail.groups]};
   if(!best||candidate.score>best.score)best=candidate;
  }
  memo.set(mask,best);return best;
 }
 return solve((1<<n)-1);
}
function openSelected(){
 const ids=[...selected].sort((a,b)=>a-b),tiles=ids.map(i=>hands[0][i]);
 const partition=partitionSelected(tiles);
 if(!partition){say('Seçtiğin taşlar geçerli perlere ayrılamıyor. Her per en az 3 taş olmalı.');return}
 if(!opened[0]&&partition.score<101){say('Perlerin toplamı '+partition.score+' puan. İlk açılış için en az 101 gerekiyor.');return}
 opened[0]=true;table.push(...partition.groups);
 const remove=new Set(ids);hands[0]=hands[0].filter((t,i)=>!remove.has(i));selected.clear();
 canDiscard=hasDrawn;render();say('Perlerin masaya açıldı: '+partition.score+' puan. Şimdi bir taş at.');
}
function takeDiscard(){
 if(turn!==0||hasDrawn||finished)return;
 const t=discardPile.pop();if(!t)return;
 hands[0].push(t);hasDrawn=true;canDiscard=true;selected.clear();sortHand();say('Yerdeki taşı aldın. Bir taş atarak sıranı bitir.');
}
function draw(){
 if(turn!==0||hasDrawn||finished)return;
 const t=drawFromWall();if(!t){say('Kapalı deste bitti. Yeni el başlat.');return}
 hands[0].push(t);hasDrawn=true;canDiscard=true;selected.clear();sortHand();say('Taş çektin. İstersen 101 aç, sonra bir taş at.');
}
function discard(){
 if(turn!==0||!canDiscard||selected.size!==1||finished)return;
 const i=[...selected][0],t=hands[0].splice(i,1)[0];discardPile.push(t);selected.clear();hasDrawn=false;canDiscard=false;
 if(hands[0].length===0){finished=true;render();say('Tebrikler! Elini bitirdin.');return}
 turn=1;render();say('Taşını attın. Rakipler oynuyor...');
 setTimeout(cpuTurn,650);
}
function tileStrength(hand,i){
 const t=hand[i],n=face(t),c=color(t);if(isJoker(t))return 100;
 let score=0;
 for(let j=0;j<hand.length;j++){if(i===j)continue;const u=hand[j],un=face(u),uc=color(u);
  if(un===n&&uc!==c)score+=5;
  if(uc===c&&Math.abs(un-n)===1)score+=4;
  if(uc===c&&Math.abs(un-n)===2)score+=2;
 }
 return score;
}
function cpuTurn(){
 if(finished)return;
 const p=turn;if(p===0)return;
 const top=discardPile[discardPile.length-1];
 let take=false;
 if(top){const before=hands[p].reduce((s,t,i)=>s+tileStrength(hands[p],i),0);const after=hands[p].concat(top).reduce((s,t,i)=>s+tileStrength(hands[p].concat(top),i),0);take=after>before+3}
 const t=take?discardPile.pop():drawFromWall();
 if(!t){finished=true;render();say('Deste bitti. Yeni el başlat.');return}
 hands[p].push(t);
 let weakest=0,min=Infinity;
 for(let i=0;i<hands[p].length;i++){const v=tileStrength(hands[p],i);if(v<min){min=v;weakest=i}}
 const thrown=hands[p].splice(weakest,1)[0];discardPile.push(thrown);
 if(hands[p].length===0){finished=true;render();say(NAMES[p-1]+' eli bitirdi. Yeni el başlat.');return}
 turn=p===3?0:p+1;render();
 if(turn===0){say(NAMES[p-1]+' oynadı. Sıra sende: kapalıdan taş çek veya son atılan taşı al.')}
 else setTimeout(cpuTurn,550);
}
$('draw').onclick=draw;$('last').onclick=takeDiscard;$('sort').onclick=sortHand;$('open').onclick=openSelected;$('discard').onclick=discard;$('restart').onclick=start;
start();
})();