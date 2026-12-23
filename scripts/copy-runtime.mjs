import { access, cp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const upstream = join(root, 'vendor/noVNC-ARD')
const runtime = join(root, 'dist/runtime')

try {
    await Promise.all([
        access(join(upstream, 'ard/ard-patch.js')),
        access(join(upstream, 'noVNC/core/rfb.js')),
    ])
} catch {
    throw new Error('Initialize the engine sources with git submodule update --init --recursive')
}

async function copyNoVnc (destination) {
    await mkdir(join(destination, 'docs'), { recursive: true })
    await Promise.all(['core', 'vendor', 'LICENSE.txt', 'docs/LICENSE.MPL-2.0',
        'docs/LICENSE.BSD-2-Clause', 'docs/LICENSE.BSD-3-Clause',
    ].map(relativePath => cp(
        join(upstream, 'noVNC', relativePath),
        join(destination, relativePath),
        { recursive: true },
    )))
}

// Keep separate RFB modules: the ARD patch changes RFB.prototype on import.
const ard = join(runtime, 'ard')
await Promise.all([
    copyNoVnc(join(runtime, 'vnc', 'noVNC')),
    copyNoVnc(join(ard, 'noVNC')),
    cp(join(upstream, 'ard'), join(ard, 'ard'), {
        recursive: true,
        filter: path => !['tests', 'images'].includes(path.split(/[\\/]/).at(-1)),
    }),
    cp(join(upstream, 'LICENSE'), join(ard, 'LICENSE')),
    cp(join(root, 'src/engines/ard/runtime.mjs'), join(ard, 'index.mjs')),
])
