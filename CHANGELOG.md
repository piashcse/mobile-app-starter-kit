# Changelog

All notable changes to this project are documented here.

## 2.2.0 — 2026-12-19

### Fixed

- Flutter signup template is rendered correctly (no literal `{{onboardingPath}}`), validates all fields, and preserves the API token in secure storage.
- Authentication, onboarding, and post-auth routing is consistent across Expo, Flutter, and KMP; `change-password` and onboarding are no longer post-auth landing screens.
- KMP onboarding/signup navigate to sign-in, auth/theme persistence is implemented, and Compose resource escaping no longer emits literal backslashes.
- Flutter no longer logs request bodies in release builds, FAQ/notifications honor `USE_MOCK_API`, and dark-mode toggle works from system mode.
- Expo primary button sizing, route ordering, back navigation, and localized route titles fixed.
- `init --force` safely replaces only generated projects, generation is staged atomically, and signal cleanup removes partial writes.

### Changed

- Updated Expo (SDK 58.1.4, RN 0.88.2, expo-router 58.1.1, react-native-web), Flutter (go_router 18.2.1, cached_network_image 4.1.2, material_ui 1.14.0), and KMP (Kotlin 2.5.0, Compose MP 1.13.0, AGP 9.5.3, Gradle 9.9.4, ktlint 15.0.1) dependencies.
- Updated root CLI dependencies and added TypeScript/ESLint/Prettier `check` tooling; CI adds format/lint/typecheck gates, full screen coverage, and KMP iOS compile verification.
- `add` preserves user-edited files using generated file hashes and requires `--yes` in non-interactive mode.
- Generated projects use centralized storage keys, localized errors, and improved accessibility semantics.

## 2.1.0 — 2026-11-21

### Changed

- KMP now uses Compose Multiplatform 1.12.2, Navigation 3 1.2.0, AGP 9.5.2,
  Gradle 9.9.2, and compileSdk/targetSdk 37.
- KMP shared module migrated to the `com.android.kotlin.multiplatform.library`
  plugin (AGP 9 layout), with Android host tests enabled.
- Expo template dependencies refreshed (Redux Toolkit 2.15, React Redux 9.3,
  Zustand 5.1, Babel 7.29) and TypeScript moved to 6.0.3.
- Flutter template dependencies refreshed (Dio 5.11, SharedPreferences 2.5.6,
  cached_network_image 4.0.3, url_launcher 6.3.3).

### Fixed

- The interactive `init` flow now uses Inquirer 14's `select` prompt type.
  Inquirer 14 removed `list`, which caused the framework picker to crash with
  `Prompt type "list" is not registered`.
- Interactive `init` now actually asks whether to install dependencies and
  initialize Git; `--dry-run` no longer shows those choices.
- The project summary reports the chosen install and Git options.

## 2.0.0 — 2026-11-21

First release since `1.0.2`. This release makes every generated template
buildable and CI-verified, and establishes the shared architecture used by the
Expo, Flutter, and KMP starters.

### Added

- Shared design-token contract (`src/design/tokens.ts`) emitted as
  `design-tokens.json` plus platform theme files for Expo, Flutter, and KMP.
- Canonical light/dark palette, type scale, spacing, radii, and component sizing
  generated identically for all three platforms.
- Shared string catalog (`src/design/strings.ts`) with English + Spanish,
  powering localization on all three platforms.
- Expo i18n provider (`expo-localization`), Flutter `AppLocalizations` +
  locale provider, and KMP `Strings` + platform locale stores.
- Working language switcher and fully localized UI on every platform
  (auth, settings, profile, FAQ, notifications, onboarding, about, legal).
- Full KMP UI localization: every screen (auth, settings, profile, FAQ,
  notifications, onboarding, about, legal) uses Compose Multiplatform resources
  (`composeResources/values*/strings.xml` + `stringResource`).
- Official runtime locale override (`LocalAppLocale` + `CompositionLocal` and
  `key(locale)`) so the language switcher updates resources on Android and iOS.
- Typed KMP error model (`AppError` / `ValidationReason`) with validation moved
  into ViewModels and localized only at the presentation boundary.
- KMP change-password now has a real ViewModel with validation and API wiring.
- Working light/dark themes with an in-app toggle (persisted on Expo/Flutter).
- Persisted auth sessions (Expo SecureStore, Flutter SharedPreferences).
- **Navigation 3** for KMP (`org.jetbrains.androidx.navigation3`) with a
  user-owned `NavBackStack`, `NavDisplay`, and serializable `NavKey` routes.
- iOS XcodeGen project spec for KMP.
- Generated `.gitignore`, project README, app icon/splash assets, and Gradle
  wrapper for generated projects.
- `doctor` command for environment checks (Node, Flutter, Java, Xcode, Android SDK).
- Working `add` command for Expo, Flutter, and KMP projects.
- `list --json` for tooling and scripts.
- Non-interactive and DX flags: `--yes`, `--force`, `--no-install`, `--no-git`,
  `--dry-run`, `--verbose`.
- Generation tests and generated-project assertions (`vitest`).
- Generated unit tests: Flutter localization tests and KMP validator tests.
- Expo projects include ESLint (`npm run lint`) and strict unused checks.
- Flutter uses a typed `UserProfile` model, a shared `apiClientProvider`, and
  `--dart-define` configuration (`USE_MOCK_API`, `API_BASE_URL`).
- Flutter generation is version-aware: Flutter 3.47+ projects use the
  standalone `material_ui`/`cupertino_ui` libraries and decoupled
  localizations; older SDKs keep the in-framework imports.
- Removed non-functional profile actions and replaced empty Flutter catch
  blocks with validated submissions and visible errors.
- Split large CLI generators into focused modules for maintainability.
- Expo API is split into a base API plus per-feature `injectEndpoints` slices,
  with Jest tests for validation/error helpers.
- Expo/Flutter UI copy is fully localized (all screens), not just Sign In.
- Flutter gained a domain layer (entities, repository interfaces, use cases)
  for auth, profile, FAQ, notifications, and password flows; controllers and
  screens depend on use cases rather than API clients.
- Added config and observability foundations on all three platforms
  (`appConfig`/`AppConfig`, logger, analytics hooks).
- KMP projects include ktlint (`./gradlew ktlintCheck`), a Kotlin
  `.editorconfig`, and a runtime mock-API switch backed by an opt-in Ktor
  remote implementation.
- Strict TypeScript checks (`noUnusedLocals`, `noUnusedParameters`,
  `noImplicitReturns`) and a root `.editorconfig`.
- SECURITY.md, CODE_OF_CONDUCT.md, issue/PR templates, Dependabot, and an npm
  publish workflow with provenance.

### Changed

- Minimum Node.js is now 22.13.
- CLI dependencies updated (Commander 15, Inquirer 14, Ora 10, Chalk 6);
  `glob` removed and runtime `typescript` moved to devDependencies.
- Expo template upgraded to SDK 58 (React Native 0.88, React 19).
- Flutter template upgraded to Flutter 3.50-era dependencies (GoRouter 18,
  Riverpod 3) and system typography (removed `google_fonts`).
- KMP template upgraded to Kotlin 2.4, Compose Multiplatform 1.11, Ktor 3.6,
  and Navigation 3 `1.1.2`.
- Navigation 3 is pinned to `1.1.2`, the latest release compatible with the
  generated AGP 8.13 / compileSdk 36 toolchain. Navigation 3 `1.2.x` requires
  AGP 9.1+ and compileSdk 37.
- KMP uses iOS arm64 + simulator arm64 targets (Compose MP no longer publishes
  iosX64 artifacts).
- CI now builds, tests, and verifies generated Expo, Flutter, and KMP projects.
- Expo auth screens share an `AuthScreen` layout, and unused catalog keys and
  template dependencies were removed.
- README, CONTRIBUTING, license year, package metadata, and repository URLs.

### Fixed

- Expo projects are now buildable: added `expo-linear-gradient`,
  `expo-secure-store`, `expo-system-ui`, and `expo-localization`, plus missing
  image assets.
- Removed invalid `headerBackTitleVisible` navigation option.
- Fixed `SigninScreen`/`SignupScreen` casing so generated routes resolve.
- Fixed Flutter compile errors (`AppColors.accentLight`, Riverpod 3 controllers)
  and invalid Dart package names.
- Flutter Android/iOS identifiers now exactly match `--package-name`.
- KMP projects build with an included Gradle wrapper, complete version catalog,
  serialization + Android plugins, repositories, and wired navigation.
- KMP primary buttons now use the shared gradient and correct `onPrimary`
  contrast; safe-area insets are applied at the navigation root.
- Package names containing Java/Kotlin keywords (e.g. `final`) are sanitized or
  rejected.
- Screens no longer link to screens that were not generated.
- About screens render the real project name instead of `{{projectName}}`.
- Removed committed Gradle caches and stopped copying build caches into projects.
- Interactive input validation, duplicate screen de-duplication, and shell-safe
  toolchain invocations.
- CLI `--version` now reads the real package version.
- Non-empty output directories fail clearly unless `--force` is passed.
- Failed generations clean up partial output.
