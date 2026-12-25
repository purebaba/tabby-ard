import { Component, ElementRef, Injector, NgZone, OnInit, ViewChild } from '@angular/core'
import { BaseTabComponent, HotkeysService, PlatformService, RecoveryToken } from 'tabby-core'
import type { Credentials } from '../engines/vnc'
import type { DesktopProfile } from '../profiles/profile'
import { DesktopSession, SessionState } from '../session'
import type { DesktopDiagnostics } from '../session/diagnostics'
import { downloadFile, uploadFiles } from '../transport/sftp'

export const DESKTOP_RECOVERY_TYPE = 'tabby-ard:desktop'

@Component({
    selector: 'ard-desktop-tab',
    standalone: false,
    template: `
        <div class="desktop-content" (mousemove)="session.movePointerToBottomEdge($event)"
            (dragover)="onFileDrag($event)" (drop)="onFileDrop($event)">
            <div class="desktop-viewport" #viewport></div>
            <aside class="desktop-diagnostics" *ngIf="diagnostics as data" aria-label="Connection diagnostics">
                <div class="diagnostics-heading">
                    <strong>Connection diagnostics</strong>
                    <button type="button" class="btn btn-sm btn-secondary"
                        (click)="closeDiagnostics(true)">Close</button>
                </div>
                <dl>
                    <dt>Remote framebuffer</dt>
                    <dd>{{ data.remoteWidth }} × {{ data.remoteHeight }} px</dd>
                    <ng-container *ngIf="data.virtualDisplay as display">
                        <dt>Virtual display target</dt>
                        <dd>{{ display.width }} × {{ display.height }} px{{ display.sent ? '' : ' (not sent)' }}</dd>
                    </ng-container>
                    <dt>Canvas on screen</dt>
                    <dd>{{ data.canvasWidth }} × {{ data.canvasHeight }} px</dd>
                    <dt>Pixel scale</dt>
                    <dd>{{ data.scalePercent | number:'1.0-1' }}%</dd>
                    <ng-container *ngIf="data.quality">
                        <dt>ARD quality</dt>
                        <dd>{{ data.quality === 'millions' ? 'Millions' : 'Adaptive' }}</dd>
                    </ng-container>
                    <dt>Downstream</dt>
                    <dd>{{ data.downstreamMbps == null ? '…' : ((data.downstreamMbps | number:'1.2-2') + ' Mbps') }}</dd>
                    <dt>Framebuffer updates</dt>
                    <dd>{{ data.updatesPerSecond == null ? '…' : ((data.updatesPerSecond | number:'1.1-1') + ' /s') }}</dd>
                </dl>
            </aside>
            <div class="file-panel" *ngIf="downloadOpen || filePasteOpen || fileMessage">
                <form *ngIf="downloadOpen" (ngSubmit)="startDownload()">
                    <label>
                        Remote file path
                        <input class="form-control" name="remotePath" [(ngModel)]="remotePath"
                            placeholder="Desktop/example.txt" autocomplete="off" spellcheck="false">
                    </label>
                    <button type="submit" class="btn btn-sm btn-primary"
                        [disabled]="!remotePath.trim() || !!fileTransfer">Choose download folder</button>
                </form>
                <label *ngIf="filePasteOpen">
                    Paste copied files
                    <input class="form-control" (paste)="onFilePaste($event)"
                        placeholder="Click here and paste">
                </label>
                <span *ngIf="fileMessage" role="status">{{ fileMessage }}</span>
                <button *ngIf="!fileTransfer" type="button" class="btn btn-sm btn-secondary"
                    (click)="clearFilePanel()">Close</button>
            </div>
            <div class="desktop-prompt" *ngIf="state.phase !== 'connected'">
                <div class="desktop-panel">
                    <span role="status">{{ state.message }}</span>
                    <form *ngIf="state.phase === 'credentials'" #credentialsForm="ngForm" (ngSubmit)="signIn()">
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
                    <button *ngIf="state.phase === 'idle' || state.phase === 'failed'; else cancel"
                        type="button" class="btn btn-primary" (click)="connect()">Connect</button>
                    <ng-template #cancel>
                        <button type="button" class="btn btn-secondary" (click)="session.disconnect()">Cancel</button>
                    </ng-template>
                </div>
            </div>
        </div>
    `,
    styles: [`
        :host { display: flex; flex: auto; flex-direction: column; min-width: 0; min-height: 0; }
        .desktop-content { position: relative; flex: 1; min-height: 0; background: #000; }
        .desktop-viewport { position: absolute; inset: 0 0 4px; overflow: hidden; }
        .desktop-diagnostics {
            position: absolute;
            top: .75rem;
            right: .75rem;
            z-index: 1;
            max-width: calc(100% - 1.5rem);
            padding: .65rem .8rem;
            border: 1px solid #555;
            border-radius: .4rem;
            background: #171717;
            color: #f0f0f0;
            font-size: .85rem;
            pointer-events: none;
        }
        .diagnostics-heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
        .diagnostics-heading button { pointer-events: auto; }
        .desktop-diagnostics dl {
            display: grid;
            grid-template-columns: auto auto;
            gap: .2rem .75rem;
            margin: .5rem 0 0;
        }
        .desktop-diagnostics dt { font-weight: normal; }
        .desktop-diagnostics dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
        .file-panel {
            position: absolute;
            bottom: .75rem;
            left: .75rem;
            z-index: 1;
            display: grid;
            gap: .5rem;
            width: min(24rem, calc(100% - 1.5rem));
            padding: .65rem .8rem;
            border: 1px solid #555;
            border-radius: .4rem;
            background: #171717;
            color: #f0f0f0;
            overflow-wrap: anywhere;
            white-space: pre-line;
        }
        .desktop-prompt { position: absolute; inset: 0; display: grid; place-items: center; overflow: auto; }
        .desktop-panel { display: grid; gap: .75rem; width: min(22rem, 90%); padding: 1.25rem; }
        form { display: grid; gap: .75rem; }
    `],
})
export class DesktopTabComponent extends BaseTabComponent implements OnInit {
    profile!: DesktopProfile
    state: SessionState = { phase: 'idle', message: 'Disconnected' }
    credentials: Credentials = {}
    session!: DesktopSession
    diagnostics?: DesktopDiagnostics
    downloadOpen = false
    filePasteOpen = false
    remotePath = ''
    fileMessage = ''
    fileTransfer?: AbortController
    private stopDiagnostics?: () => void

    @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLElement>

    constructor (
        injector: Injector,
        private platform: PlatformService,
        private zone: NgZone,
        private hotkeys: HotkeysService,
    ) {
        super(injector)
    }

    ngOnInit (): void {
        this.setTitle(this.profile.name)
        this.session = new DesktopSession(this.viewport.nativeElement, this.platform, state => {
            this.zone.run(() => {
                this.state = state
                this.credentials = state.phase === 'credentials' ? { username: this.profile.options.username } : {}
                if (state.phase !== 'connected') {
                    this.closeDiagnostics()
                    this.clearFilePanel()
                }
            })
        }, this.hotkeys)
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

    toggleDiagnostics (): void {
        if (this.stopDiagnostics) {
            this.zone.run(() => this.closeDiagnostics())
            return
        }
        this.stopDiagnostics = this.zone.runOutsideAngular(() => this.session.watchDiagnostics(sample => {
            this.zone.run(() => { this.diagnostics = sample })
        }))
    }

    closeDiagnostics (restoreFocus = false): void {
        this.stopDiagnostics?.()
        this.stopDiagnostics = undefined
        this.diagnostics = undefined
        if (restoreFocus && this.hasFocus) {
            this.session.setFocused(true)
        }
    }

    onFileDrag (event: DragEvent): void {
        const data = event.dataTransfer
        if (!data?.types.includes('Files')) return
        event.preventDefault()
        data.dropEffect = this.session.fileTransferOptions && !this.fileTransfer ? 'copy' : 'none'
    }

    onFileDrop (event: DragEvent): void {
        const data = event.dataTransfer
        if (!data?.types.includes('Files')) return
        event.preventDefault()
        event.stopPropagation()
        if (Array.from(data.items).some(item => item.webkitGetAsEntry()?.isDirectory)) {
            if (this.session.fileTransferOptions) {
                this.fileMessage = 'Drop files individually or archive the folder first.'
            }
            return
        }
        this.startUpload(Array.from(data.files))
    }

    showFilePaste (): void {
        this.zone.run(() => {
            this.downloadOpen = false
            this.filePasteOpen = true
            this.fileMessage = ''
        })
    }

    onFilePaste (event: ClipboardEvent): void {
        event.preventDefault()
        const files = Array.from(event.clipboardData?.files ?? [])
        if (!files.length) {
            this.fileMessage = 'No files were exposed by the clipboard. Drag the files into this tab.'
            return
        }
        this.startUpload(files)
    }

    private startUpload (files: File[]): void {
        const options = this.session.fileTransferOptions
        if (!options || this.fileTransfer || !files.length) return
        this.downloadOpen = false
        this.filePasteOpen = false
        void this.runFileTransfer('Uploading…', async signal => {
            const folder = await uploadFiles(options, files, signal)
            return 'Uploaded to ~/' + folder
        })
    }

    showDownload (): void {
        this.zone.run(() => {
            this.downloadOpen = true
            this.filePasteOpen = false
            this.fileMessage = ''
        })
    }

    startDownload (): void {
        const options = this.session.fileTransferOptions
        const path = this.remotePath.trim()
        if (!options || !path || this.fileTransfer) return
        void this.runFileTransfer('Choosing download folder…', async signal => {
            const directory = await this.platform.pickDirectory()
            signal.throwIfAborted()
            if (!directory) return ''
            this.fileMessage = 'Downloading…'
            const folder = await downloadFile(options, path, directory, signal)
            this.downloadOpen = false
            return 'Downloaded to ' + folder
        })
    }

    clearFilePanel (): void {
        this.fileTransfer?.abort()
        this.fileTransfer = undefined
        this.downloadOpen = false
        this.filePasteOpen = false
        this.fileMessage = ''
        this.remotePath = ''
    }

    private async runFileTransfer (status: string, transfer: (signal: AbortSignal) => Promise<string>): Promise<void> {
        const controller = new AbortController()
        this.fileTransfer = controller
        this.fileMessage = status
        try {
            const message = await transfer(controller.signal)
            if (!controller.signal.aborted) this.fileMessage = message
        } catch (error) {
            if (!controller.signal.aborted) this.fileMessage = error instanceof Error ? error.message : String(error)
        } finally {
            if (this.fileTransfer === controller) this.fileTransfer = undefined
        }
    }

    override async getRecoveryToken (): Promise<RecoveryToken> {
        return { type: DESKTOP_RECOVERY_TYPE, profile: this.profile }
    }

    override ngOnDestroy (): void {
        this.closeDiagnostics()
        this.clearFilePanel()
        this.session?.dispose()
        this.credentials = {}
        super.ngOnDestroy()
    }
}
