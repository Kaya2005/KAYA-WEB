
import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { randomUUID } from 'node:crypto';

// ==========================================
// KAYA BOT V4 - LUDO INTERACTIF
// ==========================================

const LUDO_HTML = String.raw`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:#101522;color:white;font-family:Arial,sans-serif;padding:14px}
.game{max-width:520px;margin:auto}
.header{text-align:center;margin-bottom:12px}
.header h2{margin:5px;color:#fff;font-size:25px}
.header p{margin:5px;color:#aeb8cc;font-size:12px}
.panel{background:#1c2638;border:1px solid #34415a;border-radius:16px;padding:13px;margin-bottom:12px}
button{border:0;border-radius:11px;padding:12px 14px;font-weight:bold;font-size:14px;cursor:pointer}
.modes{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.mode{background:#29364c;color:white;border:1px solid #465570}
.mode:active,button:active{transform:scale(.97)}
.primary{background:#e7b83e;color:#171717}
.secondary{background:#34445e;color:white}
.hidden{display:none!important}
.status{text-align:center;font-size:14px;line-height:1.5;color:#e6eaf2}
.board-wrap{background:#fff;border-radius:15px;padding:7px;margin:10px 0}
canvas{display:block;width:100%;height:auto;border-radius:9px;touch-action:manipulation}
.controls{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
.dice{width:64px;height:64px;background:white;color:#111;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:39px;box-shadow:0 3px 10px #0005}
.info{font-size:12px;color:#b9c5d8;text-align:center;margin-top:9px}
.players{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-bottom:10px}
.player{padding:7px 10px;border-radius:9px;background:#29364c;font-size:12px}
.player.active{outline:2px solid #fff}
.red{color:#ff6868}.green{color:#54d68a}.yellow{color:#ffd34e}.blue{color:#68aaff}
.footer{display:flex;gap:8px;margin-top:10px}
.footer button{flex:1}
</style>
</head>
<body>
<div class="game">
 <div class="header">
  <h2>🎲 KAYA LUDO</h2>
  <p>Le jeu classique directement dans WhatsApp</p>
 </div>

 <div id="menu" class="panel">
  <div class="status" style="margin-bottom:13px">Choisis ton mode de jeu</div>
  <div class="modes">
   <button class="mode" onclick="start('cpu1')">👤 1 joueur<br><small>VS ordinateur</small></button>
   <button class="mode" onclick="start('cpu3')">🤖 3 ordinateurs<br><small>VS ordinateur</small></button>
   <button class="mode" onclick="start('p2')">👥 2 joueurs<br><small>Local</small></button>
   <button class="mode" onclick="start('p4')">👥 4 joueurs<br><small>Local</small></button>
  </div>
 </div>

 <div id="game" class="hidden">
  <div class="panel">
   <div id="players" class="players"></div>
   <div id="status" class="status">Lance le dé pour commencer.</div>
  </div>
  <div class="board-wrap">
   <canvas id="board" width="600" height="600"></canvas>
  </div>
  <div class="panel">
   <div class="controls">
    <div id="dice" class="dice">⚀</div>
    <button class="primary" id="roll" onclick="roll()">🎲 LANCER LE DÉ</button>
   </div>
   <div class="info" id="hint">Obtiens 6 pour sortir un pion.</div>
  </div>
  <div class="footer">
   <button class="secondary" onclick="newGame()">🔄 Recommencer</button>
   <button class="secondary" onclick="showMenu()">☰ Menu</button>
  </div>
 </div>
 <div class="info">KAYA BOT V4 • LUDO INTERACTIF</div>
</div>

<script>
(function(){
const canvas=document.getElementById('board');
const ctx=canvas.getContext('2d');
const colors=['#e84c4c','#39b96b','#e8bd35','#4289e8'];
const names=['Rouge','Vert','Jaune','Bleu'];
const diceFaces=['⚀','⚁','⚂','⚃','⚄','⚅'];

// Parcours extérieur du plateau
const track=[];
for(let x=1;x<=13;x++)track.push([x,1]);
for(let y=2;y<=13;y++)track.push([13,y]);
for(let x=12;x>=1;x--)track.push([x,13]);
for(let y=12;y>=2;y--)track.push([1,y]);

// Réduction à 48 cases
const starts=[0,12,24,36];
const safe=[0,8,12,20,24,32,36,44];

let players=[];
let current=0;
let dice=0;
let rolled=false;
let mode='cpu1';
let busy=false;
let finished=false;

function makePlayers(m){
 let count=m==='cpu1'?2:m==='cpu3'?4:m==='p2'?2:4;
 players=[];
 for(let i=0;i<count;i++){
  players.push({
   color:i,
   name:names[i],
   cpu:(m==='cpu1'&&i===1)||(m==='cpu3'&&i>0),
   pawns:[-1,-1,-1,-1]
  });
 }
}

function start(m){
 mode=m;
 document.getElementById('menu').classList.add('hidden');
 document.getElementById('game').classList.remove('hidden');
 newGame();
}

function newGame(){
 makePlayers(mode);
 current=0;dice=0;rolled=false;busy=false;finished=false;
 document.getElementById('dice').textContent='⚀';
 update();
 draw();
}

function showMenu(){
 document.getElementById('game').classList.add('hidden');
 document.getElementById('menu').classList.remove('hidden');
}

function update(){
 let p=players[current];
 document.getElementById('players').innerHTML=players.map((x,i)=>
  '<span class="player '+(i===current?'active':'')+'">'+
  '<span style="color:'+colors[x.color]+'">●</span> '+x.name+
  (x.cpu?' 🤖':'')+'</span>'
 ).join('');

 if(finished)return;
 let message=p.name+(p.cpu?' (ordinateur)':'')+' joue.';
 if(rolled)message+=' Dé : '+dice+'. Choisis un pion.';
 else message+=' Lance le dé.';
 document.getElementById('status').textContent=message;
 document.getElementById('hint').textContent=rolled?
  'Clique sur un de tes pions pour le déplacer.':
  'Obtiens 6 pour sortir un pion.';
 document.getElementById('roll').disabled=rolled||busy||p.cpu||finished;
 document.getElementById('roll').style.opacity=(rolled||busy||p.cpu)?'.5':'1';
}

function cellCenter(x,y){
 const s=40;
 return [x*s+20,y*s+20];
}

function drawBase(x,y,color){
 ctx.fillStyle=color;
 ctx.fillRect(x*40+3,y*40+3,9*40-6,9*40-6);
 ctx.fillStyle='#fff';
 ctx.fillRect(x*40+40,y*40+40,5*40,5*40);
 for(let i=0;i<4;i++){
  let px=x*40+75+(i%2)*90;
  let py=y*40+75+Math.floor(i/2)*90;
  ctx.beginPath();ctx.arc(px,py,23,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();
  ctx.strokeStyle='#333';ctx.lineWidth=2;ctx.stroke();
 }
}

function draw(){
 ctx.clearRect(0,0,600,600);
 ctx.fillStyle='#f4f4f4';ctx.fillRect(0,0,600,600);

 drawBase(0,0,colors[0]);
 drawBase(6,0,colors[2]);
 drawBase(0,6,colors[1]);
 drawBase(6,6,colors[3]);

 // Cases du parcours
 track.forEach((pos,i)=>{
  let c=cellCenter(pos[0],pos[1]);
  ctx.fillStyle=safe.includes(i)?'#f8e8a9':'#fff';
  ctx.fillRect(c[0]-19,c[1]-19,38,38);
  ctx.strokeStyle='#777';ctx.lineWidth=1;
  ctx.strokeRect(c[0]-19,c[1]-19,38,38);
  if(starts.includes(i)){
   ctx.fillStyle=colors[starts.indexOf(i)];
   ctx.beginPath();ctx.arc(c[0],c[1],8,0,Math.PI*2);ctx.fill();
  }
 });

 // Centre
 ctx.fillStyle=colors[0];ctx.fillRect(240,240,60,60);
 ctx.fillStyle=colors[1];ctx.fillRect(300,240,60,60);
 ctx.fillStyle=colors[2];ctx.fillRect(240,300,60,60);
 ctx.fillStyle=colors[3];ctx.fillRect(300,300,60,60);
 ctx.fillStyle='#fff';ctx.font='bold 16px Arial';
 ctx.textAlign='center';ctx.fillText('KAYA',300,296);

 // Pions sortis
 players.forEach((p,pi)=>{
  p.pawns.forEach((step,ti)=>{
   if(step<0)return;
   let index=(starts[pi]+step)%track.length;
   let pos=track[index];
   let c=cellCenter(pos[0],pos[1]);
   let same=0;
   players.forEach((q,qi)=>q.pawns.forEach((v)=>{
    if(v>=0&&(starts[qi]+v)%track.length===index)same++;
   }));
   let offset=ti%2===0?-7:7;
   ctx.beginPath();
   ctx.arc(c[0]+offset,c[1]+(ti<2?-7:7),12,0,Math.PI*2);
   ctx.fillStyle=colors[pi];ctx.fill();
   ctx.strokeStyle='#222';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#fff';ctx.font='bold 11px Arial';
   ctx.fillText(String(ti+1),c[0]+offset,c[1]+(ti<2?-3:11));
  });
 });
}

function roll(){
 if(rolled||busy||finished||players[current].cpu)return;
 dice=Math.floor(Math.random()*6)+1;
 rolled=true;
 document.getElementById('dice').textContent=diceFaces[dice-1];
 update();draw();
 let p=players[current];
 let possible=p.pawns.some(v=>v===-1?dice===6:v+dice<=57);
 if(!possible){
  setTimeout(()=>nextTurn(dice===6),700);
  return;
 }
}

function movePawn(index){
 if(!rolled||busy||finished)return;
 let p=players[current];
 let step=p.pawns[index];
 if(step===-1&&dice!==6)return;
 if(step>=0&&step+dice>57)return;
 busy=true;
 if(step===-1)p.pawns[index]=0;
 else p.pawns[index]+=dice;

 // Capture des pions adverses
 let newStep=p.pawns[index];
 if(newStep<51){
  let landing=(starts[current]+newStep)%track.length;
  if(!safe.includes(landing)){
   players.forEach((other,oi)=>{
    if(oi===current)return;
    other.pawns=other.pawns.map(v=>{
     if(v>=0&&v<51&&(starts[oi]+v)%track.length===landing)return -1;
     return v;
    });
   });
  }
 }

 rolled=false;
 draw();

 if(p.pawns.every(v=>v===57)){
  finished=true;
  document.getElementById('status').textContent='🏆 '+p.name+' a gagné la partie !';
  document.getElementById('hint').textContent='Bravo ! Recommence une partie.';
  document.getElementById('roll').disabled=true;
  busy=false;return;
 }

 let extra=dice===6||p.pawns[index]===57;
 busy=false;
 nextTurn(extra);
}

function nextTurn(extra){
 rolled=false;
 if(!extra)current=(current+1)%players.length;
 update();draw();
 if(players[current].cpu)setTimeout(cpuPlay,900);
}

function cpuPlay(){
 if(finished||!players[current]||!players[current].cpu)return;
 dice=Math.floor(Math.random()*6)+1;
 document.getElementById('dice').textContent=diceFaces[dice-1];
 rolled=true;update();draw();

 let p=players[current];
 let choices=[];
 p.pawns.forEach((v,i)=>{
  if(v===-1&&dice===6)choices.push(i);
  else if(v>=0&&v+dice<=57)choices.push(i);
 });
 if(!choices.length){
  setTimeout(()=>nextTurn(dice===6),650);return;
 }
 // Priorité aux pions déjà sortis
 choices.sort((a,b)=>p.pawns[b]-p.pawns[a]);
 setTimeout(()=>movePawn(choices[0]),650);
}

canvas.addEventListener('click',function(e){
 if(!rolled||busy||finished||players[current].cpu)return;
 let rect=canvas.getBoundingClientRect();
 let x=(e.clientX-rect.left)*600/rect.width;
 let y=(e.clientY-rect.top)*600/rect.height;
 let p=players[current];
 let selected=-1,best=10000;

 p.pawns.forEach((step,i)=>{
  if(step<0)return;
  let pos=track[(starts[current]+step)%track.length];
  let c=cellCenter(pos[0],pos[1]);
  let d=Math.hypot(x-c[0],y-c[1]);
  if(d<best&&d<35){best=d;selected=i;}
 });
 if(selected>=0){movePawn(selected);return;}

 // Sélection d'un pion dans la base pour sortir avec un 6
 if(dice===6){
  let base=[
   [75,75],[165,75],[75,165],[165,165],
   [435,75],[525,75],[435,165],[525,165],
   [75,435],[165,435],[75,525],[165,525],
   [435,435],[525,435],[435,525],[525,525]
  ];
  let group=base.slice(current*4,current*4+4);
  group.forEach((pt,i)=>{
   if(Math.hypot(x-pt[0],y-pt[1])<28&&p.pawns[i]===-1)selected=i;
  });
  if(selected>=0)movePawn(selected);
 }
});

window.__ludo={start,roll,G:players};
window.start=start;
window.roll=roll;
window.newGame=newGame;
window.showMenu=showMenu;
window.movePawn=movePawn;
draw();
})();
</script>
</body>
</html>`;

async function sendLudoHTML(sock, jid) {
    const responseData = {
        __typename: 'GenAIUnifiedResponse',
        response_id: randomUUID(),
        sections: [{
            __typename: 'GenAIUnifiedResponseSection',
            view_model: {
                __typename: 'GenAISingleLayoutViewModel',
                primitive: {
                    __typename: 'FOAHtmlPrimitiveDemoDONOTUSE',
                    trusted_sources: [],
                    payload: LUDO_HTML
                }
            }
        }]
    };

    const data = Buffer.from(JSON.stringify(responseData)).toString('base64');

    const msg = generateWAMessageFromContent(
        jid,
        {
            richResponseMessage: {
                unifiedResponse: { data }
            }
        },
        {
            userJid: sock.user?.id
        }
    );

    await sock.relayMessage(jid, msg.message, {
        messageId: msg.key.id
    });
}

// ==========================================
// COMMANDE KAYA BOT
// ==========================================

export default {
    name: 'ludo',
    aliases: ['ludogame'],
    category: 'Fun',

    async execute(kaya, mek, from, args, prefix) {
        try {
            await sendLudoHTML(kaya, from);
        } catch (error) {
            console.error('[LUDO ERROR]', error);
            await kaya.sendMessage(from, {
                text: '❌ Impossible de lancer Ludo. Réessaie dans quelques instants.'
            }, { quoted: mek });
        }
    }
};
