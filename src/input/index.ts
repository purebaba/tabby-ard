import type { RfbClient } from '../engines/vnc'
import type { HotkeysService } from 'tabby-core'

export function setViewerFocus (client: RfbClient, focused: boolean): void {
    if (focused) {
        client.focus()
    } else {
        client.blur()
    }
}

export function captureViewerShortcuts (client: RfbClient, hotkeys: HotkeysService): () => void {
    const canvas = client._canvas
    let captured = false
    const focus = (): void => {
        if (!captured) {
            hotkeys.clearCurrentKeystrokes()
            hotkeys.disable()
            captured = true
        }
    }
    const blur = (): void => {
        client._keyboard._allKeysUp()
        if (captured) {
            hotkeys.clearCurrentKeystrokes()
            hotkeys.enable()
            captured = false
        }
    }
    canvas.addEventListener('focus', focus)
    canvas.addEventListener('blur', blur)
    if (canvas.ownerDocument.activeElement === canvas) focus()
    return () => {
        canvas.removeEventListener('focus', focus)
        canvas.removeEventListener('blur', blur)
        blur()
    }
}

export function movePointerToBottomEdge (client: RfbClient, event: MouseEvent): void {
    if (client.viewOnly || event.buttons !== 0) {
        return
    }

    const canvas = client._canvas
    const bounds = canvas.getBoundingClientRect()
    const scale = client._display.scale
    if (!bounds.width || !bounds.height || !scale ||
        event.clientY < bounds.bottom || event.clientX < bounds.left || event.clientX >= bounds.right) {
        return
    }

    // noVNC converts scaled coordinates back to framebuffer pixels by truncating.
    // Aim for the center of the last row so downscaling still reaches the edge.
    const x = Math.min(event.clientX - bounds.left, (canvas.width - 0.5) * scale)
    client._handleMouseMove(x, (canvas.height - 0.5) * scale)
}
