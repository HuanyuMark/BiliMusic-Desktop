/**
 * Text scale is stored as an integer percentage. The slider stops at 150%;
 * the numeric input in the setting can go higher, so the domain clamps to a
 * safety ceiling that the UI never advertises.
 */
export const TEXT_SCALE_STORAGE_KEY = 'bilimusic-text-scale'
export const TEXT_SCALE_DEFAULT = 100
export const TEXT_SCALE_MIN = 50
export const TEXT_SCALE_SLIDER_MAX = 150
export const TEXT_SCALE_SAFETY_MAX = 1000

export function clampTextScale(value: number): number {
  if (!Number.isFinite(value)) return TEXT_SCALE_DEFAULT
  return Math.min(TEXT_SCALE_SAFETY_MAX, Math.max(TEXT_SCALE_MIN, Math.round(value)))
}

/** Missing or non-numeric storage keeps the default; numbers are clamped. */
export function parseTextScale(value: string | null | undefined): number {
  if (value == null || value.trim() === '') return TEXT_SCALE_DEFAULT
  const parsed = Number(value)
  return Number.isFinite(parsed) ? clampTextScale(parsed) : TEXT_SCALE_DEFAULT
}

/** The numeric draft field: empty or non-numeric input has no valid value. */
export function textScaleFromInput(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? clampTextScale(parsed) : undefined
}

export function textScaleCssValue(scale: number): string {
  return String(clampTextScale(scale) / 100)
}

/** Above the slider maximum the slider stays pinned while the input takes over. */
export function textScaleSliderValue(scale: number): number {
  return Math.min(clampTextScale(scale), TEXT_SCALE_SLIDER_MAX)
}

export function textScaleShowsInput(scale: number): boolean {
  return clampTextScale(scale) >= TEXT_SCALE_SLIDER_MAX
}

export function textScaleLabel(scale: number): string {
  return `${clampTextScale(scale)}%`
}

/** Only values above the slider range can clip fixed-height containers. */
export function textScaleHint(scale: number): string | undefined {
  return clampTextScale(scale) > TEXT_SCALE_SLIDER_MAX
    ? '超过 150% 后，部分固定高度的界面可能被截断，后续版本会继续优化。'
    : undefined
}
