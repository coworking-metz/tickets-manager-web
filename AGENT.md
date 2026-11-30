# Agent instructions

Admin web app of [Le Poulailler - Coworking Metz](https://www.coworking-metz.fr): members, tickets, subscriptions, memberships, attendance, stats, messages, label printing. Vue 3 SPA talking to a separate REST API (`VUE_APP_API_URL`).

These rules are distilled from the code and the git history, mostly written by Matthieu Deleys (main contributor). **Before writing anything, find the closest existing file and copy its structure.** Consistency with existing code beats personal preference.

## Stack

Vue 3 (`<script setup lang="ts">`) · Vite · TypeScript strict · Tailwind CSS 4 (+ `@tailwindcss/forms`, `typography`) · Headless UI · Pinia · TanStack Vue Query · Axios · vue-i18n · Vuelidate · vue-qs (router query state) · VueUse · lodash · dayjs · ECharts (`vue-echarts` 6.7.3, patched via `patch-package`) · `@mdi/js` icons · vue-sonner (toasts) · Sentry (production only) · `@thermal-label/*` (Bluetooth label printer) · Web NFC.

No test framework: quality gate is `npm run check` (`eslint src && vue-tsc`). CI runs it on PRs with warnings as errors (`CI=true`). **Run it before declaring a task done** and fix everything, including warnings. Node >= 24.

## Commands

- `npm run dev` · `npm run build` · `npm run check` (lint + types) · `npm run update[:interactive]` (ncu with 7 days cooldown).
- Do not edit `package-lock.json` by hand. `echarts`, `vue-echarts` and `tailwindcss` are excluded from `ncu` on purpose (see `.ncurc.json`).

## Project layout

```
src/
  components/          Reusable components (flat), with form/, layout/, audit/ subfolders
  helpers/             Pure helpers and composables (`useXxx.ts`), one topic per file
  i18n/                i18n setup + locales/<locale>/<domain>.json
  router/              names.ts (ROUTE_NAMES), routes.ts, helpers.ts
  services/
    api/               One file per API resource (types + axios calls), stats/ subfolder
    http.ts            HTTP (private) and PUBLIC_HTTP_CLIENT axios instances
    interceptors.ts    Auth header, request cancellation, retry, 401 handling, timeouts
    query.ts           useAppQuery + ALL query key factories
  store/               Pinia stores (auth, http, notifications, settings, messages)
  styles/              main.css, colors.ts
  views/Public|Private/<Feature>/…   Pages, one folder per feature
```

- Import with the `@/` alias, never long relative paths (relative `./` only for siblings in the same folder).
- Views are grouped by feature (`views/Private/Members/Detail/Tickets/TicketsNew.vue`). Name files `<Feature><Thing>.vue` (`MembersListCard`, `StatsUsagePeriodGraph`, `TicketsDeleteDialog`).
- Detail/new panels that open over a page are child routes rendered in a `SideDialog`/`AppDialog`, not local state.
- Feature-specific TS helpers live next to their views (`views/Private/Stats/priceBreakdown.ts`, `statsColors.ts`, `statsTooltip.ts`); generic ones go to `src/helpers`.

## Code style (enforced by ESLint/Prettier)

- Prettier: single quotes, semicolons, trailing commas, 2 spaces, `printWidth: 100`, `bracketSameLine: true`, `arrowParens: always`, final newline.
- `.vue` block order: `<template>`, then `<script setup lang="ts">`, then `<style>`. Always `lang="ts"` and composition API with `script setup`.
- Template attributes are sorted (`vue/attributes-order`, alphabetical within groups): `v-for`/`v-if` first, then `id`/`ref`/`key`, `v-model`, other directives, plain attributes (`class` included), then events (`@click`).
- Imports sorted by `import-x/order`: sibling (`./`), parent (`../`), then `@/` internal, then external packages, then types (`import type`) last, each group alphabetized. Let `eslint --fix` do it.
- Props are declared with the runtime object syntax (`defineProps({ memberId: { type: String, required: true } })`, `Object as PropType<…>`); `defineModel({ type: Boolean, default: false })` for `v-model`; `defineEmits([...])`. (Type-only `defineProps<{…}>()` exists once, in `MembersList.vue`; prefer the dominant style.)
- Lists need `role="list"` on `<ul>/<ol>` (a11y rule; eslint comment explains the Safari exception). Labels use nesting or `for` + `id`.
- Only `console.warn/error/info` are allowed.
- Dark theme is mandatory: every color class gets its `dark:` counterpart (palette: `gray`/`neutral`/`zinc`/`stone`, accent `indigo`). Theme is a `.dark` class on `<html>`; in JS use `useTheme()` (see `useStatsColors`).
- Compose UI from existing building blocks before writing raw HTML: `AppButtonPlain/Outline/Tonal/Text/Icon`, `AppTextField`, `AppAmountField`, `AppNumericField`, `AppDateField`, `AppDateRangeField`, `AppSelectField`, `AppSwitchField`, `AppToggleField`, `AppSegmentedControl`, `AppAlert`, `AppPanel`, `AppDialog`, `AppDialogConfirm`, `SideDialog`, `EmptyState`, `ErrorState`, `ErrorBadge`, `LoadingSpinner`, `LoadingSkeleton`, `LoadingProgressBar`, `AnimatedNumber`, `AppIcon`, `AppLink`, `MemberCard`… If one lacks a capability, extend it (as done in `feat(ui): improve DateRangeField`) instead of duplicating.
- Icons: `import { mdiXxx } from '@mdi/js'` + `<AppIcon :icon="mdiXxx" class="size-5" />`.
- Page title: `<Head><title>{{ $t('xxx.head.title') }}</title></Head>` from `@unhead/vue/components`.
- Dates: dayjs with the shared `DATE_FORMAT` (`YYYY-MM-DD`, `helpers/dates.ts`); extended plugins are configured in `i18n/index.ts`. Money: `formatAmount` / `fractionAmount` from `@/helpers/currency`.
- Comments explain *why* (measured values, workaround links, constraints) — see `useLabelPrinter.ts`, `list.ts`. JSDoc on exported helpers. Keep them concise.
- Write code, identifiers, comments and commit messages in English. UI strings are translated (see below).

## Data fetching and API

- One file per resource in `src/services/api/`: exported TS interfaces, then plain functions returning `HTTP.get/post/put/delete(...).then(({ data }) => data)` typed as `Promise<T>`. Use `HTTP` (authenticated) except for unauthenticated calls (`PUBLIC_HTTP_CLIENT`).
- Mutations that need an audit trail take a mandatory `comment` (`TicketChange`, `deleteMemberTicket(memberId, id, comment)`).
- **Reads: always `useAppQuery`** (never raw `useQuery`, see `refactor(query)`). It returns `errorText` (already silences canceled/disconnected errors). Pass `computed(() => ({ queryKey, queryFn, enabled?, refetchOnMount? }))`.
- **Query keys: always from the factories in `src/services/query.ts`** (`membersQueryKeys`, `statsQueryKeys`, `messagesQueryKeys`, `auditEventsQueryKeys`). Add new keys there, hierarchically (`[...parent, 'child']`), so partial invalidation works. Defaults: 5 min `staleTime`, no refetch on focus/mount, no retry.
- Errors in a list/page: render `<ErrorBadge :description="xxxErrorText" :retrying="isFetching" :title="$t(…fail)" @retry="refetch" />` next to the title, without hiding already loaded data (`fix(members): render error without hiding data`). Show skeletons/`loading` props while pending, `EmptyState` when empty.
- Requests are automatically cancelled on route *name* change (interceptors + `http` store): don't re-implement it. Cache-affecting mutations must invalidate the related queries.

### Mutation pattern (no `useMutation`; promise chain)

Used everywhere (`TicketsNew`, `TicketsDetail`, `*DeleteDialog`, …). Follow it exactly:

```ts
const onSubmit = async () => {
  const isValid = await vuelidate.value.$validate();
  if (!isValid) {
    nextTick(scrollToFirstError);
    return;
  }
  vuelidate.value.$reset();

  state.isSubmitting = true;
  addMemberTicket(props.memberId, { … })
    .then(async () => {
      await router.replace({ name: ROUTE_NAMES.MEMBERS.DETAIL.ORDERS.INDEX });
      notificationsStore.addSuccessNotification(i18n.t('tickets.new.onAdd.success'));
      queryClient.invalidateQueries({ queryKey: membersQueryKeys.ticketsById(props.memberId) });
      // …every query impacted
    })
    .catch(handleSilentError)
    .catch((error) => {
      notificationsStore.addErrorNotification(error, i18n.t('tickets.new.onAdd.fail'));
      return Promise.reject(error);
    })
    .finally(() => {
      state.isSubmitting = false;
    });
};
```

- Local form state in a single `reactive({ …, isSubmitting: false })` with typed nulls (`null as string | null`).
- Validation: Vuelidate `useVuelidate(rules, state)` (add `{ $scope: '<name>' }` when several forms coexist in one page), rules wrapped by `withAppI18nMessage(required)`, errors passed to fields with `:errors="vuelidate.x.$errors.map(({ $message }) => $message as string)"`.
- Notifications: `useNotificationsStore().addSuccessNotification(msg)` / `addErrorNotification(error, msg)`. Never call `vue-sonner` directly.
- **Cache invalidation after changing member data**: a ticket/subscription/membership/activity change invalidates the member's `profile`, its resource list, `history`, `activity`, **and** the relevant `statsQueryKeys.*` (`feat(cache): invalidate stats when changing member data related to attendance`). Don't forget stats.
- Destructive actions use `AppDialogConfirm` with `type="critical"`, a mandatory comment field, and a `confirm` slot button with `color="red"`.
- Typed pages with a detail: sync form state from the selected entity with a `watch(..., { immediate: true })`.

## Router

- Route names come from the `RAW_ROUTE_NAMES` tree in `router/names.ts` (`ROUTE_NAMES.MEMBERS.DETAIL.ORDERS.TICKETS.NEW`); value must equal the key path. **Order in this object matters** (it drives slide transition direction). Never hardcode route names or paths.
- Components are lazy loaded (`component: () => import('@/views/…')`), route params passed as props via `props: (route) => ({ … })`.
- Auth, admin-role check and token handling are in the global `router.beforeEach` in `main.ts`; public routes use `meta.allowAnonymous`.
- Filters/search/sort/pagination state of lists lives in the URL via `vue-qs` (`useQueryStates` with `parseAsString.withDefault(...)`), tabs via `route.hash`. Search inputs are debounced (300 ms) through `useDebounceFn`.
- Long lists use `useIncrementalList` from `@/helpers/list` (progressive rendering with `useElementVisibility`), not custom scroll handlers (`fix(members): prefer useElementVisibility to scroll indefinitely`).

## State (Pinia)

Options-style stores (`defineStore('name', { state, getters, actions })`) in `src/store/`. Persistent values via VueUse `useLocalStorage`/`useSessionStorage` with keys prefixed `tickets-manager-web-` (constants in `helpers/environment.ts` or the store). Prefer Vue Query for server data; stores are for session/UI state (auth, notifications, settings, in-flight requests).

## i18n

- One JSON file per domain in `src/i18n/locales/<locale>/<domain>.json`, loaded automatically (the file name is the root key: `labelPrinter.json` → `labelPrinter.*`). Sub-folders (`stats/`) need an `index.ts`.
- Always update every locale together (`fr-FR` and `en-GB`), with the same keys. French is the reference language.
- Keep keys sorted alphabetically (`jsonc/sort-keys`, enforced).
- No raw text in templates (`@intlify/vue-i18n/no-raw-text`): units and symbols (`mm`, `%`…) go through translations too.
- Naming conventions: `<domain>.<view>.title`, `….head.title` (page title), `….onXxx.success|fail` (notification messages: `onAdd`, `onUpdate`, `onDelete`, `onFetchAll`), `….empty.title|description`, `….<field>.label|placeholder|hint|unit`.
- Plurals use vue-i18n pipe syntax with 3 forms (`zero | one | other`): `"ticket | ticket | tickets"`, called with `{ count }`.
- A `postTranslation` hook already inserts non-breaking spaces/hyphens: don't add `&nbsp;`.
- In templates use `$t`, in scripts `const i18n = useI18n(); i18n.t(…)`; for components inside a message use `<i18n-t keypath scope="global" tag="dd">`.

### Form fields

Group the keys of a field under the field name:

```json
"size": {
  "label": "Hauteur du texte",
  "hint": "Entre {min} et {max} mm",
  "unit": "mm"
}
```

Only add the keys the field uses (`label`, `hint`, `unit`, `placeholder`…).

### Errors

Errors identified by a code go under `errors.byCode.<code>`, with a `title` and, when there is something to suggest to the user, a `hint`:

```json
"errors": {
  "byCode": {
    "battery_too_low": {
      "title": "Batterie trop faible pour imprimer."
    },
    "connection_failed": {
      "title": "Connexion à l'imprimante impossible.",
      "hint": "Fermez l'application DYMO Connect sur votre téléphone puis réessayez."
    }
  }
}
```

### Validations

Generic validation messages (`required`, `minValue`, `maxValue`…) live in `validations.json` and are used with `withAppI18nMessage` from `@/i18n`.

### Numbers

Format numbers passed to translations with `formatNumber` from `@/helpers/numeric`, not `$n`. Currency goes through `@/helpers/currency`.

## Charts (ECharts)

- Register only the needed pieces with `use([...])`, importing from `echarts/charts.js`, `echarts/components.js`, `echarts/core.js`, `echarts/renderers.js` (note the `.js` suffix, required by the build, see README troubleshooting). Wrap with `VueECharts`.
- Colors come from `useStatsColors()` (`views/Private/Stats/statsColors.ts`) with light/dark variants, validated for contrast; don't hardcode hex values in charts. Data that must be told apart without color uses decals/patterns.
- Tooltips: render a Vue component into the formatter with `useComponentRenderer` (`helpers/render.ts`) and the helpers in `statsTooltip.ts`; shared series building in `priceBreakdown.ts`.
- Amounts displayed on axes/tooltips use `fractionAmount`/`formatAmount`.

## Browser APIs and hardware

- NFC: `helpers/useNFC.ts` + `NFCScannerDialog.vue`. Bluetooth label printing: `helpers/useLabelPrinter.ts` + `LabelPrintDialog.vue`. Composables expose `readonly` refs and handle errors via codes translated with `errors.byCode.*`. Document calibrated/measured constants in comments.
- Static assets (fonts…) live in `public/` and are referenced relative to the document `<base>`.

## Environment

Vite env files in `src/config/` (`.env`, `.env.development`, `.env.production`), prefix `VUE_`. Read them only through `src/helpers/environment.ts` (`IS_PRODUCTION`, `API_BASE_URL`, `ARE_MESSAGES_ENABLED`…). Feature flags use `VUE_APP_ENABLE_<FEATURE>=true` (e.g. messages). Sentry is initialised only in production.

## Git and PR conventions

- Conventional Commits, **lowercase, imperative, no trailing period**: `type(scope): short description`. Types seen: `feat`, `fix`, `chore`, `refactor`, `ci`, `lint`. Frequent scopes: `members`, `stats`, `audit`, `auth`, `ui`, `i18n`, `layout`, `attendance`, `subscriptions`, `tickets`, `history`, `messages`, `dark`, `dependencies`, `deploy`, `cache`, `query`, `http`.
  Examples: `feat(members): print label over bluetooth`, `fix(ui): properly focus close button on date range dialog visibility`, `refactor(query): prefer useAppQuery over useQuery`.
- One commit = one coherent change, including its translations in both locales. Append `(#PR)` when merged through a PR. Dependency bumps are `chore(dependencies): update dependencies`.
- Default branch is `main`. Features are developed on a branch and PRs target `main` (template: *The problem* / *How to test it manually*; CI `Check code` must pass).
- Use `Co-authored-by`/attribution lines as requested by the environment when committing.

## Checklist before finishing a change

1. Closest existing implementation reused (components, query keys, helpers, patterns above).
2. Both locales updated, keys sorted, no raw text.
3. Dark mode handled, responsive (`sm:`/`md:`), accessible (labels, `role="list"`, `sr-only` text for icon-only buttons).
4. Queries use `useAppQuery` + key factories; mutations follow the promise-chain pattern and invalidate every impacted query (including stats).
5. `npm run check` passes with no warning.
