# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-03

### Added

- A public landing page, with English pages under `/en` and localized addresses for every route, including the signed-in areas.
- An installable app with priority push notifications.
- The patient chart with a clinical summary, allergy banner, encounters, and the My health page.
- Visit records in steps, note versions and addenda, pending care, and suggested follow-ups.
- Clinical documents with digital signatures, prescription types, days of use, and public verification.
- Exam results with summaries, range bars, item explanations, imaging pictures, and PDF download.
- Visit ratings, attendance confirmation, unit closures and holidays, and announcements with audiences.
- An assistant for every profile and an ask-your-data analytics panel for administrators.
- Privacy and data in the profile, including account deletion for every profile.
- Portuguese and English across the whole app, with a lint rule that blocks literal strings.
- A motion system with shared tokens, directional page transitions, and draggable bottom sheets.

### Changed

- Organized layouts, side panels, and a simpler doctor flow.
- Redesigned access screens, profile, notifications, admin panel, and reports.
- The exam code is no longer shown, and arrival and visit start steps were removed with the matching API change.

### Security

- Consent-gated analytics and a build Content-Security-Policy that only allows the configured services.
- Repository standards: issue forms, a code of conduct, code owners, a pull request title check, and Dependabot auto-merge for patch and minor updates.

## [1.0.0] - 2026-11-16

First stable release. See the [release notes](https://github.com/Plovatto/SaudeMais/releases/tag/v1.0.0).

## [0.3.0] - 2026-11-16

See the [release notes](https://github.com/Plovatto/SaudeMais/releases/tag/v0.3.0).

## [0.2.0] - 2026-11-16

See the [release notes](https://github.com/Plovatto/SaudeMais/releases/tag/v0.2.0).

## [0.1.0] - 2026-11-15

See the [release notes](https://github.com/Plovatto/SaudeMais/releases/tag/v0.1.0).

[2.0.0]: https://github.com/Plovatto/SaudeMais/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/Plovatto/SaudeMais/compare/v0.3.0...v1.0.0
[0.3.0]: https://github.com/Plovatto/SaudeMais/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Plovatto/SaudeMais/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Plovatto/SaudeMais/releases/tag/v0.1.0
