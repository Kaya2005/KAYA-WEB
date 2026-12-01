// ==================== commands/vv.js ====================
// WhatsApp removes the media key from a view-once message when you reply to it, so the
// quoted copy cannot be downloaded. The bot therefore saves view-once media WHEN IT ARRIVES
// (opt-in: .vv on) and .vv, used as a reply, sends the saved copy back.
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { getSetting, setSetting } from '../setting.js';
import { boxMessage, errorBox, successBox } from '../setting/theme.js';
import { getOwnerId } from '../lib/common.js';

const TTL = 60 * 60 * 1000;               // saved media is kept 1 hour
const MAX_ITEMS = 40;
const MAX_SIZE = 30 * 1024 * 1024;
const cache = new Map();                  // "owner:messageId" -> { file, kind, caption, mimetype, ts }
const events = { hook: 0, last: '' };     // shown by ".vv status" (no console needed)
const asked = new Set();                   // placeholders we already asked the phone to resend

setInterval(() => {
    const limit = Date.now() - TTL;
    for (const [key, item] of cache) {
        if (item.ts < limit || cache.size > MAX_ITEMS) {
            fs.promises.unlink(item.file).catch(() => {});
            cache.delete(key);
        }
    }
}, 10 * 60 * 1000).unref();

// Finds a view-once image / video / audio inside a message (wrapped or not)
function findViewOnce(message) {
    let m = message;
    let wrapped = false;
    for (let i = 0; i < 4; i++) {
        const viewOnce = m?.viewOnceMessage?.message || m?.viewOnceMessageV2?.message || m?.viewOnceMessageV2Extension?.message;
        const inner = viewOnce || m?.ephemeralMessage?.message;
        if (!inner) break;
        if (viewOnce) wrapped = true;
        m = inner;
    }
    for (const type of ['imageMessage', 'videoMessage', 'audioMessage']) {
        if (m?.[type] && (m[type].viewOnce || wrapped)) {
            return { kind: type.replace('Message', ''), msg: m[type] };
        }
    }
    return null;
}

async function download(msg, kind) {
    let buffer = Buffer.alloc(0);
    for await (const chunk of await downloadContentFromMessage(msg, kind)) {
        buffer = Buffer.concat([buffer, chunk]);
        if (buffer.length > MAX_SIZE) throw new Error('file too big');
    }
    return buffer;
}

async function send(kaya, from, mek, kind, buffer, caption, mimetype) {
    const content =
        kind === 'image' ? { image: buffer, caption } :
        kind === 'video' ? { video: buffer, caption } :
        { audio: buffer, mimetype: mimetype || 'audio/ogg; codecs=opus' };
    await kaya.sendMessage(from, content, { quoted: mek });
}

export default {
    name: 'vv',
    aliases: ['v1', 'once'],
    category: 'Tools',
    description: 'Saves and shows view-once photos, videos and audios',
    ownerOnly: true,

    async execute(kaya, mek, from, args, prefix) {
        const ownerId = getOwnerId(kaya);
        try {
            const action = args[0]?.toLowerCase();

            if (action === 'on' || action === 'off') {
                setSetting(ownerId, 'vvAuto', action === 'on');
                return await kaya.sendMessage(from, {
                    text: successBox(action === 'on'
                        ? 'View-once saving ON.\nNew view-once media is kept for 1 hour: reply to it with .vv'
                        : 'View-once saving OFF.')
                }, { quoted: mek });
            }

            if (action === 'status') {
                const ago = (t) => `${Math.round((Date.now() - t) / 1000)}s ago`;
                const content =
                    `• *Saving:* ${getSetting(ownerId, 'vvAuto', false) ? '✅ ON' : '❌ OFF'}\n` +
                    `• *Saved now:* ${[...cache.keys()].filter(k => k.startsWith(ownerId + ':')).length}\n` +
                    `• *Messages seen by the bot:* ${events.hook ? ago(events.hook) : 'NEVER (replace case.js and restart)'}\n` +
                    `• *Last view-once:* ${events.last || 'none received yet'}`;
                return await kaya.sendMessage(from, { text: boxMessage('VIEW ONCE STATUS', content, '📊') }, { quoted: mek });
            }

            const ctx = mek.msg?.contextInfo;
            const quoted = ctx?.quotedMessage;
            if (!quoted) {
                return await kaya.sendMessage(from, {
                    text: boxMessage('VIEW ONCE', `Reply to a view-once media with *${prefix}vv*\n\n• \`${prefix}vv on\` — save view-once media as it arrives\n• \`${prefix}vv off\`\n• \`${prefix}vv status\``, '👁️')
                }, { quoted: mek });
            }

            // 1) copy saved when the message arrived
            const saved = cache.get(`${ownerId}:${ctx.stanzaId}`);
            if (saved && fs.existsSync(saved.file)) {
                return await send(kaya, from, mek, saved.kind, fs.readFileSync(saved.file), saved.caption, saved.mimetype);
            }

            // 2) direct download (works only if WhatsApp kept the media key)
            const found = findViewOnce(quoted);
            if (found?.msg.mediaKey?.length) {
                const buffer = await download(found.msg, found.kind);
                return await send(kaya, from, mek, found.kind, buffer, found.msg.caption || '', found.msg.mimetype);
            }

            const enabled = getSetting(ownerId, 'vvAuto', false);
            await kaya.sendMessage(from, {
                text: errorBox(found
                    ? `WhatsApp removes the media when you reply to a view-once message.\n${enabled ? 'This one arrived before saving was active or has expired (1 hour).' : `Send ${prefix}vv on, then reply to the NEXT view-once media.`}`
                    : 'The quoted message is not a view-once media.')
            }, { quoted: mek });
        } catch (err) {
            console.error('❌ vv error:', err?.message || err);
            await kaya.sendMessage(from, { text: errorBox(`Unable to retrieve the media (${err?.message || 'error'}).`) }, { quoted: mek }).catch(() => {});
        }
    },

    // Called by case.js for every message: saves view-once media when it arrives
    async hook(kaya, mek) {
        events.hook = Date.now();
        if (mek.key?.fromMe || !mek.message) return;
        const ownerId = getOwnerId(kaya);
        if (!getSetting(ownerId, 'vvAuto', false)) return;

        const found = findViewOnce(mek.message);
        if (!found) {
            // Shows in ".vv status" what WhatsApp really delivers for a view-once message
            const keys = Object.keys(mek.message);
            if (keys.some(k => /placeholder|viewonce/i.test(k))) {
                events.last = `unrecognized: ${keys.join(', ')} (${new Date().toLocaleTimeString('en-GB')})`;

                // Linked devices only get a placeholder: ask the phone to send the real message
                if (keys.includes('placeholderMessage') && typeof kaya.requestPlaceholderResend === 'function' && !asked.has(mek.key.id)) {
                    asked.add(mek.key.id);
                    if (asked.size > 200) asked.delete(asked.values().next().value);
                    try {
                        await kaya.requestPlaceholderResend(mek.key);
                        events.last += ' -> resend requested';
                    } catch (e) {
                        events.last += ` -> resend failed: ${e?.message || e}`;
                    }
                }
            }
            return;
        }
        if (!found.msg.mediaKey?.length) {
            events.last = `${found.kind} received WITHOUT media key (${new Date().toLocaleTimeString('en-GB')})`;
            return;
        }
        if (Number(found.msg.fileLength?.toString() || 0) > MAX_SIZE) {
            events.last = `${found.kind} too big to save`;
            return;
        }

        try {
            const buffer = await download(found.msg, found.kind);
            const file = path.join(os.tmpdir(), `kaya_vv_${crypto.randomBytes(6).toString('hex')}`);
            fs.writeFileSync(file, buffer);
            cache.set(`${ownerId}:${mek.key.id}`, {
                file, kind: found.kind, caption: found.msg.caption || '', mimetype: found.msg.mimetype, ts: Date.now()
            });
            events.last = `${found.kind} SAVED (${new Date().toLocaleTimeString('en-GB')})`;
        } catch (err) {
            events.last = `ERROR while saving: ${err?.message || err}`;
            console.error('[VV] could not save view-once media:', err?.message || err);
        }
    }
};
