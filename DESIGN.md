# Racenxt design guide

One look across the fan page, the athlete's editor, sign-up and (later) the iOS/Android apps.
Reference component: the **Where to watch** sheet (`tools/fan_watch.css`). Build every new popup, sheet and list like it.

## Colours
| Use | Value |
|---|---|
| Page background | `#0d0e11` |
| Sheet / card | `#16181d`, border `#2c2f37` |
| Row / field | `#1d2026`, border `#2a2d35`, hover `#23262d` / `#3a3d46` |
| Input background | `#0d0e11`, border `#2a2d35` |
| Text / muted / dim | `#f2f2ef` / `#9a9ca3` / `#6c6f77` |
| Accent | the championship colour (`--c`), otherwise Racenxt orange `#FF5A1F` |
| Accent tint (icon tiles, selected rows) | `color-mix(in srgb, var(--c) 14%, transparent)` |
| Backdrop | `rgba(5,6,8,.62)` + `blur(2px)` |

## Type
- Small label above titles: Barlow Condensed 700, 12px, letter-spacing .16em, uppercase, accent colour.
- Sheet / section title: Barlow Condensed 700, 24px, uppercase.
- Row title: Barlow 600, 17px. Row subtitle: Barlow 500, 13.5px, muted.
- Body and fields: Barlow 16px (never smaller on inputs: avoids zoom on iPhone).

## Shapes
- Sheets and cards: radius 22px. Rows and buttons: 14–16px. Icon tiles: 12px, 42px square.
- Round close button: 36px, `#1f2228`, border `#2f323a`, X icon (not a "×" character).
- Tap targets at least 44px high. Rows 64px.

## Sheets (every popup)
- Phone: slides up from the bottom, grab handle, swipe down to close, safe-area padding.
- Computer (≥700px): centred card, max ~520–560px wide, appears with a small scale + fade.
- Header: accent label, title, round close button. Content in rows or fields. Footer actions full width.
- Motion: 0.32s `cubic-bezier(.2,.85,.25,1)` in; ~0.25s out. Backdrop fades. `prefers-reduced-motion`: fade only.
- Always: focus moves into the sheet, Tab stays inside, Esc closes, focus returns to the button that opened it, page scroll locked.

## Buttons
- Primary: accent background, white text, radius 14px, 48px high in sheet footers.
- Secondary: `#1d2026` with border. Ghost: transparent, muted text.
- Segmented choices (e.g. Original / White / Black): `#0d0e11` track, selected segment `#23262d`.

## Words
- Plain, short, verb first ("Add your logo", "Save"). No jargon.
- Same names everywhere: **Official stream**, **TV broadcast** (fans) / **TV broadcasters** + **Event broadcast** (admin).

## Keyboard up (phones)
- The keyboard slides over the page, like Linktree: nothing moves up with it. Buttons at the bottom (Continue, Save) stay under it.
- Only the box being typed in scrolls into the free part of the screen (rnx-ui.js; `--kb` and `html.kb-open` while it's up give the scroll room).
- Small forms (box + their own buttons) use `.rx-comp` or `data-reveal`: focusing a box shows the whole form, buttons included.
- Enter goes to the next box (`enterkeyhint="next"`, handled app-wide) or does the form's action (`enterkeyhint="done"` / `"go"`). Tapping outside a box closes the keyboard.
- Text boxes that aren't about the person get `autocomplete="off" data-form-type="other"` and no "name/address" wording in id or label, so iPhone doesn't offer contact autofill.
- Pages load with `interactive-widget=overlays-content` in the viewport tag, so Android keyboards cover the page too.

## Link boxes (rnx-links.js)
- One box per link: the hint inside the box, the app's logo in a round tile on the right. No label above.
- Social usernames show an "@" in front; a pasted profile link becomes the username, a link pasted in the wrong box moves to its own box.
- Other links show the site's own logo. A small green tick when it looks right; red outline + one short line under the box only after leaving it.

## Sign-in
- Email only, then a 6-digit code by email (six boxes, checked as soon as the 6th digit is in). No passwords anywhere.
