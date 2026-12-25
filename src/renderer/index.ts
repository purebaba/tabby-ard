import type { RfbClient } from '../engines/vnc'

export function configureViewport (client: RfbClient, viewOnly: boolean): void {
    client.background = '#000'
    client.scaleViewport = true
    client.viewOnly = viewOnly
}
