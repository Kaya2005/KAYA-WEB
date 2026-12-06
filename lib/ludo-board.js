// ==========================================
// FICHIER : lib/ludo-board.js
// Génération du plateau LUDO en PNG avec sharp
// ==========================================

import sharp from "sharp";
import { COLORS } from "./ludo-engine.js";

const TRACK = [
    [6,1],[6,2],[6,3],[6,4],[6,5],
    [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
    [0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],
    [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
    [7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],
    [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
    [14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],
    [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
    [7,0],[6,0]
];

const W = 720;
const CELL = 42;
const OFFSET = 45;

function rect(x, y, fill, stroke = "#ffffff", sw = 2, rx = 2) {
    return `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

function pawn(cx, cy, color, label) {
    return `<circle cx="${cx}" cy="${cy}" r="14" fill="${color}" stroke="#202020" stroke-width="3"/>
            <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">${label}</text>`;
}

export async function renderLudoBoard(game) {
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}">
    <rect width="720" height="720" fill="#f5f1e8"/>
    <rect x="45" y="45" width="252" height="252" fill="#e53935"/>
    <rect x="423" y="45" width="252" height="252" fill="#43a047"/>
    <rect x="45" y="423" width="252" height="252" fill="#1e88e5"/>
    <rect x="423" y="423" width="252" height="252" fill="#fbc02d"/>
    <rect x="95" y="95" width="152" height="152" rx="16" fill="#fff"/>
    <rect x="473" y="95" width="152" height="152" rx="16" fill="#fff"/>
    <rect x="95" y="473" width="152" height="152" rx="16" fill="#fff"/>
    <rect x="473" y="473" width="152" height="152" rx="16" fill="#fff"/>
    <text x="171" y="78" text-anchor="middle" font-size="24" font-weight="bold" fill="#fff">ROUGE</text>
    <text x="549" y="78" text-anchor="middle" font-size="24" font-weight="bold" fill="#fff">VERT</text>
    <text x="171" y="657" text-anchor="middle" font-size="24" font-weight="bold" fill="#fff">BLEU</text>
    <text x="549" y="657" text-anchor="middle" font-size="24" font-weight="bold" fill="#222">JAUNE</text>`;

    // Cases de la piste
    for (const [col, row] of TRACK) {
        const x = OFFSET + col * CELL;
        const y = OFFSET + row * CELL;
        svg += rect(x, y, "#fff", "#b8b2a5", 1, 0);
    }

    // Cases de départ colorées
    const starts = [
        { index: 0, color: COLORS.player.hex },
        { index: 26, color: COLORS.bot.hex }
    ];
    for (const item of starts) {
        const [col, row] = TRACK[item.index];
        svg += rect(OFFSET + col * CELL, OFFSET + row * CELL, item.color, "#333", 2, 0);
    }

    // Centre
    svg += `<path d="M360 297 L423 360 L360 423 L297 360 Z" fill="#fff" stroke="#333" stroke-width="2"/>
            <path d="M360 297 L360 360 L297 360 Z" fill="#e53935"/>
            <path d="M360 297 L423 360 L360 360 Z" fill="#43a047"/>
            <path d="M297 360 L360 360 L360 423 Z" fill="#1e88e5"/>
            <path d="M360 360 L423 360 L360 423 Z" fill="#fbc02d"/>`;

    // Pions dans les bases
    const homeSpots = {
        player: [[130,130],[212,130],[130,212],[212,212]],
        bot: [[508,508],[590,508],[508,590],[590,590]]
    };
    for (const side of ["player", "bot"]) {
        for (let i = 0; i < 4; i++) {
            const pos = game.pawns[side][i];
            if (pos === -1) {
                const [x, y] = homeSpots[side][i];
                svg += pawn(x, y, COLORS[side].hex, String(i + 1));
            } else if (pos <= 51) {
                const cell = (COLORS[side].start + pos) % 52;
                const [col, row] = TRACK[cell];
                const x = OFFSET + col * CELL + CELL / 2;
                const y = OFFSET + row * CELL + CELL / 2;
                svg += pawn(x + (i % 2 ? 7 : -7), y + (i > 1 ? 7 : -7), COLORS[side].hex, String(i + 1));
            } else {
                const x = side === "player" ? 330 : 390;
                const y = 330 + (i * 15);
                svg += pawn(x, y, COLORS[side].hex, String(i + 1));
            }
        }
    }

    const footer = `<text x="360" y="710" text-anchor="middle" font-size="18" fill="#333">KAYA BOT • LUDO</text>`;
    svg += footer + "</svg>";

    return sharp(Buffer.from(svg)).png().toBuffer();
}
