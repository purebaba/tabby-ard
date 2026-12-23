import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

let nextImport = 0

/** Use Chromium's module loader for upstream browser ES modules in Tabby's renderer. */
export function loadBrowserModule<T> (relativePath: string): Promise<T> {
    const url = pathToFileURL(join(__dirname, '..', 'runtime', relativePath)).href
    return new Promise((resolve, reject) => {
        const eventName = `tabby-ard-module-${nextImport++}`
        const script = document.createElement('script')
        script.type = 'module'

        const fail = () => {
            cleanup()
            reject(new Error(`Could not load the desktop engine (${relativePath}).`))
        }
        const loaded = (event: Event) => {
            const module = (event as CustomEvent<T | null>).detail
            if (module === null) {
                fail()
                return
            }
            cleanup()
            resolve(module)
        }
        const cleanup = () => {
            clearTimeout(timeout)
            document.removeEventListener(eventName, loaded)
            script.remove()
        }
        const timeout = setTimeout(fail, 15000)

        document.addEventListener(eventName, loaded)
        script.onerror = fail
        script.textContent = `
            const report = detail => document.dispatchEvent(new CustomEvent(${JSON.stringify(eventName)}, { detail }));
            import(${JSON.stringify(url)}).then(report, () => report(null));
        `
        document.head.appendChild(script)
    })
}
