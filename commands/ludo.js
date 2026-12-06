// ==========================================
// FICHIER : commands/ludo.js
// LUDO solo contre l'ordinateur pour KAYA BOT
// ==========================================

import {
    ludoGames,
    createGame,
    rollDice,
    movablePawns,
    movePawn,
    finishTurn,
    getPawnStatus
} from "../lib/ludo-engine.js";

import { renderLudoBoard } from "../lib/ludo-board.js";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function buttonsForTurn(game) {
    if (game.status !== "playing") return [];
    if (game.turn === "player" && game.dice === null) {
        return [
            { buttonId: ".ludo roll", buttonText: { displayText: "🎲 Lancer le dé" }, type: 1 },
            { buttonId: ".ludo board", buttonText: { displayText: "♟️ Voir le plateau" }, type: 1 },
            { buttonId: ".ludo stop", buttonText: { displayText: "⛔ Quitter" }, type: 1 }
        ];
    }

    if (game.turn === "player" && game.dice !== null) {
        const choices = movablePawns(game, "player");
        return [
            ...choices.slice(0, 3).map(index => ({
                buttonId: `.ludo move ${index + 1}`,
                buttonText: { displayText: `Pion ${index + 1}` },
                type: 1
            })),
            ...(choices.length > 3 ? [{
                buttonId: `.ludo move ${choices[3] + 1}`,
                buttonText: { displayText: "Pion 4" },
                type: 1
            }] : []),
            { buttonId: ".ludo board", buttonText: { displayText: "Voir le plateau" }, type: 1 }
        ];
    }
    return [];
}

async function sendBoard(sock, chat, game, caption = "") {
    const image = await renderLudoBoard(game);
    await sock.sendMessage(chat, {
        image,
        caption: `${caption || "🎲 *KAYA LUDO — Solo contre ordinateur*"}\n\n` +
            `Tour : ${game.turn === "player" ? "🔴 Toi" : "🟡 Ordinateur"}\n` +
            `Dé : ${game.dice ?? "—"}\n` +
            `Tes pions : ${game.pawns.player.map((p, i) => `${i + 1}:${getPawnStatus(p)}`).join(" | ")}`
    });
}

async function sendControls(sock, chat, game, text) {
    const buttons = buttonsForTurn(game);
    if (buttons.length) {
        await sock.sendMessage(chat, {
            text,
            footer: "KAYA BOT • LUDO",
            buttons,
            headerType: 1
        });
    } else {
        await sock.sendMessage(chat, { text });
    }
}

async function playComputer(sock, chat, game) {
    await sleep(1200);
    const dice = rollDice(game);
    if (!dice) return;

    await sendBoard(sock, chat, game, `🟡 L'ordinateur lance le dé : *${dice}*`);
    const choices = movablePawns(game, "bot");

    if (choices.length) {
        const chosen = choices[Math.floor(Math.random() * choices.length)];
        const result = movePawn(game, "bot", chosen);
        if (game.status === "lost") {
            await sendBoard(sock, chat, game, "🏆 L'ordinateur a gagné !");
            ludoGames.delete(chat);
            return;
        }
        const next = finishTurn(game, "bot", dice);
        game.turn = result.captured || next === "bot" ? "bot" : "player";
        await sendBoard(sock, chat, game, `🟡 L'ordinateur déplace son pion ${chosen + 1}${result.captured ? " et capture un de tes pions !" : "."}`);
    } else {
        game.dice = null;
        game.turn = dice === 6 ? "bot" : "player";
        await sendControls(sock, chat, game, "🟡 L'ordinateur ne peut pas jouer.");
    }

    if (game.status === "playing" && game.turn === "bot") {
        await playComputer(sock, chat, game);
    } else if (game.status === "playing") {
        await sendControls(sock, chat, game, "🔴 À toi ! Appuie sur le bouton pour lancer le dé.");
    }
}

export default {
    name: "ludo",
    aliases: ["ludo"],
    description: "Jouer au LUDO contre l'ordinateur",

    async execute(sock, mek, chat, args) {
        const action = (args[0] || "").toLowerCase();

        if (action === "stop" || action === "quit" || action === "exit") {
            if (!ludoGames.has(chat)) {
                return sock.sendMessage(chat, { text: "Tu n'as pas de partie LUDO en cours." });
            }
            ludoGames.delete(chat);
            return sock.sendMessage(chat, { text: "⛔ Partie LUDO arrêtée." });
        }

        if (action === "solo" || action === "start" || action === "new") {
            const game = createGame(chat, mek.pushName || "Joueur");
            await sendBoard(sock, chat, game, "🎲 *Nouvelle partie LUDO !* Tu joues 🔴 contre l'ordinateur 🟡.");
            return sendControls(sock, chat, game, "🔴 C'est ton tour. Appuie sur *Lancer le dé*.");
        }

        const game = ludoGames.get(chat);
        if (!game) {
            return sock.sendMessage(chat, {
                text: "🎲 *KAYA LUDO*\n\nPour commencer une partie, envoie : *.ludo solo*"
            });
        }

        if (action === "board") {
            await sendBoard(sock, chat, game);
            return sendControls(sock, chat, game, "Voici le plateau.");
        }

        if (action === "roll" || action === "dice") {
            if (game.turn !== "player") {
                return sock.sendMessage(chat, { text: "Attends que l'ordinateur termine son tour." });
            }
            const dice = rollDice(game);
            if (!dice) {
                return sock.sendMessage(chat, { text: "Tu as déjà lancé le dé. Choisis un pion." });
            }

            const choices = movablePawns(game, "player");
            await sendBoard(sock, chat, game, `🎲 Tu as obtenu *${dice}* !`);

            if (!choices.length) {
                game.dice = null;
                game.turn = dice === 6 ? "player" : "bot";
                if (game.turn === "bot") return playComputer(sock, chat, game);
                return sendControls(sock, chat, game, "Aucun pion ne peut avancer. Tu rejoues parce que tu as fait 6.");
            }

            return sendControls(
                sock,
                chat,
                game,
                `Choisis le pion à déplacer : ${choices.map(i => `*${i + 1}*`).join(", ")}.`
            );
        }

        if (action === "move") {
            const pawnNumber = Number(args[1]);
            if (!Number.isInteger(pawnNumber) || pawnNumber < 1 || pawnNumber > 4) {
                return sock.sendMessage(chat, { text: "Indique un pion entre 1 et 4." });
            }
            if (game.turn !== "player") {
                return sock.sendMessage(chat, { text: "Ce n'est pas ton tour." });
            }

            const diceUsed = game.dice;
            const result = movePawn(game, "player", pawnNumber - 1);
            if (!result.ok) {
                return sock.sendMessage(chat, { text: result.message });
            }

            if (game.status === "won") {
                await sendBoard(sock, chat, game, "🏆 *BRAVO ! TU AS GAGNÉ !*");
                ludoGames.delete(chat);
                return;
            }

            const next = finishTurn(game, "player", diceUsed);
            game.turn = result.captured || result.finished || next === "player" ? "player" : "bot";

            await sendBoard(sock, chat, game, `🔴 Tu as déplacé le pion ${pawnNumber}${result.captured ? " et capturé un pion adverse !" : "."}`);

            if (game.turn === "player") {
                return sendControls(sock, chat, game, "⭐ Tu rejoues ! Appuie sur *Lancer le dé*.");
            }
            return playComputer(sock, chat, game);
        }

        return sock.sendMessage(chat, {
            text: "Commandes :\n*.ludo solo* — nouvelle partie\n*.ludo board* — voir le plateau\n*.ludo stop* — arrêter"
        });
    }
};
