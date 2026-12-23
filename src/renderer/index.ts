import type { RfbClient } from '../engines/vnc'

export function configureViewport (client: RfbClient, viewOnly: boolean): void {
    client.scaleViewport = true
    client.viewOnly = viewOnly
}
