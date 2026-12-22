# enerKI
[See it in action](https://bfh-pcdh.github.io/enerki/).

Use Chrome for WebUSB support if you want to use ANT+ sensors.

For instructions how to prepare the existing setup for use, see [SETUP.md](./SETUP.md) (in german).
For instructions how to reproduce the enerki setting with your own hardware, see [HARDWARE.md](./HARDWARE.md).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests

```sh
npm run test        # single run (also used in CI)
npm run test:watch  # watch mode for development
```

The tests are written with [Vitest](https://vitest.dev) and run in a jsdom environment. Services, the store and components are tested in `tests/`; hardware access (ANT+/WebUSB) and HTTP calls are mocked, so no sensor or network is needed.

### Test Coverage

```sh
npm run test:coverage
```

Generates a coverage report (V8 provider) for `src/` — a summary is printed to the console, an interactive HTML report is written to `coverage/index.html`.

## Changelog
### 2026-12-04 V0.10.3
- Log errors to storage for debugging after incidents
- Fixed 4 vulnerabilities

### 2026-11-20 V0.10.2
- Disable URL tool due to buggy behaviour

### 2026-11-17 V0.10.1
- Redone settings
- Changed search to tavily

### 2026-11-16 V0.10.0
- Add tool use (duckduckgo search, url fetch)
- Add toggle for tool use
- Add tooltip that shows usage stats
- Better estimates for energy usage (based on measurements of actual hardware)
- Removed 1 vulnerability from dependencies

### 2026-10-26 V0.9.0
- freshen up the design
- fix for new MLMP endpoint urls
- removed 3 vulnerabilities from dependencies

### 2026-10-12 V0.8.2
- Adjustments for gpt-oss:120b as a model on BFHs MLMP inference server: 
    - re-estimate power usage
    - add countdown to start to give LLM a head start
    - use proxy endpoint per default, so we don't need a VPN connection
    - system prompt for information about BFH medinf

### 2026-10-09 V0.8.1
- Bugfixes and improve error popup

### 2026-10-07 V0.8.0
- Add settings page (at /enerki/?settings=true)

### 2026-09-04
- Update [setup instructions](/SETUP.md)

### 2026-02-02
- Fixed problem where user input was reset when reloading page

### 2026-01-22 V0.7.1
- Moved repo to Github
- Fixed dependency vulnerabilities

### 2025-11-12 V0.7.0
- Added french translation

### 2025-10-20 V0.6.1
- Show drawn card again if pressing enter (instead of drawing new card)

### 2025-10-15 V0.6.0
- Fixes from first event
    - bigger font in example prompts
    - replace ß in responses
    - enter key draws a new card if input field is empty

### 2025-10-14 V0.5.1
- Added [instructions](/SETUP.md) to set up the enerKI hardware

### 2025-10-14 V0.5.0
- Added funktion to display how many calories where burned when finishing

### 2025-10-13 V0.4.3
- Added additional quiz cards

### 2025-10-01 V0.4.2
- Fixed bug: continued to show toasts after resetting user

### 2025-09-30 V0.4.1
- Added favicon

### 2025-09-30 V0.4.0
- Introduced example prompts
- Introduces quiz cards
- Code cleanup

### 2025-09-22 V0.3.0
- Bugfixes
- Improved toasts
- Removed system prompt (since it was not working correctly and can be set up directly in the model)
- Feature to reset user

### 2025-09-22 V0.2.2
- Use BFH colors
- Use special model for enabling system prompt

### 2025-09-19 V0.2.1
- Fixed a bug where the response was not obfuscated before reaching necessary power level

### 2025-09-16 V0.2.0
- Improve feedback via toasts.
- Added prompt enhancement in env for better fitting outputs of LLM.

### 2025-09-08 V0.1.1
- Fixed a bug where the WebApp did not launch on browsers not supporting WebUSB.

### 2025-09-05 V0.1.0
- First functional version published, with demo mode for usage without sensor attached.
