
// ==================== commands/vv.js ====================

import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { usageBox, errorBox } from '../setting/theme.js';
import { getString } from '../setting/language.js';

// ==================== MESSAGE UNWRAPPER ====================

function unwrapMessage(message) {
    let current = message;

    while (current) {
        if (current.ephemeralMessage?.message) {
            current = current.ephemeralMessage.message;
            continue;
        }

        if (current.documentWithCaptionMessage?.message) {
            current = current.documentWithCaptionMessage.message;
            continue;
        }

        break;
    }

    return current;
}

// ==================== GET QUOTED MESSAGE ====================

function getQuotedMessage(mek) {
    return (
        mek?.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
        mek?.message?.imageMessage?.contextInfo?.quotedMessage ||
        mek?.message?.videoMessage?.contextInfo?.quotedMessage ||
        mek?.message?.documentMessage?.contextInfo?.quotedMessage ||
        mek?.msg?.contextInfo?.quotedMessage ||
        null
    );
}

// ==================== EXTRACT MEDIA ====================

function extractViewOnceMedia(mek) {
    const quoted = getQuotedMessage(mek);

    const candidates = [
        quoted,
        mek?.message
    ].filter(Boolean);

    for (const original of candidates) {
        const container = unwrapMessage(original);

        if (!container) continue;

        // View Once wrappers
        const viewOnce =
            container.viewOnceMessage?.message ||
            container.viewOnceMessageV2?.message ||
            container.viewOnceMessageV2Extension?.message;

        if (viewOnce) {
            const inner = unwrapMessage(viewOnce);

            if (inner?.imageMessage) {
                return {
                    mediaMsg: inner.imageMessage,
                    type: 'image'
                };
            }

            if (inner?.videoMessage) {
                return {
                    mediaMsg: inner.videoMessage,
                    type: 'video'
                };
            }
        }

        // Direct View Once flag
        if (container.imageMessage?.viewOnce) {
            return {
                mediaMsg: container.imageMessage,
                type: 'image'
            };
        }

        if (container.videoMessage?.viewOnce) {
            return {
                mediaMsg: container.videoMessage,
                type: 'video'
            };
        }

        // Normal image/video fallback
        if (container.imageMessage) {
            return {
                mediaMsg: container.imageMessage,
                type: 'image'
            };
        }

        if (container.videoMessage) {
            return {
                mediaMsg: container.videoMessage,
                type: 'video'
            };
        }
    }

    return null;
}

// ==================== STREAM TO BUFFER ====================

async function streamToBuffer(stream) {
    const chunks = [];

    for await (const chunk of stream) {
        chunks.push(
            Buffer.isBuffer(chunk)
                ? chunk
                : Buffer.from(chunk)
        );
    }

    return Buffer.concat(chunks);
}

// ==================== COMMAND ====================

export default {
    name: 'vv',
    aliases: ['viewonce', 'vo'],
    description: 'Open and resend a view-once photo or video',
    category: 'Tools',
    ownerOnly: false,

    async execute(kaya, mek, from, args, prefix) {
        const ownerId = kaya.user?.id
            ? kaya.user.id.split(':')[0].replace(/[^0-9]/g, '')
            : '';

        try {
            const extracted = extractViewOnceMedia(mek);

            if (!extracted) {
                return await kaya.sendMessage(from, {
                    text: usageBox(
                        prefix,
                        'vv',
                        '<reply to view-once media>'
                    )
                }, { quoted: mek });
            }

            const { mediaMsg, type } = extracted;

            if (!mediaMsg?.url && !mediaMsg?.directPath) {
                throw new Error('Media URL or directPath is missing');
            }

            const stream = await downloadContentFromMessage(
                mediaMsg,
                type
            );

            const buffer = await streamToBuffer(stream);

            if (!buffer || buffer.length === 0) {
                throw new Error('Downloaded media is empty');
            }

            const originalCaption = mediaMsg.caption?.trim();

            const caption = originalCaption
                ? `🔓 *View Once*\n\n${originalCaption}`
                : '🔓 *View Once*';

            if (type === 'image') {
                return await kaya.sendMessage(from, {
                    image: buffer,
                    caption
                }, { quoted: mek });
            }

            if (type === 'video') {
                return await kaya.sendMessage(from, {
                    video: buffer,
                    caption,
                    mimetype: mediaMsg.mimetype || 'video/mp4'
                }, { quoted: mek });
            }

        } catch (err) {
            console.error('❌ vv.js error:', err);

            let errMsg = 'Unable to retrieve the view-once media.';

            try {
                const translated = getString(ownerId, 'vvError');

                if (translated && translated !== 'vvError') {
                    errMsg = translated;
                }
            } catch {
                // Use default error message
            }

            return await kaya.sendMessage(from, {
                text: errorBox(errMsg)
            }, { quoted: mek });
        }
    }
};
