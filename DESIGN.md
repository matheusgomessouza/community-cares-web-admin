# Design

This file is the visual source of truth for `community-cares-web-admin`. Read
it before you change a page, a component or a style. The owner approved it on
2026-12-09.

## Source

- The design file is `design/community-cares.pen` in the `transaction-manager`
  repository. Open it in Pencil (pen.dev).
- Page `01 Foundations` holds the tokens. Page `02 Components` holds the
  components (`C09 Admin Table`, `C12 App Shells`, `C13 Admin`). Page
  `04 Admin app` holds the screens of this application.
- If the code and the design file disagree, the design file wins. Two
  exceptions apply: accessibility rules and verified facts (see
  [Content](#content)).
- The public site uses the same tokens. Its `DESIGN.md` in
  `community-cares-web` has the full token and contrast tables. Keep the 2
  files in step when a token changes.

## Tokens

`tailwind.config.ts` holds the token values, with the same class names as the
public site: `surface-*`, `line*`, `fg*`, `action*`, `status-*`, `brand-*`,
`neutral-*`, `font-brand` (Shrikhand) and `font-sans` (Montserrat). Use the
Tailwind class. Do not write a hex value in a component.

- Text sizes: `text-h1` 30/36, `text-h2` 24/29, `text-h3` 20/26, `text-body`
  16/24, `text-small` 14/21, `text-caption` 12/18. Screen titles use 28 px
  bold, as the design file shows.
- Line heights are whole pixels.
- Radius: `rounded-sm` 8 px, `rounded-md` 12 px, `rounded-lg` 16 px.
- The shadcn variables (`--primary`, `--border` and the others) and the legacy
  `orange` and `gray` colors leave the code when the last screen moves to the
  tokens.

## Layout

| Screen group | 360 px | 768 px | 1440 px |
|---|---|---|---|
| Sign in and password screens | Top bar (56 px) with the logo, then 1 column with 20 px side padding. | As 360 px, content width 440 px, centered. | Brand panel of 560 px on the left (`surface-brand-tint`), form card of 440 px centered on the right. |
| New administrator (`/admins/new`) | Admin header, then the form in 1 column with 16 px side padding. | Admin header, then a form card of 440 px on the left of the content. | As 768 px. |
| Validation queue | 1 column. Each row keeps only "Ver"; the detail panel below the table holds "Aprovar" and "Rejeitar". | Header, then the table, then the detail panel at full width. | From `xl` (1280 px): the table and a detail panel of 440 px side by side. |

- No screen scrolls horizontally at 320, 360, 768, 1024 or 1440 px. Below
  `md`, the type badge moves under the address. Below `sm`, the row keeps only
  the view button.

## Components

| Component | Rule |
|---|---|
| Auth shell | `src/components/Auth/AuthShell.tsx`. Brand panel and card from `lg`; top bar and no card below `lg`. |
| Admin header | `src/components/Admin/AdminHeader.tsx`. 64 px. Logo, "Admin" badge, "Fila de validação" and "Novo administrador" from `md`, language switcher, the current admin, "Sair". The current admin is the avatar with the initials from `lg` and the name from `xl`: below `lg` the avatar pushes "Sair" out of the row, and at `lg` the name wraps. If `GET /admin-users/me` fails, the header shows no admin. The logo shows only the mark below `sm`, the small logo from `sm` and the large logo from `lg`. The language switcher is compact below `lg`. So the row fits from 320 px. The link of the current screen has `aria-current="page"` and `surface-sunken`. |
| Sign-out | `src/components/Admin/SignOutButton.tsx`. Secondary button, 40 px high, at the end of the admin header on every width. Below `lg` it shows only the icon, and "Sair" stays as its accessible name. If the session is not removed, the page stays: the icon changes to a warning icon in `status-danger`, the border turns `status-danger`, the name becomes "Tentar de novo" (visible from `lg`), the `title` and an alert say "Não foi possível sair.". After a sign-out, the other admin tabs with the header also clear the queue and open the sign-in. |
| Auth card | `surface-raised`, `line` border, `rounded-lg`, 40 px padding. Title 28 px bold, body text in `fg-secondary`. |
| Fields | 48 px high, `line-strong` border (3:1 against the surface), label above, hint and error below. |
| Queue table | Columns: location (name and address), type, actions. The selected row uses `surface-brand-tint`. |
| Queue toolbar | `src/components/Queue/QueueToolbar.tsx`. Search of 300 px (full width below `sm`) that ignores case and accents, a native type select that fits the chosen option, the Confortável/Compacta switch from `lg` (the 768 px frame has none), and the pending count. A search or a filter goes back to page 1. The browser keeps the density. |
| Queue received date | `src/components/Queue/QueueTable.tsx`. "Recebido" column of 150 px from `lg`, as in the 1440 px frame (the 768 px frame has none). The date has the order of the language (`dd/mm/aaaa` in pt-BR, `mm/dd/yyyy` in English) and the time zone `America/Sao_Paulo`. A location sent before 2026-12-15 has no date in the API and shows "Sem data". |
| Queue pages | `src/components/Queue/QueuePagination.tsx`. 10 rows a page. The table footer shows "Mostrando 1–10 de N", and the page buttons only when there are 2 pages or more. When nothing matches, a status shows "Nenhum local encontrado" and "Limpar filtros". |
| Detail panel | Photo (200 px high) or a placeholder, name, type badge, address, contact, coordinates with a map link, the 3 checks of "Antes de aprovar", then "Rejeitar" and "Aprovar". The photo loads only from an upload key (`locations/<uuid>.jpg`, `.png` or `.webp`) under `NEXT_PUBLIC_S3_PUBLIC_BASE_URL`, the rule of the API. |
| Reject dialog | Modal dialog. Title "Rejeitar este local?", the name of the location, "Cancelar" and "Rejeitar local". The delete cannot be undone. |
| Queue states | `src/components/Queue/QueueStates.tsx`. Loading shows a skeleton of the table and the panel. Empty shows "Nenhum local pendente". Error shows an alert with "Tentar de novo". A 401 or 403 shows "Sua sessão terminou" with an "Entrar" link and no retry, because only a new sign-in fixes it. |

## Interaction and accessibility

- The target is WCAG 2.2 AA.
- Every interactive element shows a 2 px focus ring in `line-focus`, with a
  2 px offset. 2 exceptions: the row buttons of the queue draw the ring inside
  the button (-2 px), because the table clips the overflow; the language
  switcher uses 1 px, because its track is 3 px wide.
- A button that waits for a request uses `aria-disabled`, not `disabled`. A
  disabled button drops the keyboard focus to the page body.
- A screen that replaces a form after an action (e-mail sent, password
  changed) moves the focus to its `h1`.
- The reset page moves the token from the address bar to the session storage
  of the tab. The token then survives a language switch, and the URLs of the
  browser history do not show it. The language switcher keeps the query
  string.
- The reject dialog is a modal dialog. Opening moves the focus to
  "Cancelar", because the other action cannot be undone. Tab stays inside the
  dialog. Escape and "Cancelar" close it and return the focus to the button
  that opened it. After a rejection, the focus goes to the `h1`.
- The "Ver" button of a row shows the location in the detail panel and moves
  the focus to the panel title.
- The text under the `h1` is a polite live region. It announces the new count
  after an approval or a rejection.
- Toasts and form messages use `role="status"` or `role="alert"`.
- If the API answers 401 to "Novo administrador", the form keeps the values and
  shows an alert with an "Entrar" link. A 403 shows a toast.
- If the sign-in fails, the form shows an alert under the button: "Usuário ou
  senha incorretos." for a 401, "Muitas tentativas sem sucesso. Tente de novo
  em 15 minutos." for a 429, and a general message for other failures.
- Every form uses `method="post"`. Without JS, the browser then sends the
  password in the request body and not in the URL.
- Each screen has one `h1`.

## Language

- The admin has 2 locales, as the public site: `pt-BR` (default, no URL
  prefix) and `en` (prefix `/en`). The owner decided this on 2026-12-09.
  `src/i18n/routing.ts` defines them.
- The design file has only pt-BR admin screens. The English text follows the
  public site's English terms.
- Every visible text is in `messages/pt-BR.json` and `messages/en.json`. Both
  files have the same keys; `src/i18n/messages.test.ts` checks this.
- A Zod message is a key of the `Validation` namespace. The form translates
  the key.
- Use `Link` and `useRouter` from `@/i18n/navigation`, so that links keep the
  locale.

## Access

- Only a signed-in administrator creates another administrator. The owner
  decided this on 2026-12-09. The sign-in screen has no sign-up link, and
  `POST /admin-users/` asks for an admin token.
- Below `md` the admin header has no navigation. On a phone, an administrator
  opens `/admins/new` by its URL.

## Content

Write only facts that the code, the API or the SOT confirms. The design file
shows data that the API does not store. The code leaves it out:

- "Enviado por <name>": the `PendingLocations` table has no author. Storing
  the name of the sender is new personal data, and the owner decides it;
- a photo in the admin avatar: `AdminUser` has no photo, so the avatar shows
  the initials;
- "Blumenau / SC" in the address and in the brand panel footer;
- "o link chega em alguns minutos" on the e-mail sent screen: nothing measures
  the delivery time;
- "Tudo validado hoje" in the empty queue: an empty queue does not prove that
  a location arrived today.

The "Recebido" column and the admin name exist since 2026-12-15: the API
stores `PendingLocations.createdAt` and has `GET /admin-users/me`
(community-cares-server PR #41). The owner approved the queue toolbar on 2026-12-15: search, the type filter,
the density switch and pagination exist since then. The search finds the name
or the address, not the district: the API has no district field. "Sair"
exists since 2026-12-11: the owner
ordered the fixes of the Security findings, and the missing sign-out was one
of them. "Atualizar fila" stays: it only fetches
the queue again. "Enviar de novo" on the e-mail sent screen only shows the form
again with the e-mail.
