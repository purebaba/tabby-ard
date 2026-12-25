import type { PlatformService } from 'tabby-core'
import type { RfbClient } from '../engines/vnc'

export function useManualClipboard (client: RfbClient): void {
    // The pinned noVNC creates AsyncClipboard with the canvas as its focus target.
    // Use Tabby's desktop clipboard API for both automatic and manual sync.
    client._asyncClipboard._target = null
}

export function copyRemoteText (platform: PlatformService, text: string): void {
    platform.setClipboard({ text })
}

export function sendLocalText (platform: PlatformService, client: RfbClient): void {
    client.clipboardPasteFrom(platform.readClipboard())
}

export function syncClipboardText (platform: PlatformService, client: RfbClient) {
    const canvas = client._canvas
    let lastLocal: string | undefined
    let lastSent: string | undefined
    const active = () => canvas.ownerDocument.activeElement === canvas && canvas.ownerDocument.hasFocus()

    const send = (forPaste = false): void => {
        if (!active()) return
        const text = platform.readClipboard()
        if (text && (forPaste || (lastLocal !== undefined && text !== lastLocal))) {
            lastSent = text
            client.clipboardPasteFrom(text)
        }
        lastLocal = text
    }
    const onKey = (event: KeyboardEvent): void => {
        if (!event.repeat && !event.isComposing && event.code === 'KeyV' && (event.ctrlKey || event.metaKey)) {
            send(true)
        }
    }
    // Establish a baseline when the canvas gains focus. A paste still sends
    // the current text before noVNC sends the remote shortcut.
    const onFocus = () => { lastLocal = platform.readClipboard() }
    const onBlur = () => { lastLocal = undefined }
    const timer = setInterval(() => send(), 250)
    canvas.addEventListener('focus', onFocus)
    canvas.addEventListener('blur', onBlur)
    canvas.addEventListener('keydown', onKey, true)
    return {
        receive (text: string): void {
            if (!active()) return
            if (text !== lastSent && text !== platform.readClipboard()) {
                copyRemoteText(platform, text)
            }
            lastSent = undefined
            lastLocal = platform.readClipboard()
        },
        stop (): void {
            clearInterval(timer)
            canvas.removeEventListener('focus', onFocus)
            canvas.removeEventListener('blur', onBlur)
            canvas.removeEventListener('keydown', onKey, true)
        },
    }
}
