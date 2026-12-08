
import fs from 'fs';
import path from 'path';
import { getBotName, sendWithBotImage, BOT_VERSION } from '../setting/botAssets.js';
import { getSetting } from '../setting.js';
import checkAdminOrOwner from '../setting/checkAdminOrOwner.js';
import { toSmallCaps, boxMessage } from '../setting/theme.js';

// ==========================================
// MENUS EN ATTENTE
// ==========================================

const pending = new Map();
const TTL = 10 * 60 * 1000;

function prune() {
    const now = Date.now();

    for (const [key, value] of pending) {
        if (value.expires < now) pending.delete(key);
    }
}

// ==========================================
// CONSTRUCTION DU MENU PRINCIPAL
// ==========================================

function buildMainMenu({ name, prefix, totalCmds, botName, cats }) {
    const details = [
        `👤 ${toSmallCaps('user')} : ${name}`,
        `🔰 ${toSmallCaps('prefix')} : ${prefix || '-'}`,
        `📚 ${toSmallCaps('cmds')} : ${totalCmds}`,
        `⚡ ${toSmallCaps('version')} : v${BOT_VERSION}`
    ];

    const categories = [
        `📂 ${toSmallCaps('main menu')}`,
        ...cats.map((cat, index) =>
            `${index + 1} ❯ ${toSmallCaps(`${cat} menu`)}`
        )
    ];

    categories.splice(1, 0, `0 ❯ ${toSmallCaps('all menu')}`);

    const content = [
        ...details,
        '',
        ...categories,
        '',
        `Reply with a number (0-${cats.length}) .`
    ].join('\n');

    // Utilise ton thème sans emoji devant le nom du bot
    return boxMessage(botName || 'KAYA BOT', content, '').trimStart();
}

// ==========================================
// BOUTON DU MENU PRINCIPAL UNIQUEMENT
// ==========================================

function buildMenuButtons(cats) {
    const rows = [
        {
            id: 'MENU_CATEGORY_ALL',
            title: 'ALL MENU',
            description: 'Display all commands'
        }
    ];

    cats.forEach((cat) => {
        rows.push({
            id: `MENU_CATEGORY_${cat}`,
            title: cat,
            description: `Display ${cat} commands`
        });
    });

    // Plusieurs sections pour répartir les catégories
    const sections = [];

    for (let i = 0; i < rows.length; i += 10) {
        sections.push({
            title: i === 0 ? 'Kaya Bot Categories' : 'More Categories',
            rows: rows.slice(i, i + 10)
        });
    }

    return [{
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
            title: 'Select Category',
            sections
        })
    }];
}

// ==========================================
// COMMANDES D'UNE CATÉGORIE
// ==========================================

function buildCategoryText({ cat, cmds = [], prefix }) {
    if (!cmds.length) return '';

    const lines = cmds.map(command =>
        `❯ ${prefix}${command.toLowerCase()}`
    );

    const content = [
        ...lines,
        '',
        'Reply with a number to open another category.'
    ].join('\n');

    return boxMessage(`${cat} menu`, content, '📂');
}

// ==========================================
// CHARGEMENT DES CATÉGORIES
// ==========================================

async function loadCategories() {
    const commandsDir = path.join(process.cwd(), 'commands');
    const categories = {};

    if (!fs.existsSync(commandsDir)) return categories;

    const files = fs.readdirSync(commandsDir)
        .filter(file => file.endsWith('.js'));

    for (const file of files) {
        try {
            const filePath = path.join(commandsDir, file);
            const cmd = await import(`file://${filePath}`);
            const command = cmd.default || cmd;

            if (!command?.name) continue;

            const cat = (command.category || 'General').toUpperCase();

            if (!categories[cat]) {
                categories[cat] = [];
            }

            if (!categories[cat].includes(command.name.toLowerCase())) {
                categories[cat].push(command.name.toLowerCase());
            }

        } catch (error) {
            console.error(
                `Erreur lors du chargement de ${file} dans menu.js :`,
                error
            );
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
    // MENU PRINCIPAL AVEC BOUTON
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
                (total, commands) => total + commands.length,
                0
            );

            const caption = buildMainMenu({
                name,
                prefix,
                totalCmds,
                botName,
                cats
            });

            const entry = {
                cats,
                categories,
                prefix,
                totalCmds,
                botName,
                from,
                expires: Date.now() + TTL
            };

            // Bouton uniquement sur le menu principal
            const sent = await sendWithBotImage(
                kaya,
                from,
                ownerId,
                {
                    caption,
                    footer: 'Kaya-MD',
                    interactiveButtons: buildMenuButtons(cats)
                },
                { quoted: mek }
            );

            if (sent?.key?.id) {
                prune();
                pending.set(sent.key.id, entry);
            }

        } catch (error) {
            console.error('❌ Erreur dans menu.js :', error);

            await kaya.sendMessage(
                from,
                {
                    text: boxMessage(
                        'error',
                        'An error occurred while generating the menu.',
                        '❌'
                    )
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

            const isNumber = /^\d{1,3}$/.test(text);
            const isCategorySelection = text.startsWith('MENU_CATEGORY_');

            if (!isNumber && !isCategorySelection) return false;

            // ======================================
            // IDENTIFIER LE MENU D'ORIGINE
            // ======================================

            const stanzaId =
                mek.msg?.contextInfo?.stanzaId ||
                mek.message?.extendedTextMessage?.contextInfo?.stanzaId ||
                mek.message?.interactiveResponseMessage?.contextInfo?.stanzaId ||
                mek.message?.templateButtonReplyMessage?.contextInfo?.stanzaId ||
                mek.message?.buttonsResponseMessage?.contextInfo?.stanzaId;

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
            // DONNÉES DU MENU
            // ======================================

            const {
                cats,
                categories,
                prefix,
                totalCmds,
                botName
            } = entry;

            let selectedCategory = null;
            let showAll = false;

            // ======================================
            // TRAITEMENT DE LA SÉLECTION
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
                const number = parseInt(text, 10);

                if (number === 0) {
                    showAll = true;

                } else if (number >= 1 && number <= cats.length) {
                    selectedCategory = cats[number - 1];

                } else {
                    await kaya.sendMessage(
                        from,
                        {
                            text: boxMessage(
                                'error',
                                `Choose a number between 0 and ${cats.length}.`,
                                '❌'
                            )
                        },
                        { quoted: mek }
                    );

                    return true;
                }
            }

            // ======================================
            // CONSTRUIRE LE CONTENU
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
                    .filter(Boolean)
                    .join('\n\n');

                caption = [
                    boxMessage(
                        botName || 'KAYA BOT',
                        [
                            `👤 ${toSmallCaps('user')} : ${mek.pushName || sender.split('@')[0]}`,
                            `🔰 ${toSmallCaps('prefix')} : ${prefix || '-'}`,
                            `📚 ${toSmallCaps('cmds')} : ${totalCmds}`,
                            `⚡ ${toSmallCaps('version')} : v${BOT_VERSION}`
                        ].join('\n'),
                        ''
                    ).trimStart(),
                    '',
                    all
                ].join('\n');

            } else {
                caption = buildCategoryText({
                    cat: selectedCategory,
                    cmds: categories[selectedCategory],
                    prefix
                });
            }

            // ======================================
            // ENVOI SANS BOUTON
            // ======================================

            const sent = await sendWithBotImage(
                kaya,
                from,
                ownerId,
                { caption },
                { quoted: mek }
            );

            // Garder la possibilité de répondre par numéro
            const newEntry = {
                ...entry,
                expires: Date.now() + TTL
            };

            if (sent?.key?.id) {
                prune();
                pending.set(sent.key.id, newEntry);
            }

            return true;

        } catch (error) {
            console.error('❌ Menu reply error:', error);
            return false;
        }
    }
};
