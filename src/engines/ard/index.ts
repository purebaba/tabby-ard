import type { ArdQuality, DesktopOptions } from '../../profiles/options'
import { loadBrowserModule } from '../../renderer/module-loader'
import type { RfbClient, RfbConstructor } from '../vnc'

interface VirtualDisplaySize {
    width: number
    height: number
    scale: 1
}

export interface ArdClient extends RfbClient {
    ardControlMode: number
    ardQualityPreset: ArdQuality
    _rfbAppleARD: boolean
    _ardVirtualLogin: number
    _ardHpDisplay?: VirtualDisplaySize
    _ardVirtualDisplayAsked?: boolean
    reverseScroll: boolean
    windowsCtrlAsCommand: boolean
}

export function isArdSession (client: RfbClient): client is ArdClient {
    return '_rfbAppleARD' in client && client._rfbAppleARD === true
}

export async function loadArdEngine (): Promise<RfbConstructor<ArdClient>> {
    const module = await loadBrowserModule<{ default: RfbConstructor<ArdClient> }>('ard/index.mjs')
    return module.default
}

export function configureArd (client: ArdClient, options: DesktopOptions, viewport: HTMLElement): void {
    // The pinned upstream page sets these fields before protocol negotiation.
    client._ardVirtualLogin = options.display === 'virtual' ? 2 : 0
    if (options.display === 'virtual' && options.virtualResolution !== 'server') {
        client._ardHpDisplay = { width: 1920, height: 1080, scale: 1 }
        if (options.virtualResolution === 'window') {
            const { width, height } = viewport.getBoundingClientRect()
            const pixelRatio = viewport.ownerDocument.defaultView?.devicePixelRatio ?? 1
            if (width > 0 && height > 0) {
                client._ardHpDisplay.width = Math.round(width * pixelRatio)
                client._ardHpDisplay.height = Math.round(height * pixelRatio)
            }
        }
    }
    client.reverseScroll = options.reverseScroll
    client.windowsCtrlAsCommand = options.windowsCtrlAsCommand
    client.ardControlMode = options.viewOnly ? 0 : 1
}
