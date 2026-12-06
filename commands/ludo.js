// ==================== commands/ludo.js ====================
import { boxMessage, errorBox } from '../setting/theme.js';
import { delay, getOwnerId, normJid, numOf, isGroupAdmin } from '../lib/common.js';
import {
    COLORS, EMOJI, FINISH, newPawns, legalMoves, move, chooseMove, renderSvg
} from '../lib/ludo.js';
import { svgToPng } from '../lib/svg.js';

const games = new Map(); // "owner:chat" -> game
const gameKey = (ownerId, chat) => `${ownerId}:${chat}`;

// forget games nobody plays anymore (20 minutes)
setInterval(() => {
    const limit = Date.now() - 20 * 60 * 1000;
    for (const [k, g] of games) if (g.lastActive < limit) games.delete(k);
}, 5 * 60 * 1000).unref();

const ROLL_WORDS = new Set(['roll', 'r', '🎲', 'dé', 'de', 'lancer']);
const LOBBY_COLORS = { '2p': ['red', 'yellow'], '4p': ['red', 'green', 'yellow', 'blue'] };

const nameOf = (p) => `${EMOJI[p.color]} ${p.kind === 'cpu' ? 'Computer' : p.name}`;

// ------------------------------------------------------------------
// Players
// ------------------------------------------------------------------
const idsOf = (mek) => [...new Set([mek.sender, mek.key?.participant, mek.key?.participantAlt].map(normJid).filter(Boolean))];

const human = (color, mek) => ({ color, kind: 'human', name: mek.pushName || 'Player', ids: idsOf(mek) });
const cpu = (color) => ({ color, kind: 'cpu', name: 'Computer', ids: [] });

function isPlayer(player, mek) {
    const mine = idsOf(mek);
    return player.ids.some(a => mine.some(b => a === b || (numOf(a) && numOf(a) === numOf(b))));
}

// ------------------------------------------------------------------
// Game flow
// ------------------------------------------------------------------
function pass(game) {
    game.turn = (game.turn + 1) % game.players.length;
    game.sixes = 0;
    game.phase = 'roll';
    game.moves = null;
}

function applyMove(game, cur, idx, d) {
    const r = move(game, cur.color, idx, d);
    const lines = [r.leftBase
        ? `${nameOf(cur)} brings pawn ${idx + 1} out of the base`
        : `${nameOf(cur)} moves pawn ${idx + 1} (+${d})`];

    for (const c of r.captured) lines.push(`💥 ${EMOJI[c.color]} pawn ${c.idx + 1} is sent back to the base!`);
    if (r.finished) lines.push(`🏁 pawn ${idx + 1} reached the centre!`);

    if (game.pawns[cur.color].every(p => p === FINISH)) {
        game.phase = 'over';
        game.winner = cur;
        lines.push(`🏆 *${nameOf(cur)} wins the game!*`);
        return lines;
    }

    if (d === 6 || r.captured.length || r.finished) {
        game.phase = 'roll';
        game.moves = null;
        lines.push('🎁 Extra turn!');
    } else {
        pass(game);
    }
    return lines;
}

function rollTurn(game) {
    const cur = game.players[game.turn];
    const d = Math.floor(Math.random() * 6) + 1;
    game.dice = d;
    game.sixes = d === 6 ? game.sixes + 1 : 0;

    const lines = [`🎲 ${nameOf(cur)} rolled *${d}*`];

    if (game.sixes >= 3) {
        lines.push('⛔ Three 6 in a row: turn lost.');
        pass(game);
        return lines;
    }

    const moves = legalMoves(game, cur.color, d);
    if (!moves.length) {
        lines.push('No possible move.');
        pass(game);
        return lines;
    }

    if (cur.kind === 'human' && moves.length > 1) {
        game.phase = 'move';
        game.moves = moves;
        return lines;
    }

    const idx = cur.kind === 'cpu' ? chooseMove(game, cur.color, d, moves) : moves[0];
    lines.push(...applyMove(game, cur, idx, d));
    return lines;
}

function chooseHuman(game, idx) {
    const cur = game.players[game.turn];
    game.moves = null;
    return applyMove(game, cur, idx, game.dice);
}

const textBoard = (game) => game.players.map(p =>
    `${EMOJI[p.color]} ${game.pawns[p.color].map((pos, i) => `${i + 1}:${pos === 0 ? 'base' : pos === FINISH ? '🏁' : pos}`).join('  ')}`
).join('\n');

async function sendBoard(kaya, from, game, caption, quoted) {
    try {
        const png = await svgToPng(renderSvg(game));
        await kaya.sendMessage(from, { image: png, caption }, { quoted });
    } catch (err) {
        console.error('[LUDO] drawing failed, sending text:', err?.message || err);
        await kaya.sendMessage(from, { text: `${caption}\n\n${textBoard(game)}` }, { quoted });
    }
}

// Plays the computers' turns, then shows the board and tells who must play
async function continueGame(kaya, game, from, quoted, log) {
    let guard = 0;
    while (game.phase !== 'over' && game.players[game.turn].kind === 'cpu' && guard++ < 300) {
        await delay(700);
        log.push(...rollTurn(game));
    }

    if (game.phase !== 'over') {
        const cur = game.players[game.turn];
        log.push(game.phase === 'move'
            ? `👉 ${nameOf(cur)}: choose a pawn → send ${game.moves.map(m => m + 1).join(' or ')}`
            : `👉 ${nameOf(cur)}: send *roll* (or 🎲)`);
    }

    const shown = log.length > 12 ? ['…', ...log.slice(-12)] : log;
    await sendBoard(kaya, from, game, shown.join('\n'), quoted);

    if (game.phase === 'over') {
        for (const [k, g] of games) if (g === game) games.delete(k);
    }
}

// Runs one action (a human roll / move / start) without two actions overlapping
async function act(kaya, game, from, quoted, fn) {
    if (game.busy) return;
    game.busy = true;
    game.lastActive = Date.now();
    try {
        await continueGame(kaya, game, from, quoted, fn());
    } catch (err) {
        console.error('[LUDO] error:', err?.message || err);
    } finally {
        game.busy = false;
    }
}

function startLobbyGame(game, fillWithComputers) {
    if (fillWithComputers) {
        for (const color of LOBBY_COLORS[game.mode]) {
            if (!game.players.some(p => p.color === color)) game.players.push(cpu(color));
        }
    }
    game.players.sort((a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color));
    game.pawns = newPawns(game.players);
    game.phase = 'roll';
    game.turn = 0;
    game.sixes = 0;
    game.dice = null;
    return [`🎲 *LUDO* — ${game.players.map(nameOf).join(' · ')}`, 'Rules: a 6 brings a pawn out. 6, capture or arrival = extra turn. 🌟 squares are safe.'];
}

const MENU =
    '• `{p}ludo solo` — you vs 1 computer\n' +
    '• `{p}ludo solo3` — you vs 3 computers\n' +
    '• `{p}ludo 2p` — 2 players (the other one sends {p}ludo join)\n' +
    '• `{p}ludo 4p` — 4 players\n\n' +
    'During the game: send *roll* (or 🎲), then the pawn number (1-4).\n' +
    '`{p}ludo stop` ends the game · `{p}ludo board` shows it again.';

export default {
    name: 'ludo',
    description: 'Play Ludo with friends or against the computer',
    category: 'Games',

    async execute(kaya, mek, from, args, prefix) {
        const ownerId = getOwnerId(kaya);
        const k = gameKey(ownerId, from);
        const game = games.get(k);
        const sub = args[0]?.toLowerCase();

        try {
            // ---- new game
            if (['solo', 'solo3', '2p', '4p'].includes(sub)) {
                if (game) {
                    return await kaya.sendMessage(from, { text: errorBox(`A game is already running here.\nSend ${prefix}ludo stop to end it.`) }, { quoted: mek });
                }

                const g = { mode: sub, players: [], phase: 'lobby', host: idsOf(mek), lastActive: Date.now(), busy: false };
                games.set(k, g);

                if (sub === 'solo' || sub === 'solo3') {
                    g.players = sub === 'solo'
                        ? [human('red', mek), cpu('yellow')]
                        : [human('red', mek), cpu('green'), cpu('yellow'), cpu('blue')];
                    return await act(kaya, g, from, mek, () => startLobbyGame(g, false));
                }

                g.players = [human('red', mek)];
                return await kaya.sendMessage(from, {
                    text: boxMessage('LUDO', `Waiting for players (1/${LOBBY_COLORS[sub].length})\n${nameOf(g.players[0])}\n\nOthers: send *${prefix}ludo join*\nHost: *${prefix}ludo start* to fill the rest with computers.`, '🎲')
                }, { quoted: mek });
            }

            // ---- no game yet
            if (!sub && !game) {
                return await kaya.sendMessage(from, { text: boxMessage('LUDO — HOW DO YOU WANT TO PLAY?', MENU.replaceAll('{p}', prefix), '🎲') }, { quoted: mek });
            }
            if (!game) {
                return await kaya.sendMessage(from, { text: errorBox(`No game here. Start one with ${prefix}ludo`) }, { quoted: mek });
            }

            // ---- lobby
            if (game.phase === 'lobby') {
                if (sub === 'join') {
                    if (game.players.some(p => isPlayer(p, mek))) {
                        return await kaya.sendMessage(from, { text: errorBox('You are already in the game.') }, { quoted: mek });
                    }
                    const colors = LOBBY_COLORS[game.mode];
                    const free = colors.find(c => !game.players.some(p => p.color === c));
                    if (!free) return await kaya.sendMessage(from, { text: errorBox('The game is full.') }, { quoted: mek });

                    game.players.push(human(free, mek));
                    game.lastActive = Date.now();

                    if (game.players.length === colors.length) return await act(kaya, game, from, mek, () => startLobbyGame(game, false));
                    return await kaya.sendMessage(from, {
                        text: boxMessage('LUDO', `Waiting for players (${game.players.length}/${colors.length})\n${game.players.map(nameOf).join('\n')}`, '🎲')
                    }, { quoted: mek });
                }

                if (sub === 'start') {
                    if (!game.host.some(h => idsOf(mek).includes(h)) && !mek.key?.fromMe) {
                        return await kaya.sendMessage(from, { text: errorBox('Only the host can start.') }, { quoted: mek });
                    }
                    return await act(kaya, game, from, mek, () => startLobbyGame(game, true));
                }
            }

            // ---- stop
            if (sub === 'stop' || sub === 'end') {
                const isHost = game.host.some(h => idsOf(mek).includes(h));
                const admin = from.endsWith('@g.us') && await isGroupAdmin(kaya, from, mek.sender);
                if (!isHost && !admin && !mek.key?.fromMe) {
                    return await kaya.sendMessage(from, { text: errorBox('Only the host or a group admin can stop the game.') }, { quoted: mek });
                }
                games.delete(k);
                return await kaya.sendMessage(from, { text: boxMessage('LUDO', 'Game stopped.', '🛑') }, { quoted: mek });
            }

            // ---- board
            if (!sub || sub === 'board') {
                if (game.phase === 'lobby') {
                    return await kaya.sendMessage(from, { text: boxMessage('LUDO', `Waiting for players\n${game.players.map(nameOf).join('\n')}`, '🎲') }, { quoted: mek });
                }
                return await sendBoard(kaya, from, game, `Turn: ${nameOf(game.players[game.turn])}`, mek);
            }

            // ---- roll / move written as commands
            if (sub === 'roll' || sub === 'move') {
                return await this.play(kaya, mek, from, game, sub === 'roll' ? 'roll' : args[1]);
            }

            await kaya.sendMessage(from, { text: boxMessage('LUDO', MENU.replaceAll('{p}', prefix), '🎲') }, { quoted: mek });
        } catch (err) {
            console.error('❌ ludo error:', err);
            await kaya.sendMessage(from, { text: errorBox('Ludo error.') }, { quoted: mek }).catch(() => {});
        }
    },

    // A player's roll / pawn choice
    async play(kaya, mek, from, game, text) {
        if (game.phase !== 'roll' && game.phase !== 'move') return;
        const cur = game.players[game.turn];
        if (cur.kind !== 'human' || !isPlayer(cur, mek)) return;
        const word = String(text || '').trim().toLowerCase();

        if (game.phase === 'roll' && ROLL_WORDS.has(word)) {
            return await act(kaya, game, from, mek, () => rollTurn(game));
        }
        if (game.phase === 'move' && /^[1-4]$/.test(word) && game.moves.includes(Number(word) - 1)) {
            return await act(kaya, game, from, mek, () => chooseHuman(game, Number(word) - 1));
        }
    },

    // Called by case.js for every message: plain words ("roll", "2") during a game
    async hook(kaya, mek, from, body, ownerId) {
        const game = games.get(gameKey(getOwnerId(kaya), from));
        if (!game || game.busy || !body) return;
        await this.play(kaya, mek, from, game, body);
    }
};
