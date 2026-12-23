import type { PlatformService } from 'tabby-core'
import type { RfbClient } from '../engines/vnc'

export function useManualClipboard (client: RfbClient): void {
    // The pinned noVNC creates AsyncClipboard with the canvas as its focus target.
    // Clearing the target keeps OS clipboard access behind the toolbar actions.
    client._asyncClipboard._target = null
}

export function copyRemoteText (platform: PlatformService, text: string): void {
    platform.setClipboard({ text })
}

export function sendLocalText (platform: PlatformService, client: RfbClient): void {
    client.clipboardPasteFrom(platform.readClipboard())
}
