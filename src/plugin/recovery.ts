import { Injectable, Injector } from '@angular/core'
import { NewTabParameters, ProfilesService, RecoveryToken, TabRecoveryProvider } from 'tabby-core'
import { DESKTOP_RECOVERY_TYPE, DesktopTabComponent } from './desktop-tab.component'

@Injectable()
export class DesktopTabRecovery extends TabRecoveryProvider<DesktopTabComponent> {
    constructor (private readonly injector: Injector) {
        super()
    }

    async applicableTo (token: RecoveryToken): Promise<boolean> {
        return token.type === DESKTOP_RECOVERY_TYPE
    }

    async recover (token: RecoveryToken): Promise<NewTabParameters<DesktopTabComponent>> {
        const profiles = this.injector.get(ProfilesService)
        return {
            type: DesktopTabComponent,
            inputs: { profile: profiles.getConfigProxyForProfile(token.profile) },
        }
    }
}
