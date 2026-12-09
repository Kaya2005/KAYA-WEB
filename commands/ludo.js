
import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import crypto from 'node:crypto';

// ==========================================
// KAYA BOT V4 - LUDO CLASSIC
// ==========================================

const LUDO_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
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
 background:#302416;color:#e8d5ad
}
.score.active{background:#f5d477;color:#2c1d0b;border-color:#fff0b8}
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
 width:61px;height:61px;flex:none;border-radius:15px;
 display:flex;align-items:center;justify-content:center;
 background:#fff;color:#17120e;font-size:43px;
 border:3px solid #d9c7a5;box-shadow:0 4px 0 #a88c60,0 7px 12px #0008;
 cursor:pointer;user-select:none;touch-action:manipulation
}
#dice.ready{animation:pulse 1.4s infinite}
#dice.rolling{animation:shake .1s infinite;pointer-events:none}
#dice.locked{opacity:.65;animation:none}
#diceText{text-align:left;font-size:10px;color:#d5c3a2;line-height:1.6}
@keyframes pulse{
 50%{box-shadow:0 4px 0 #a88c60,0 7px 12px #0008,0 0 0 7px #f5d47730}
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
  <h3>HOW DO YOU WANT TO PLAY?</h3>
  <div id="menuOptions">
   <button class="selected" data-mode="cpu1">👤 You vs 1 Computer</button>
   <button data-mode="cpu3">🤖 You vs 3 Computers</button>
   <button data-mode="p2">👥 2 players - one phone</button>
   <button data-mode="p4">👥 4 players - one phone</button>
  </div>
  <button id="startBtn">▶ Start game</button>
  <div class="hint">Roll a 6 to take a pawn out of your home.<br>Capture opponents and get all 4 pawns to the finish!</div>
 </div>

 <div id="game">
  <div class="panel">
   <div id="score"></div>
   <div id="status">Your turn!</div>
  </div>

  <div id="boardWrap">
   <canvas id="board" width="600" height="600"></canvas>
  </div>

  <div id="diceArea">
   <div id="dice" class="ready">⚀</div>
   <div id="diceText">
    <b>YOUR TURN</b><br>
    Tap the dice to roll 🎲
   </div>
  </div>

  <div class="actions">
   <button id="newGame">↻ New game</button>
   <button id="backMenu">☰ Menu</button>
  </div>
  <div class="footer">Tap the highlighted pawn to move it.</div>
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
const NAMES=['RED','GREEN','YELLOW','BLUE'];
const START=[0,13,26,39];
const SAFE=[0,8,13,21,26,34,39,47];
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

function createPlayers(mode){
 let colors;
 if(mode==='cpu1'||mode==='p2')colors=[0,2];
 else if(mode==='p4')colors=[0,1,2,3];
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
 valid=[];
 rolling=false;
 over=false;
 diceEl.textContent='⚀';
 statusEl.textContent='The game has started!';
 diceText.innerHTML='<b>YOUR TURN</b><br>Tap the dice to roll 🎲';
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

function pawnPosition(player,index){
 const p=players[player];
 const step=p.pawns[index];

 if(step===-1){
  const pos=BASES[p.color][index];
  const bx=p.color===0||p.color===3?0:9;
  const by=p.color===0||p.color===1?0:9;
  return {
   x:PAD+(bx+pos[0])*UNIT,
   y:PAD+(by+pos[1])*UNIT
  };
 }

 const pos=step>=52
  ?LANES[p.color][step-52]
  :TRACK[(START[p.color]+step)%52];

 return cellCenter(pos[0],pos[1]);
}

function drawPawn(x,y,color,highlight=false){
 ctx.save();
 ctx.shadowColor='#0008';
 ctx.shadowBlur=5;
 ctx.shadowOffsetY=3;

 ctx.fillStyle=DARK[color];
 ctx.beginPath();
 ctx.arc(x,y+2,UNIT*.31,0,Math.PI*2);
 ctx.fill();

 ctx.shadowBlur=0;
 ctx.shadowOffsetY=0;

 ctx.fillStyle=COLORS[color];
 ctx.beginPath();
 ctx.arc(x,y-2,UNIT*.28,0,Math.PI*2);
 ctx.fill();

 ctx.strokeStyle='#fff';
 ctx.lineWidth=2;
 ctx.stroke();

 ctx.fillStyle='#ffffff88';
 ctx.beginPath();
 ctx.arc(x-UNIT*.08,y-UNIT*.1,UNIT*.07,0,Math.PI*2);
 ctx.fill();

 if(highlight){
  ctx.strokeStyle='#202020';
  ctx.lineWidth=3;
  ctx.beginPath();
  ctx.arc(x,y,UNIT*.39,0,Math.PI*2);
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
   ctx.arc(c.x,c.y,UNIT*.27,0,Math.PI*2);
   ctx.fill();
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

 SAFE.forEach(i=>{
  const pos=TRACK[i];
  const c=cellCenter(pos[0],pos[1]);
  ctx.fillStyle='#bdb5a6';
  ctx.beginPath();
  ctx.arc(c.x,c.y,UNIT*.11,0,Math.PI*2);
  ctx.fill();
 });

 // Centre d'arrivée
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

 // Dessiner les pions
 players.forEach((p,pi)=>{
  p.pawns.forEach((step,index)=>{
   if(step===57)return;
   const pos=pawnPosition(pi,index);
   drawPawn(pos.x,pos.y,p.color,pi===current&&valid.includes(index));
  });
 });
}

function update(){
 scoreEl.innerHTML='';
 players.forEach((p,i)=>{
  const el=document.createElement('div');
  el.className='score'+(i===current?' active':'');
  el.textContent=(p.cpu?'CPU':'Player')+' '+p.finished+'/4';
  scoreEl.appendChild(el);
 });

 if(over||rolling||players[current]?.cpu||dice!==0){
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

function rollDice(){
 if(over||rolling||players[current].cpu||dice!==0)return;

 rolling=true;
 diceEl.className='rolling';
 statusEl.textContent='Rolling the dice...';
 diceText.innerHTML='<b>ROLLING...</b><br>Please wait';

 let count=0;
 rollTimer=setInterval(()=>{
  diceEl.textContent=FACES[1+Math.floor(Math.random()*6)];
  count++;

  if(count>=12){
   clearInterval(rollTimer);
   rollTimer=null;
   dice=1+Math.floor(Math.random()*6);
   diceEl.textContent=FACES[dice];
   rolling=false;
   resolveRoll();
  }
 },75);
}

function cpuRoll(){
 if(over||!players[current].cpu||dice!==0)return;

 rolling=true;
 diceEl.className='rolling';
 statusEl.textContent=NAMES[players[current].color]+' is rolling...';

 let count=0;
 rollTimer=setInterval(()=>{
  diceEl.textContent=FACES[1+Math.floor(Math.random()*6)];
  count++;

  if(count>=10){
   clearInterval(rollTimer);
   rollTimer=null;
   dice=1+Math.floor(Math.random()*6);
   diceEl.textContent=FACES[dice];
   rolling=false;
   resolveRoll();
  }
 },75);
}

function resolveRoll(){
 valid=getValidMoves(current,dice);

 const p=players[current];
 statusEl.textContent=(p.cpu?NAMES[p.color]: 'You')+
  ' rolled '+dice+'.';

 if(valid.length===0){
  diceText.innerHTML='<b>NO VALID MOVE</b><br>Passing the turn...';

  const extra=dice===6;
  update();

  noMoveTimer=setTimeout(()=>{
   dice=0;
   nextTurn(extra);
  },1100);
  return;
 }

 diceText.innerHTML='<b>'+ (p.cpu?'COMPUTER PLAYING':'YOUR MOVE')+
  '</b><br>Select a highlighted pawn';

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
 const extra=dice===6||next===57||captured;

 dice=0;
 valid=[];

 if(won){
  over=true;
  stopTimers();
  statusEl.textContent='🏆 '+(p.cpu?NAMES[p.color]:'YOU')+' WIN!';
  diceText.innerHTML='<b>GAME OVER</b><br>Congratulations!';
  diceEl.textContent='🏆';
  update();
  return;
 }

 if(captured){
  statusEl.textContent='💥 You captured an opponent pawn!';
 }else if(next===57){
  statusEl.textContent='⭐ Pawn reached home!';
 }

 update();

 cpuTimer=setTimeout(()=>{
  nextTurn(extra);
 },captured||next===57?700:350);
}

function nextTurn(extra){
 if(over)return;

 if(!extra)current=(current+1)%players.length;

 dice=0;
 valid=[];
 diceEl.textContent='⚀';

 const p=players[current];
 statusEl.textContent=(extra?'Extra turn! ':'Turn: ')+
  (p.cpu?NAMES[p.color]:'You');

 diceText.innerHTML=p.cpu
  ?'<b>COMPUTER TURN</b><br>Playing automatically...'
  :'<b>YOUR TURN</b><br>Tap the dice to roll 🎲';

 update();
 cpuTurn();
}

function cpuTurn(){
 if(over||!players[current]?.cpu)return;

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

  // Priorité à la sortie d'un pion
  const home=valid.find(i=>p.pawns[i]===-1);

  if(dice===6&&home!==undefined){
   choice=home;
  }else{
   // Priorité aux pions les plus avancés
   choice=valid.reduce((best,i)=>{
    return p.pawns[i]>p.pawns[best]?i:best;
   },valid[0]);
  }

  movePawn(choice);
 },650);
}

function handleBoardTap(event){
 if(over||players[current].cpu||!valid.length)return;

 const rect=canvas.getBoundingClientRect();
 const x=(event.clientX-rect.left)*600/rect.width;
 const y=(event.clientY-rect.top)*600/rect.height;

 for(const index of valid){
  const pos=pawnPosition(current,index);
  const dx=x-pos.x;
  const dy=y-pos.y;

  if(Math.hypot(dx,dy)<UNIT*.62){
   movePawn(index);
   return;
  }
 }
}

// Sélection du mode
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
