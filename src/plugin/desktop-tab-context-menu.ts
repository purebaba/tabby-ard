import { Injectable } from '@angular/core'
import { BaseTabComponent, MenuItemOptions, TabContextMenuItemProvider } from 'tabby-core'
import { DesktopTabComponent } from './desktop-tab.component'

@Injectable()
export class DesktopTabContextMenu extends TabContextMenuItemProvider {
    override async getItems (tab: BaseTabComponent): Promise<MenuItemOptions[]> {
        if (!(tab instanceof DesktopTabComponent) || tab.state.phase !== 'connected') {
            return []
        }

        const quality = tab.session.ardQuality
        const items: MenuItemOptions[] = []
        if (quality) {
            items.push({
                label: 'ARD quality',
                type: 'submenu',
                submenu: [
                    { label: 'Adaptive', type: 'radio', checked: quality === 'adaptive',
                        click: () => tab.session.setArdQuality('adaptive') },
                    { label: 'Millions (full color)', type: 'radio', checked: quality === 'millions',
                        click: () => tab.session.setArdQuality('millions') },
                ],
            })
        }
        if (tab.session.fileTransferOptions) {
            items.push({ label: 'Paste copied files…', enabled: !tab.fileTransfer, click: () => tab.showFilePaste() })
            items.push({ label: 'Download remote file…', enabled: !tab.fileTransfer, click: () => tab.showDownload() })
        }
        items.push(
            { label: tab.diagnostics ? 'Hide connection diagnostics' : 'Show connection diagnostics',
                click: () => tab.toggleDiagnostics() },
            { label: 'Copy remote text', enabled: tab.state.canCopy, click: () => tab.session.copyRemoteClipboard() },
            { label: 'Send clipboard', enabled: !tab.state.viewOnly, click: () => tab.session.pasteLocalClipboard() },
            { label: 'Disconnect', click: () => tab.session.disconnect() },
        )
        return items
    }
}
