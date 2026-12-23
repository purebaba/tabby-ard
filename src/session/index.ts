import type { PlatformService } from 'tabby-core'
import { copyRemoteText, sendLocalText, useManualClipboard } from '../clipboard'
import { configureArd, loadArdEngine } from '../engines/ard'
import { CredentialType, Credentials, loadVncEngine, RfbClient } from '../engines/vnc'
import { setViewerFocus } from '../input'
import { DesktopOptions, getDesktopOptions } from '../profiles/options'
import { configureViewport } from '../renderer'
import { TcpChannel } from '../transport/tcp-channel'

export interface SessionState {
    phase: 'idle' | 'connecting' | 'credentials' | 'connected' | 'failed'
    message: string
    fields?: CredentialType[]
    canCopy?: boolean
    viewOnly?: boolean
}

interface ConnectionAttempt {
    connected?: boolean
    channel?: TcpChannel
    client?: RfbClient
    socketError?: string
    remoteText?: string
    fields?: CredentialType[]
}

export class DesktopSession {
    private attempt?: ConnectionAttempt
    private focused = false

    constructor (
        private readonly viewport: HTMLElement,
        private readonly platform: PlatformService,
        private readonly publish: (state: SessionState) => void,
    ) { }

    async connect (profileOptions: DesktopOptions): Promise<void> {
        this.release()
        const attempt: ConnectionAttempt = {}
        this.attempt = attempt
        this.publish({ phase: 'connecting', message: 'Connecting…' })

        try {
            const options = getDesktopOptions(profileOptions)
            const createClient = await this.loadEngine(options)
            if (this.attempt !== attempt) {
                return
            }

            const channel = new TcpChannel(options.host, options.port, error => {
                attempt.socketError = error.message
            })
            attempt.channel = channel
            const client = createClient(channel)
            attempt.client = client

            useManualClipboard(client)
            configureViewport(client, options.viewOnly)

            client.addEventListener('connect', () => {
                if (this.attempt !== attempt) {
                    return
                }
                attempt.connected = true
                this.connected(attempt, options)
                this.setFocused(this.focused)
            })
            client.addEventListener('disconnect', ({ detail }) => {
                if (this.attempt !== attempt) {
                    return
                }
                attempt.client = undefined
                if (attempt.socketError || !detail.clean) {
                    this.fail(attempt.socketError ?? 'The desktop connection ended unexpectedly.')
                } else {
                    this.disconnect()
                }
            })
            client.addEventListener('securityfailure', ({ detail }) => {
                if (this.attempt === attempt) {
                    this.fail(detail.reason || 'The server rejected the desktop connection.')
                }
            })
            client.addEventListener('serververification', () => {
                if (this.attempt === attempt) {
                    this.fail('This server requires a verification method that the plugin does not support.')
                }
            })
            client.addEventListener('credentialsrequired', ({ detail }) => {
                if (this.attempt !== attempt) {
                    return
                }
                const fields = detail.types.filter((field): field is CredentialType => field === 'username' || field === 'password')
                if (!fields.length || fields.length !== detail.types.length) {
                    this.fail('The server requested an unsupported credential type.')
                    return
                }
                attempt.fields = fields
                this.publish({ phase: 'credentials', message: 'Sign in to the remote desktop.', fields })
            })
            client.addEventListener('clipboard', ({ detail }) => {
                if (this.attempt === attempt) {
                    attempt.remoteText = detail.text
                    this.connected(attempt, options)
                }
            })
        } catch (error) {
            if (this.attempt === attempt) {
                this.fail(error instanceof Error ? error.message : String(error))
            }
        }
    }

    signIn (credentials: Credentials): void {
        const attempt = this.attempt
        if (!attempt?.client || !attempt.fields) {
            return
        }
        const requested: Credentials = {}
        for (const field of attempt.fields) {
            requested[field] = credentials[field]
        }
        attempt.fields = undefined
        this.publish({ phase: 'connecting', message: 'Signing in…' })
        attempt.client.sendCredentials(requested)
    }

    setFocused (focused: boolean): void {
        this.focused = focused
        if (this.attempt?.connected && this.attempt.client) {
            setViewerFocus(this.attempt.client, focused)
        }
    }

    copyRemoteClipboard (): void {
        const text = this.attempt?.remoteText
        if (text !== undefined) {
            copyRemoteText(this.platform, text)
        }
    }

    pasteLocalClipboard (): void {
        if (this.attempt?.client) {
            sendLocalText(this.platform, this.attempt.client)
        }
    }

    disconnect (): void {
        this.release()
        this.publish({ phase: 'idle', message: 'Disconnected' })
    }

    dispose (): void {
        this.release()
    }

    private async loadEngine (options: DesktopOptions): Promise<(channel: TcpChannel) => RfbClient> {
        if (options.protocol === 'vnc') {
            const Vnc = await loadVncEngine()
            return channel => new Vnc(this.viewport, channel)
        }
        const Ard = await loadArdEngine()
        return channel => {
            const client = new Ard(this.viewport, channel)
            configureArd(client, options)
            if (options.viewOnly) {
                client.addEventListener('connect', () => configureArd(client, options))
            }
            return client
        }
    }

    private connected (attempt: ConnectionAttempt, options: DesktopOptions): void {
        this.publish({
            phase: 'connected', message: 'Connected',
            canCopy: attempt.remoteText !== undefined, viewOnly: options.viewOnly,
        })
    }

    private fail (message: string): void {
        this.release()
        this.publish({ phase: 'failed', message })
    }

    private release (): void {
        const attempt = this.attempt
        this.attempt = undefined
        try {
            attempt?.client?.disconnect()
        } finally {
            attempt?.channel?.close()
        }
    }
}
