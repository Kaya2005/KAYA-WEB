
// ==================== commands/private.js ====================

import { setSetting } from '../setting.js';
import {
    successBox,
    errorBox,
    boxMessage
} from '../setting/theme.js';
import { getString } from '../setting/language.js';

// ==================== REPLY SYSTEM ====================

const pending = new Map();
const TTL = 10 * 60 * 1000;

function prune() {
    const now = Date.now();

    for (const [key, value] of pending) {
        if (value.expires < now) {
            pending.delete(key);
        }
    }
}

function getStanzaId(mek) {
    return (
        mek?.msg?.contextInfo?.stanzaId ||
        mek?.message?.extendedTextMessage?.contextInfo?.stanzaId ||
        mek?.message?.imageMessage?.contextInfo?.stanzaId ||
        mek?.message?.videoMessage?.contextInfo?.stanzaId ||
        mek?.message?.documentMessage?.contextInfo?.stanzaId ||
        mek?.message?.audioMessage?.contextInfo?.stanzaId ||
        mek?.message?.interactiveResponseMessage?.contextInfo?.stanzaId ||
        mek?.message?.templateButtonReplyMessage?.contextInfo?.stanzaId ||
        mek?.message?.buttonsResponseMessage?.contextInfo?.stanzaId ||
        null
    );
}

// ==================== SETTINGS ====================

function getBotId(kaya) {
    return kaya.user?.id
        ? kaya.user.id.split(':')[0].replace(/[^0-9]/g, '')
        : '';
}

function getAction(rawAction) {
    const actionMap = {
        on: 'on',
        yes: 'on',
        '1': 'on',

        off: 'off',
        no: 'off',
        '0': 'off'
    };

    return actionMap[rawAction?.toLowerCase()];
}

// ==================== APPLY ACTION ====================

async function applyAction(kaya, mek, from, action, botId) {
    const isPrivate = action === 'on';

    await setSetting(botId, 'privateMode', isPrivate);

    const statusText = isPrivate
        ? getString(botId, 'mode_on')
        : getString(botId, 'mode_off');

    const successText =
        `${getString(botId, 'privateSuccessText')} : *${statusText}*`;

    await kaya.sendMessage(
        from,
        {
            text: successBox(successText)
        },
        { quoted: mek }
    );
}

// ==================== COMMAND ====================

export default {
    name: 'private',
    description: 'Set this bot instance to private mode',
    category: 'Owner',
    ownerOnly: true,

    async execute(kaya, mek, from, args, prefix) {
        try {
            const botId = getBotId(kaya);
            const rawAction = args[0]?.toLowerCase();
            const action = getAction(rawAction);

            // ==================== MENU ====================

            if (!rawAction || !action) {
                prune();

                const usageContent =
                    `${getString(botId, 'privateUsageLabel')}:\n\n` +
                    `1. 🟢 ON\n` +
                    `2. 🔴 OFF\n\n` +
                    `Reply with 1 or 2.\n\n` +
                    `• \`${prefix}private on / yes\`\n` +
                    `• \`${prefix}private off / no\``;

                const sent = await kaya.sendMessage(
                    from,
                    {
                        text: boxMessage(
                            getString(botId, 'privateMenuTitle'),
                            usageContent,
                            '🔐'
                        )
                    },
                    { quoted: mek }
                );

                if (sent?.key?.id) {
                    pending.set(sent.key.id, {
                        from,
                        expires: Date.now() + TTL
                    });
                }

                return;
            }

            // ==================== DIRECT ACTION ====================

            await applyAction(
                kaya,
                mek,
                from,
                action,
                botId
            );

        } catch (err) {
            console.error('❌ private.js error:', err);

            const botId = getBotId(kaya);

            return await kaya.sendMessage(
                from,
                {
                    text: errorBox(
                        getString(botId, 'privateError')
                    )
                },
                { quoted: mek }
            );
        }
    },

    // ==================== HANDLE REPLY ====================

    async handleReply(kaya, mek, from, body) {
        try {
            prune();

            const stanzaId = getStanzaId(mek);

            if (!stanzaId) return false;

            const entry = pending.get(stanzaId);

            if (!entry) return false;

            if (entry.expires < Date.now()) {
                pending.delete(stanzaId);
                return false;
            }

            if (entry.from !== from) return false;

            const rawAction = body.trim();
            const action = getAction(rawAction);

            if (!action) {
                return false;
            }

            const botId = getBotId(kaya);

            // Owner verification
            const sender = mek.sender;

            if (!sender || sender.split('@')[0] !== botId) {
                const ownerJid = `${botId}@s.whatsapp.net`;

                if (sender !== ownerJid && !mek.key?.fromMe) {
                    return false;
                }
            }

            await applyAction(
                kaya,
                mek,
                from,
                action,
                botId
            );

            return true;

        } catch (err) {
            console.error('❌ private reply error:', err);
            return false;
        }
    }
};
