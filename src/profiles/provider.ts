import { Injectable } from '@angular/core'
import { BaseTabComponent, NewTabParameters, PartialProfile, ProfileProvider } from 'tabby-core'
import { DesktopTabComponent } from '../plugin/desktop-tab.component'
import { ARD_PROFILE_TYPE, desktopAddress, desktopDefaults } from './options'
import type { DesktopProfile } from './profile'
import { DesktopProfileSettingsComponent } from './settings.component'

@Injectable()
export class DesktopProfileProvider extends ProfileProvider<DesktopProfile> {
    override readonly id = ARD_PROFILE_TYPE
    override readonly name = 'Remote Desktop (ARD / VNC)'
    override readonly settingsComponent = DesktopProfileSettingsComponent
    override readonly configDefaults = {
        options: desktopDefaults,
    }

    async getBuiltinProfiles (): Promise<PartialProfile<DesktopProfile>[]> {
        return [{
            id: `${this.id}:template`,
            type: this.id,
            name: this.name,
            icon: 'fas fa-desktop',
            isBuiltin: true,
            isTemplate: true,
        }]
    }

    async getNewTabParameters (profile: DesktopProfile): Promise<NewTabParameters<BaseTabComponent>> {
        return { type: DesktopTabComponent, inputs: { profile } }
    }

    getDescription (profile: PartialProfile<DesktopProfile>): string {
        const options = profile.options
        return typeof options?.host === 'string' && options.host ? desktopAddress(options.host, options.port) : ''
    }

    override getSuggestedName (profile: PartialProfile<DesktopProfile>): string | null {
        return profile.options?.host || null
    }
}
