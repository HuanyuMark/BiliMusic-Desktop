import {create} from 'zustand'
import {
  clampTextScale,
  parseTextScale,
  TEXT_SCALE_DEFAULT,
  TEXT_SCALE_STORAGE_KEY,
  textScaleCssValue,
} from '../domain/textScale'

function readScale(): number {
  try {
    return parseTextScale(typeof localStorage === 'undefined' ? undefined : localStorage.getItem(TEXT_SCALE_STORAGE_KEY))
  } catch {
    return TEXT_SCALE_DEFAULT
  }
}

/** Drives every --text-* token through one root variable. */
export function applyTextScale(scale: number): void {
  if (typeof document === 'undefined') return
  document.documentElement.style.setProperty('--text-scale', textScaleCssValue(scale))
}

const initialScale = readScale()

export const useTextScaleStore = create<{scale: number; setScale: (value: number) => void}>((set) => ({
  scale: initialScale,
  setScale(requested) {
    const scale = clampTextScale(requested)
    try {
      localStorage.setItem(TEXT_SCALE_STORAGE_KEY, String(scale))
    } catch {
      /* The setting still applies when storage is unavailable. */
    }
    set({scale})
    applyTextScale(scale)
  },
}))

applyTextScale(initialScale)

// Floating-lyrics and tray windows share localStorage; mirror changes made in
// another window. `storage` does not fire in the window that wrote the value.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== TEXT_SCALE_STORAGE_KEY) return
    const scale = parseTextScale(event.newValue)
    useTextScaleStore.setState({scale})
    applyTextScale(scale)
  })
}
