
import yts from 'yt-search';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';

import { errorBox, usageBox } from '../setting/theme.js';

const execFileAsync = promisify(execFile);

export default {
    name: 'play',
    description: 'Download song from YouTube',
    category: 'Download',

    async execute(kaya, mek, from, args, prefix) {
        let audioPath;

        try {
            if (!args.length) {
                return await kaya.sendMessage(
                    from,
                    { text: usageBox(prefix, 'play', '<song name>') },
                    { quoted: mek }
                );
            }

            const query = args.join(' ').trim();

            await kaya.sendMessage(from, {
                react: { text: '🔎', key: mek.key }
            });

            let video;

            if (/youtube\.com|youtu\.be/.test(query)) {
                video = {
                    url: query,
                    title: 'YouTube Audio'
                };
            } else {
                const search = await yts(query);

                if (!search.videos.length) {
                    return await kaya.sendMessage(
                        from,
                        { text: errorBox('NO RESULTS FOUND.') },
                        { quoted: mek }
                    );
                }

                video = search.videos[0];
            }

            const tempDir = fs.mkdtempSync(
                path.join(os.tmpdir(), 'kaya-play-')
            );

            audioPath = path.join(tempDir, 'audio.mp3');

            await kaya.sendMessage(from, {
                text: `🎵 *YOUTUBE AUDIO*\n\n` +
                    `• Title: ${video.title}\n` +
                    `• Duration: ${video.timestamp || 'Unknown'}\n\n` +
                    `⏳ Downloading audio in progress...\n` +
                    `🔗 Connect: t.me/kaya243`
            }, { quoted: mek });

            // Download audio and convert to MP3
            await execFileAsync('yt-dlp', [
                '--no-playlist',
                '-f', 'bestaudio/best',
                '-x',
                '--audio-format', 'mp3',
                '--audio-quality', '128K',
                '-o', audioPath,
                video.url
            ], {
                timeout: 180000,
                maxBuffer: 10 * 1024 * 1024
            });

            if (!fs.existsSync(audioPath)) {
                throw new Error('Audio file was not created.');
            }

            const stats = fs.statSync(audioPath);

            if (stats.size === 0) {
                throw new Error('Downloaded audio is empty.');
            }

            await kaya.sendMessage(from, {
                audio: fs.readFileSync(audioPath),
                mimetype: 'audio/mpeg',
                fileName: `${video.title.replace(/[^a-zA-Z0-9-_]/g, '_')}.mp3`,
                ptt: false
            }, { quoted: mek });

            await kaya.sendMessage(from, {
                react: { text: '✅', key: mek.key }
            });

        } catch (error) {
            console.error('❌ PLAY ERROR:', error);

            await kaya.sendMessage(from, {
                text: errorBox(
                    `DOWNLOAD FAILED.\n${error.message.slice(0, 300)}`
                )
            }, { quoted: mek });

            await kaya.sendMessage(from, {
                react: { text: '❌', key: mek.key }
            });

        } finally {
            if (audioPath) {
                try {
                    fs.rmSync(path.dirname(audioPath), {
                        recursive: true,
                        force: true
                    });
                } catch (e) {
                    console.error('PLAY CLEANUP ERROR:', e);
                }
            }
        }
    }
};
