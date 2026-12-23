import { isIP } from 'node:net'

export const ARD_PROFILE_TYPE = 'ard'
export const DEFAULT_PORT = 5900

export interface DesktopOptions {
    host: string
    port: number
    username: string
    protocol: 'ard' | 'vnc'
    display: 'share' | 'virtual'
    viewOnly: boolean
}

export const desktopDefaults: DesktopOptions = {
    host: '',
    port: DEFAULT_PORT,
    username: '',
    protocol: 'ard',
    display: 'share',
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
    return { ...result, host, username: typeof result.username === 'string' ? result.username.trim() : '' }
}

export function desktopAddress (host: string, port = DEFAULT_PORT): string {
    return `${host.includes(':') && !host.startsWith('[') ? `[${host}]` : host}:${port}`
}
