<div align="center">
  <a href="https://saudemais.plovatto.dev/en/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="./.github/assets/hero-still-en.webp">
      <img alt="Saúde+: a clinic platform for patients, doctors, and administrators. Calm, clear care, booked in a few taps. An animation moves through the patient area on the phone, the doctor's weekly schedule, and the administration dashboard" src="./.github/assets/hero-en.webp" width="100%">
    </picture>
  </a>

  <br>
  <br>

<a href="https://saudemais.plovatto.dev/en/"><img alt="Open Saúde+" src="./.github/assets/btn-live-en.webp" height="48"></a>
&nbsp;
<a href="https://saudemais-api.plovatto.dev/docs/"><img alt="API docs" src="./.github/assets/btn-api-en.webp" height="48"></a>
&nbsp;
<a href="README.pt-BR.md"><img alt="Versão em português" src="./.github/assets/btn-lang-en.webp" height="48"></a>

  <br>
  <br>

<a href="https://github.com/Plovatto/SaudeMais/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Plovatto/SaudeMais/ci.yml?branch=main&style=flat-square&label=CI"></a>
<a href="https://github.com/Plovatto/SaudeMais/actions/workflows/e2e.yml"><img alt="End-to-end tests" src="https://img.shields.io/github/actions/workflow/status/Plovatto/SaudeMais/e2e.yml?branch=main&style=flat-square&label=E2E"></a>
<a href="https://scorecard.dev/viewer/?uri=github.com/Plovatto/SaudeMais"><img alt="OpenSSF Scorecard" src="https://img.shields.io/ossf-scorecard/github.com/Plovatto/SaudeMais?style=flat-square&label=OpenSSF%20Scorecard&color=brightgreen"></a>
<a href="https://www.w3.org/WAI/WCAG22/quickref/"><img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/accessibility-WCAG%202.2%20AA-brightgreen?style=flat-square"></a>
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-brightgreen?style=flat-square"></a>
</div>

<br>

<p align="center">Saúde+ is a web app for booking medical appointments and exams, with one login and three profiles: patients book and see their results, doctors confirm and organize their day, and administrators run the clinic. This repository is the web client. The server lives in <a href="https://github.com/Plovatto/API-SaudeMais">API-SaudeMais</a>.</p>

<p align="center"><img alt="" src="./.github/assets/profile-stripe.svg" width="100%" height="8"></p>

<details>
<summary><strong>Table of contents</strong></summary>

- [Three profiles, one login](#three-profiles-one-login)
- [For patients](#for-patients)
- [For doctors](#for-doctors)
- [For the clinic](#for-the-clinic)
- [Every screen, one system](#every-screen-one-system)
- [Calm by design](#calm-by-design)
- [Try it](#try-it)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Quality](#quality)
- [Getting started](#getting-started)
- [How it works](#how-it-works)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Security](#security)
- [Author](#author)
- [License](#license)

</details>

## Three profiles, one login

One account can be a patient, a doctor, and an administrator, and each profile has its own color and its own home.

<img alt="Three phones side by side: the patient home in teal with the next booking and shortcuts to book an appointment or an exam, the doctor home in blue with the next appointment and pending records, and the administrator dashboard in graphite with completed appointments, attendance, cancellations, and occupancy" src="./.github/assets/profiles.webp" width="100%">

## For patients

Book appointments and exams in open slots only, follow every booking, and see exam results as soon as the lab releases them.

<img alt="Your health, your schedule: the patient home on a computer and a phone, with a notice that a request was not confirmed, the next booking confirmed, shortcuts to book an appointment or an exam, pending follow-ups, and recent exam results" src="./.github/assets/patient.webp" width="100%">

## For doctors

Requests to confirm, today's agenda, and pending records, organized by time.

<img alt="A clear day for every doctor: the weekly schedule on a computer with each day's appointments and the patient summary, next to the doctor home on a phone with the next appointment, open agenda, office hours, and pending records" src="./.github/assets/doctor.webp" width="100%">

## For the clinic

Attendance, cancellations, occupancy, and demand, updated for any period.

<img alt="The whole clinic at a glance: the administration dashboard with 2,388 appointments completed, 92.2% attendance, 4.3 patient satisfaction, booking volume by status, booking status, and a heatmap of the busiest times by day and hour" src="./.github/assets/admin.webp" width="100%">

## Every screen, one system

Sign in, profile choice, bookings, exam results, and the dashboard share the same components, on the phone and on the computer, in light and dark themes.

<img alt="Saúde+, your health and your schedule, all in one place: a wall of phones with the sign-in screen, the profile choice, the administrator dashboard, a cholesterol result with items outside the reference range, and the bookings list" src="./.github/assets/screens.webp" width="100%">

## Calm by design

Teal, navy, and linen, set in Figtree, with plenty of room to breathe.

<table>
  <tr>
    <td width="50%"><img alt="Calm, clear care: the Saúde+ moodboard with eucalyptus photos, the teal, navy, and linen palette, the Figtree typeface, and the patient app" src="./.github/assets/design.webp"></td>
    <td width="50%"><img alt="Care, booked in a few taps: a collage with the administration dashboard, the patient and doctor homes, and a eucalyptus photo with the text 3 profiles, one login" src="./.github/assets/moodboard.webp"></td>
  </tr>
</table>

## Try it

<a href="https://saudemais.plovatto.dev/en/"><img alt="QR code that opens saudemais.plovatto.dev/en/, next to the addresses for the Portuguese and English versions and a note that the app installs from the browser" src="./.github/assets/demo-en.webp" width="100%"></a>

On the sign-in screen, the **Example accounts** buttons fill in the email and password for you. The accounts are shared and follow the same rules as any other account, so their data can change at any time.

| Profile                    | Email                     | Password            |
| :------------------------- | :------------------------ | :------------------ |
| Patient                    | `paciente@saudemais.test` | `paciente-demo-123` |
| Doctor (and patient)       | `medico@saudemais.test`   | `medico-demo-123`   |
| Patient, doctor, and admin | `admin@saudemais.com`     | `completo-demo-123` |

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <p><img alt="" src="./.github/assets/icons/booking.svg" width="40" height="40"><br><strong>Booking in a few taps</strong><br>Appointments and exams only in open slots, with rescheduling, cancellation, and a filtered history.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/medicines.svg" width="40" height="40"><br><strong>Prescriptions and medicines</strong><br>Prescriptions signed by the doctor turn into a medicine list, and signed documents can be verified.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/notifications.svg" width="40" height="40"><br><strong>Notifications and app install</strong><br>Push reminders for appointments and medicines, an unread badge, and an installable app.</p>
    </td>
    <td width="50%" valign="top">
      <p><img alt="" src="./.github/assets/icons/results.svg" width="40" height="40"><br><strong>Exam results</strong><br>Results with reference ranges, highlighted items outside the range, and printing.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/health.svg" width="40" height="40"><br><strong>My health</strong><br>Allergies, conditions, blood pressure, and weight always at hand, plus suggested follow-ups.</p>
      <br>
      <p><img alt="" src="./.github/assets/icons/assistant.svg" width="40" height="40"><br><strong>Assistant</strong><br>Ask in your own words: it finds what you need and prepares actions, like a booking, for you to confirm. Powered by Google Gemini.</p>
    </td>
  </tr>
</table>

<details>
<summary>See what each profile can do</summary>

<br>

**Patient**

- Book appointments and exams in open slots, then reschedule, cancel, and filter the history
- See exam results with reference ranges and print them
- Follow pending care, prescriptions, and medicines, and rate past visits

**Doctor**

- Confirm requests, complete visits with blood pressure and weight, and record no-shows
- Weekly calendar, office hours, and days off
- Patient chart, visit records, and insights on occupancy and no-shows

**Administrator**

- Dashboard with attendance, cancellations, occupancy, and the busiest times
- Users and profiles, catalog of specialties, exams, and units, holidays and closures
- Booking policy, integrations, announcements, reports, and an audit log

**Everywhere**

- Portuguese and English, with localized addresses (`/paciente/agendamentos` becomes `/en/patient/bookings`)
- Light and dark themes, a color for each profile, and layouts for the phone and the computer
- Accessibility targeting WCAG 2.2 AA, checked with axe in the end-to-end tests

</details>

## Tech stack

<img alt="Built with: React 19 for the interface, TypeScript typed end to end, Vite for the build and dev server, Tailwind CSS 4 for tokens and themes, React Router for routes in Portuguese and English, TanStack Query for the API cache, React Hook Form with Zod for forms, openapi-typescript for types from the contract, Vitest for unit tests, and Playwright with axe for end-to-end and accessibility tests" src="./.github/assets/built-en.webp" width="100%">

<details>
<summary>See every tool and what it does</summary>

| Technology                                                                           | Used for                              |
| :----------------------------------------------------------------------------------- | :------------------------------------ |
| [React](https://react.dev/) 19 + [TypeScript](https://www.typescriptlang.org/)       | Interface and typed components        |
| [Vite](https://vite.dev/)                                                            | Development server and build          |
| [Tailwind CSS](https://tailwindcss.com/) 4                                           | Design tokens, themes, and layout     |
| [React Router](https://reactrouter.com/)                                             | Routes, with localized paths          |
| [TanStack Query](https://tanstack.com/query)                                         | Cache and sync with the API           |
| [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)            | Forms and validation                  |
| [i18next](https://www.i18next.com/) + [react-i18next](https://react.i18next.com/)    | Portuguese and English                |
| [openapi-typescript](https://openapi-ts.dev/)                                        | Types generated from the API contract |
| [React Icons](https://react-icons.github.io/react-icons/)                            | Icons                                 |
| ESLint + Prettier                                                                    | Code analysis and formatting          |
| [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/)      | Unit and component tests              |
| [Playwright](https://playwright.dev/) + [axe](https://github.com/dequelabs/axe-core) | End-to-end and accessibility tests    |

</details>

## Quality

<img alt="Checked on every push, on Node 22, 24, and 26: format with Prettier, lint with ESLint and the i18n rules, types with tsc, 1,807 tests with Vitest, and the Vite build with the SEO output checked. Then Playwright end-to-end tests on Chromium and WebKit, axe accessibility checks for WCAG 2.2 AA, CodeQL code scanning, and a weekly OpenSSF Scorecard" src="./.github/assets/quality-en.webp" width="100%">

<details>
<summary>How each check works</summary>

- [`ci.yml`](.github/workflows/ci.yml) runs on Node 22, 24, and 26: formatting, a check that the API types match the contract, lint, the type check, the tests, and the build. It then checks the static hosting output (canonical and `hreflang` links, the sitemap, the `404.html`, and the Content-Security-Policy) and runs `npm audit` on production dependencies.
- [`e2e.yml`](.github/workflows/e2e.yml) seeds and starts the API, then runs the Playwright tests on Chromium and WebKit, with axe checking each screen.
- [CodeQL](https://github.com/Plovatto/SaudeMais/security/code-scanning) scans the code, the [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/Plovatto/SaudeMais) runs every week, and Dependabot groups dependency updates.

</details>

## Getting started

Requires [Node.js](https://nodejs.org/) 22.22.2+, 24.15+, or 26+ and npm. To test the full experience, keep the [Saúde+ API](https://github.com/Plovatto/API-SaudeMais) running too.

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/Plovatto/SaudeMais.git
   cd SaudeMais
   npm install
   ```

2. Copy the environment file:

   ```bash
   cp .env.example .env
   ```

3. Start the development server. The app opens at <http://localhost:5173>:

   ```bash
   npm run dev
   ```

| Variable                 | Description                                                                                             |
| :----------------------- | :------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL`           | URL of the Saúde+ API, for example `http://localhost:3001`. The build fails if it is missing or invalid |
| `VITE_IMAGE_STORAGE_URL` | Optional. The `https` origin the browser downloads exam images from, added to the CSP `img-src`         |
| `VITE_ASSISTANT_ENABLED` | Optional. Set it to `false` to hide the assistant                                                       |
| `VITE_GA_ID`             | Optional. Google Analytics id (`G-XXXXXXXXXX`), loaded only after cookie consent                        |
| `VITE_CLARITY_ID`        | Optional. Microsoft Clarity id, loaded only after cookie consent                                        |

> [!WARNING]
> Like every `VITE_` variable, these are visible in the published code, so never put secrets in them.

## How it works

<details>
<summary>Image storage</summary>

`VITE_IMAGE_STORAGE_URL` is the `https` origin of the exam images: the API's `OBJECT_STORAGE_ENDPOINT` (R2 or Oracle) or, on AWS, `https://<bucket>.s3.<region>.amazonaws.com`. It goes into the `img-src` of the build's security policy; without it, the browser blocks the images. Set it as a Pages variable too.

</details>

<details>
<summary>Analytics and consent</summary>

`VITE_GA_ID` and `VITE_CLARITY_ID` are optional. When they are empty, no analytics tool loads and the cookie notice doesn't appear. When they are set, the tools only run after the person accepts the notice, the choice lasts until it is changed in the privacy policy, and the build allows only the configured tools' domains in the Content-Security-Policy.

</details>

<details>
<summary>Pages, languages, and SEO</summary>

The build creates one HTML file per public page in Portuguese (`/login`, `/cadastro`, `/termos`, and `/privacidade`) and in English (`/en/login`, `/en/sign-up`, `/en/terms`, and `/en/privacy`), each with its own title, description, canonical link, `hreflang` (`pt-BR`, `en`, and `x-default` pointing to Portuguese), share cards, and structured data in the page's language, so Google indexes each one with a 200 response. The `404.html` is the fallback for the other routes, with `noindex`, and the build injects a Content-Security-Policy that only allows calls to the API (and to the analytics tools, when set).

The `<!--seo:head-->` and `<!--seo:noscript-->` markers in `index.html` are filled in by the plugin in [`seo/pages.ts`](seo/pages.ts), which also generates the `sitemap.xml` with both versions of each page, the `robots.txt` (blocking the signed-in areas in both languages), and one manifest per language (`site.webmanifest` and `en/site.webmanifest`). The texts come from `src/locales/*/seo.json` and `nav.json`.

Every route, including the signed-in areas, has an English version under `/en` with English slugs, taken from the single dictionary in [`src/config/route-segments.ts`](src/config/route-segments.ts). The app keeps building paths in Portuguese, a redirect takes each person to the version in their language, and switching the language rewrites the address. `public/llms.txt` (bilingual) is maintained by hand.

</details>

<details>
<summary>API types</summary>

The API types in `src/lib/api/schema.d.ts` are generated from the OpenAPI contract in `src/lib/api/openapi.json` with `npm run api:types`, and CI fails if the generated types no longer match the contract.

</details>

## Scripts

| Command                | Description                                             |
| :--------------------- | :------------------------------------------------------ |
| `npm run dev`          | Starts the development server                           |
| `npm run build`        | Runs the type check and creates the production build    |
| `npm run preview`      | Serves the production build locally (run `build` first) |
| `npm run typecheck`    | Runs the type check without emitting files              |
| `npm run lint`         | Runs ESLint                                             |
| `npm run lint:fix`     | Fixes lint problems automatically                       |
| `npm run format`       | Formats the code with Prettier                          |
| `npm run format:check` | Checks the formatting                                   |
| `npm test`             | Runs the tests                                          |
| `npm run test:watch`   | Runs the tests in watch mode                            |
| `npm run api:types`    | Generates the types from the API contract               |
| `npm run e2e`          | Runs the end-to-end tests                               |
| `npm run e2e:ui`       | Opens the end-to-end tests in Playwright's UI mode      |

To run the end-to-end tests locally, see the [contributing guide](CONTRIBUTING.md#end-to-end-tests).

## Project structure

<details>
<summary>View the folder tree</summary>

```text
src/
├── app/              # Root component, routes, and session and profile guards
├── components/       # Reusable components (ui, layout, bookings, forms, and more)
├── config/           # Validated environment variables and the build's CSP
├── constants/        # Areas, pages, and navigation for each profile
├── features/         # One folder per screen or domain (patient-home, book-exam, doctor-agenda, and more)
├── hooks/            # Hooks shared between features
├── lib/              # API client, session, dates, theme, and i18n
├── locales/          # Portuguese and English translations
├── styles/           # Global CSS and design tokens
├── sw/               # Service worker (offline shell and push notifications)
├── test/             # Test setup and fixtures
└── main.tsx

e2e/                  # End-to-end tests with Playwright and axe
seo/                  # Build plugin for the public pages, sitemap, robots, and manifests
```

</details>

## Deployment

<details>
<summary>How the site is published to GitHub Pages</summary>

The site is published to GitHub Pages by [`pages.yml`](.github/workflows/pages.yml) on every push to `main`. It is served on `saudemais.plovatto.dev`, and the API on `saudemais-api.plovatto.dev`.

One-time setup in the repository settings:

- **Settings → Pages:** the source must be **GitHub Actions**.
- **Settings → Pages → Custom domain:** `saudemais.plovatto.dev`, with **Enforce HTTPS** on.
- **Settings → Secrets and variables → Actions → Variables:** `VITE_API_URL` must point to the published API, with `https`. `VITE_IMAGE_STORAGE_URL`, `VITE_GA_ID`, and `VITE_CLARITY_ID` go in the same list when you use them.

In DNS, the `saudemais` subdomain is a `CNAME` record pointing to `plovatto.github.io`. The origin `https://saudemais.plovatto.dev` must also be listed in `CORS_ORIGIN` on the API.

</details>

## Contributing

Issues and pull requests are welcome. Read the [contributing guide](CONTRIBUTING.md) for the branch, commit, test, and pull request conventions.

## Security

Please do not open public issues for vulnerabilities. Report them privately as described in the [security policy](SECURITY.md).

## Author

**Pandora Becker Lovatto** · [@Plovatto](https://github.com/Plovatto) · [plovatto.dev](https://plovatto.dev/en/)

## License

Distributed under the [MIT License](LICENSE).

<br>

<p align="center"><img alt="" src="./.github/assets/profile-stripe.svg" width="100%" height="8"></p>

<p align="center"><a href="#readme"><img alt="Back to top" src="./.github/assets/logo-mark.svg" width="44"></a></p>
