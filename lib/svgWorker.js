
// lib/svgWorker.js - converts an SVG to PNG in a separate process

import sharp from 'sharp';

process.on('message', async ({ id, svg }) => {
    try {
        const buffer = await sharp(
            Buffer.from(svg),
            { density: 96 }
        )
        .png({
            compressionLevel: 6
        })
        .toBuffer();

        process.send({
            id,
            ok: true,
            buffer
        });

    } catch (error) {
        process.send({
            id,
            ok: false,
            error: error?.message || String(error)
        });
    }
});
