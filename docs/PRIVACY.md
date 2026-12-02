# Privacy Notice

Last updated: 7 October 2026

This notice describes data handling in USAS Class Timetable. The app has no project database, but some data passes through service providers and some stays in browser storage.

## Data flow

```text
Browser (student device)
  │  HTTPS POST /api/usas/*
  ▼
Cloudflare Pages Function
  │  endpoint + method allowlist, body-size limit, no body or password logging
  ▼
https://mobile.usas.edu.my   (official USAS UMC API — receives credentials)

Stored on device: localStorage = persistent session, timetable cache, notes, preferences · sessionStorage = temporary login throttle, pending compare payload
Third parties: optional Sentry (errors), optional Cloudflare Web Analytics
```

- **USAS login and timetable:** The browser sends login requests to this site's `/api/usas/*` endpoint. A Cloudflare Pages Function forwards allowed requests to the official USAS UMC API at `https://mobile.usas.edu.my`. The function code does not write request bodies, passwords, or session tokens to a project database or application logs. Cloudflare processes requests as the hosting and proxy provider, and USAS processes credentials and academic records as the destination service.
- **Browser storage:** After login, the USAS session, timetable cache, course notes, and preferences are stored in `localStorage` so you stay signed in across browser restarts and installed PWA launches. Temporary login throttling and incoming schedule-compare payloads use `sessionStorage`. Use **Log out** to clear the session and timetable cache (especially on shared devices), and clear this site's browser data to remove remaining preferences or notes.
- **ALTCHA (login anti-bot):** The login form solves a self-hosted **ALTCHA** proof-of-work challenge served by our own `/api/altcha` endpoint. It sets no cookies, makes no third-party requests, and no challenge data leaves this site.
- **Prayer times:** If used, the browser requests prayer-time data from `api.waktusolat.app` using the selected zone.
- **Optional Sentry:** If `VITE_SENTRY_DSN` is configured by the operator, the app sends client error and sampled browser-tracing telemetry to Sentry. The app works without this setting.
- **Cloudflare analytics:** The deployed site may load Cloudflare Web Analytics. Cloudflare handles traffic and request metadata as the hosting and analytics provider.
- **Agent intake:** The separate `/agent-intake` page logs submitted disclosure fields and request metadata such as IP, country, and user-agent to Function logs. Do not submit student credentials or timetable data there.

## What maintainers store

The application code has no student account database and does not intentionally retain passwords or USAS sessions on its server. Cloudflare and USAS process network requests to provide the site and university service. Their handling and retention are governed by their own policies and controls.

## Student safety

Use only your own official USAS UMC credentials. Avoid shared or public devices. Log out when finished, especially on a device other people can access. Do not share exported timetables if they contain personal or academic information.

For security concerns, see the [Security Policy](SECURITY.md). For source-level data flow, see [Architecture](ARCHITECTURE.md).
