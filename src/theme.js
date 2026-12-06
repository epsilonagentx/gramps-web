import {
  DynamicScheme,
  Hct,
  MaterialDynamicColors,
  TonalPalette,
  Variant,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities'

export const DEFAULT_PRIMARY = '#6d4c41'

export function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function getCurrentTheme(theme) {
  return theme === undefined || theme === 'system' ? getSystemTheme() : theme
}

function toKebabCase(str) {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
}

export function applyColors(primaryHex = DEFAULT_PRIMARY, isDark = false) {
  const primaryHct = Hct.fromInt(argbFromHex(primaryHex))

  const primaryPalette = TonalPalette.fromHueAndChroma(
    primaryHct.hue,
    primaryHct.chroma
  )

  const scheme = new DynamicScheme({
    sourceColorHct: primaryHct,
    variant: Variant.TONAL_SPOT,
    isDark,
    contrastLevel: 0,
    // Preserve the seed's own hue+chroma rather than TONAL_SPOT's fixed values.
    primaryPalette,
    // One accent: the secondary roles come from the same hue, so edit/add
    // actions and the floating buttons match everything else.
    secondaryPalette: primaryPalette,
    // Chroma 0 → pure neutral grays; no hue tint bleeds into surfaces.
    neutralPalette: TonalPalette.fromHueAndChroma(primaryHct.hue, 0),
    neutralVariantPalette: TonalPalette.fromHueAndChroma(primaryHct.hue, 0),
  })

  const root = document.documentElement
  for (const [name, color] of Object.entries(MaterialDynamicColors)) {
    if (typeof color?.getArgb !== 'function') continue
    root.style.setProperty(
      `--md-sys-color-${toKebabCase(name)}`,
      hexFromArgb(color.getArgb(scheme))
    )
  }

  // Primary: use seed's own tone clamped to [30, 50] so users see their chosen
  // colour on the app bar. Tone 30-50 always reads white on-primary text.
  const primaryTone = isDark
    ? Math.min(80, Math.max(60, Math.round(primaryHct.tone)))
    : Math.min(50, Math.max(30, Math.round(primaryHct.tone)))
  const accent = hexFromArgb(primaryPalette.tone(primaryTone))
  root.style.setProperty('--md-sys-color-primary', accent)

  // M3 achromatic tones 90-98 are darker than expected for a web app.
  // Override light-mode surfaces to lighter neutrals.
  if (!isDark) {
    root.style.setProperty('--md-sys-color-background', '#ffffff')
    root.style.setProperty('--md-sys-color-surface', '#ffffff')
    // lowest/low/container → menus, cards, sheets: white
    root.style.setProperty('--md-sys-color-surface-container-lowest', '#ffffff')
    root.style.setProperty('--md-sys-color-surface-container-low', '#ffffff')
    root.style.setProperty('--md-sys-color-surface-container', '#ffffff')
    // high → dialogs, raised surfaces: white (md-dialog uses this token)
    root.style.setProperty('--md-sys-color-surface-container-high', '#ffffff')
    // highest → filled text-field/select backgrounds: light gray
    root.style.setProperty(
      '--md-sys-color-surface-container-highest',
      'rgb(235, 235, 235)'
    )
  }

  // Action color for edit/add/delete buttons: the accent itself, so the tone
  // clamp above already keeps it readable against the background.
  root.style.setProperty('--mdc-theme-secondary', accent)
  root.style.setProperty(
    '--mdc-theme-on-secondary',
    primaryTone < 60 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.87)'
  )
}

export function applyScheme(primaryHex = DEFAULT_PRIMARY, theme) {
  const isDark = getCurrentTheme(theme) === 'dark'
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
  applyColors(primaryHex, isDark)
}
