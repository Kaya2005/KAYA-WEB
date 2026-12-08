
import fs from 'fs';
import path from 'path';
import { getBotName, sendWithBotImage, BOT_VERSION } from '../setting/botAssets.js';
import { getSetting } from '../setting.js';
import checkAdminOrOwner from '../setting/checkAdminOrOwner.js';
import { toSmallCaps, boxMessage } from '../setting/theme.js';

// ==========================================
// ÉTAT : MENUS EN ATTENTE D'UNE RÉPONSE
// ==========================================

const pending = new Map();
const TTL = 10 * 60 * 1000;

function prune() {
    const now = Date.now();

    for (const [k, v] of pending) {
        if (v.expires < now) pending.delete(k);
    }
}

// ==========================================
// SMALL CAPS SANS ACCENTS
// ==========================================

const sc = (str) =>
    toSmallCaps(
        String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    );

// ==========================================
// BLOCS DE TEXTE
// ==========================================

function buildHeader({ name, prefix, totalCmds, botName }) {
    const content = [
        `👤 ${sc('user')} : ${name}`,
        `🔰 ${sc('prefix')} : ${prefix || '-'}`,
        `📚 ${sc('cmds')} : ${totalCmds}`,
        `⚡ ${sc('version')} : v${BOT_VERSION}`
    ].join('\n');

    return boxMessage(botName || 'menu', content, '🤖');
}

// ==========================================
// SOMMAIRE NUMÉROTÉ
// ==========================================

const num = (n) => String(n);

function buildIndexText({ cats }) {
    const lines = [`${num(0)} ❯ ${sc('all menu')}`];

    cats.forEach((cat, i) => {
        lines.push(`${num(i + 1)} ❯ ${sc(`${cat} menu`)}`);
    });

    return boxMessage('main menu', lines.join('\n'), '🗂️') +
        `\n\n💡 ${sc('reply with the number or use the selector below')}`;
}

// ==========================================
// BOUTON DE SÉLECTION DES CATÉGORIES
// ==========================================

function buildMenuButtons(cats) {
    const rows = [
        {
            id: 'MENU_CATEGORY_ALL',
            title: '📚 ALL MENU',
            description: 'Afficher toutes les commandes'
        }
    ];

    cats.forEach((cat) => {
        rows.push({
            id: `MENU_CATEGORY_${cat}`,
            title: `📂 ${cat}`,
            description: `Afficher les commandes ${cat}`
        });
    });

    return [{
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
            title: '🗂️ Select Category',
            sections: [{
                title: 'Kaya-MD Categories',
                rows
            }]
        })
    }];
}

// ==========================================
// ENVOYER LE SÉLECTEUR
// ==========================================

async function sendMenuSelector(kaya, from, mek, entry) {
    try {
        const sent = await kaya.sendMessage(from, {
            text: '👇 *Select a category to display its commands:*',
            footer: 'Kaya-MD',
            interactiveButtons: buildMenuButtons(entry.cats)
        }, { quoted: mek });

        if (sent?.key?.id) {
            prune();

            pending.set(sent.key.id, {
                ...entry,
                expires: Date.now() + TTL
            });
        }

        return sent;

    } catch (error) {
        console.error('❌ Menu selector error:', error?.message || error);
        return null;
    }
}

// ==========================================
// COMMANDES D'UNE CATÉGORIE
// ==========================================

function buildCategoryText({ cat, cmds = [], prefix }) {
    if (!cmds.length) return '';

    const lines = cmds.map(c => `❯ ${prefix}${c.toLowerCase()}`).join('\n');

    return boxMessage(`${cat} menu`, lines, '📂');
}

// ==========================================
// LECTURE DES COMMANDES PAR CATÉGORIE
// ==========================================

async function loadCategories() {
    const commandsDir = path.join(process.cwd(), 'commands');
    const categories = {};

    if (!fs.existsSync(commandsDir)) return categories;

    const files = fs.readdirSync(commandsDir).filter(f => f.endsWith('.js'));

    for (const file of files) {
        try {
            const cmd = await import(`file://${path.join(commandsDir, file)}`);
            const command = cmd.default || cmd;

            if (!command?.name) continue;

            const cat = (command.category || 'General').toUpperCase();

            if (!categories[cat]) categories[cat] = [];

            if (!categories[cat].includes(command.name.toLowerCase())) {
                categories[cat].push(command.name.toLowerCase());
            }

        } catch (e) {
            console.error(`Erreur lors du chargement de ${file} dans menu.js :`, e);
        }
    }

    return categories;
}

// ==========================================
// COMMANDE MENU
// ==========================================

export default {
    name: 'menu',
    category: 'General',
    description: 'Display the full list of commands.',

    // ======================================
    // .menu -> ENVOIE LE SOMMAIRE
    // ======================================

    async execute(kaya, mek, from, args, prefix) {
        try {
            const userId = mek.sender;
            const userNumber = userId.split('@')[0];
            const name = mek.pushName || userNumber;

            const ownerId = kaya.user?.id
                ? kaya.user.id.split(':')[0].replace(/[^0-9]/g, '')
                : userNumber;

            const botName = getBotName(ownerId);

            const categories = await loadCategories();

            const cats = Object.keys(categories).sort(
                (a, b) => categories[b].length - categories[a].length
            );

            const totalCmds = Object.values(categories).reduce(
                (a, b) => a + b.length,
                0
            );

            const caption =
                `${buildHeader({ name, prefix, totalCmds, botName })}\n\n` +
                `${buildIndexText({ cats })}`;

            const sent = await sendWithBotImage(
                kaya,
                from,
                ownerId,
                { caption },
                { quoted: mek }
            );

            const entry = {
                cats,
                categories,
                prefix,
                totalCmds,
                botName,
                from,
                expires: Date.now() + TTL
            };

            prune();

            if (sent?.key?.id) {
                pending.set(sent.key.id, entry);
            }

            // Envoyer le sélecteur après le menu principal
            await sendMenuSelector(kaya, from, mek, entry);

        } catch (err) {
            console.error('❌ Erreur dans menu.js :', err);

            await kaya.sendMessage(
                from,
                {
                    text: '⚠️ An error occurred while generating the menu.'
                },
                { quoted: mek }
            );
        }
    },

    // ======================================
    // RÉPONSE AU MENU
    // ======================================

    async handleReply(kaya, mek, from, body, ownerId) {
        try {
            const text = (body || '').trim();

            // Accepter les numéros ou les identifiants du sélecteur
            const isNumber = /^\d{1,3}$/.test(text);
            const isCategorySelection = text.startsWith('MENU_CATEGORY_');

            if (!isNumber && !isCategorySelection) return false;

            // ======================================
            // VÉRIFIER LE MESSAGE AUQUEL ON RÉPOND
            // ======================================

            const stanzaId =
                mek.msg?.contextInfo?.stanzaId ||
                mek.message?.extendedTextMessage?.contextInfo?.stanzaId;

            if (!stanzaId) return false;

            const entry = pending.get(stanzaId);

            if (!entry) return false;

            if (entry.expires < Date.now()) {
                pending.delete(stanzaId);
                return false;
            }

            if (entry.from !== from) return false;

            // ======================================
            // PERMISSIONS
            // ======================================

            const sender = mek.sender;
            const isGroup = from.endsWith('@g.us');

            if (getSetting(ownerId, `banned_${sender}`, false)) {
                return true;
            }

            if (!mek.key.fromMe) {
                const privateMode = getSetting(ownerId, 'privateMode', false);
                const blockInbox = getSetting(ownerId, 'blockInbox', false);

                if (privateMode || (blockInbox && !isGroup)) {
                    const status = await checkAdminOrOwner(
                        kaya,
                        from,
                        sender
                    );

                    const sudoList = getSetting(ownerId, 'sudo_list', []);

                    const isSudo =
                        Array.isArray(sudoList) &&
                        sudoList.includes(sender);

                    if (!status.isBotOwner && !isSudo) {
                        return true;
                    }
                }
            }

            // ======================================
            // RÉCUPÉRER LES DONNÉES
            // ======================================

            const {
                cats,
                categories,
                prefix,
                totalCmds,
                botName
            } = entry;

            const name = mek.pushName || sender.split('@')[0];

            let selectedCategory = null;
            let showAll = false;

            // ======================================
            // TRAITEMENT DU CHOIX
            // ======================================

            if (isCategorySelection) {
                const selected = text.replace('MENU_CATEGORY_', '');

                if (selected === 'ALL') {
                    showAll = true;
                } else if (cats.includes(selected)) {
                    selectedCategory = selected;
                } else {
                    return true;
                }

            } else {
                const n = parseInt(text, 10);

                if (n === 0) {
                    showAll = true;

                } else if (n >= 1 && n <= cats.length) {
                    selectedCategory = cats[n - 1];

                } else {
                    await kaya.sendMessage(
                        from,
                        {
                            text: `❌ Invalid number. Choose between 0 and ${cats.length}.`
                        },
                        { quoted: mek }
                    );

                    return true;
                }
            }

            // ======================================
            // CONSTRUIRE LE MENU
            // ======================================

            let caption;

            if (showAll) {
                const all = cats
                    .map(cat =>
                        buildCategoryText({
                            cat,
                            cmds: categories[cat],
                            prefix
                        })
                    )
                    .join('\n\n');

                caption =
                    `${buildHeader({
                        name,
                        prefix,
                        totalCmds,
                        botName
                    })}\n\n${all}`;

            } else {
                caption =
                    `${buildCategoryText({
                        cat: selectedCategory,
                        cmds: categories[selectedCategory],
                        prefix
                    })}\n\n↩️ ${sc('reply to the menu with another number or use the selector')}`;
            }

            // ======================================
            // ENVOI DU MENU
            // ======================================

            const sent = await sendWithBotImage(
                kaya,
                from,
                ownerId,
                { caption },
                { quoted: mek }
            );

            const newEntry = {
                ...entry,
                expires: Date.now() + TTL
            };

            if (sent?.key?.id) {
                prune();

                pending.set(sent.key.id, newEntry);
            }

            // Afficher à nouveau le sélecteur
            await sendMenuSelector(kaya, from, mek, newEntry);

            return true;

        } catch (error) {
            console.error('❌ Menu reply error:', error);
            return false;
        }
    }
};
