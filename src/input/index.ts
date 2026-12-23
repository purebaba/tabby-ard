import type { RfbClient } from '../engines/vnc'

export function setViewerFocus (client: RfbClient, focused: boolean): void {
    if (focused) {
        client.focus()
    } else {
        client.blur()
    }
}
