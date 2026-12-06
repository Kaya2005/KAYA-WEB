
// lib/ludo.js - Ludo rules (engine) and board drawing (SVG, no font needed)

export const COLORS = ['red', 'green', 'yellow', 'blue'];
export const HEX = {
    red: '#e53935',
    green: '#43a047',
    yellow: '#fbc02d',
    blue: '#1e88e5'
};

export const EMOJI = {
    red: '🔴',
    green: '🟢',
    yellow: '🟡',
    blue: '🔵'
};

export const FINISH = 57;

export const START_IDX = {
    red: 0,
    green: 13,
    yellow: 26,
    blue: 39
};

export const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Les 52 cases du parcours
const loop = [];
const add = (x, y) => loop.push([x, y]);

for (let x = 1; x <= 5; x++) add(x, 6);
for (let y = 5; y >= 0; y--) add(6, y);

add(7, 0);
add(8, 0);

for (let y = 1; y <= 5; y++) add(8, y);
for (let x = 9; x <= 14; x++) add(x, 6);

add(14, 7);
add(14, 8);

for (let x = 13; x >= 9; x--) add(x, 8);
for (let y = 9; y <= 14; y++) add(8, y);

add(7, 14);
add(6, 14);

for (let y = 13; y >= 9; y--) add(6, y);
for (let x = 5; x >= 0; x--) add(x, 8);

add(0, 7);
add(0, 6);

export const LOOP = loop;

const HOME = {
    red: [1, 2, 3, 4, 5].map(x => [x, 7]),
    green: [1, 2, 3, 4, 5].map(y => [7, y]),
    yellow: [13, 12, 11, 10, 9].map(x => [x, 7]),
    blue: [13, 12, 11, 10, 9].map(y => [7, y])
};

const BASE_ORIGIN = {
    red: [0, 0],
    green: [9, 0],
    yellow: [9, 9],
    blue: [0, 9]
};

const SPOTS = [
    [2, 2],
    [4, 2],
    [2, 4],
    [4, 4]
];

// ------------------------------------------------------------------
// Engine
// ------------------------------------------------------------------

export const cellOf = (color, p) =>
    (p >= 1 && p <= 51)
        ? (START_IDX[color] + p - 1) % 52
        : null;

export function newPawns(players) {
    const pawns = {};

    for (const p of players) {
        pawns[p.color] = [0, 0, 0, 0];
    }

    return pawns;
}

export function legalMoves(game, color, d) {
    const out = [];

    game.pawns[color].forEach((p, i) => {
        if (p === 0) {
            if (d === 6) out.push(i);
        } else if (p + d <= FINISH) {
            out.push(i);
        }
    });

    return out;
}

export function move(game, color, i, d) {
    const before = game.pawns[color][i];
    const after = before === 0 ? 1 : before + d;

    game.pawns[color][i] = after;

    const result = {
        from: before,
        to: after,
        leftBase: before === 0,
        finished: after === FINISH,
        captured: []
    };

    const cell = cellOf(color, after);

    if (cell !== null && !SAFE.has(cell)) {
        for (const other of game.players) {
            if (other.color === color) continue;

            game.pawns[other.color].forEach((op, oi) => {
                if (cellOf(other.color, op) === cell) {
                    game.pawns[other.color][oi] = 0;

                    result.captured.push({
                        color: other.color,
                        idx: oi
                    });
                }
            });
        }
    }

    return result;
}

// Stratégie de l'ordinateur
export function chooseMove(game, color, d, moves) {
    let best = moves[0];
    let bestScore = -Infinity;

    for (const i of moves) {
        const p = game.pawns[color][i];
        const np = p === 0 ? 1 : p + d;

        let score = np / 10;

        if (np === FINISH) score += 100;
        if (p === 0) score += 50;

        if (np >= 52 && np < FINISH) {
            score += 25;
        }

        const cell = cellOf(color, np);

        if (cell !== null) {
            if (SAFE.has(cell)) {
                score += 12;
            } else {
                for (const other of game.players) {
                    if (other.color === color) continue;

                    for (const op of game.pawns[other.color]) {
                        if (cellOf(other.color, op) === cell) {
                            score += 80 + op;
                        }
                    }
                }
            }
        }

        if (score > bestScore) {
            bestScore = score;
            best = i;
        }
    }

    return best;
}

// ------------------------------------------------------------------
// Drawing
// ------------------------------------------------------------------

function pawnXY(color, i, p) {
    if (p === 0) {
        const [ox, oy] = BASE_ORIGIN[color];
        const [sx, sy] = SPOTS[i];

        return [ox + sx, oy + sy];
    }

    if (p <= 51) {
        const [x, y] = LOOP[
            (START_IDX[color] + p - 1) % 52
        ];

        return [x + 0.5, y + 0.5];
    }

    if (p < FINISH) {
        const [x, y] = HOME[color][p - 52];

        return [x + 0.5, y + 0.5];
    }

    const off = {
        red: [-0.55, 0],
        green: [0, -0.55],
        yellow: [0.55, 0],
        blue: [0, 0.55]
    }[color];

    const spread = (i - 1.5) * 0.16;

    return [
        7.5 + off[0] + (off[0] === 0 ? spread : 0),
        7.5 + off[1] + (off[1] === 0 ? 0 : spread)
    ];
}

const DIGITS = {
    1: '1,3 3,1 3,9',
    2: '1,2 2,1 4,1 5,2 5,4 1,9 5,9',
    3: '1,1 5,1 3,4 5,6 5,8 4,9 2,9 1,8',
    4: '4,9 4,1 1,6 5,6'
};

function digit(n, cx, cy, s, color) {
    return `<g transform="translate(${(cx - 3 * s).toFixed(1)} ${(cy - 5 * s).toFixed(1)}) scale(${s})">` +
        `<polyline points="${DIGITS[n]}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

function star(cx, cy, R, r, fill) {
    const pts = [];

    for (let k = 0; k < 10; k++) {
        const rad = k % 2 === 0 ? R : r;
        const ang = -Math.PI / 2 + (k * Math.PI) / 5;

        pts.push(
            `${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`
        );
    }

    return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

const PIPS = {
    1: [[.5, .5]],
    2: [[.27, .27], [.73, .73]],
    3: [[.27, .27], [.5, .5], [.73, .73]],
    4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
    5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]],
    6: [[.27, .2], [.73, .2], [.27, .5], [.73, .5], [.27, .8], [.73, .8]]
};

export function renderSvg(game) {
    const C = 40;
    const M = 20;
    const W = 640;
    const H = 800;

    const X = x => M + x * C;
    const Y = y => M + y * C;

    const cur = game.players[game.turn];
    const o = [];

    o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);

    o.push(`<rect width="${W}" height="${H}" fill="#2a1c0b"/>`);

    o.push(`<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="26" fill="#3d2a12" stroke="#c9a24a" stroke-width="3"/>`);

    o.push(`<rect x="${M}" y="${M}" width="600" height="600" rx="10" fill="#fffaf0"/>`);

    // Bases
    for (const color of COLORS) {
        const [ox, oy] = BASE_ORIGIN[color];

        o.push(`<rect x="${X(ox)}" y="${Y(oy)}" width="${6 * C}" height="${6 * C}" fill="${HEX[color]}"/>`);

        o.push(`<rect x="${X(ox + 1)}" y="${Y(oy + 1)}" width="${4 * C}" height="${4 * C}" rx="8" fill="#fffdf5"/>`);

        for (const [sx, sy] of SPOTS) {
            o.push(`<circle cx="${X(ox + sx)}" cy="${Y(oy + sy)}" r="17" fill="#e8dfc4" stroke="#bfb287" stroke-width="2"/>`);
        }
    }

    // Cases du parcours
    const cellRect = (x, y, fill) =>
        `<rect x="${X(x)}" y="${Y(y)}" width="${C}" height="${C}" fill="${fill}" stroke="#cdbf9a" stroke-width="1"/>`;

    LOOP.forEach(([x, y]) =>
        o.push(cellRect(x, y, '#fffaf0'))
    );

    for (const color of COLORS) {
        HOME[color].forEach(([x, y]) =>
            o.push(cellRect(x, y, HEX[color]))
        );
    }

    for (const color of COLORS) {
        const [x, y] = LOOP[START_IDX[color]];
        o.push(cellRect(x, y, HEX[color]));
    }

    const starts = new Set(Object.values(START_IDX));

    for (const idx of SAFE) {
        const [x, y] = LOOP[idx];

        o.push(
            star(
                X(x) + C / 2,
                Y(y) + C / 2,
                13,
                5.5,
                starts.has(idx) ? '#ffffff' : '#9a8648'
            )
        );
    }

    // Centre
    const a = [X(6), Y(6)];
    const b = [X(9), Y(6)];
    const c = [X(9), Y(9)];
    const d = [X(6), Y(9)];
    const m = [X(7.5), Y(7.5)];

    const tri = (p1, p2, color) =>
        `<polygon points="${p1.join(',')} ${p2.join(',')} ${m.join(',')}" fill="${HEX[color]}"/>`;

    o.push(
        tri(a, d, 'red'),
        tri(a, b, 'green'),
        tri(b, c, 'yellow'),
        tri(d, c, 'blue')
    );

    // Pions
    const legal = game.phase === 'move' && game.moves
        ? new Set(game.moves)
        : new Set();

    const groups = new Map();

    for (const p of game.players) {
        game.pawns[p.color].forEach((pos, i) => {
            const [cx, cy] = pawnXY(p.color, i, pos);

            const key = pos === 0 || pos === FINISH
                ? `${p.color}${i}${pos}`
                : `${cx},${cy}`;

            if (!groups.has(key)) {
                groups.set(key, []);
            }

            groups.get(key).push({
                color: p.color,
                i,
                cx,
                cy
            });
        });
    }

    for (const list of groups.values()) {
        const n = list.length;

        list.forEach((pw, k) => {
            const scale = n > 1 ? 0.78 : 1;
            const off = n > 1 ? (k - (n - 1) / 2) * 15 : 0;

            const cx = X(pw.cx) + off;
            const cy = Y(pw.cy);
            const r = 15 * scale;

            const highlight =
                cur &&
                pw.color === cur.color &&
                legal.has(pw.i);

            if (highlight) {
                o.push(`<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="5 3"/>`);
            }

            o.push(`<circle cx="${cx}" cy="${cy + 2}" r="${r}" fill="#000" opacity=".25"/>`);

            o.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${HEX[pw.color]}" stroke="#1c1c1c" stroke-width="2.5"/>`);

            o.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.5"/>`);

            o.push(
                digit(
                    pw.i + 1,
                    cx,
                    cy,
                    1.25 * scale,
                    pw.color === 'yellow' ? '#1c1c1c' : '#ffffff'
                )
            );
        });
    }

    // Dé
    const dx = 36;
    const dy = 652;
    const ds = 110;

    o.push(`<rect x="${dx}" y="${dy}" width="${ds}" height="${ds}" rx="22" fill="#ffffff" stroke="${HEX[cur.color]}" stroke-width="7"/>`);

    for (const [px, py] of PIPS[game.dice] || []) {
        o.push(`<circle cx="${dx + px * ds}" cy="${dy + py * ds}" r="9" fill="#222"/>`);
    }

    // Joueurs
    game.players.forEach((p, i) => {
        const x = 170 + (i % 2) * 225;
        const y = 654 + Math.floor(i / 2) * 58;

        const active = i === game.turn;

        o.push(`<rect x="${x}" y="${y}" width="205" height="48" rx="12" fill="${HEX[p.color]}" opacity="${active ? 1 : 0.5}" ${active ? 'stroke="#ffffff" stroke-width="3"' : ''}/>`);
        
        if (p.kind === 'cpu') {
            o.push(`<rect x="${x + 14}" y="${y + 17}" width="15" height="15" rx="3" fill="#ffffff"/>`);
        } else {
            o.push(`<circle cx="${x + 22}" cy="${y + 24}" r="8" fill="#ffffff"/>`);
        }

        game.pawns[p.color].forEach((pos, k) => {
            o.push(`<circle cx="${x + 100 + k * 26}" cy="${y + 24}" r="8" fill="${pos === FINISH ? '#ffffff' : '#000000'}" opacity="${pos === FINISH ? 1 : 0.35}"/>`);
        });
    });

    o.push('</svg>');

    return o.join('');
}
