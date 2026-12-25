import { CommonModule } from '@angular/common'
import { NgModule } from '@angular/core'
import { FormsModule } from '@angular/forms'
import TabbyCoreModule, { ProfileProvider, TabContextMenuItemProvider, TabRecoveryProvider } from 'tabby-core'
import { DesktopProfileProvider } from '../profiles/provider'
import { DesktopProfileSettingsComponent } from '../profiles/settings.component'
import { DesktopTabContextMenu } from './desktop-tab-context-menu'
import { DesktopTabComponent } from './desktop-tab.component'
import { DesktopTabRecovery } from './recovery'

@NgModule({
    imports: [CommonModule, FormsModule, TabbyCoreModule],
    declarations: [DesktopProfileSettingsComponent, DesktopTabComponent],
    providers: [
        { provide: ProfileProvider, useClass: DesktopProfileProvider, multi: true },
        { provide: TabContextMenuItemProvider, useClass: DesktopTabContextMenu, multi: true },
        { provide: TabRecoveryProvider, useClass: DesktopTabRecovery, multi: true },
    ],
})
export default class TabbyArdModule { }
