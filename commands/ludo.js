
import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import crypto from 'node:crypto';

// ==========================================
// KAYA BOT V4 - LUDO INTERACTIF
// ==========================================

const LUDO_HTML = String.raw`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>KAYA LUDO</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:#101522;color:white;font-family:Arial,sans-serif;text-align:center;padding:14px}
h2{margin:8px 0;color:#ffd166;letter-spacing:2px}
.sub{color:#aab4ca;font-size:12px;margin-bottom:15px}
.panel{background:#1b2435;border:1px solid #35425b;border-radius:15px;padding:12px;margin-bottom:12px}
button{border:0;border-radius:10px;padding:12px 16px;font-weight:bold;color:white;background:#34435e;margin:4px;font-size:13px}
button:active{transform:scale(.96)}
button:disabled{opacity:.4}
.primary{background:#e5a629;color:#171717}
#board{width:100%;max-width:520px;aspect-ratio:1;background:#f1eee5;border-radius:12px;display:block;margin:10px auto;touch-action:manipulation}
#dice{font-size:48px;margin:5px}
#status{font-size:14px;min-height:38px;color:#f4d58d}
#players{display:flex;justify-content:center;gap:7px;flex-wrap:wrap}
.player{padding:7px 10px;border-radius:9px;background:#303b50;font-size:12px}
.player.active{outline:2px solid #ffd166}
#menu{display:block}
#game{display:none}
#moves{margin-top:8px;color:#b9c5d9;font-size:12px}
.small{font-size:11px;color:#98a5bb}
</style>
</head>
<body>

<h2>🎲 KAYA LUDO</h2>
<div class="sub">『by KAYA BOT V4』</div>

<div id="menu" class="panel">
  <h3>Choisis ton mode de jeu</h3>
  <button class="primary" onclick="startGame('cpu1')">👤 1 JOUEUR</button>
  <button onclick="startGame('cpu3')">🤖 CONTRE 3 CPU</button>
  <button onclick="startGame('p2')">👥 2 JOUEURS</button>
  <button onclick="startGame('p3')">👥 3 JOUEURS</button>
  <button onclick="startGame('p4')">👥 4 JOUEURS</button>
  <p class="small">Lance le dé, fais sortir tes pions avec un 6 et atteins l'arrivée.</p>
</div>

<div id="game">
  <div class="panel">
    <div id="players"></div>
    <div id="dice">🎲</div>
    <div id="status">Lance le dé pour commencer.</div>
    <button id="roll" class="primary" onclick="rollDice()">🎲 LANCER LE DÉ</button>
    <button onclick="newGame()">🔄 RECOMMENCER</button>
    <button onclick="backMenu()">MENU</button>
    <div id="moves"></div>
  </div>
  <canvas id="board" width="600" height="600"></canvas>
  <div class="small">Appuie sur un de tes pions pour le déplacer après avoir lancé le dé.</div>
</div>

<script>
const canvas=document.getElementById('board');
const ctx=canvas.getContext('2d');

const COLORS=['#e74c3c','#27ae60','#f1c40f','#3498db'];
const NAMES=['ROUGE','VERT','JAUNE','BLEU'];
const EMOJI=['🔴','🟢','🟡','🔵'];
const START=[0,13,26,39];
const SAFE=[0,8,13,21,26,34,39,47];

let players=[];
let current=0;
let dice=0;
let canMove=[];
let gameOver=false;
let rolling=false;

// Circuit extérieur de 52 cases
const track=[];
for(let x=1;x<=14;x++) track.push([x,1]);
for(let y=2;y<=14;y++) track.push([14,y]);
for(let x=13;x>=1;x--) track.push([x,14]);
for(let y=13;y>=2;y--) track.push([1,y]);

function makePlayers(mode){
  let count=4;
  if(mode==='cpu1'||mode==='p2')count=2;
  if(mode==='p3')count=3;

  players=[];
  for(let i=0;i<count;i++){
    players.push({
      color:i,
      cpu:mode==='cpu1'?i===1:mode==='cpu3'?i>0:false,
      pawns:[-1,-1,-1,-1],
      finished:0
    });
  }
}

function startGame(mode){
  makePlayers(mode);
  document.getElementById('menu').style.display='none';
  document.getElementById('game').style.display='block';
  newGame(false);
}

function newGame(reset=true){
  if(reset){
    players.forEach(p=>{p.pawns=[-1,-1,-1,-1];p.finished=0});
  }
  current=0;
  dice=0;
  canMove=[];
  gameOver=false;
  rolling=false;
  document.getElementById('dice').textContent='🎲';
  document.getElementById('status').textContent='La partie commence !';
  document.getElementById('moves').textContent='';
  document.getElementById('roll').disabled=false;
  update();
  draw();
  cpuTurn();
}

function backMenu(){
  document.getElementById('game').style.display='none';
  document.getElementById('menu').style.display='block';
}

function posFor(player,step){
  const index=(START[player]+step)%52;
  return track[index];
}

function homePosition(player,index){
  const bases=[
    [[3,3],[5,3],[3,5],[5,5]],
    [[3,10],[5,10],[3,12],[5,12]],
    [[10,3],[12,3],[10,5],[12,5]],
    [[10,10],[12,10],[10,12],[12,12]]
  ];
  return bases[player][index];
}

function lanePosition(player,step){
  const lanes=[
    [[7,2],[7,3],[7,4],[7,5],[7,6],[7,7]],
    [[2,7],[3,7],[4,7],[5,7],[6,7],[7,7]],
    [[7,12],[7,11],[7,10],[7,9],[7,8],[7,7]],
    [[12,7],[11,7],[10,7],[9,7],[8,7],[7,7]]
  ];
  return lanes[player][step-52];
}

function pawnPosition(player,index){
  const step=players[player].pawns[index];
  if(step===-1)return homePosition(player,index);
  if(step>=52)return lanePosition(player,step);
  return posFor(player,step);
}

function cell(x,y,size){
  const pad=20;
  const unit=(size-pad*2)/15;
  return {
    x:pad+x*unit+unit/2,
    y:pad+y*unit+unit/2,
    r:unit*.34
  };
}

function rectCell(x,y,w,h,color){
  const pad=20;
  const unit=(600-pad*2)/15;
  ctx.fillStyle=color;
  ctx.fillRect(pad+x*unit,pad+y*unit,w*unit,h*unit);
}

function draw(){
  ctx.clearRect(0,0,600,600);
  ctx.fillStyle='#f5f0e5';
  ctx.fillRect(0,0,600,600);

  // Bases des joueurs
  rectCell(0,0,6,6,'#f4c8c4');
  rectCell(9,0,6,6,'#f9edb9');
  rectCell(0,9,6,6,'#c8e8d0');
  rectCell(9,9,6,6,'#c8dff4');

  // Cases du circuit
  track.forEach((p,i)=>{
    const c=cell(p[0],p[1],600);
    ctx.fillStyle=SAFE.includes(i)?'#d8d1bd':'#fff';
    ctx.strokeStyle='#b7b1a5';
    ctx.lineWidth=1;
    ctx.fillRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2);
    ctx.strokeRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2);
  });

  // Cases de départ
  players.forEach((p,i)=>{
    const start=posFor(i,0);
    const c=cell(start[0],start[1],600);
    ctx.fillStyle=COLORS[i];
    ctx.beginPath();
    ctx.arc(c.x,c.y,c.r*.85,0,Math.PI*2);
    ctx.fill();
  });

  // Couloirs d'arrivée
  for(let p=0;p<4;p++){
    for(let s=52;s<58;s++){
      const xy=lanePosition(p,s);
      const c=cell(xy[0],xy[1],600);
      ctx.fillStyle=COLORS[p];
      ctx.globalAlpha=.55;
      ctx.fillRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2);
      ctx.globalAlpha=1;
      ctx.strokeStyle='#777';
      ctx.strokeRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2);
    }
  }

  // Centre
  const center=cell(7,7,600);
  ctx.fillStyle='#26344a';
  ctx.beginPath();
  ctx.arc(center.x,center.y,35,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='white';
  ctx.font='bold 15px Arial';
  ctx.textAlign='center';
  ctx.fillText('KAYA',center.x,center.y+5);

  // Pions
  players.forEach((p,pi)=>{
    p.pawns.forEach((step,idx)=>{
      if(step===57)return;
      const xy=pawnPosition(pi,idx);
      const c=cell(xy[0],xy[1],600);
      const offset=(idx%2===0?-1:1)*7;
      const offsetY=(idx<2?-1:1)*7;
      const x=c.x+offset;
      const y=c.y+offsetY;

      ctx.fillStyle=COLORS[pi];
      ctx.beginPath();
      ctx.arc(x,y,step===-1?11:12,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle='#fff';
      ctx.lineWidth=3;
      ctx.stroke();

      if(pi===current&&canMove.includes(idx)&&!gameOver){
        ctx.strokeStyle='#222';
        ctx.lineWidth=3;
        ctx.beginPath();
        ctx.arc(x,y,17,0,Math.PI*2);
        ctx.stroke();
      }

      ctx.fillStyle='#fff';
      ctx.font='bold 10px Arial';
      ctx.textAlign='center';
      ctx.fillText(String(idx+1),x,y+3);
    });
  });
}

function update(){
  const el=document.getElementById('players');
  el.innerHTML='';
  players.forEach((p,i)=>{
    const div=document.createElement('div');
    div.className='player'+(i===current?' active':'');
    div.textContent=EMOJI[i]+' '+NAMES[i]+(p.cpu?' CPU':'')+' '+p.finished+'/4';
    el.appendChild(div);
  });
  draw();
}

function rollDice(){
  if(gameOver||rolling||players[current].cpu)return;
  if(dice!==0)return;
  rolling=true;
  document.getElementById('roll').disabled=true;

  let count=0;
  const timer=setInterval(()=>{
    const value=1+Math.floor(Math.random()*6);
    document.getElementById('dice').textContent=['','⚀','⚁','⚂','⚃','⚄','⚅'][value];
    count++;
    if(count>=9){
      clearInterval(timer);
      dice=value;
      rolling=false;
      resolveRoll();
    }
  },75);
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

function resolveRoll(){
  canMove=getValidMoves(current,dice);
  document.getElementById('status').textContent=
    NAMES[current]+' a obtenu '+dice+'.';

  if(canMove.length===0){
    document.getElementById('moves').textContent='Aucun déplacement possible.';
    setTimeout(()=>{
      const extra=dice===6;
      dice=0;
      nextTurn(extra);
    },900);
    return;
  }

  document.getElementById('moves').textContent=
    'Choisis un pion entouré pour le déplacer.';
  update();
  if(players[current].cpu)cpuChoose();
}

function movePawn(index){
  if(gameOver||!canMove.includes(index))return;
  const p=players[current];
  let step=p.pawns[index];

  if(step===-1){
    p.pawns[index]=0;
  }else{
    p.pawns[index]+=dice;
  }

  const newStep=p.pawns[index];

  // Capture des pions adverses
  if(newStep<52){
    const absolute=(START[current]+newStep)%52;
    if(!SAFE.includes(absolute)){
      players.forEach((opponent,pi)=>{
        if(pi===current)return;
        opponent.pawns.forEach((otherStep,oi)=>{
          if(otherStep>=0&&otherStep<52){
            const otherAbsolute=(START[pi]+otherStep)%52;
            if(otherAbsolute===absolute){
              opponent.pawns[oi]=-1;
            }
          }
        });
      });
    }
  }

  if(p.pawns[index]===57){
    p.finished++;
  }

  const won=p.finished===4;
  const extra=dice===6||newStep===57;
  dice=0;
  canMove=[];
  document.getElementById('moves').textContent='';

  if(won){
    gameOver=true;
    document.getElementById('status').textContent=
      '🏆 '+NAMES[current]+' a gagné la partie !';
    document.getElementById('roll').disabled=true;
    update();
    return;
  }

  update();
  nextTurn(extra);
}

function nextTurn(extra){
  if(gameOver)return;
  if(!extra)current=(current+1)%players.length;
  dice=0;
  canMove=[];
  document.getElementById('roll').disabled=players[current].cpu;
  document.getElementById('dice').textContent='🎲';
  document.getElementById('status').textContent=
    (extra?'Rejoue ! ':'Tour de ')+NAMES[current]+'.';
  update();
  cpuTurn();
}

function cpuTurn(){
  if(gameOver||!players[current]||!players[current].cpu)return;
  setTimeout(()=>{
    if(!gameOver&&players[current].cpu&&dice===0)cpuRoll();
  },700);
}

function cpuRoll(){
  if(gameOver||!players[current].cpu)return;
  const value=1+Math.floor(Math.random()*6);
  dice=value;
  document.getElementById('dice').textContent=
    ['','⚀','⚁','⚂','⚃','⚄','⚅'][value];
  resolveRoll();
}

function cpuChoose(){
  if(!players[current].cpu||canMove.length===0)return;
  setTimeout(()=>{
    if(gameOver)return;
    let choice=canMove[0];

    // Priorité à la sortie d'un pion
    const home=canMove.find(i=>players[current].pawns[i]===-1);
    if(dice===6&&home!==undefined)choice=home;

    // Priorité au pion le plus avancé
    if(home===undefined){
      choice=canMove.reduce((best,i)=>{
        return players[current].pawns[i]>players[current].pawns[best]?i:best;
      },canMove[0]);
    }
    movePawn(choice);
  },650);
}

canvas.addEventListener('click',function(event){
  if(gameOver||players[current].cpu||canMove.length===0)return;
  const rect=canvas.getBoundingClientRect();
  const x=(event.clientX-rect.left)*600/rect.width;
  const y=(event.clientY-rect.top)*600/rect.height;

  for(const i of canMove){
    const xy=pawnPosition(current,i);
    const c=cell(xy[0],xy[1],600);
    const ox=(i%2===0?-1:1)*7;
    const oy=(i<2?-1:1)*7;
    const dx=x-(c.x+ox);
    const dy=y-(c.y+oy);
    if(Math.sqrt(dx*dx+dy*dy)<30){
      movePawn(i);
      return;
    }
  }
});

update();
</script>
</body>
</html>`;

// ==========================================
// ENVOI HTML WHATSAPP
// Même structure que Fruit Bonanza
// ==========================================

async function sendLudoHTML(sock, jid, html) {
    const content = {
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    unifiedResponse: {
                        data: Buffer.from(
                            JSON.stringify({
                                __typename: 'GenAIUnifiedResponse',
                                response_id: crypto.randomUUID(),
                                sections: [{
                                    __typename: 'GenAIUnifiedResponseSection',
                                    view_model: {
                                        __typename: 'GenAISingleLayoutViewModel',
                                        primitive: {
                                            __typename: 'FOAHtmlPrimitiveDemoDONOTUSE',
                                            trusted_sources: [],
                                            payload: html.trim()
                                        }
                                    }
                                }]
                            })
                        ).toString('base64')
                    },
                    contextInfo: {
                        isForwarded: true,
                        forwardOrigin: 4
                    }
                }
            }
        }
    };

    const msg = generateWAMessageFromContent(jid, content, {});

    return await sock.relayMessage(jid, msg.message, {
        messageId: msg.key.id
    });
}

// ==========================================
// COMMANDE KAYA BOT
// ==========================================

export default {
    name: 'ludo',
    aliases: ['ludogame'],
    description: 'Jouer au Ludo interactif sur WhatsApp',
    category: 'Fun',

    async execute(kaya, mek, from, args, prefix) {
        try {
            await sendLudoHTML(kaya, from, LUDO_HTML);
        } catch (error) {
            console.error('[LUDO ERROR]', error);

            await kaya.sendMessage(from, {
                text: '❌ Impossible de lancer le jeu Ludo.'
            }, { quoted: mek });
        }
    }
};
