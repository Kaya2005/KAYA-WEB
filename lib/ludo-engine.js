// ==========================================
// FICHIER : lib/ludo-engine.js
// Moteur simple de LUDO (1 joueur contre ordinateur)
// ==========================================

export const ludoGames = new Map();

export const COLORS = {
    player: { name: "ROUGE", hex: "#e53935", start: 0 },
    bot: { name: "JAUNE", hex: "#fbc02d", start: 26 }
};

export function createGame(chatId, playerName = "Joueur") {
    const game = {
        chatId,
        playerName,
        turn: "player",
        dice: null,
        status: "playing",
        // -1 = pion dans la base ; 0..51 = piste ; 52..57 = arrivée
        pawns: {
            player: [-1, -1, -1, -1],
            bot: [-1, -1, -1, -1]
        },
        createdAt: Date.now()
    };
    ludoGames.set(chatId, game);
    return game;
}

export function rollDice(game) {
    if (!game || game.status !== "playing" || game.dice !== null) return null;
    game.dice = Math.floor(Math.random() * 6) + 1;
    return game.dice;
}

export function movablePawns(game, side) {
    if (!game || game.dice === null) return [];
    return game.pawns[side]
        .map((position, index) => ({ position, index }))
        .filter(({ position }) => {
            if (position === 57) return false;
            if (position === -1) return game.dice === 6;
            return position + game.dice <= 57;
        })
        .map(({ index }) => index);
}

export function movePawn(game, side, pawnIndex) {
    if (!game || game.dice === null) {
        return { ok: false, message: "Lance d'abord le dé." };
    }

    const allowed = movablePawns(game, side);
    if (!allowed.includes(pawnIndex)) {
        return { ok: false, message: "Ce pion ne peut pas avancer avec ce dé." };
    }

    const oldPosition = game.pawns[side][pawnIndex];
    const dice = game.dice;
    let captured = false;

    if (oldPosition === -1) {
        game.pawns[side][pawnIndex] = 0;
    } else {
        game.pawns[side][pawnIndex] += dice;
    }

    const newPosition = game.pawns[side][pawnIndex];

    // Capture uniquement sur la piste commune (0..51), hors cases de départ sûres.
    if (newPosition >= 0 && newPosition <= 51) {
        const globalCell = (COLORS[side].start + newPosition) % 52;
        const opponent = side === "player" ? "bot" : "player";
        for (let i = 0; i < 4; i++) {
            const op = game.pawns[opponent][i];
            if (op >= 0 && op <= 51) {
                const opponentCell = (COLORS[opponent].start + op) % 52;
                if (opponentCell === globalCell && ![0, 13, 26, 39].includes(globalCell)) {
                    game.pawns[opponent][i] = -1;
                    captured = true;
                }
            }
        }
    }

    game.dice = null;

    if (game.pawns[side].every(position => position === 57)) {
        game.status = side === "player" ? "won" : "lost";
    }

    return { ok: true, captured, finished: newPosition === 57 };
}

export function finishTurn(game, side, dice) {
    // Un 6, une capture ou l'arrivée donne un tour supplémentaire.
    if (dice === 6) return side;
    return side === "player" ? "bot" : "player";
}

export function getPawnStatus(position) {
    if (position === -1) return "Base";
    if (position === 57) return "Arrivé";
    if (position >= 52) return `Arrivée ${position - 51}/6`;
    return `Case ${position + 1}/52`;
}
