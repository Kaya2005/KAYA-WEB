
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
 margin:0;padding:10px 8px 18px;background:#101522;
 color:white;font-family:Arial,sans-serif;text-align:center
}
.header{padding:5px 0 12px}
.logo{font-size:23px;font-weight:900;letter-spacing:3px;color:#ffd166}
.sub{font-size:10px;color:#8491a8;margin-top:5px}
.panel{
 background:#1c2639;border:1px solid #34425b;
 border-radius:16px;padding:11px;margin-bottom:10px;
 box-shadow:0 5px 18px #0003
}
h3{font-size:17px;margin:5px 0 14px}
button{
 border:0;border-radius:11px;padding:11px 14px;
 font-weight:800;font-size:12px;color:white;
 background:#34435e;margin:4px;cursor:pointer
}
button:active{transform:scale(.96)}
.gold{background:#f2b52d;color:#252018}
#menuButtons{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#menuButtons button{min-height:43px}
.hint{font-size:11px;line-height:1.5;color:#9ba8bd;margin:12px 4px 2px}
#game{display:none}
#players{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.player{
 display:flex;align-items:center;gap:6px;background:#303c52;
 padding:7px 9px;border-radius:9px;font-size:10px;
 font-weight:bold;border:2px solid transparent
}
.player.active{border-color:#ffd166;background:#3b4860}
.dot{width:10px;height:10px;border-radius:50%;display:inline-block}
#status{font-size:12px;color:#f3d68d;min-height:25px;line-height:1.5}
#boardWrap{
 position:relative;width:100%;max-width:520px;margin:9px auto;
 padding:5px;background:#f5f0e4;border-radius:15px;
 box-shadow:0 5px 16px #0005
}
#board{display:block;width:100%;height:auto;touch-action:manipulation}

/* DÉ DIRECTEMENT SUR LE PLATEAU */
#diceBoard{
 position:absolute;left:50%;top:50%;
 transform:translate(-50%,-50%);
 z-index:5;width:56px;height:56px;
 display:flex;align-items:center;justify-content:center;
 border-radius:13px;background:linear-gradient(145deg,#fff,#dfe5ef);
 color:#202b40;font-size:42px;
 box-shadow:0 5px 0 #aeb8c8,0 8px 15px #0005;
 border:2px solid white;
 cursor:pointer;touch-action:manipulation;
 user-select:none;
 transition:transform .12s,box-shadow .12s;
}
#diceBoard:active{
 transform:translate(-50%,-50%) scale(.91);
 box-shadow:0 2px 0 #aeb8c8,0 4px 8px #0005
}
#diceBoard.ready{
 animation:dicePulse 1.3s infinite;
}
#diceBoard.rolling{
 animation:diceShake .10s infinite;
 pointer-events:none;
}
#diceBoard.locked{opacity:.75;cursor:default;animation:none}
@keyframes dicePulse{
 0%,100%{box-shadow:0 5px 0 #aeb8c8,0 8px 15px #0005,0 0 0 0 #ffd16600}
 50%{box-shadow:0 5px 0 #aeb8c8,0 8px 15px #0005,0 0 0 9px #ffd16655}
}
@keyframes diceShake{
 0%{transform:translate(-50%,-50%) rotate(-12deg) scale(.95)}
 50%{transform:translate(-50%,-50%) rotate(12deg) scale(1.08)}
 100%{transform:translate(-50%,-50%) rotate(-12deg) scale(.95)}
}
#diceHint{font-size:10px;color:#aab7ca;margin:5px 0 8px}
.actions{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.actions button{padding:10px 12px}
#moves{font-size:11px;color:#ffd166;min-height:16px;margin-top:3px}
.footer{font-size:10px;color:#8794a9;margin-top:8px}
</style>
</head>

<body>

<div class="header">
 <div class="logo">🎲 KAYA LUDO</div>
 <div class="sub">『by KAYA BOT V4』</div>
</div>

<div id="menu" class="panel">
 <h3>Choisis ton mode de jeu</h3>
 <div id="menuButtons">
  <button class="gold" onclick="startGame('cpu1')">👤 1 JOUEUR</button>
  <button onclick="startGame('cpu3')">🤖 CONTRE 3 CPU</button>
  <button onclick="startGame('p2')">👥 2 JOUEURS</button>
  <button onclick="startGame('p3')">👥 3 JOUEURS</button>
  <button onclick="startGame('p4')">👥 4 JOUEURS</button>
 </div>
 <div class="hint">
  Touche le dé au centre du plateau pour jouer.<br>
  Fais un 6 pour sortir tes pions et capture tes adversaires !
 </div>
</div>

<div id="game">
 <div class="panel">
  <div id="players"></div>
  <div id="status">La partie commence !</div>
  <div id="diceHint">👆 Touche le dé au centre du plateau</div>
  <div id="moves"></div>
 </div>

 <div id="boardWrap">
  <canvas id="board" width="600" height="600"></canvas>
  <div id="diceBoard" class="ready" role="button" aria-label="Lancer le dé">⚄</div>
 </div>

 <div class="actions">
  <button onclick="newGame()">🔄 RECOMMENCER</button>
  <button onclick="backMenu()">☰ MENU</button>
 </div>

 <div class="footer">Touche un pion lumineux pour le déplacer.</div>
</div>

<script>
const canvas=document.getElementById('board');
const ctx=canvas.getContext('2d');
const diceEl=document.getElementById('diceBoard');

const COLORS=['#e94343','#25b96b','#f2c335','#3994e8'];
const DARK=['#a92727','#147a43','#a47a12','#1762a9'];
const NAMES=['ROUGE','VERT','JAUNE','BLEU'];

const START=[0,13,26,39];
const SAFE=[0,8,13,21,26,34,39,47];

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
const DICE_FACES=['','⚀','⚁','⚂','⚃','⚄','⚅'];

let players=[];
let current=0;
let dice=0;
let canMove=[];
let gameOver=false;
let rolling=false;
let timer=null;
let rollInterval=null;

function center(x,y){
 return {x:PAD+(x+.5)*UNIT,y:PAD+(y+.5)*UNIT};
}

function rect(x,y,w,h,color){
 ctx.fillStyle=color;
 ctx.fillRect(PAD+x*UNIT,PAD+y*UNIT,w*UNIT,h*UNIT);
}

function roundedRect(x,y,w,h,r,color){
 ctx.fillStyle=color;
 ctx.beginPath();
 ctx.roundRect(x,y,w,h,r);
 ctx.fill();
}

function makePlayers(mode){
 let colors=[0,1,2,3];

 if(mode==='cpu1'||mode==='p2')colors=[0,2];
 if(mode==='p3')colors=[0,1,2];

 players=colors.map((color,i)=>({
  color,
  cpu:mode==='cpu1'?i===1:mode==='cpu3'?i>0:false,
  pawns:[-1,-1,-1,-1],
  finished:0
 }));
}

function startGame(mode){
 clearTimers();
 makePlayers(mode);
 document.getElementById('menu').style.display='none';
 document.getElementById('game').style.display='block';
 newGame(false);
}

function clearTimers(){
 if(timer)clearTimeout(timer);
 if(rollInterval)clearInterval(rollInterval);
 timer=null;
 rollInterval=null;
}

function newGame(reset=true){
 clearTimers();

 if(reset){
  players.forEach(p=>{
   p.pawns=[-1,-1,-1,-1];
   p.finished=0;
  });
 }

 current=0;
 dice=0;
 canMove=[];
 gameOver=false;
 rolling=false;

 diceEl.textContent='⚄';
 diceEl.className='ready';
 document.getElementById('status').textContent='La partie commence !';
 document.getElementById('diceHint').textContent='👆 Touche le dé pour lancer';
 document.getElementById('moves').textContent='';

 update();
 cpuTurn();
}

function backMenu(){
 clearTimers();
 document.getElementById('game').style.display='none';
 document.getElementById('menu').style.display='block';
}

function drawCell(x,y,color='#fff',stroke='#c8c4b9'){
 const c=center(x,y);
 const s=UNIT*.9;
 ctx.fillStyle=color;
 ctx.strokeStyle=stroke;
 ctx.lineWidth=1.5;
 ctx.fillRect(c.x-s/2,c.y-s/2,s,s);
 ctx.strokeRect(c.x-s/2,c.y-s/2,s,s);
}

function drawBase(color,x,y){
 const c=COLORS[color];
 const d=DARK[color];

 rect(x,y,6,6,c);

 const bx=PAD+(x+1)*UNIT;
 const by=PAD+(y+1)*UNIT;
 const size=UNIT*4;

 roundedRect(bx,by,size,size,15,'#fff');

 BASES[color].forEach(pos=>{
  const px=PAD+(x+pos[0])*UNIT;
  const py=PAD+(y+pos[1])*UNIT;

  ctx.fillStyle='#e9edf2';
  ctx.beginPath();
  ctx.arc(px,py,UNIT*.37,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle=d;
  ctx.lineWidth=3;
  ctx.stroke();
 });
}

function drawPawn(x,y,color,selected){
 ctx.save();

 ctx.shadowColor='#0005';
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

 if(selected){
  ctx.strokeStyle='#202b40';
  ctx.lineWidth=3;
  ctx.beginPath();
  ctx.arc(x,y,UNIT*.39,0,Math.PI*2);
  ctx.stroke();
 }

 ctx.restore();
}

function pawnCoordinates(player,index){
 const p=players[player];
 const step=p.pawns[index];
 let x,y;

 if(step===-1){
  const pos=BASES[p.color][index];
  const bx=p.color===0||p.color===3?0:9;
  const by=p.color===0||p.color===1?0:9;
  x=PAD+(bx+pos[0])*UNIT;
  y=PAD+(by+pos[1])*UNIT;
 }else{
  const pos=step>=52?LANES[p.color][step-52]:
   TRACK[(START[p.color]+step)%52];
  const c=center(pos[0],pos[1]);
  x=c.x;y=c.y;
 }

 return {x,y};
}

function drawBoard(){
 ctx.clearRect(0,0,600,600);
 ctx.fillStyle='#f4f0e5';
 ctx.fillRect(0,0,600,600);

 drawBase(0,0,0);
 drawBase(1,9,0);
 drawBase(2,9,9);
 drawBase(3,0,9);

 TRACK.forEach((p,i)=>{
  drawCell(p[0],p[1],SAFE.includes(i)?'#e8e3d6':'#fff');

  if([0,13,26,39].includes(i)){
   const c=center(p[0],p[1]);
   ctx.fillStyle=COLORS[START.indexOf(i)];
   ctx.beginPath();
   ctx.arc(c.x,c.y,UNIT*.28,0,Math.PI*2);
   ctx.fill();
  }
 });

 LANES.forEach((lane,color)=>{
  lane.forEach((p,i)=>{
   drawCell(p[0],p[1],COLORS[color]);
   if(i===5){
    const c=center(p[0],p[1]);
    ctx.fillStyle='#fff';
    ctx.beginPath();
    ctx.arc(c.x,c.y,UNIT*.13,0,Math.PI*2);
    ctx.fill();
   }
  });
 });

 SAFE.forEach(i=>{
  const p=TRACK[i];
  const c=center(p[0],p[1]);
  ctx.fillStyle='#bcb6a8';
  ctx.beginPath();
  ctx.arc(c.x,c.y,UNIT*.12,0,Math.PI*2);
  ctx.fill();
 });

 // Arrivée centrale
 const cx=center(7,7).x;
 const cy=center(7,7).y;
 const half=UNIT*1.5;

 const triangles=[
  {points:[[cx-half,cy-half],[cx,cy],[cx-half,cy+half]],color:COLORS[0]},
  {points:[[cx-half,cy-half],[cx+half,cy-half],[cx,cy]],color:COLORS[1]},
  {points:[[cx+half,cy-half],[cx+half,cy+half],[cx,cy]],color:COLORS[2]},
  {points:[[cx+half,cy+half],[cx-half,cy+half],[cx,cy]],color:COLORS[3]}
 ];

 triangles.forEach(t=>{
  ctx.beginPath();
  ctx.moveTo(t.points[0][0],t.points[0][1]);
  ctx.lineTo(t.points[1][0],t.points[1][1]);
  ctx.lineTo(t.points[2][0],t.points[2][1]);
  ctx.closePath();
  ctx.fillStyle=t.color;
  ctx.fill();
 });

 ctx.strokeStyle='#fff';
 ctx.lineWidth=2;
 ctx.strokeRect(cx-half,cy-half,half*2,half*2);

 // Pions
 players.forEach((p,pi)=>{
  p.pawns.forEach((step,index)=>{
   if(step===57)return;

   const pos=pawnCoordinates(pi,index);
   drawPawn(pos.x,pos.y,p.color,pi===current&&canMove.includes(index));
  });
 });

 // Le dé HTML est placé au-dessus du centre du plateau.
}

function update(){
 const el=document.getElementById('players');
 el.innerHTML='';

 players.forEach((p,i)=>{
  const div=document.createElement('div');
  div.className='player'+(i===current?' active':'');
  div.innerHTML=
   '<span class="dot" style="background:'+COLORS[p.color]+'"></span>'+
   NAMES[p.color]+(p.cpu?' CPU':'')+' '+p.finished+'/4';
  el.appendChild(div);
 });

 if(gameOver){
  diceEl.className='locked';
 }else if(rolling){
  diceEl.className='rolling';
 }else if(players[current].cpu||dice!==0){
  diceEl.className='locked';
 }else{
  diceEl.className='ready';
 }

 drawBoard();
}

function getValidMoves(player,value){
 const p=players[player];
 const moves=[];

 p.pawns.forEach((step,i)=>{
  if(step===57)return;

  if(step===-1){
   if(value===6)moves.push(i);
  }else if(step+value<=57){
   moves.push(i);
  }
 });

 return moves;
}

// LANCEMENT DU DÉ PAR TOUCHER
function rollDice(){
 if(gameOver||rolling||players[current].cpu||dice!==0)return;

 rolling=true;
 diceEl.className='rolling';
 document.getElementById('status').textContent=
  NAMES[players[current].color]+' lance le dé...';
 document.getElementById('diceHint').textContent='🎲 Le dé roule...';

 let count=0;

 rollInterval=setInterval(()=>{
  const v=1+Math.floor(Math.random()*6);
  diceEl.textContent=DICE_FACES[v];
  count++;

  if(count>=12){
   clearInterval(rollInterval);
   rollInterval=null;

   dice=1+Math.floor(Math.random()*6);
   diceEl.textContent=DICE_FACES[dice];
   rolling=false;

   resolveRoll();
  }
 },75);
}

diceEl.addEventListener('click',rollDice);
diceEl.addEventListener('touchend',function(event){
 event.preventDefault();
 rollDice();
},{passive:false});

function resolveRoll(){
 canMove=getValidMoves(current,dice);

 document.getElementById('status').textContent=
  NAMES[players[current].color]+' obtient '+dice+'.';

 if(canMove.length===0){
  document.getElementById('moves').textContent='Aucun déplacement possible.';
  document.getElementById('diceHint').textContent='Passe au joueur suivant';

  const extra=dice===6;

  timer=setTimeout(()=>{
   dice=0;
   nextTurn(extra);
  },1000);

  update();
  return;
 }

 document.getElementById('moves').textContent='Choisis un pion lumineux.';
 document.getElementById('diceHint').textContent='👆 Sélectionne ton pion';

 update();

 if(players[current].cpu)cpuChoose();
}

function movePawn(index){
 if(gameOver||!canMove.includes(index))return;

 const p=players[current];
 const old=p.pawns[index];

 p.pawns[index]=old===-1?0:old+dice;

 const newStep=p.pawns[index];
 let captured=false;

 // Capture des adversaires
 if(newStep>=0&&newStep<52){
  const absolute=(START[p.color]+newStep)%52;

  if(!SAFE.includes(absolute)){
   players.forEach((op,oi)=>{
    if(oi===current)return;

    op.pawns.forEach((other,otherIndex)=>{
     if(other>=0&&other<52){
      const otherAbsolute=(START[op.color]+other)%52;

      if(otherAbsolute===absolute){
       op.pawns[otherIndex]=-1;
       captured=true;
      }
     }
    });
   });
  }
 }

 if(newStep===57)p.finished++;

 const won=p.finished===4;
 const extra=dice===6||newStep===57||captured;

 dice=0;
 canMove=[];
 document.getElementById('moves').textContent='';

 if(won){
  gameOver=true;
  document.getElementById('status').textContent=
   '🏆 '+NAMES[p.color]+' remporte la partie !';
  document.getElementById('diceHint').textContent='Partie terminée';
  diceEl.textContent='🏆';
  update();
  return;
 }

 if(captured){
  document.getElementById('status').textContent='💥 Pion adverse capturé !';
 }

 update();
 nextTurn(extra);
}

function nextTurn(extra){
 if(gameOver)return;

 if(!extra)current=(current+1)%players.length;

 dice=0;
 canMove=[];
 diceEl.textContent='⚄';

 document.getElementById('status').textContent=
  (extra?'🎉 Rejoue ! ':'Tour de ')+NAMES[players[current].color]+'.';

 document.getElementById('diceHint').textContent=
  players[current].cpu?'🤖 Le CPU joue...':'👆 Touche le dé pour lancer';

 document.getElementById('moves').textContent='';

 update();
 cpuTurn();
}

function cpuTurn(){
 if(gameOver||!players[current]||!players[current].cpu)return;

 timer=setTimeout(()=>{
  if(!gameOver&&players[current].cpu&&dice===0)cpuRoll();
 },800);
}

function cpuRoll(){
 if(gameOver||!players[current].cpu)return;

 rolling=true;
 diceEl.className='rolling';
 document.getElementById('status').textContent=
  NAMES[players[current].color]+' lance le dé...';

 let count=0;

 rollInterval=setInterval(()=>{
  const v=1+Math.floor(Math.random()*6);
  diceEl.textContent=DICE_FACES[v];
  count++;

  if(count>=9){
   clearInterval(rollInterval);
   rollInterval=null;

   dice=1+Math.floor(Math.random()*6);
   diceEl.textContent=DICE_FACES[dice];
   rolling=false;
   resolveRoll();
  }
 },75);
}

function cpuChoose(){
 if(!players[current].cpu||!canMove.length)return;

 timer=setTimeout(()=>{
  if(gameOver)return;

  const p=players[current];
  let choice=canMove[0];

  const home=canMove.find(i=>p.pawns[i]===-1);

  if(dice===6&&home!==undefined){
   choice=home;
  }else{
   choice=canMove.reduce((best,i)=>{
    return p.pawns[i]>p.pawns[best]?i:best;
   },canMove[0]);
  }

  movePawn(choice);
 },650);
}

canvas.addEventListener('click',event=>{
 if(gameOver||players[current].cpu||!canMove.length)return;

 const rect=canvas.getBoundingClientRect();
 const x=(event.clientX-rect.left)*600/rect.width;
 const y=(event.clientY-rect.top)*600/rect.height;

 for(const i of canMove){
  const pos=pawnCoordinates(current,i);
  const dx=x-pos.x;
  const dy=y-pos.y;

  if(Math.sqrt(dx*dx+dy*dy)<UNIT*.55){
   movePawn(i);
   return;
  }
 }
});

drawBoard();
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
 description:'Jouer au Ludo classique',
 category:'Games',

 async execute(kaya,mek,from,args,prefix){
  try{
   await sendLudoHTML(kaya,from,LUDO_HTML);
  }catch(error){
   console.error('[LUDO ERROR]',error);

   await kaya.sendMessage(from,{
    text:'❌ Impossible de lancer le jeu Ludo.'
   },{quoted:mek});
  }
 }
};
