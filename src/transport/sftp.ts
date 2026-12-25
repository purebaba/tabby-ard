import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, posix } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import type { DesktopOptions } from '../profiles/options'

function pathArgument (path: string): string {
    // The sftp batch parser has its own quoting and glob rules.
    if (!path || /[\x00-\x1f"\\*?\[\]]/.test(path)) {
        throw new Error('This file path contains characters unsupported by SFTP batch mode.')
    }
    return '"' + (path.startsWith('-') ? './' + path : path) + '"'
}

function localArgument (path: string): string {
    return pathArgument(process.platform === 'win32' ? path.replaceAll('\\', '/') : path)
}

function runSftp (options: DesktopOptions, commands: string[], signal: AbortSignal): Promise<void> {
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(options.username)) {
        throw new Error('Set a macOS user name in the profile before transferring files.')
    }
    if (options.host.includes('@')) {
        throw new Error('Enter the Mac host without a user name in the address field.')
    }
    const host = options.host.includes(':') ? '[' + options.host + ']' : options.host
    const args = [
        '-oBatchMode=yes', '-oStrictHostKeyChecking=yes', '-oConnectTimeout=10', '-b', '-',
        '--', options.username + '@' + host,
    ]
    return new Promise((resolve, reject) => {
        const sftp = spawn('sftp', args, { signal, windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] })
        let stderr = ''
        sftp.stderr.setEncoding('utf8')
        sftp.stderr.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-2000) })
        sftp.stdin.on('error', () => { /* The process exit reports any SFTP failure. */ })
        sftp.once('error', reject)
        sftp.once('close', code => {
            if (code === 0) resolve()
            else reject(new Error(stderr.trim() || 'SFTP transfer failed.'))
        })
        sftp.stdin.end(commands.join('\n') + '\n')
    })
}

export async function uploadFiles (
    options: DesktopOptions, files: readonly File[], signal: AbortSignal,
): Promise<string> {
    const staging = await mkdtemp(join(tmpdir(), 'tabby-ard-upload-'))
    const folder = 'tabby-upload-' + basename(staging).slice('tabby-ard-upload-'.length)
    try {
        const commands = ['mkdir ' + pathArgument(folder)]
        const names = new Set<string>()
        for (const [index, file] of files.entries()) {
            if (file.name === '.' || file.name === '..' || file.name.includes('/') ||
                names.has(file.name.toLowerCase())) {
                throw new Error('Each dropped file must have a distinct file name.')
            }
            names.add(file.name.toLowerCase())
            const remote = pathArgument(folder + '/' + file.name)
            const local = join(staging, String(index))
            const stream = Readable.fromWeb(file.stream() as unknown as ReadableStream<Uint8Array>)
            await pipeline(stream, createWriteStream(local), { signal })
            commands.push('put ' + localArgument(local) + ' ' + remote)
        }
        await runSftp(options, commands, signal)
        return folder
    } finally {
        await rm(staging, { force: true, recursive: true })
    }
}

export async function downloadFile (
    options: DesktopOptions, remotePath: string, directory: string, signal: AbortSignal,
): Promise<string> {
    const name = posix.basename(remotePath)
    if (!name || name === '.' || name === '..' || remotePath.endsWith('/')) {
        throw new Error('Enter the path to a remote file.')
    }
    const remote = pathArgument(remotePath)
    const folder = await mkdtemp(join(directory, 'tabby-download-'))
    try {
        const local = join(folder, name)
        // A Mac filename may have characters Windows interprets as a path
        // separator, stream, device name, or normalized trailing dot.
        if (process.platform === 'win32' &&
            (/[<>:|]/.test(name) || /[. ]$/.test(name) || /^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(name))) {
            throw new Error('Rename this file on the Mac before downloading it to Windows.')
        }
        await runSftp(options, ['get ' + remote + ' ' + localArgument(local)], signal)
        return folder
    } catch (error) {
        await rm(folder, { force: true, recursive: true })
        throw error
    }
}
