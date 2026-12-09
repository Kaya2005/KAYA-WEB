
import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import crypto from 'node:crypto';

// ==========================================
// KAYA BOT V4 - KAYA CHESS
// ==========================================

const CHESS_HTML = String.raw`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>KAYA CHESS</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{
 margin:0;padding:10px 8px 18px;background:#101522;
 color:white;font-family:Arial,sans-serif;text-align:center
}
.header{padding:6px 0 12px}
.logo{font-size:24px;font-weight:900;letter-spacing:3px;color:#ffd166}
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
#menuButtons button{min-height:44px}
.hint{font-size:11px;line-height:1.5;color:#9ba8bd;margin:12px 4px 2px}
#game{display:none}
#players{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:9px}
.player{
 background:#303c52;padding:8px 12px;border-radius:9px;
 font-size:11px;font-weight:bold;border:2px solid transparent
}
.player.active{border-color:#ffd166;background:#3b4860}
#status{font-size:12px;color:#f3d68d;min-height:22px;line-height:1.5}
#boardWrap{
 width:100%;max-width:520px;margin:10px auto;
 padding:5px;background:#d8c19c;border-radius:13px;
 box-shadow:0 5px 16px #0005
}
#board{
 display:grid;grid-template-columns:repeat(8,1fr);
 width:100%;aspect-ratio:1/1;overflow:hidden;border-radius:5px
}
.square{
 position:relative;display:flex;align-items:center;
 justify-content:center;aspect-ratio:1/1;
 font-size:clamp(26px,8vw,47px);cursor:pointer;
 user-select:none
}
.light{background:#f0d9b5}
.dark{background:#b58863}
.square.selected{background:#e9d34b!important}
.square.last{box-shadow:inset 0 0 0 4px #e8cf4a}
.piece{
 line-height:1;font-family:"Segoe UI Symbol","DejaVu Sans",serif;
 pointer-events:none;filter:drop-shadow(0 2px 1px #0005)
}
.whitePiece{color:#fffdf4;text-shadow:1px 1px 2px #242424,-1px -1px 1px #444}
.blackPiece{color:#171717;text-shadow:1px 1px 1px #eee}
.dot{
 position:absolute;width:23%;height:23%;border-radius:50%;
 background:#16653499;pointer-events:none
}
.capture{
 position:absolute;inset:3px;border:4px solid #16653499;
 border-radius:50%;pointer-events:none
}
.coord{
 position:absolute;font-size:9px;font-weight:bold;
 bottom:2px;left:3px;color:#57432e;opacity:.8
}
#moves{
 text-align:left;font-size:11px;color:#ffd166;
 line-height:1.7;max-height:85px;overflow:auto;
 white-space:pre-wrap
}
.actions{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.actions button{padding:10px 12px}
#promotion{
 display:none;gap:6px;justify-content:center;flex-wrap:wrap;
 margin:8px 0
}
#promotion button{font-size:25px;min-width:48px}
.footer{font-size:10px;color:#8794a9;margin-top:8px}
</style>
</head>
<body>

<div class="header">
 <div class="logo">♟ KAYA CHESS</div>
 <div class="sub">『by KAYA BOT V4』</div>
</div>

<div id="menu" class="panel">
 <h3>Choisis ton mode de jeu</h3>
 <div id="menuButtons">
  <button class="gold" onclick="startGame('cpu')">🤖 CONTRE CPU</button>
  <button onclick="startGame('pvp')">👥 2 JOUEURS</button>
 </div>
 <div class="hint">
  Touche une pièce, puis sa case de destination.<br>
  Les déplacements possibles sont indiqués sur le plateau.
 </div>
</div>

<div id="game">
 <div class="panel">
  <div id="players">
   <div class="player active" id="whitePlayer">♔ BLANCS</div>
   <div class="player" id="blackPlayer">♚ NOIRS</div>
  </div>
  <div id="status">Les Blancs commencent.</div>
 </div>

 <div id="boardWrap">
  <div id="board"></div>
 </div>

 <div id="promotion">
  <button onclick="promote('q')">♕</button>
  <button onclick="promote('r')">♖</button>
  <button onclick="promote('b')">♗</button>
  <button onclick="promote('n')">♘</button>
 </div>

 <div class="panel">
  <div style="font-size:12px;color:#ffd166;font-weight:bold;margin-bottom:7px">
   📜 HISTORIQUE DES COUPS
  </div>
  <div id="moves">Aucun coup joué.</div>
 </div>

 <div class="actions">
  <button onclick="undo()">↩️ ANNULER</button>
  <button onclick="newGame()">🔄 RECOMMENCER</button>
  <button onclick="backMenu()">☰ MENU</button>
 </div>

 <div class="footer">
  KAYA CHESS V1 • Échecs classiques
 </div>
</div>

<script>
const boardEl=document.getElementById('board');

const GLYPHS={
 wk:'♔',wq:'♕',wr:'♖',wb:'♗',wn:'♘',wp:'♙',
 bk:'♚',bq:'♛',br:'♜',bb:'♝',bn:'♞',bp:'♟'
};

let board=[];
let turn='w';
let selected=null;
let targets=[];
let history=[];
let snapshots=[];
let mode='pvp';
let over=false;
let pendingPromotion=null;
let lastMove=null;
let castling={K:true,Q:true,k:true,q:true};
let enPassant=null;

function initialBoard(){
 return [
  ['br','bn','bb','bq','bk','bb','bn','br'],
  ['bp','bp','bp','bp','bp','bp','bp','bp'],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null],
  ['wp','wp','wp','wp','wp','wp','wp','wp'],
  ['wr','wn','wb','wq','wk','wb','wn','wr']
 ];
}

function startGame(type){
 mode=type;
 document.getElementById('menu').style.display='none';
 document.getElementById('game').style.display='block';
 newGame();
}

function backMenu(){
 document.getElementById('game').style.display='none';
 document.getElementById('menu').style.display='block';
}

function snapshot(){
 return {
  board:JSON.parse(JSON.stringify(board)),
  turn,
  castling:{...castling},
  enPassant,
  lastMove:lastMove?{...lastMove}:null,
  history:[...history]
 };
}

function restore(s){
 board=JSON.parse(JSON.stringify(s.board));
 turn=s.turn;
 castling={...s.castling};
 enPassant=s.enPassant;
 lastMove=s.lastMove;
 history=[...s.history];
 selected=null;
 targets=[];
 pendingPromotion=null;
 over=false;
 render();
}

function newGame(){
 board=initialBoard();
 turn='w';
 selected=null;
 targets=[];
 history=[];
 snapshots=[];
 castling={K:true,Q:true,k:true,q:true};
 enPassant=null;
 lastMove=null;
 over=false;
 pendingPromotion=null;
 render();
}

function inside(r,c){
 return r>=0&&r<8&&c>=0&&c<8;
}

function colorAt(r,c){
 return board[r][c]?board[r][c][0]:null;
}

function attacked(r,c,by){
 // Pions
 const pawnRow=r+(by==='w'?1:-1);
 for(const dc of [-1,1]){
  if(inside(pawnRow,c+dc)&&board[pawnRow][c+dc]===by+'p')return true;
 }

 // Cavaliers
 for(const [dr,dc] of [
  [-2,-1],[-2,1],[-1,-2],[-1,2],
  [1,-2],[1,2],[2,-1],[2,1]
 ]){
  const rr=r+dr,cc=c+dc;
  if(inside(rr,cc)&&board[rr][cc]===by+'n')return true;
 }

 // Roi
 for(let dr=-1;dr<=1;dr++){
  for(let dc=-1;dc<=1;dc++){
   if(!dr&&!dc)continue;
   const rr=r+dr,cc=c+dc;
   if(inside(rr,cc)&&board[rr][cc]===by+'k')return true;
  }
 }

 // Tours, fous et dames
 const dirs=[
  [-1,0],[1,0],[0,-1],[0,1],
  [-1,-1],[-1,1],[1,-1],[1,1]
 ];

 for(let i=0;i<8;i++){
  const [dr,dc]=dirs[i];
  let rr=r+dr,cc=c+dc,dist=1;

  while(inside(rr,cc)){
   const p=board[rr][cc];

   if(p){
    if(p[0]===by){
     const type=p[1];
     if(type==='q'||(i<4&&type==='r')||(i>=4&&type==='b')){
      return true;
     }
     if(dist===1&&type==='k')return true;
    }
    break;
   }

   rr+=dr;
   cc+=dc;
   dist++;
  }
 }

 return false;
}

function kingPosition(color){
 for(let r=0;r<8;r++){
  for(let c=0;c<8;c++){
   if(board[r][c]===color+'k')return [r,c];
  }
 }
 return null;
}

function inCheck(color){
 const k=kingPosition(color);
 return k?attacked(k[0],k[1],color==='w'?'b':'w'):false;
}

function pseudoMoves(r,c){
 const p=board[r][c];
 if(!p)return [];

 const color=p[0],type=p[1],out=[];
 const add=(rr,cc,extra={})=>{
  if(!inside(rr,cc))return;
  if(colorAt(rr,cc)===color)return;
  if(board[rr][cc]&&board[rr][cc][1]==='k')return;
  out.push({from:[r,c],to:[rr,cc],...extra});
 };

 if(type==='p'){
  const dir=color==='w'?-1:1;
  const start=color==='w'?6:1;
  const promotion=color==='w'?0:7;

  if(inside(r+dir,c)&&!board[r+dir][c]){
   add(r+dir,c,{promotion:r+dir===promotion});

   if(r===start&&!board[r+2*dir][c]){
    add(r+2*dir,c,{double:true});
   }
  }

  for(const dc of [-1,1]){
   const rr=r+dir,cc=c+dc;

   if(!inside(rr,cc))continue;

   if(colorAt(rr,cc)=== (color==='w'?'b':'w')){
    add(rr,cc,{promotion:rr===promotion});
   }else if(enPassant&&enPassant[0]===rr&&enPassant[1]===cc){
    out.push({from:[r,c],to:[rr,cc],ep:true});
   }
  }
 }

 if(type==='n'){
  for(const [dr,dc] of [
   [-2,-1],[-2,1],[-1,-2],[-1,2],
   [1,-2],[1,2],[2,-1],[2,1]
  ])add(r+dr,c+dc);
 }

 if(type==='k'){
  for(let dr=-1;dr<=1;dr++){
   for(let dc=-1;dc<=1;dc++){
    if(dr||dc)add(r+dr,c+dc);
   }
  }

  const enemy=color==='w'?'b':'w';
  const home=color==='w'?7:0;

  if(r===home&&c===4&&!inCheck(color)){
   const kingSide=color==='w'?'K':'k';
   const queenSide=color==='w'?'Q':'q';

   if(castling[kingSide]&&board[home][7]===color+'r'&&
      !board[home][5]&&!board[home][6]&&
      !attacked(home,5,enemy)&&!attacked(home,6,enemy)){
    out.push({from:[r,c],to:[home,6],castle:'K'});
   }

   if(castling[queenSide]&&board[home][0]===color+'r'&&
      !board[home][1]&&!board[home][2]&&!board[home][3]&&
      !attacked(home,3,enemy)&&!attacked(home,2,enemy)){
    out.push({from:[r,c],to:[home,2],castle:'Q'});
   }
  }
 }

 if(type==='r'||type==='b'||type==='q'){
  const dirs=[];

  if(type!=='b')dirs.push([-1,0],[1,0],[0,-1],[0,1]);
  if(type!=='r')dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);

  for(const [dr,dc] of dirs){
   let rr=r+dr,cc=c+dc;

   while(inside(rr,cc)){
    if(colorAt(rr,cc)===color)break;
    add(rr,cc);
    if(board[rr][cc])break;
    rr+=dr;
    cc+=dc;
   }
  }
 }

 return out;
}

function applyMove(m){
 const [r,c]=m.from;
 const [rr,cc]=m.to;
 const piece=board[r][c];
 const captured=board[rr][cc];

 board[r][c]=null;
 board[rr][cc]=piece;

 if(m.ep){
  board[rr+(piece[0]==='w'?1:-1)][cc]=null;
 }

 if(m.castle){
  if(cc===6){
   board[rr][5]=board[rr][7];
   board[rr][7]=null;
  }else{
   board[rr][3]=board[rr][0];
   board[rr][0]=null;
  }
 }

 if(m.promotion){
  board[rr][cc]=piece[0]+(m.promote||'q');
 }

 if(piece==='wk'){castling.K=false;castling.Q=false;}
 if(piece==='bk'){castling.k=false;castling.q=false;}

 if(piece==='wr'&&r===7&&c===7)castling.K=false;
 if(piece==='wr'&&r===7&&c===0)castling.Q=false;
 if(piece==='br'&&r===0&&c===7)castling.k=false;
 if(piece==='br'&&r===0&&c===0)castling.q=false;

 if(captured==='wr'&&rr===7&&cc===7)castling.K=false;
 if(captured==='wr'&&rr===7&&cc===0)castling.Q=false;
 if(captured==='br'&&rr===0&&cc===7)castling.k=false;
 if(captured==='br'&&rr===0&&cc===0)castling.q=false;

 enPassant=null;

 if(piece[1]==='p'&&Math.abs(rr-r)===2){
  enPassant=[(rr+r)/2,c];
 }

 lastMove={from:[r,c],to:[rr,cc]};
}

function legalMoves(r,c){
 const p=board[r][c];
 if(!p)return [];

 const color=p[0];
 const candidates=pseudoMoves(r,c);
 const result=[];

 for(const m of candidates){
  const old=snapshot();

  applyMove(m);

  if(!inCheck(color))result.push(m);

  restoreRaw(old);
 }

 return result;
}

function restoreRaw(s){
 board=JSON.parse(JSON.stringify(s.board));
 turn=s.turn;
 castling={...s.castling};
 enPassant=s.enPassant;
 lastMove=s.lastMove;
 history=[...s.history];
}

function allLegal(color){
 const out=[];

 for(let r=0;r<8;r++){
  for(let c=0;c<8;c++){
   if(colorAt(r,c)===color){
    out.push(...legalMoves(r,c));
   }
  }
 }

 return out;
}

function finishStatus(){
 const moves=allLegal(turn);

 if(!moves.length){
  over=true;
  document.getElementById('status').textContent=
   inCheck(turn)
    ? '♚ ÉCHEC ET MAT ! '+(turn==='w'?'Les Noirs':'Les Blancs')+' gagnent.'
    : 'PARTIE NULLE : PAT !';
  return;
 }

 document.getElementById('status').textContent=
  (turn==='w'?'♔ Aux Blancs de jouer':'♚ Aux Noirs de jouer')+
  (inCheck(turn)?' — ÉCHEC !':'');
}

function render(){
 boardEl.innerHTML='';

 for(let r=0;r<8;r++){
  for(let c=0;c<8;c++){
   const sq=document.createElement('div');
   sq.className='square '+((r+c)%2?'dark':'light');

   if(selected&&selected[0]===r&&selected[1]===c){
    sq.classList.add('selected');
   }

   if(lastMove&&(
    (lastMove.from[0]===r&&lastMove.from[1]===c)||
    (lastMove.to[0]===r&&lastMove.to[1]===c)
   ))sq.classList.add('last');

   const target=targets.find(m=>m.to[0]===r&&m.to[1]===c);

   if(target){
    const mark=document.createElement('div');
    mark.className=board[r][c]?'capture':'dot';
    sq.appendChild(mark);
   }

   if(board[r][c]){
    const piece=document.createElement('span');
    piece.className='piece '+(board[r][c][0]==='w'?'whitePiece':'blackPiece');
    piece.textContent=GLYPHS[board[r][c]];
    sq.appendChild(piece);
   }

   if(c===0||r===7){
    const coord=document.createElement('span');
    coord.className='coord';
    coord.textContent=c===0?8-r:'abcdefgh'[c];
    sq.appendChild(coord);
   }

   sq.onclick=()=>clickSquare(r,c);
   boardEl.appendChild(sq);
  }
 }

 document.getElementById('whitePlayer').classList.toggle('active',turn==='w');
 document.getElementById('blackPlayer').classList.toggle('active',turn==='b');

 document.getElementById('moves').textContent=
  history.length?history.join('\n'):'Aucun coup joué.';

 finishStatus();
}

function clickSquare(r,c){
 if(over||pendingPromotion)return;
 if(mode==='cpu'&&turn==='b')return;

 if(selected){
  const options=targets.filter(m=>m.to[0]===r&&m.to[1]===c);

  if(options.length){
   if(options.some(m=>m.promotion)){
    pendingPromotion=options[0];
    document.getElementById('promotion').style.display='flex';
    return;
   }

   playMove(options[0]);
   return;
  }
 }

 if(colorAt(r,c)===turn){
  selected=[r,c];
  targets=legalMoves(r,c);
 }else{
  selected=null;
  targets=[];
 }

 render();
}

function promote(type){
 if(!pendingPromotion)return;

 pendingPromotion.promote=type;
 document.getElementById('promotion').style.display='none';

 const m=pendingPromotion;
 pendingPromotion=null;
 playMove(m);
}

function playMove(m){
 snapshots.push(snapshot());

 const piece=board[m.from[0]][m.from[1]];
 const target=board[m.to[0]][m.to[1]];

 applyMove(m);

 const names={p:'',n:'C',b:'F',r:'T',q:'D',k:'R'};
 const from='abcdefgh'[m.from[1]]+(8-m.from[0]);
 const to='abcdefgh'[m.to[1]]+(8-m.to[0]);

 history.push(
  (history.length+1)+'. '+names[piece[1]]+from+
  (target||m.ep?'x':'-')+to+
  (m.promote?'='+m.promote.toUpperCase():'')
 );

 turn=turn==='w'?'b':'w';
 selected=null;
 targets=[];
 render();

 if(!over&&mode==='cpu'&&turn==='b'){
  setTimeout(cpuMove,550);
 }
}

// IA simple : privilégie les prises et les coups centraux.
function cpuMove(){
 if(over||turn!=='b')return;

 const moves=allLegal('b');
 if(!moves.length)return;

 moves.sort((a,b)=>{
  const va=board[a.to[0]][a.to[1]];
  const vb=board[b.to[0]][b.to[1]];
  const score=p=>p?({p:1,n:3,b:3,r:5,q:9,k:100}[p[1]]):0;
  return score(vb)-score(va);
 });

 const best=moves.slice(0,Math.min(4,moves.length));
 const move=best[Math.floor(Math.random()*best.length)];

 playMove(move);
}

function undo(){
 if(!snapshots.length)return;

 const previous=snapshots.pop();
 restore(previous);

 if(mode==='cpu'&&turn==='b'&&snapshots.length){
  const before=snapshots.pop();
  restore(before);
 }

 selected=null;
 targets=[];
 render();
}

newGame();
</script>
</body>
</html>`;

// ==========================================
// WHATSAPP HTML SENDER
// ==========================================

async function sendChessHTML(sock,jid,html){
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
 name:'chess',
 aliases:['echecs','échecs'],
 description:'Jeu d’échecs interactif',
 category:'Games',

 async execute(kaya,mek,from,args,prefix){
  try{
   await sendChessHTML(kaya,from,CHESS_HTML);
  }catch(error){
   console.error('[CHESS ERROR]',error);

   await kaya.sendMessage(from,{
    text:'❌ Impossible de lancer KAYA CHESS.'
   },{quoted:mek});
  }
 }
};
