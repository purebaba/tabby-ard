import type { Profile } from 'tabby-core'
import type { DesktopOptions } from './options'

export interface DesktopProfile extends Profile {
    options: DesktopOptions
}
