import { Component, ElementRef, Injector, NgZone, OnInit, ViewChild } from '@angular/core'
import { BaseTabComponent, PlatformService, RecoveryToken } from 'tabby-core'
import type { Credentials } from '../engines/vnc'
import type { DesktopProfile } from '../profiles/profile'
import { DesktopSession, SessionState } from '../session'

export const DESKTOP_RECOVERY_TYPE = 'tabby-ard:desktop'

@Component({
    selector: 'ard-desktop-tab',
    standalone: false,
    template: `
        <header class="desktop-toolbar">
            <span role="status">{{ state.message }}</span>
            <div class="desktop-actions">
                <ng-container *ngIf="state.phase === 'connected'">
                    <button type="button" class="btn btn-sm btn-secondary" [disabled]="!state.canCopy"
                        (click)="session.copyRemoteClipboard()">Copy remote text</button>
                    <button type="button" class="btn btn-sm btn-secondary" [disabled]="state.viewOnly"
                        (click)="session.pasteLocalClipboard()">Send clipboard</button>
                </ng-container>
                <button *ngIf="state.phase === 'idle' || state.phase === 'failed'; else disconnect"
                    type="button" class="btn btn-sm btn-primary" (click)="connect()">Connect</button>
                <ng-template #disconnect>
                    <button type="button" class="btn btn-sm btn-secondary"
                        (click)="session.disconnect()">Disconnect</button>
                </ng-template>
            </div>
        </header>
        <div class="desktop-content">
            <div class="desktop-viewport" #viewport></div>
            <div class="desktop-prompt" *ngIf="state.phase === 'credentials'">
                <form #credentialsForm="ngForm" (ngSubmit)="signIn()">
                    <label *ngIf="state.fields?.includes('username')">
                        User name
                        <input class="form-control" name="username" [(ngModel)]="credentials.username"
                            autocomplete="username" spellcheck="false" required>
                    </label>
                    <label *ngIf="state.fields?.includes('password')">
                        Password
                        <input class="form-control" name="password" type="password"
                            [(ngModel)]="credentials.password" autocomplete="off" required>
                    </label>
                    <button type="submit" class="btn btn-primary" [disabled]="credentialsForm.invalid">Sign in</button>
                </form>
            </div>
        </div>
    `,
    styles: [`
        :host { display: flex; flex: auto; flex-direction: column; min-width: 0; min-height: 0; }
        .desktop-toolbar { display: flex; flex-wrap: wrap; gap: .5rem 1rem; align-items: center; padding: .5rem .75rem; }
        .desktop-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-left: auto; }
        .desktop-content { position: relative; flex: 1; min-height: 0; background: #111; }
        .desktop-viewport { position: absolute; inset: 0; overflow: hidden; }
        .desktop-prompt { position: absolute; inset: 0; display: grid; place-items: center; overflow: auto; }
        form { display: grid; gap: .75rem; width: min(20rem, 90%); padding: 1.25rem; }
    `],
})
export class DesktopTabComponent extends BaseTabComponent implements OnInit {
    profile!: DesktopProfile
    state: SessionState = { phase: 'idle', message: 'Disconnected' }
    credentials: Credentials = {}
    session!: DesktopSession

    @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLElement>

    constructor (injector: Injector, private platform: PlatformService, private zone: NgZone) {
        super(injector)
    }

    ngOnInit (): void {
        this.setTitle(this.profile.name)
        this.session = new DesktopSession(this.viewport.nativeElement, this.platform, state => {
            this.zone.run(() => {
                this.state = state
                this.credentials = state.phase === 'credentials' ? { username: this.profile.options.username } : {}
            })
        })
        this.subscribeUntilDestroyed(this.focused$, () => this.session.setFocused(true))
        this.subscribeUntilDestroyed(this.blurred$, () => this.session.setFocused(false))
        this.session.setFocused(this.hasFocus)
        this.connect()
    }

    connect (): void {
        this.zone.runOutsideAngular(() => void this.session.connect(this.profile.options))
    }

    signIn (): void {
        const credentials = this.credentials
        this.credentials = {}
        this.session.signIn(credentials)
    }

    override async getRecoveryToken (): Promise<RecoveryToken> {
        return { type: DESKTOP_RECOVERY_TYPE, profile: this.profile }
    }

    override ngOnDestroy (): void {
        this.session?.dispose()
        this.credentials = {}
        super.ngOnDestroy()
    }
}
