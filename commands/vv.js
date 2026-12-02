// commands/vv.js
// Opens view-once photos / videos / voice notes.
//
// Each user enables it for his own bot with ".vv on" (and ".vv off" to stop).
//
// WhatsApp removes the media link from a quoted view-once message, so replying
// to it is not enough to download it. The hook below saves each view-once media
// in memory (30 min) the moment it arrives; ".vv" then finds it by the message you reply to.
import { downloadContentFromMessage, getContentType } from '@whiskeysockets/baileys';
import { getSetting, setSetting } from '../setting.js';
import { boxMessage, errorBox, successBox } from '../setting/theme.js';

const TTL = 30 * 60 * 1000;                 // saved media is kept 30 minutes
const MAX_TOTAL = 150 * 1024 * 1024;        // memory cap: 150 MB
const MAX_ITEM = {
    image: 15 * 1024 * 1024,
    video: 40 * 1024 * 1024,
    audio: 10 * 1024 * 1024
};

const saved = new Map();       // "owner:messageId" -> { buffer, kind, caption, mimetype, ptt, ts }
const pending = new Set();     // downloads in progress
let totalBytes = 0;

const getOwnerId = (kaya) =>
    kaya.user?.id ? kaya.user.id.split(':')[0].replace(/[^0-9]/g, '') : '';

// ------------------------------------------------------------------
// Memory store
// ------------------------------------------------------------------
function removeSaved(key) {
    const entry = saved.get(key);
    if (!entry) return;
    totalBytes -= entry.buffer.length;
    saved.delete(key);
}

function cleanStore() {
    const now = Date.now();
    for (const [key, entry] of saved) {
        if (now - entry.ts > TTL) removeSaved(key);
    }
    while (totalBytes > MAX_TOTAL && saved.size) {
        removeSaved(saved.keys().next().value);
    }
}

// ------------------------------------------------------------------
// Message helpers
// ------------------------------------------------------------------

// Removes the wrappers around a message and tells if it was a view-once wrapper
function unwrap(m) {
    let viewOnce = false;
    for (let i = 0; i < 5; i++) {
        const vo =
            m?.viewOnceMessage?.message ||
            m?.viewOnceMessageV2?.message ||
            m?.viewOnceMessageV2Extension?.message;
        if (vo) { viewOnce = true; m = vo; continue; }

        const inner =
            m?.ephemeralMessage?.message ||
            m?.documentWithCaptionMessage?.message;
        if (!inner) break;
        m = inner;
    }
    return { m, viewOnce };
}

function findMedia(m) {
    if (m?.imageMessage) return { kind: 'image', msg: m.imageMessage };
    if (m?.videoMessage) return { kind: 'video', msg: m.videoMessage };
    if (m?.audioMessage) return { kind: 'audio', msg: m.audioMessage };
    return null;
}

// contextInfo of the message (holds the quoted message and its id)
function getContext(mek) {
    const { m } = unwrap(mek.message);
    const type = getContentType(m);
    return m?.[type]?.contextInfo || null;
}

async function download(msg, kind) {
    const stream = await downloadContentFromMessage(msg, kind);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks);
}

async function sendMedia(kaya, target, entry, mek) {
    if (entry.kind === 'image') {
        return kaya.sendMessage(target, { image: entry.buffer, caption: entry.caption || '' }, { quoted: mek });
    }
    if (entry.kind === 'video') {
        return kaya.sendMessage(target, { video: entry.buffer, caption: entry.caption || '' }, { quoted: mek });
    }
    return kaya.sendMessage(target, {
        audio: entry.buffer,
        mimetype: entry.mimetype || 'audio/ogg; codecs=opus',
        ptt: Boolean(entry.ptt)
    }, { quoted: mek });
}

export default {
    name: 'vv',
    aliases: ['viewonce', 'readviewonce', 'rvo'],
    description: '👁️ Open a view-once photo, video or voice note',
    category: 'Tools',
    ownerOnly: true,

    // Called by case.js for every message: saves view-once media as soon as it arrives
    async hook(kaya, mek) {
        try {
            if (!mek?.message || !mek.key?.id) return;

            const { m, viewOnce } = unwrap(mek.message);
            const media = findMedia(m);
            if (!media) return;
            if (!viewOnce && !media.msg.viewOnce) return;

            // Only saved when the owner of this bot enabled it with ".vv on"
            if (!getSetting(getOwnerId(kaya), 'vv', false)) return;

            if (Number(media.msg.fileLength || 0) > MAX_ITEM[media.kind]) return;

            const key = `${getOwnerId(kaya)}:${mek.key.id}`;
            if (saved.has(key) || pending.has(key)) return;

            pending.add(key);

            // No await: the message is processed normally while the media downloads
            download(media.msg, media.kind)
                .then(buffer => {
                    if (!buffer.length || buffer.length > MAX_ITEM[media.kind]) return;

                    saved.set(key, {
                        buffer,
                        kind: media.kind,
                        caption: media.msg.caption || '',
                        mimetype: media.msg.mimetype,
                        ptt: media.msg.ptt,
                        ts: Date.now()
                    });
                    totalBytes += buffer.length;
                    cleanStore();
                })
                .catch(() => {})
                .finally(() => pending.delete(key));

        } catch {}
    },

    async execute(kaya, mek, from, args, prefix) {
        try {
            const owner = getOwnerId(kaya);
            const action = args[0]?.toLowerCase();

            // .vv on / .vv off
            if (action === 'on') {
                await setSetting(owner, 'vv', true);
                return await kaya.sendMessage(from, {
                    text: successBox(`View-once saving enabled.\n\nFrom now on, view-once media you receive is kept for 30 minutes.\nReply to one with ${prefix}vv to open it (${prefix}vv me for your private chat).`)
                }, { quoted: mek });
            }

            if (action === 'off') {
                await setSetting(owner, 'vv', false);

                // Forget everything already saved for this bot
                for (const key of [...saved.keys()]) {
                    if (key.startsWith(`${owner}:`)) removeSaved(key);
                }

                return await kaya.sendMessage(from, {
                    text: boxMessage('VIEW ONCE', 'View-once saving disabled. Saved media was deleted.', '❌')
                }, { quoted: mek });
            }

            if (!getSetting(owner, 'vv', false)) {
                return await kaya.sendMessage(from, {
                    text: errorBox(`View-once opening is OFF.\nEnable it first with ${prefix}vv on`)
                }, { quoted: mek });
            }

            const ctx = getContext(mek);
            const quotedId = ctx?.stanzaId;

            if (!ctx?.quotedMessage || !quotedId) {
                return await kaya.sendMessage(from, {
                    text: errorBox(`Reply to a view-once photo, video or voice note with ${prefix}vv\n\nTo receive it in your private chat: ${prefix}vv me\nTo disable: ${prefix}vv off`)
                }, { quoted: mek });
            }

            // ".vv me" sends the result to your own private chat instead of the current chat
            const toMe = ['me', 'dm', 'pv'].includes(args[0]?.toLowerCase());
            const target = toMe ? `${owner}@s.whatsapp.net` : from;

            // 1) Media saved when it arrived
            let entry = saved.get(`${owner}:${quotedId}`);

            // 2) Fallback: direct download (works only if WhatsApp kept the media link)
            if (!entry) {
                const { m } = unwrap(ctx.quotedMessage);
                const media = findMedia(m);

                if (media) {
                    try {
                        const buffer = await download(media.msg, media.kind);
                        if (buffer.length) {
                            entry = {
                                buffer,
                                kind: media.kind,
                                caption: media.msg.caption || '',
                                mimetype: media.msg.mimetype,
                                ptt: media.msg.ptt
                            };
                        }
                    } catch {}
                }
            }

            if (!entry) {
                return await kaya.sendMessage(from, {
                    text: errorBox(
                        'This view-once media was not saved.\n\n' +
                        '• The bot only saves view-once media received while it is online (kept 30 minutes).\n' +
                        '• Send a new one and reply with ' + prefix + 'vv'
                    )
                }, { quoted: mek });
            }

            await sendMedia(kaya, target, entry, mek);

        } catch (err) {
            console.error('❌ VV error:', err?.message || err);
            await kaya.sendMessage(from, {
                text: errorBox(`Could not open this media.\n${err?.message || ''}`.trim())
            }, { quoted: mek }).catch(() => {});
        }
    }
};
