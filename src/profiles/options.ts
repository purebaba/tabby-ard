import { isIP } from 'node:net'

export const ARD_PROFILE_TYPE = 'ard'
export const DEFAULT_PORT = 5900
export type ArdQuality = 'adaptive' | 'millions'

export interface DesktopOptions {
    host: string
    port: number
    username: string
    protocol: 'ard' | 'vnc'
    display: 'share' | 'virtual'
    virtualResolution: 'window' | '1080p' | 'server'
    ardQuality: ArdQuality
    reverseScroll: boolean
    windowsCtrlAsCommand: boolean
    syncClipboard: boolean
    sftpFiles: boolean
    viewOnly: boolean
}

export const desktopDefaults: DesktopOptions = {
    host: '',
    port: DEFAULT_PORT,
    username: '',
    protocol: 'ard',
    display: 'share',
    virtualResolution: 'window',
    ardQuality: 'adaptive',
    reverseScroll: false,
    windowsCtrlAsCommand: process.platform === 'win32',
    syncClipboard: true,
    sftpFiles: false,
    viewOnly: false,
}

export function getDesktopOptions (options: Partial<DesktopOptions>): DesktopOptions {
    const result = { ...desktopDefaults, ...options }
    const host = typeof result.host === 'string'
        ? result.host.trim().replace(/^\[([^\[\]]+)\]$/, '$1')
        : ''
    if (!host || /[\s/\[\]]/.test(host) || (host.includes(':') && isIP(host) !== 6)) {
        throw new Error('Enter a host name or IP address in the profile.')
    }
    if (!Number.isInteger(result.port) || result.port < 1 || result.port > 65535) {
        throw new Error('Enter a TCP port between 1 and 65535.')
    }
    if (result.protocol !== 'ard' && result.protocol !== 'vnc') {
        throw new Error('Choose ARD or VNC in the profile.')
    }
    return {
        ...result,
        host,
        username: typeof result.username === 'string' ? result.username.trim() : '',
        virtualResolution: result.virtualResolution === '1080p' || result.virtualResolution === 'server'
            ? result.virtualResolution : desktopDefaults.virtualResolution,
        ardQuality: result.ardQuality === 'millions' ? 'millions' : 'adaptive',
        reverseScroll: result.reverseScroll === true,
        windowsCtrlAsCommand: result.windowsCtrlAsCommand ?? desktopDefaults.windowsCtrlAsCommand,
        syncClipboard: result.syncClipboard !== false,
    }
}

export function desktopAddress (host: string, port = DEFAULT_PORT): string {
    return `${host.includes(':') && !host.startsWith('[') ? `[${host}]` : host}:${port}`
}
