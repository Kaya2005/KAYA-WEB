import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import crypto from 'node:crypto';

// ==========================================
// KAYA BOT V4 - LUDO CLASSIC
// ==========================================

const LUDO_HTML = String.raw`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>KAYA LUDO</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{
 margin:0;padding:12px 9px 18px;background:#100d0a;color:#fff;
 font-family:Arial,sans-serif;text-align:center
}
.shell{
 max-width:480px;margin:auto;padding:12px;
 background:linear-gradient(145deg,#302315,#1b140d);
 border:2px solid #72532c;border-radius:18px;
 box-shadow:0 5px 25px #0009
}
.logo{font-size:21px;font-weight:900;letter-spacing:2px;color:#f5d58a}
.sub{font-size:9px;color:#b9a17c;margin:4px 0 12px}
.panel{
 background:#241b11;border:1px solid #72532c;
 border-radius:12px;padding:11px;margin-bottom:10px
}
h3{font-size:14px;margin:4px 0 12px;color:#f5d58a}
button{
 border:1px solid #80613b;border-radius:9px;
 padding:11px 9px;font-size:11px;font-weight:800;
 color:#fff;background:#302416;cursor:pointer
}
button:active{transform:scale(.97)}
button.selected{background:#f4d477;color:#30200c;border-color:#ffe8a5}
#menuOptions{display:grid;gap:7px}
#menuOptions button{width:100%;min-height:39px}
#startBtn{
 width:100%;margin-top:10px;
 background:linear-gradient(90deg,#29d89a,#24c8d4);
 color:#10251e;border:0;font-size:13px
}
.hint{font-size:10px;color:#b9aa91;line-height:1.5;margin:10px 3px 2px}
#game{display:none}
#score{
 display:flex;justify-content:center;gap:7px;
 flex-wrap:wrap;margin:0 0 9px
}
.score{
 border:1px solid #71532f;border-radius:20px;
 padding:6px 10px;font-size:10px;font-weight:bold;
 background:#302416;color:#e8d5ad;
 display:inline-flex;align-items:center;gap:6px
}
.score .dot{
 width:9px;height:9px;border-radius:50%;display:inline-block;
 border:1px solid #ffffff88
}
.score.active{
 background:#f5d477;color:#2c1d0b;border-color:#fff0b8
}
#status{font-size:11px;color:#f5d477;min-height:20px;line-height:1.5}
#boardWrap{
 position:relative;width:100%;margin:8px auto;
 padding:5px;background:#080706;border:2px solid #9b753f;
 border-radius:11px;box-shadow:0 4px 12px #0008
}
#board{display:block;width:100%;height:auto;touch-action:manipulation}
#diceArea{
 display:flex;align-items:center;justify-content:center;
 gap:12px;margin:11px 0 8px;min-height:65px
}
#dice{
 --dice-color:#e83b48;
 --dice-dark:#a51f2d;
 --dice-glow:#e83b4855;
 width:61px;height:61px;flex:none;border-radius:15px;
 display:flex;align-items:center;justify-content:center;
 background:var(--dice-color);color:#fff;font-size:43px;
 text-shadow:0 2px 3px #0007;
 border:3px solid #fff;
 box-shadow:0 4px 0 var(--dice-dark),0 7px 12px #0008;
 cursor:pointer;user-select:none;touch-action:manipulation;
 transition:background .2s ease,box-shadow .2s ease,transform .15s ease
}
#dice.ready{
 animation:pulse 1.4s infinite
}
#dice.rolling{
 animation:shake .1s infinite;pointer-events:none
}
#dice.locked{
 opacity:.72;animation:none
}
#diceText{text-align:left;font-size:10px;color:#d5c3a2;line-height:1.6}
@keyframes pulse{
 50%{box-shadow:0 4px 0 var(--dice-dark),0 7px 12px #0008,0 0 0 8px var(--dice-glow)}
}
@keyframes shake{
 0%{transform:rotate(-10deg)}
 50%{transform:rotate(10deg)}
 100%{transform:rotate(-10deg)}
}
.actions{display:flex;gap:7px;margin-top:8px}
.actions button{flex:1}
.footer{font-size:9px;color:#a18c6b;margin-top:9px}
</style>
</head>
<body>
<div class="shell">
 <div class="logo">🎲 KAYA LUDO 🎲</div>
 <div class="sub">『 BY KAYA BOT V4 』</div>

 <div id="menu" class="panel">
  <h3>COMMENT VOULEZ-VOUS JOUER ?</h3>
  <div id="menuOptions">
   <button class="selected" data-mode="cpu1">👤 Vous vs 1 Ordinateur</button>
   <button data-mode="cpu3">🤖 Vous vs 3 Ordinateurs</button>
   <button data-mode="p2">👥 2 joueurs - un téléphone</button>
   <button data-mode="p4">👥 4 joueurs - un téléphone</button>
  </div>
  <button id="startBtn">▶ Commencer la partie</button>
  <div class="hint">Faites un 6 pour sortir un pion de votre base.<br>Capturez vos adversaires et amenez vos 4 pions au centre avec un jet exact !</div>
 </div>

 <div id="game">
  <div class="panel">
   <div id="score"></div>
   <div id="status">Votre tour !</div>
  </div>

  <div id="boardWrap">
   <canvas id="board" width="600" height="600"></canvas>
  </div>

  <div id="diceArea">
   <div id="dice" class="ready">⚀</div>
   <div id="diceText">
    <b>VOTRE TOUR</b><br>
    Touchez le dé pour lancer 🎲
   </div>
  </div>

  <div class="actions">
   <button id="newGame">↻ Recommencer</button>
   <button id="backMenu">☰ Menu</button>
  </div>
  <div class="footer">Touchez un pion surligné pour le déplacer.</div>
 </div>
</div>

<script>
(() => {
'use strict';

const canvas=document.getElementById('board');
const ctx=canvas.getContext('2d');
const diceEl=document.getElementById('dice');
const statusEl=document.getElementById('status');
const diceText=document.getElementById('diceText');
const scoreEl=document.getElementById('score');

const COLORS=['#e83b48','#32b96d','#f2c735','#368fe0'];
const DARK=['#a51f2d','#167b43','#a17c12','#185ca5'];
const GLOW=['#e83b4866','#32b96d66','#f2c73566','#368fe066'];
const NAMES=['ROUGE','VERT','JAUNE','BLEU'];
const START=[0,13,26,39];
const SAFE=[0,8,13,21,26,34,39,47];
const STARS=[8,21,34,47];
const FACES=['','⚀','⚁','⚂','⚃','⚄','⚅'];

const TRACK=[
 [1,6],[2,6],[3,6],[4,6],[5,6],
 [6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
 [7,0],[8,0],
 [8,1],[8,2],[8,3],[8,4],[8,5],
 [9,6],[10,6],[11,6],[12,6],[13,6],[14,6],
 [14,7],[14,8],
 [13,8],[12,8],[11,8],[10,8],[9,8],
 [8,9],[8,10],[8,11],[8,12],[8,13],[8,14],
 [7,14],[6,14],
 [6,13],[6,12],[6,11],[6,10],[6,9],
 [5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
 [0,7],[0,6]
];

const LANES=[
 [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
 [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
 [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
 [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
];

const BASES=[
 [[1.5,1.5],[4.5,1.5],[1.5,4.5],[4.5,4.5]],
 [[10.5,1.5],[13.5,1.5],[10.5,4.5],[13.5,4.5]],
 [[10.5,10.5],[13.5,10.5],[10.5,13.5],[13.5,13.5]],
 [[1.5,10.5],[4.5,10.5],[1.5,13.5],[4.5,13.5]]
];

const PAD=15;
const UNIT=(600-PAD*2)/15;

let players=[];
let current=0;
let dice=0;
let sixStreak=0;
let valid=[];
let selectedMode='cpu1';
let rolling=false;
let over=false;
let rollTimer=null;
let cpuTimer=null;
let noMoveTimer=null;

function cellCenter(x,y){
 return {x:PAD+(x+.5)*UNIT,y:PAD+(y+.5)*UNIT};
}

function rectCell(x,y,w,h,color){
 ctx.fillStyle=color;
 ctx.fillRect(PAD+x*UNIT,PAD+y*UNIT,w*UNIT,h*UNIT);
}

function rounded(x,y,w,h,r,color){
 ctx.fillStyle=color;
 ctx.beginPath();
 ctx.roundRect(x,y,w,h,r);
 ctx.fill();
}

function stopTimers(){
 clearInterval(rollTimer);
 clearTimeout(cpuTimer);
 clearTimeout(noMoveTimer);
 rollTimer=cpuTimer=noMoveTimer=null;
}

function applyDiceColor(colorIndex){
 const c=COLORS[colorIndex]!==undefined?COLORS[colorIndex]:COLORS[0];
 const d=DARK[colorIndex]!==undefined?DARK[colorIndex]:DARK[0];
 const g=GLOW[colorIndex]!==undefined?GLOW[colorIndex]:GLOW[0];
 diceEl.style.setProperty('--dice-color',c);
 diceEl.style.setProperty('--dice-dark',d);
 diceEl.style.setProperty('--dice-glow',g);
 diceEl.style.color=colorIndex===2?'#1c1404':'#ffffff';
}

function createPlayers(mode){
 let colors;
 if(mode==='cpu1'||mode==='p2')colors=[0,2];
 else colors=[0,1,2,3];

 players=colors.map((color,i)=>({
  color,
  cpu:mode==='cpu1'?i===1:mode==='cpu3'?i>0:false,
  pawns:[-1,-1,-1,-1],
  finished:0
 }));
}

function startGame(){
 stopTimers();
 createPlayers(selectedMode);
 document.getElementById('menu').style.display='none';
 document.getElementById('game').style.display='block';
 resetGame();
}

function resetGame(){
 stopTimers();
 players.forEach(p=>{
  p.pawns=[-1,-1,-1,-1];
  p.finished=0;
 });
 current=0;
 dice=0;
 sixStreak=0;
 valid=[];
 rolling=false;
 over=false;
 diceEl.textContent='⚀';
 applyDiceColor(players[0]?players[0].color:0);
 statusEl.textContent='La partie commence !';
 diceText.innerHTML='<b>VOTRE TOUR</b><br>Touchez le dé pour lancer 🎲';
 update();
 cpuTurn();
}

function backMenu(){
 stopTimers();
 document.getElementById('game').style.display='none';
 document.getElementById('menu').style.display='block';
}

function drawBase(color,x,y){
 rectCell(x,y,6,6,COLORS[color]);

 const bx=PAD+(x+1)*UNIT;
 const by=PAD+(y+1)*UNIT;
 const size=UNIT*4;

 rounded(bx,by,size,size,12,'#fff8e9');

 BASES[color].forEach(pos=>{
  const px=PAD+(x+pos[0])*UNIT;
  const py=PAD+(y+pos[1])*UNIT;

  ctx.fillStyle='#e9e3d8';
  ctx.beginPath();
  ctx.arc(px,py,UNIT*.37,0,Math.PI*2);
  ctx.fill();
  ctx.strokeStyle=DARK[color];
  ctx.lineWidth=3;
  ctx.stroke();
 });
}

function drawCell(x,y,color='#fff',stroke='#c7c0b3'){
 const c=cellCenter(x,y);
 const s=UNIT*.92;
 ctx.fillStyle=color;
 ctx.strokeStyle=stroke;
 ctx.lineWidth=1.5;
 ctx.fillRect(c.x-s/2,c.y-s/2,s,s);
 ctx.strokeRect(c.x-s/2,c.y-s/2,s,s);
}

function drawStar(cx,cy,radius){
 ctx.save();
 ctx.fillStyle='#8c7f68';
 ctx.beginPath();
 for(let i=0;i<10;i++){
  const r=i%2===0?radius:radius*.45;
  const angle=(i*Math.PI)/5 - Math.PI/2;
  const x=cx+Math.cos(angle)*r;
  const y=cy+Math.sin(angle)*r;
  if(i===0)ctx.moveTo(x,y);
  else ctx.lineTo(x,y);
 }
 ctx.closePath();
 ctx.fill();
 ctx.restore();
}

function pawnBaseCoord(player,index){
 const p=players[player];
 const pos=BASES[p.color][index];
 const bx=p.color===0||p.color===3?0:9;
 const by=p.color===0||p.color===1?0:9;
 return {
  x:PAD+(bx+pos[0])*UNIT,
  y:PAD+(by+pos[1])*UNIT
 };
}

function pawnCellKey(player,index){
 const p=players[player];
 const step=p.pawns[index];
 if(step===-1)return 'base-'+player+'-'+index;
 if(step>=52){
  const lanePos=LANES[p.color][step-52];
  return 'lane-'+lanePos[0]+'-'+lanePos[1];
 }
 const trackPos=TRACK[(START[p.color]+step)%52];
 return 'track-'+trackPos[0]+'-'+trackPos[1];
}

function getAllPawnRenderItems(){
 const groups=new Map();

 players.forEach((p,pi)=>{
  p.pawns.forEach((step,index)=>{
   if(step===57)return;
   const key=pawnCellKey(pi,index);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push({pi,index,step,color:p.color});
  });
 });

 const items=[];
 groups.forEach(group=>{
  const count=group.length;
  group.forEach((item,idx)=>{
   let x,y,scale=1;

   if(item.step===-1){
    const basePos=pawnBaseCoord(item.pi,item.index);
    x=basePos.x;
    y=basePos.y;
   }else{
    const target=item.step>=52
     ?LANES[item.color][item.step-52]
     :TRACK[(START[item.color]+item.step)%52];
    const cellPos=cellCenter(target[0],target[1]);

    if(count===1){
     x=cellPos.x;
     y=cellPos.y;
    }else if(count===2){
     const offset=UNIT*.18;
     x=cellPos.x+(idx===0?-offset:offset);
     y=cellPos.y+(idx===0?-offset*.4:offset*.4);
     scale=.78;
    }else{
     const angle=(idx/count)*Math.PI*2 - Math.PI/2;
     const radius=UNIT*.2;
     x=cellPos.x+Math.cos(angle)*radius;
     y=cellPos.y+Math.sin(angle)*radius;
     scale=.68;
    }
   }

   items.push(Object.assign({},item,{
    x,
    y,
    scale,
    highlight:item.pi===current&&valid.includes(item.index)
   }));
  });
 });

 return items;
}

function drawPawn(x,y,color,highlight=false,scale=1){
 ctx.save();
 ctx.shadowColor='#0008';
 ctx.shadowBlur=5*scale;
 ctx.shadowOffsetY=3*scale;

 ctx.fillStyle=DARK[color];
 ctx.beginPath();
 ctx.arc(x,y+2*scale,UNIT*.31*scale,0,Math.PI*2);
 ctx.fill();

 ctx.shadowBlur=0;
 ctx.shadowOffsetY=0;

 ctx.fillStyle=COLORS[color];
 ctx.beginPath();
 ctx.arc(x,y-2*scale,UNIT*.28*scale,0,Math.PI*2);
 ctx.fill();

 ctx.strokeStyle='#fff';
 ctx.lineWidth=Math.max(1.5,2*scale);
 ctx.stroke();

 ctx.fillStyle='#ffffff88';
 ctx.beginPath();
 ctx.arc(x-UNIT*.08*scale,y-UNIT*.1*scale,UNIT*.07*scale,0,Math.PI*2);
 ctx.fill();

 if(highlight){
  ctx.strokeStyle='#151515';
  ctx.lineWidth=Math.max(2,3*scale);
  ctx.beginPath();
  ctx.arc(x,y,UNIT*.39*scale,0,Math.PI*2);
  ctx.stroke();

  ctx.strokeStyle='#ffe885';
  ctx.lineWidth=Math.max(1.2,1.6*scale);
  ctx.beginPath();
  ctx.arc(x,y,UNIT*.43*scale,0,Math.PI*2);
  ctx.stroke();
 }
 ctx.restore();
}

function drawBoard(){
 ctx.clearRect(0,0,600,600);
 ctx.fillStyle='#f5efdf';
 ctx.fillRect(0,0,600,600);

 drawBase(0,0,0);
 drawBase(1,9,0);
 drawBase(2,9,9);
 drawBase(3,0,9);

 TRACK.forEach((pos,i)=>{
  drawCell(pos[0],pos[1],SAFE.includes(i)?'#e9e3d5':'#fff');

  if(START.includes(i)){
   const c=cellCenter(pos[0],pos[1]);
   ctx.fillStyle=COLORS[START.indexOf(i)];
   ctx.beginPath();
   ctx.arc(c.x,c.y,UNIT*.28,0,Math.PI*2);
   ctx.fill();
  }else if(STARS.includes(i)){
   const c=cellCenter(pos[0],pos[1]);
   drawStar(c.x,c.y,UNIT*.24);
  }
 });

 LANES.forEach((lane,color)=>{
  lane.forEach((pos,i)=>{
   drawCell(pos[0],pos[1],COLORS[color]);
   if(i===5){
    const c=cellCenter(pos[0],pos[1]);
    ctx.fillStyle='#fff';
    ctx.beginPath();
    ctx.arc(c.x,c.y,UNIT*.13,0,Math.PI*2);
    ctx.fill();
   }
  });
 });

 const c=cellCenter(7,7);
 const half=UNIT*1.5;
 const triangles=[
  {p:[[c.x-half,c.y-half],[c.x,c.y],[c.x-half,c.y+half]],color:COLORS[0]},
  {p:[[c.x-half,c.y-half],[c.x+half,c.y-half],[c.x,c.y]],color:COLORS[1]},
  {p:[[c.x+half,c.y-half],[c.x+half,c.y+half],[c.x,c.y]],color:COLORS[2]},
  {p:[[c.x+half,c.y+half],[c.x-half,c.y+half],[c.x,c.y]],color:COLORS[3]}
 ];

 triangles.forEach(t=>{
  ctx.beginPath();
  ctx.moveTo(t.p[0][0],t.p[0][1]);
  ctx.lineTo(t.p[1][0],t.p[1][1]);
  ctx.lineTo(t.p[2][0],t.p[2][1]);
  ctx.closePath();
  ctx.fillStyle=t.color;
  ctx.fill();
  ctx.strokeStyle='#fff';
  ctx.lineWidth=2;
  ctx.stroke();
 });

 const items=getAllPawnRenderItems();
 items.sort((a,b)=>Number(a.highlight)-Number(b.highlight));
 items.forEach(item=>{
  drawPawn(item.x,item.y,item.color,item.highlight,item.scale);
 });
}

function update(){
 const activePlayer=players[current];
 applyDiceColor(activePlayer?activePlayer.color:0);

 scoreEl.innerHTML='';
 players.forEach((p,i)=>{
  const el=document.createElement('div');
  el.className='score'+(i===current?' active':'');
  const dot=document.createElement('span');
  dot.className='dot';
  dot.style.background=COLORS[p.color];
  el.appendChild(dot);
  const label=(p.cpu?NAMES[p.color]+' CPU':NAMES[p.color])+' '+p.finished+'/4';
  el.appendChild(document.createTextNode(label));
  scoreEl.appendChild(el);
 });

 if(over||rolling||(activePlayer&&activePlayer.cpu)||dice!==0){
  diceEl.className=rolling?'rolling':'locked';
 }else{
  diceEl.className='ready';
 }

 drawBoard();
}

function getValidMoves(player,value){
 const p=players[player];
 const result=[];

 p.pawns.forEach((step,index)=>{
  if(step===57)return;

  if(step===-1){
   if(value===6)result.push(index);
  }else if(step+value<=57){
   result.push(index);
  }
 });

 return result;
}

function finishDiceRoll(finalValue){
 dice=finalValue;
 diceEl.textContent=FACES[dice];
 rolling=false;

 if(dice===6){
  sixStreak++;
 }else{
  sixStreak=0;
 }

 if(sixStreak>=3){
  const p=players[current];
  valid=[];
  statusEl.textContent='⚠️ Trois 6 d’affilée ! Tour annulé pour '+NAMES[p.color]+'.';
  diceText.innerHTML='<b>TROIS 6 !</b><br>Changement de joueur...';
  update();

  noMoveTimer=setTimeout(()=>{
   dice=0;
   sixStreak=0;
   nextTurn(false);
  },1150);
  return;
 }

 resolveRoll();
}

function rollDice(){
 if(over||rolling||players[current].cpu||dice!==0)return;

 rolling=true;
 diceEl.className='rolling';
 statusEl.textContent='Lancer du dé...';
 diceText.innerHTML='<b>LANCER EN COURS...</b><br>Patientez';

 let count=0;
 rollTimer=setInterval(()=>{
  diceEl.textContent=FACES[1+Math.floor(Math.random()*6)];
  count++;

  if(count>=12){
   clearInterval(rollTimer);
   rollTimer=null;
   finishDiceRoll(1+Math.floor(Math.random()*6));
  }
 },75);
}

function cpuRoll(){
 if(over||!players[current].cpu||dice!==0)return;

 rolling=true;
 diceEl.className='rolling';
 statusEl.textContent=NAMES[players[current].color]+' lance le dé...';

 let count=0;
 rollTimer=setInterval(()=>{
  diceEl.textContent=FACES[1+Math.floor(Math.random()*6)];
  count++;

  if(count>=10){
   clearInterval(rollTimer);
   rollTimer=null;
   finishDiceRoll(1+Math.floor(Math.random()*6));
  }
 },75);
}

function resolveRoll(){
 valid=getValidMoves(current,dice);

 const p=players[current];
 statusEl.textContent=(p.cpu?NAMES[p.color]+' CPU':'Vous')+' avez obtenu '+dice+'.';

 if(valid.length===0){
  diceText.innerHTML='<b>AUCUN COUP POSSIBLE</b><br>Passage du tour...';

  const extra=dice===6&&sixStreak<3;
  update();

  noMoveTimer=setTimeout(()=>{
   dice=0;
   nextTurn(extra);
  },1100);
  return;
 }

 diceText.innerHTML='<b>'+(p.cpu?'ORDINATEUR':'À VOUS DE JOUER')+
  '</b><br>Choisissez un pion surligné';

 update();

 if(p.cpu)cpuChoose();
}

function captureAt(player,step){
 if(step<0||step>=52)return false;

 const p=players[player];
 const absolute=(START[p.color]+step)%52;
 if(SAFE.includes(absolute))return false;

 let captured=false;

 players.forEach((op,oi)=>{
  if(oi===player)return;

  op.pawns.forEach((other,index)=>{
   if(other<0||other>=52)return;

   const otherAbsolute=(START[op.color]+other)%52;
   if(otherAbsolute===absolute){
    op.pawns[index]=-1;
    captured=true;
   }
  });
 });

 return captured;
}

function movePawn(index){
 if(over||!valid.includes(index))return;

 const p=players[current];
 const old=p.pawns[index];
 const next=old===-1?0:old+dice;

 if(next>57)return;

 p.pawns[index]=next;

 let captured=false;
 if(next<52)captured=captureAt(current,next);

 if(next===57)p.finished++;

 const won=p.finished===4;
 const extra=(dice===6&&sixStreak<3)||next===57||captured;

 dice=0;
 valid=[];

 if(won){
  over=true;
  sixStreak=0;
  stopTimers();
  statusEl.textContent='🏆 '+(p.cpu?NAMES[p.color]+' CPU':'VOUS')+' AVEZ GAGNÉ !';
  diceText.innerHTML='<b>PARTIE TERMINÉE</b><br>Bravo !';
  diceEl.textContent='🏆';
  update();
  return;
 }

 if(captured){
  statusEl.textContent='💥 Pion adverse capturé !';
 }else if(next===57){
  statusEl.textContent='⭐ Un pion est arrivé au centre !';
 }

 update();

 cpuTimer=setTimeout(()=>{
  nextTurn(extra);
 },captured||next===57?700:350);
}

function nextTurn(extra){
 if(over)return;

 if(!extra){
  current=(current+1)%players.length;
  sixStreak=0;
 }

 dice=0;
 valid=[];
 diceEl.textContent='⚀';

 const p=players[current];
 applyDiceColor(p.color);
 statusEl.textContent=(extra?'Rejouez ! ':'Tour : ')+(p.cpu?NAMES[p.color]+' CPU':NAMES[p.color]);

 diceText.innerHTML=p.cpu
  ?'<b>TOUR ORDINATEUR</b><br>Joue automatiquement...'
  :'<b>VOTRE TOUR</b><br>Touchez le dé pour lancer 🎲';

 update();
 cpuTurn();
}

function cpuTurn(){
 if(over||!(players[current]&&players[current].cpu))return;

 cpuTimer=setTimeout(()=>{
  if(!over&&players[current].cpu&&dice===0)cpuRoll();
 },700);
}

function cpuChoose(){
 if(!players[current].cpu||!valid.length)return;

 cpuTimer=setTimeout(()=>{
  if(over)return;

  const p=players[current];
  let choice=valid[0];

  const captureMove=valid.find(i=>{
   const step=p.pawns[i];
   if(step===-1||step+dice>=52)return false;
   const abs=(START[p.color]+step+dice)%52;
   if(SAFE.includes(abs))return false;
   return players.some((op,oi)=>oi!==current&&op.pawns.some(o=>o>=0&&o<52&&(START[op.color]+o)%52===abs));
  });

  const home=valid.find(i=>p.pawns[i]===-1);

  if(captureMove!==undefined){
   choice=captureMove;
  }else if(dice===6&&home!==undefined){
   choice=home;
  }else{
   choice=valid.reduce((best,i)=>p.pawns[i]>p.pawns[best]?i:best,valid[0]);
  }

  movePawn(choice);
 },650);
}

function handleBoardTap(event){
 if(over||players[current].cpu||!valid.length)return;

 const rect=canvas.getBoundingClientRect();
 const x=(event.clientX-rect.left)*600/rect.width;
 const y=(event.clientY-rect.top)*600/rect.height;

 const items=getAllPawnRenderItems().filter(item=>item.highlight);
 for(const item of items){
  if(Math.hypot(x-item.x,y-item.y)<UNIT*.65){
   movePawn(item.index);
   return;
  }
 }
}

document.querySelectorAll('[data-mode]').forEach(button=>{
 button.addEventListener('click',()=>{
  selectedMode=button.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach(b=>{
   b.classList.toggle('selected',b===button);
  });
 });
});

document.getElementById('startBtn').addEventListener('click',startGame);
document.getElementById('newGame').addEventListener('click',resetGame);
document.getElementById('backMenu').addEventListener('click',backMenu);
diceEl.addEventListener('click',rollDice);
canvas.addEventListener('click',handleBoardTap);

drawBoard();
})();
</script>
</body>
</html>`;

// ==========================================
// WHATSAPP HTML SENDER
// ==========================================

async function sendLudoHTML(sock,jid,html){
 const content={
  botForwardedMessage:{
   message:{
    richResponseMessage:{
     messageType:1,
     unifiedResponse:{
      data:Buffer.from(JSON.stringify({
       __typename:'GenAIUnifiedResponse',
       response_id:crypto.randomUUID(),
       sections:[{
        __typename:'GenAIUnifiedResponseSection',
        view_model:{
         __typename:'GenAISingleLayoutViewModel',
         primitive:{
          __typename:'FOAHtmlPrimitiveDemoDONOTUSE',
          trusted_sources:[],
          payload:html.trim()
         }
        }
       }]
      })).toString('base64')
     },
     contextInfo:{
      isForwarded:true,
      forwardOrigin:4
     }
    }
   }
  }
 };

 const msg=generateWAMessageFromContent(jid,content,{});
 return await sock.relayMessage(jid,msg.message,{
  messageId:msg.key.id
 });
}

// ==========================================
// KAYA BOT COMMAND
// ==========================================

export default {
 name:'ludo',
 aliases:['ludogame'],
 description:'Play classic Ludo',
 category:'Games',

 async execute(kaya,mek,from,args,prefix){
  try{
   await sendLudoHTML(kaya,from,LUDO_HTML);
  }catch(error){
   console.error('[KAYA LUDO ERROR]',error);

   await kaya.sendMessage(from,{
    text:'❌ Unable to start Ludo.'
   },{quoted:mek});
  }
 }
};
