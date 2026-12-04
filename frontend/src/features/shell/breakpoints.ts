/** The widgets shell frames the app from 768px wide and 480px high; the height clause keeps a phone in landscape on the phone layout. */
export const SHELL_QUERY = '(min-width: 48rem) and (min-height: 30rem)'

const SHELL_MIN_WIDTH = 768
const SHELL_MIN_HEIGHT = 480
const SHEET_MAX_WIDTH = 640

/** True when the widgets shell (header, profile menu, sidebar) frames the screen. */
export function hasShellChrome(width: number, height: number): boolean {
  return width >= SHELL_MIN_WIDTH && height >= SHELL_MIN_HEIGHT
}

/** True when forms are bottom sheets: the Tailwind `sm` breakpoint (640px) is where they turn into centred dialogs. */
export function usesBottomSheet(width: number): boolean {
  return width < SHEET_MAX_WIDTH
}
