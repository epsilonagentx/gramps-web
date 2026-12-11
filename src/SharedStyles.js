import {css} from 'lit'

/*
 * A card: a framed block that groups one part of a page. `cardSurface` is the
 * frame alone, for a plain element; `cardStyles` makes a component's own host
 * the card and sets its heading to fit inside one.
 */
export const cardSurface = css`
  box-sizing: border-box;
  padding: 20px 24px;
  background-color: var(--grampsjs-card-background-color);
  border: 1px solid var(--grampsjs-card-border-color);
  border-radius: var(--grampsjs-card-radius);
`

export const cardHeading = css`
  h3 {
    margin: 0 0 14px;
    font-size: 1.1em;
    font-weight: 550;
  }
`

export const cardStyles = css`
  :host {
    display: block;
    ${cardSurface}
    /* The card is the surface; lists inside it sit directly on it. */
    --md-list-container-color: transparent;
  }

  ${cardHeading}
`

export const sharedStyles = css`
  /* The floating action button: one place for every view that has one. */
  md-fab {
    position: fixed;
    bottom: 24px;
    right: 24px;
    /* Above the sticky pagination bar, which runs under it. */
    z-index: 3;
    --md-fab-container-width: 40px;
    --md-fab-container-height: 40px;
    --md-fab-container-shape: 12px;
    --md-fab-icon-size: 20px;
  }

  :host {
    line-height: 1.6;
    --grampsjs-body-font-family: 'Inter var', sans-serif;
    --grampsjs-heading-font-family: 'Inter var', sans-serif;
    --grampsjs-mono-font-family: 'Commit Mono', monospace;
    --md-ref-typeface-plain: 'Inter var', sans-serif;
    /* One body size for the whole app, matching the sidebar's rows. Everything
       written in em scales off this, so lowering it carries those with it; the
       px sizes scattered through individual components do not follow and are
       still being worked through. */
    --grampsjs-body-font-size: 14.5px;
    font-size: var(--grampsjs-body-font-size);
    /* Form fields write at the body size rather than M3's 16px. Set here, not
       with the other field tokens in global.css, because the body size is only
       defined on the host: a :root token referring to it would resolve empty. */
    --md-outlined-text-field-input-text-size: var(--grampsjs-body-font-size);
    --md-outlined-text-field-label-text-size: var(--grampsjs-body-font-size);
    --md-outlined-select-text-field-input-text-size: var(
      --grampsjs-body-font-size
    );
    --md-outlined-select-text-field-label-text-size: var(
      --grampsjs-body-font-size
    );
    /* The options of a select open as menu items, which default to 56px rows
       in 16px text: a Month or Day list then runs far off the screen. A
       caller that sets its own height on a menu still wins. */
    --md-menu-item-one-line-container-height: 40px;
    --md-menu-item-top-space: 0px;
    --md-menu-item-bottom-space: 0px;
    --md-menu-item-label-text-size: var(--grampsjs-body-font-size);
    font-family: var(--grampsjs-body-font-family);
    --grampsjs-body-font-weight: 340;
    font-weight: var(--grampsjs-body-font-weight);
    --mdc-typography-font-family: var(--grampsjs-body-font-family);
    --md-sys-typescale-headline-small-font: var(--grampsjs-heading-font-family);
    --md-sys-typescale-headline-medium-font: var(
      --grampsjs-heading-font-family
    );
    --md-sys-typescale-headline-large-font: var(--grampsjs-heading-font-family);
    --md-sys-typescale-body-small-font: var(--grampsjs-body-font-family);
    --md-sys-typescale-body-medium-font: var(--grampsjs-body-font-family);
    --md-sys-typescale-body-large-font: var(--grampsjs-body-font-family);
    --md-primary-tab-label-text-weight: 425;
    --md-primary-tab-label-text-size: 16px;
    --md-primary-tab-active-indicator-height: 3px;
    --md-divider-thickness: 0px;
    --md-list-item-leading-space: 16px;
    --md-list-item-trailing-space: 16px;
    --mdc-list-side-padding: 16px;
  }

  md-list-item {
    --md-list-item-label-text-weight: var(--grampsjs-body-font-weight);
    /* A list item's label is body text — it should not be pinned to a size the
       body no longer uses. */
    --md-list-item-label-text-size: var(--grampsjs-body-font-size);
    --md-list-item-supporting-text-color: var(--grampsjs-body-font-color-50);
    --md-list-item-trailing-supporting-text-color: var(
      --grampsjs-body-font-color-60
    );
    --md-list-item-trailing-supporting-text-size: 0.875rem;
    --md-list-item-trailing-supporting-text-weight: 380;
  }

  label {
    display: inline-flex;
    place-items: center;
    gap: 12px;
    /* Was a flat 15px, a notch under the old 17px body. At the size the body
       runs now that would have made labels the larger of the two. */
    font-size: var(--grampsjs-body-font-size);
    font-weight: 350;
    color: var(--md-sys-color-on-background);
  }

  h2,
  h3,
  h4 {
    font-weight: 500;
    font-family: var(--grampsjs-heading-font-family);
    color: var(--grampsjs-color-shade-40);
  }

  h1 {
    font-weight: 400;
    font-family: var(--grampsjs-heading-font-family);
    font-size: 34px;
  }

  h2 {
    font-weight: 550;
    font-size: 30px;
    margin-top: 10px;
    margin-bottom: 30px;
  }

  h3 {
    font-weight: 550;
    font-size: 18px;
    margin-top: 40px;
    margin-bottom: 30px;
  }

  h4 {
    font-size: 16px;
  }

  /* The label over a form field or group: small and muted, so the fields
     themselves carry the weight of the form. */
  h4.label {
    margin: 1.6em 0 0.5em;
    font-family: var(--grampsjs-body-font-family);
    font-size: 0.9em;
    font-weight: 500;
    color: var(--grampsjs-body-font-color-60);
  }

  b,
  strong {
    font-weight: 600;
  }

  a:link,
  a:visited,
  span.link {
    color: var(--grampsjs-color-link-font);
    text-decoration: none;
  }

  a:hover,
  span.link:hover {
    color: var(--grampsjs-color-link-hover);
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }

  .link {
    cursor: pointer;
  }

  /* md-icon stretches its slotted content to fill the host, so this is what
     sizes every icon that goes through renderIconSvg() — the svg's own 24px
     attributes are presentation attributes and lose to md-icon's ::slotted
     rule. A more specific selector still wins, which is how .linkicon below
     and the app bar's buttons keep their own sizes. */
  md-icon {
    --md-icon-size: var(--grampsjs-icon-size, 24px);
  }

  .linkicon {
    --md-icon-size: 15px;
    margin-right: 8px;
    position: relative;
    bottom: -1px;
    opacity: 0.7;
  }

  .nopointer {
    pointer-events: none;
  }

  i svg {
    height: 1em;
    top: 0.125em;
    position: relative;
  }

  .md {
    font-weight: 400;
  }

  hr {
    border: 0;
    height: 1px;
    background: var(--grampsjs-body-font-color-20);
  }

  dt {
    font-size: 14px;
    color: var(--grampsjs-body-font-color-50);
    font-weight: 400;
    margin-bottom: 0.2em;
  }

  dd {
    margin: 0;
    padding: 0 0 1em 0;
  }

  dl div {
    float: left;
    margin-right: 3rem;
  }

  p {
    margin-top: 1.2em;
    margin-bottom: 1.2em;
  }

  mwc-list {
    --mdc-list-item-graphic-margin: 16px;
  }

  mwc-list.large {
    --mdc-typography-subtitle1-color: var(--grampsjs-body-font-color-100);
    --mdc-typography-subtitle1-font-size: var(--grampsjs-body-font-size);
    --mdc-typography-subtitle1-font-weight: var(--grampsjs-body-font-weight);
    --mdc-typography-subtitle1-letter-spacing: -0.01em;
  }

  .avatar.skeleton {
    width: 44px;
    height: 44px;
    border-radius: 22px;
  }

  .float-right {
    float: right;
  }

  grampsjs-icon.inline {
    vertical-align: middle;
    padding-right: 0.2em;
    position: relative;
    bottom: auto;
    top: auto;
    color: var(--grampsjs-body-font-color-35);
  }

  grampsjs-icon.male {
    color: var(--color-boy);
  }

  grampsjs-icon.female {
    color: var(--color-girl);
  }

  .event {
    margin-right: 1em;
  }

  .event i svg path {
    fill: var(--grampsjs-body-font-color-40);
  }

  .event i svg {
    height: 16px;
    width: auto;
  }

  .edit {
    color: var(--md-sys-color-primary);
  }

  h2 .given-name {
    text-decoration: underline var(--grampsjs-body-font-color-60);
    text-underline-offset: 0.15em;
    text-decoration-thickness: 0.1rem;
  }

  span.skeleton {
    display: inline-block;
    background-color: var(--grampsjs-color-skeleton-background);
    background: linear-gradient(
      110deg,
      var(--grampsjs-color-skeleton-base) 8%,
      var(--grampsjs-color-skeleton-shine) 18%,
      var(--grampsjs-color-skeleton-base) 33%
    );
    opacity: 0.8;
    border-radius: 3px;
    background-size: 200% 100%;
    animation: 1.5s shine linear infinite;
  }

  div.skeleton {
    background-color: var(--grampsjs-color-skeleton-background);
    background: linear-gradient(
      110deg,
      var(--grampsjs-color-skeleton-base) 8%,
      var(--grampsjs-color-skeleton-shine) 18%,
      var(--grampsjs-color-skeleton-base) 33%
    );
    opacity: 0.8;
    background-size: 200% 100%;
    animation: 1.5s shine linear infinite;
  }

  .alert {
    background-color: var(--grampsjs-alert-background-color);
    border-left: 4px solid var(--grampsjs-alert-border-color);
    border-radius: 5px;
    padding: 0.8em 1em;
    font-size: 0.8em;
    color: var(--grampsjs-body-font-color);
    margin: 1.5em 0;
  }

  .alert.error {
    background-color: var(--grampsjs-alert-error-background-color);
    border-left-color: var(--grampsjs-alert-error-border-color);
  }

  .alert.warn {
    background-color: var(--grampsjs-alert-warn-background-color);
    border-left-color: var(--grampsjs-alert-warn-border-color);
  }

  .success {
    color: var(--grampsjs-alert-success-font-color);
  }

  .error {
    color: var(--grampsjs-alert-error-font-color);
  }

  .warn {
    color: var(--grampsjs-alert-warn-font-color);
  }

  @keyframes shine {
    to {
      background-position-x: -200%;
    }
  }

  /* md-circular-progress pads its ring by 4px on every side. Size it by the
     ring, then pull the box back in so a spinner takes the room of its
     --grampsjs-spinner-size. */
  md-circular-progress.spinner {
    --md-circular-progress-size: calc(var(--grampsjs-spinner-size, 24px) + 8px);
    --md-circular-progress-active-indicator-width: 8;
    margin: -4px;
  }

  md-circular-progress.spinner.closed {
    visibility: hidden;
  }

  grampsjs-task-progress-indicator.button {
    position: relative;
    top: 6px;
    left: 10px;
  }

  grampsjs-task-progress-indicator.button-left {
    position: relative;
    top: 6px;
    right: 10px;
  }

  h2.editable:hover {
    background-color: var(--grampsjs-editable-title-hover-background-color);
  }

  .monospace {
    font-family: var(--grampsjs-mono-font-family);
    border: 1px solid var(--grampsjs-body-font-color-15);
    border-radius: 5px;
    background-color: var(--grampsjs-body-font-color-5);
    padding: 0.3em;
    font-size: 0.9em;
    color: var(--grampsjs-color-monospace);
  }

  md-outlined-text-field.drag-hover {
    --md-outlined-text-field-outline-color: var(--md-sys-color-primary);
    --md-outlined-text-field-hover-outline-color: var(--md-sys-color-primary);
    --md-outlined-text-field-hover-outline-width: var(--md-sys-color-primary);
    --md-outlined-text-field-outline-width: var(--md-sys-color-primary);
    --md-outlined-text-field-input-text-color: var(
      --grampsjs-body-font-color-50
    );
    --md-outlined-text-field-hover-input-text-color: var(
      --grampsjs-body-font-color-40
    );
  }

  @media (max-width: 768px) {
    :host {
      /* Narrow screens run a step smaller so more of a row fits. Redefining
         the token rather than setting font-size directly means everything keyed
         off it comes down too, which the old flat 16px here did not do. */
      --grampsjs-body-font-size: 14px;
      --md-list-item-leading-space: 8px;
      --md-list-item-trailing-space: 8px;
      --mdc-list-side-padding: 8px;
    }

    [slot='trailing-supporting-text'] {
      display: none;
    }

    h1 {
      font-size: 24px;
    }

    h2 {
      font-size: 24px;
    }

    h3 {
      font-size: 20px;
    }

    h4 {
      font-size: 18px;
    }
  }

  /* Hover state layer for clickable list items in view mode */
  md-list:not(.activatable):not(.toc-list) md-list-item[type='button'] {
    --md-list-item-hover-state-layer-color: var(--md-sys-color-on-surface);
    --md-list-item-hover-state-layer-opacity: 0.08;
    --md-list-item-pressed-state-layer-color: var(--md-sys-color-on-surface);
    --md-list-item-pressed-state-layer-opacity: 0.12;
  }
`

/* A leading list icon or thumbnail as a 40px circle, replicating mwc-list-item
   graphic="avatar". */
export const listAvatarStyles = css`
  grampsjs-img[slot='start'],
  grampsjs-icon[slot='start'] {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    overflow: hidden;
    border-radius: 50%;
    flex-shrink: 0;
  }

  /* The 40px above is the circular container. grampsjs-icon draws into its
     content box, so pad it back to a 24px glyph. */
  grampsjs-icon[slot='start'] {
    box-sizing: border-box;
    padding: 8px;
    background-color: var(--grampsjs-color-icon-background);
  }
`

export const personListItemStyles = [
  listAvatarStyles,
  css`
    /* Increase vertical spacing to match mwc-list-item */
    md-list-item {
      --md-list-item-one-line-container-height: 64px;
      --md-list-item-two-line-container-height: 80px;
      --md-list-item-three-line-container-height: 96px;
      --md-list-item-top-space: 12px;
      --md-list-item-bottom-space: 12px;
    }

    /* Cursor for clickable items in view mode */
    md-list:not(.activatable) md-list-item[type='button'] {
      cursor: pointer;
    }

    span.date-col {
      display: inline-block;
      min-width: 12ch;
      margin-inline-end: 0.5em;
    }
  `,
]

/* Drives all six md-icon-button colour tokens from one variable. An inherited
   `color` does not reach the icon, so include these styles and set:

     md-icon-button {
       --grampsjs-icon-button-color: var(--grampsjs-body-font-color-50);
     }

   The variable inherits, so setting it on an ancestor or on a class such as
   `.edit` recolours a subset. Two optional companions:
   `--grampsjs-icon-button-disabled-color` defaults to the enabled colour, and
   `--grampsjs-icon-button-disabled-opacity` should be 1 once the disabled
   colour is itself dimmed. Every fallback is md's own default, so a button that
   sets nothing keeps the standard appearance.

   These styles match by tag name, so they stay opt-in. */
export const iconButtonColorStyles = css`
  md-icon-button {
    --md-icon-button-icon-color: var(
      --grampsjs-icon-button-color,
      var(--md-sys-color-on-surface-variant)
    );
    --md-icon-button-hover-icon-color: var(
      --grampsjs-icon-button-color,
      var(--md-sys-color-on-surface-variant)
    );
    --md-icon-button-focus-icon-color: var(
      --grampsjs-icon-button-color,
      var(--md-sys-color-on-surface-variant)
    );
    --md-icon-button-pressed-icon-color: var(
      --grampsjs-icon-button-color,
      var(--md-sys-color-on-surface-variant)
    );
    --md-icon-button-disabled-icon-color: var(
      --grampsjs-icon-button-disabled-color,
      var(--grampsjs-icon-button-color, var(--md-sys-color-on-surface))
    );
    --md-icon-button-disabled-icon-opacity: var(
      --grampsjs-icon-button-disabled-opacity,
      0.38
    );
  }
`

/* Icon buttons sitting on the app bar inherit its colour, and are 48px so that
   they line up with each other and with the bar's own height.

   The glyph inside is 20px rather than md's default 24px: the bar sits directly
   above the sidebar, whose rows and collapsed rail draw their icons at 20, and
   the hamburger reads a size too big against them otherwise. The button itself
   stays 48px — that is the hit area, not the drawing. */
/* The floating zoom control that sits over a chart — the tree/fan/relationship
   charts and the timeline. Only the chrome lives here; each view positions its
   own copy, because their containing blocks are inset differently.

   Defined once because the two were drifting: the timeline's had no surface at
   all, and the tree's fill alone was invisible in light mode, where theme.js
   overrides surface-container-low to #ffffff — the same value as the background
   behind the chart. The outline and shadow are what actually make it read as a
   raised control, in either theme. */
export const chartControlsStyles = [
  iconButtonColorStyles,
  css`
    .chart-controls {
      position: absolute;
      display: flex;
      flex-direction: column;
      z-index: 1;
      padding: 4px 0;
      border-radius: 16px;
      background-color: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--md-sys-color-outline-variant);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
      /* Zoom is the primary action on a chart you are meant to navigate; the
         35% used for secondary chrome was the least legible glyph on the page. */
      --grampsjs-icon-button-color: var(--grampsjs-body-font-color-70);
    }

    .chart-controls md-icon-button:hover {
      --grampsjs-icon-button-color: var(--grampsjs-body-font-color-100);
    }

    .chart-controls md-icon-button {
      --md-icon-button-icon-size: var(--grampsjs-icon-size, 20px);
    }
  `,
]

export const appBarIconButtonStyles = [
  iconButtonColorStyles,
  css`
    /* Sized off the bar rather than at Material's 48px: the bar is half that
       tall, so a 48px button would spill out of it. The state layer and the box
       both have to be set — the layer alone leaves the button's own 48px
       min-height in place.

       This cannot shrink the hit area on its own. md-icon-button also renders a
       .touch span at max(48px, 100%), hard-coded with no token behind it, which
       at this size hangs 8px below the bar and swallows clicks meant for the
       page. Every icon button in the bar therefore carries touch-target="none",
       the one attribute that turns it off. */
    md-icon-button {
      --grampsjs-icon-button-color: currentColor;
      width: var(--grampsjs-app-bar-icon-button-size);
      height: var(--grampsjs-app-bar-icon-button-size);
      --md-icon-button-state-layer-width: var(
        --grampsjs-app-bar-icon-button-size
      );
      --md-icon-button-state-layer-height: var(
        --grampsjs-app-bar-icon-button-size
      );
      --md-icon-button-icon-size: 20px;
    }
  `,
]

/* Menus opened from the shell: the sidebar's account menu and the theme
   selector's collapsed form.

   Material's own default label is body-large (16px), a size larger than the
   sidebar rows the menu opens over. This brings it in line with that scale, in
   one place, so the menus cannot drift from the rows they belong to. The icons
   need nothing here — they follow --grampsjs-icon-size through the md-icon rule
   in sharedStyles. Row height is left to the caller: a menu is allowed to be
   roomier than a navigation row. */
export const shellMenuStyles = css`
  md-menu-item {
    --md-menu-item-top-space: 0px;
    --md-menu-item-bottom-space: 0px;
    --md-menu-item-label-text-size: 14.5px;
    --icon-color: var(--grampsjs-body-font-color-35);
  }
`

/* The pre-login screens — log in, register, reset password — are the only
   places in the app without an app bar, so they share one full-page card
   layout: a centred card, an icon badge, a title and subtitle, borderless
   fields whose placeholder carries the label, and a full-width action button.
   Colours come from the --grampsjs-login-* tokens in global.css. */
export const authCardStyles = css`
  .page {
    box-sizing: border-box;
    position: relative;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    /* The extra top padding keeps the card clear of the theme selector in the
       corner, which is out of flow. */
    padding: 64px 24px 24px;
  }

  .card {
    box-sizing: border-box;
    width: 100%;
    max-width: 23em;
    padding: 2.5em 2em 2em;
    border: 1px solid var(--grampsjs-login-card-border-color);
    border-radius: 18px;
    background-color: var(--grampsjs-login-card-background-color);
    box-shadow: var(--grampsjs-login-card-shadow);
    text-align: center;
  }

  .badge {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin: 0 auto 1.1em;
    border-radius: 50%;
    background-color: color-mix(
      in srgb,
      var(--md-sys-color-primary) 20%,
      transparent
    );
  }

  h1 {
    font-family: var(--grampsjs-heading-font-family);
    font-size: 1.45em;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.2;
    margin: 0 0 0.3em;
    color: var(--md-sys-color-on-surface);
  }

  /* Some Gramps strings are lowercase ('reset password'); as a heading they
     need a capital, and ::first-letter is safe across languages where
     text-transform: capitalize would not be. */
  .sentence-case::first-letter {
    text-transform: uppercase;
  }

  /* ::first-letter does not apply to inline boxes. */
  span.sentence-case {
    display: inline-block;
  }

  p.subtitle {
    margin: 0 0 1.9em;
    font-size: 0.95em;
    line-height: 1.4;
    color: var(--grampsjs-body-font-color-60);
  }

  input {
    box-sizing: border-box;
    display: block;
    width: 100%;
    height: 52px;
    margin-bottom: 0.7em;
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: 12px;
    background-color: var(--grampsjs-login-field-background-color);
    color: var(--md-sys-color-on-surface);
    font-family: var(--grampsjs-body-font-family);
    /* 16px keeps iOS Safari from zooming in on focus. */
    font-size: 16px;
    font-weight: 400;
    outline: none;
    caret-color: var(--md-sys-color-primary);
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }

  input::placeholder {
    color: var(--grampsjs-body-font-color-45);
  }

  input:focus {
    background-color: var(--grampsjs-login-field-background-color-focus);
    border-color: color-mix(
      in srgb,
      var(--md-sys-color-primary) 55%,
      transparent
    );
  }

  input.invalid,
  input.invalid:focus {
    border-color: var(--md-sys-color-error);
  }

  /* Chrome paints its own fill colour over autofilled fields; the inset shadow
     is the only way to restore the field background. */
  input:-webkit-autofill,
  input:-webkit-autofill:hover,
  input:-webkit-autofill:focus {
    -webkit-text-fill-color: var(--md-sys-color-on-surface);
    -webkit-box-shadow: 0 0 0 1000px
      var(--grampsjs-login-field-background-color) inset;
    caret-color: var(--md-sys-color-on-surface);
  }

  /* The placeholder carries the visible label, so the real label is kept for
     screen readers only. */
  label {
    display: block;
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  p.error-text {
    margin: -0.3em 0 0.7em;
    padding: 0 4px;
    font-size: 0.8em;
    line-height: 1.3;
    text-align: left;
    color: var(--md-sys-color-error);
  }

  md-filled-button {
    width: 100%;
    margin-top: 0.5em;
    --md-filled-button-container-height: 48px;
    --md-filled-button-container-shape: 12px;
    --md-filled-button-label-text-size: 15px;
    --md-filled-button-label-text-weight: 500;
  }

  /* Quiet until there is something to submit. Deliberately not the disabled
     attribute: autofill does not always fire input events, and a disabled
     button would lock those users out. */
  form:has(input:placeholder-shown) md-filled-button {
    --md-filled-button-container-color: var(
      --grampsjs-login-quiet-button-background-color
    );
    --md-filled-button-label-text-color: var(--grampsjs-body-font-color-45);
  }

  .rule {
    height: 1px;
    margin: 1.6em 0 0.4em;
    background-color: var(--grampsjs-login-card-border-color);
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.5em;
    margin-top: 1.5em;
    font-size: 0.85em;
    color: var(--grampsjs-body-font-color-45);
  }

  .footer .link {
    color: var(--grampsjs-body-font-color-60);
    text-decoration: none;
  }

  .footer .link:hover {
    color: var(--md-sys-color-on-surface);
    text-decoration: underline;
  }

  /* These screens have no app bar to host the theme selector, so it sits in the
     top right corner of the page. currentColor drives both the icons and the
     active-mode underline, so setting the colour here is enough. */
  .theme-toggle {
    position: absolute;
    top: 16px;
    right: 16px;
    color: var(--grampsjs-body-font-color-50);
  }

  p.success {
    margin: 0;
    color: var(--grampsjs-alert-success-font-color);
    font-size: 1.05em;
    font-weight: 400;
    line-height: 1.5em;
  }

  p.success grampsjs-icon {
    margin-bottom: 0.4em;
  }
`
