import { isArdSession } from '../engines/ard'
import type { RfbClient } from '../engines/vnc'
import type { ArdQuality } from '../profiles/options'
import type { TcpChannel } from '../transport/tcp-channel'

export interface DesktopDiagnostics {
    remoteWidth: number
    remoteHeight: number
    canvasWidth: number
    canvasHeight: number
    scalePercent: number
    quality?: ArdQuality
    virtualDisplay?: { width: number, height: number, sent: boolean }
    downstreamMbps?: number
    updatesPerSecond?: number
}

export function watchDesktopDiagnostics (
    client: RfbClient,
    channel: TcpChannel,
    publish: (sample: DesktopDiagnostics) => void,
): () => void {
    let completedUpdates = 0
    const originalUpdate = client._framebufferUpdate
    const hadOwnUpdate = Object.hasOwn(client, '_framebufferUpdate')
    client._framebufferUpdate = function (this: RfbClient): boolean {
        const complete = originalUpdate.call(this)
        completedUpdates += Number(complete)
        return complete
    }

    let previousTime = performance.now()
    let previousBytes = channel.bytesReceived
    const ard = isArdSession(client) ? client : undefined

    const sample = (initial = false): void => {
        const time = performance.now()
        const bytes = channel.bytesReceived
        const seconds = (time - previousTime) / 1000
        const canvas = client._canvas.getBoundingClientRect()
        const pixelRatio = client._canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1
        const canvasWidth = Math.round(canvas.width * pixelRatio)
        publish({
            remoteWidth: client._fbWidth,
            remoteHeight: client._fbHeight,
            canvasWidth,
            canvasHeight: Math.round(canvas.height * pixelRatio),
            scalePercent: client._fbWidth ? canvasWidth / client._fbWidth * 100 : 0,
            quality: ard?.ardQualityPreset,
            virtualDisplay: ard?._ardHpDisplay && {
                width: ard._ardHpDisplay.width,
                height: ard._ardHpDisplay.height,
                sent: ard._ardVirtualDisplayAsked === true,
            },
            downstreamMbps: initial ? undefined : (bytes - previousBytes) * 8 / seconds / 1_000_000,
            updatesPerSecond: initial ? undefined : completedUpdates / seconds,
        })
        previousTime = time
        previousBytes = bytes
        completedUpdates = 0
    }

    sample(true)
    const timer = setInterval(() => sample(), 1000)
    return () => {
        clearInterval(timer)
        if (hadOwnUpdate) {
            client._framebufferUpdate = originalUpdate
        } else {
            Reflect.deleteProperty(client, '_framebufferUpdate')
        }
    }
}
