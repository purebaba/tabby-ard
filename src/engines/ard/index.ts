import type { DesktopOptions } from '../../profiles/options'
import { loadBrowserModule } from '../../renderer/module-loader'
import type { RfbClient, RfbConstructor } from '../vnc'

interface ArdClient extends RfbClient {
    ardControlMode: number
    _ardVirtualLogin: number
}

export async function loadArdEngine (): Promise<RfbConstructor<ArdClient>> {
    const module = await loadBrowserModule<{ default: RfbConstructor<ArdClient> }>('ard/index.mjs')
    return module.default
}

export function configureArd (client: ArdClient, options: DesktopOptions): void {
    // The pinned upstream page sets this field before protocol negotiation.
    client._ardVirtualLogin = options.display === 'virtual' ? 2 : 0
    client.ardControlMode = options.viewOnly ? 0 : 1
}
