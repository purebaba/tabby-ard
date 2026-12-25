import { createConnection, Socket } from 'node:net'

const CONNECT_TIMEOUT_MS = 10000

/** noVNC's raw channel interface over a TCP socket. */
export class TcpChannel {
    readonly protocol = ''
    binaryType = 'arraybuffer'
    readyState: 'connecting' | 'open' | 'closing' | 'closed' = 'connecting'
    onopen: (() => void) | null = null
    onmessage: ((event: { data: ArrayBuffer }) => void) | null = null
    onerror: ((error: Error) => void) | null = null
    onclose: ((event: { code: number }) => void) | null = null

    private readonly socket: Socket

    constructor (host: string, port: number, onSocketError: (error: Error) => void) {
        this.socket = createConnection({ host, port })
        this.socket.setNoDelay(true)
        const timeout = setTimeout(() => {
            this.socket.destroy(new Error('The TCP connection timed out.'))
        }, CONNECT_TIMEOUT_MS)

        this.socket.once('connect', () => {
            clearTimeout(timeout)
            this.readyState = 'open'
            this.onopen?.()
        })
        this.socket.on('data', chunk => {
            // A Buffer's backing allocation may include bytes from other reads.
            this.onmessage?.({ data: Uint8Array.from(chunk).buffer })
        })
        this.socket.on('error', error => {
            onSocketError(error)
            this.onerror?.(error)
        })
        this.socket.once('close', hadError => {
            clearTimeout(timeout)
            this.readyState = 'closed'
            this.onclose?.({ code: hadError ? 1006 : 1000 })
        })
    }

    send (bytes: Uint8Array): void {
        if (this.readyState === 'open') {
            // noVNC reuses its send buffer immediately after this call.
            this.socket.write(Buffer.from(bytes))
        }
    }

    get bytesReceived (): number {
        return this.socket.bytesRead
    }

    close (): void {
        if (this.readyState === 'open' || this.readyState === 'connecting') {
            this.readyState = 'closing'
            this.socket.destroy()
        }
    }
}
