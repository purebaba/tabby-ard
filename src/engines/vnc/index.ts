import { loadBrowserModule } from '../../renderer/module-loader'
import type { TcpChannel } from '../../transport/tcp-channel'

export type CredentialType = 'username' | 'password'
export type Credentials = Partial<Record<CredentialType, string>>

export interface RfbEvents {
    connect: undefined
    disconnect: { clean: boolean }
    credentialsrequired: { types: string[] }
    securityfailure: { reason?: string }
    serververification: unknown
    clipboard: { text: string }
}

export interface RfbClient {
    addEventListener<K extends keyof RfbEvents> (
        type: K, listener: (event: CustomEvent<RfbEvents[K]>) => void,
    ): void
    disconnect (): void
    sendCredentials (credentials: Credentials): void
    clipboardPasteFrom (text: string): void
    focus (): void
    blur (): void
    background: string
    scaleViewport: boolean
    viewOnly: boolean
    _canvas: HTMLCanvasElement
    _fbWidth: number
    _fbHeight: number
    _framebufferUpdate (): boolean
    _display: { scale: number }
    _handleMouseMove (x: number, y: number): void
    _asyncClipboard: { _target: HTMLElement | null }
    _keyboard: { _allKeysUp (): void }
}

export type RfbConstructor<T extends RfbClient = RfbClient> = new (viewport: HTMLElement, channel: TcpChannel) => T

export async function loadVncEngine (): Promise<RfbConstructor> {
    const module = await loadBrowserModule<{ default: RfbConstructor }>('vnc/noVNC/core/rfb.js')
    return module.default
}
