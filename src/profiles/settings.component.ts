import { Component } from '@angular/core'
import type { ProfileSettingsComponent } from 'tabby-core'
import type { DesktopProfile } from './profile'

@Component({
    selector: 'ard-profile-settings',
    standalone: false,
    template: `
        <div class="form-group">
            <label>
                Protocol
                <select class="form-control" [(ngModel)]="profile.options.protocol">
                    <option value="ard">macOS Screen Sharing (ARD)</option>
                    <option value="vnc">VNC</option>
                </select>
            </label>
        </div>
        <div class="form-group">
            <label>
                Host
                <input class="form-control" [(ngModel)]="profile.options.host" placeholder="mac.local" spellcheck="false">
            </label>
            <label>
                Port
                <input class="form-control" type="number" min="1" max="65535" step="1" [(ngModel)]="profile.options.port">
            </label>
        </div>
        <div class="form-group">
            <label>
                User name
                <input class="form-control" [(ngModel)]="profile.options.username" autocomplete="username" spellcheck="false">
            </label>
        </div>
        <div class="form-group" *ngIf="profile.options.protocol === 'ard'">
            <label>
                Display
                <select class="form-control" [(ngModel)]="profile.options.display">
                    <option value="share">Share the Mac’s display</option>
                    <option value="virtual">Virtual display</option>
                </select>
            </label>
        </div>
        <label>
            <input type="checkbox" [(ngModel)]="profile.options.viewOnly">
            View only
        </label>
    `,
})
export class DesktopProfileSettingsComponent implements ProfileSettingsComponent<DesktopProfile> {
    profile!: DesktopProfile
}
