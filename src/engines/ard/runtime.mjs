import './ard/ard-patch.js'
import Rfb from './noVNC/core/rfb.js'
import KeyTable from './noVNC/core/input/keysym.js'

export default class Ard extends Rfb {
    _handleWheel (event) {
        if (!this._rfbAppleARD || !this.reverseScroll) {
            return super._handleWheel(event)
        }
        return super._handleWheel({
            clientX: event.clientX,
            clientY: event.clientY,
            deltaMode: event.deltaMode,
            deltaX: -event.deltaX,
            deltaY: -event.deltaY,
            stopPropagation: () => event.stopPropagation(),
            preventDefault: () => event.preventDefault(),
        })
    }

    _handleKeyEvent (keysym, code, down, numlock, capslock) {
        if (this._rfbAppleARD && this.windowsCtrlAsCommand) {
            if (keysym === KeyTable.XK_Control_L) {
                keysym = KeyTable.XK_Super_L
                code = 'MetaLeft'
            } else if (keysym === KeyTable.XK_Control_R) {
                keysym = KeyTable.XK_Super_R
                code = 'MetaRight'
            } else if (keysym === KeyTable.XK_Super_L) {
                keysym = KeyTable.XK_Control_L
                code = 'ControlLeft'
            } else if (keysym === KeyTable.XK_Super_R) {
                keysym = KeyTable.XK_Control_R
                code = 'ControlRight'
            }
        }
        return super._handleKeyEvent(keysym, code, down, numlock, capslock)
    }
}
