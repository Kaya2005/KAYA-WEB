
// lib/svg.js - client of the SVG -> PNG worker
// Started on demand, stopped when idle

import path from 'path';
import { fork } from 'child_process';
import { fileURLToPath } from 'url';

const WORKER_PATH = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    'svgWorker.js'
);

const TIMEOUT_MS = 20000;
const IDLE_MS = 5 * 60 * 1000;

let child = null;
let seq = 0;
let idleTimer = null;

const pending = new Map();

function startWorker() {
    child = fork(
        WORKER_PATH,
        [],
        {
            serialization: 'advanced',
            stdio: [
                'ignore',
                'inherit',
                'inherit',
                'ipc'
            ]
        }
    );

    child.on('message', (msg) => {
        const p = pending.get(msg.id);

        if (!p) return;

        pending.delete(msg.id);
        clearTimeout(p.timer);

        if (msg.ok) {
            p.resolve(Buffer.from(msg.buffer));
        } else {
            p.reject(new Error(msg.error));
        }
    });

    child.on('exit', () => {
        for (const [, p] of pending) {
            clearTimeout(p.timer);
            p.reject(new Error('SVG worker stopped'));
        }

        pending.clear();
        child = null;
    });

    child.on('error', (err) => {
        console.error(
            '[SVG] Worker error:',
            err.message
        );
    });
}

export function svgToPng(svg) {
    if (!child) {
        startWorker();
    }

    clearTimeout(idleTimer);

    idleTimer = setTimeout(() => {
        if (child && pending.size === 0) {
            child.kill('SIGTERM');
        }
    }, IDLE_MS);

    return new Promise((resolve, reject) => {
        const id = ++seq;

        const timer = setTimeout(() => {
            pending.delete(id);

            reject(
                new Error('SVG conversion timed out')
            );
        }, TIMEOUT_MS);

        pending.set(id, {
            resolve,
            reject,
            timer
        });

        child.send({
            id,
            svg
        });
    });
}
