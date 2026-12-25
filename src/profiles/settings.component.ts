import { Component } from '@angular/core'
import type { ProfileSettingsComponent } from 'tabby-core'
import { desktopDefaults } from './options'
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
            <label>
                ARD quality
                <select class="form-control" [ngModel]="profile.options.ardQuality ?? 'adaptive'"
                    (ngModelChange)="profile.options.ardQuality = $event">
                    <option value="adaptive">Adaptive</option>
                    <option value="millions">Millions (full color)</option>
                </select>
            </label>
        </div>
        <div class="form-group" *ngIf="profile.options.protocol === 'ard' && profile.options.display === 'virtual'">
            <label>
                Virtual display resolution
                <select class="form-control" [ngModel]="profile.options.virtualResolution ?? defaults.virtualResolution"
                    (ngModelChange)="profile.options.virtualResolution = $event">
                    <option value="window">Match Tabby window on connect</option>
                    <option value="1080p">1920 × 1080</option>
                    <option value="server">Mac default</option>
                </select>
            </label>
        </div>
        <div class="form-group" *ngIf="profile.options.protocol === 'ard'">
            <label>
                Scroll direction
                <select class="form-control" [ngModel]="profile.options.reverseScroll ?? false"
                    (ngModelChange)="profile.options.reverseScroll = $event">
                    <option [ngValue]="false">Standard</option>
                    <option [ngValue]="true">Natural (reversed)</option>
                </select>
            </label>
            <label>
                <input type="checkbox" [ngModel]="profile.options.windowsCtrlAsCommand ?? defaults.windowsCtrlAsCommand"
                    (ngModelChange)="profile.options.windowsCtrlAsCommand = $event">
                Map Ctrl to Command for Windows shortcuts
            </label>
        </div>
        <div class="form-group">
            <label>
                <input type="checkbox" [ngModel]="profile.options.syncClipboard ?? true"
                    (ngModelChange)="profile.options.syncClipboard = $event">
                Sync clipboard text while the remote desktop is focused
            </label>
        </div>
        <div class="form-group" *ngIf="profile.options.protocol === 'ard'">
            <label>
                <input type="checkbox" [ngModel]="profile.options.sftpFiles ?? false"
                    (ngModelChange)="profile.options.sftpFiles = $event">
                Transfer files over SFTP
            </label>
            <small class="form-text">Requires the profile user name, macOS Remote Login and working OpenSSH key authentication.</small>
        </div>
        <label>
            <input type="checkbox" [(ngModel)]="profile.options.viewOnly">
            View only
        </label>
    `,
})
export class DesktopProfileSettingsComponent implements ProfileSettingsComponent<DesktopProfile> {
    profile!: DesktopProfile
    readonly defaults = desktopDefaults
}
