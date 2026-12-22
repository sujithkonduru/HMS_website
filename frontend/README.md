# Stackenzo HMS frontend

## Run locally

1. Install frontend dependencies with `npm install` in `frontend`.
2. Start the API from `backend` with `node index.js` (after installing its dependencies).
3. Start the frontend with `npm run dev` in `frontend`.

The frontend uses `http://localhost:3004` for the API by default. Set
`VITE_API_BASE_URL` to the backend origin when it is hosted elsewhere. Restart
Vite after changing environment variables.

## Appearance preferences

The Settings control in the top header provides nine Light Mode themes and
nine Dark Mode themes. The active mode, selected light theme and selected dark
theme are stored independently, so switching modes restores the last theme
selected in that mode. Font size, sidebar, layout, card and border-radius
options remain available.

Preferences are stored in browser `localStorage`, namespaced by the user ID in
a stored HMS user object or JWT when available. Without a recognized signed-in
identity, preferences are scoped to the current browser session. This fallback
does not sync preferences across devices or provide server-side persistence. If
an authentication integration stores its user data under another key, update
`readIdentity` in `src/context/AppearanceContext.jsx`. If an in-app login
changes identity without a page refresh, dispatch a `hms:identity-changed`
event after storing the signed-in user or token.

## Charts & Numbers

Open **Settings → Charts & Numbers** to view the analytics dashboard. It uses
reusable SVG charts and searchable, sortable tables, and follows the active
Light/Dark theme. Date-range and department filters are applied through the
analytics services. Every local fixture is aggregate-only, labelled **SAMPLE
DATA**, and contains no patient identities or clinical records. The sample
snapshot is anchored to the `asOfDate` in each JSON file; its figures are not
live hospital statistics.

Sample fixtures are in `src/data/analytics/`. `analyticsService.js` coordinates
the data-source adapter and specialist services for departments, patient visits,
doctors, appointments and billing. Revenue is calculated only from the
configured sample billing records. When `VITE_HMS_CLIENT_ID` is not `demo`, the
frontend will not fall back to the demo fixtures.

### Connecting authenticated analytics APIs

Set `VITE_ANALYTICS_API_BASE_URL` to an API base that ends with `/api`, for
example `http://localhost:3004/api`, then restart Vite. The frontend requests
these authenticated endpoints (using session cookies):

- `GET /analytics/hospital-overview`
- `GET /analytics/departments`
- `GET /analytics/patient-visits`
- `GET /analytics/doctors`
- `GET /analytics/appointments`
- `GET /analytics/revenue`
- `GET /analytics/bed-occupancy`
- `GET /analytics/laboratory`
- `GET /analytics/pharmacy`

Each endpoint should return the corresponding fixture's data shape with
tenant-scoped, role-authorized data; the backend must enforce authentication,
tenant isolation and permissions. For cross-origin cookie sessions, configure
the backend CORS policy for the exact frontend origin with credentials enabled
(do not use `Access-Control-Allow-Origin: *` with credentials). If a response includes `clientId`, it must
match `VITE_HMS_CLIENT_ID`. Set that variable to the appropriate client ID
when the API includes it; it is only a consistency check, never authorization.
API failures are shown in the dashboard rather
than silently replaced with sample data, and responses labelled `SAMPLE DATA`
are rejected when the API adapter is active. No analytics API credentials are
needed in the frontend. The backend routes and authorization rules still need
to be implemented for live data.

## Members

Open **Settings → Members** to manage the fictional team directory and review
role-permission templates. The page supports searching and filtering members,
profile details, adding/editing profiles, activation status, and editing the
sample role permissions. It intentionally does not call the existing employee
endpoint: that endpoint includes login-security metadata and is not suitable
for display in a member directory.

Member profiles and role-template edits are labelled **SAMPLE DATA** and are
saved only in browser `localStorage`, namespaced by `VITE_HMS_CLIENT_ID` (which
defaults to `demo`). This is a development-only convenience; it is not
user-authenticated, cross-device persistence, or enforcement of application
permissions. Use **Reset sample data** to clear those local edits. For any
non-demo client ID, member sample data is unavailable rather than being used as
a fallback.

### Connecting a secure member API

Before showing real employee details, implement authenticated, tenant-scoped,
role-protected endpoints for listing member-safe profile fields, creating and
editing members, changing employment status, and managing roles/permissions.
Return only fields needed by the directory; never send passwords, hashes,
tokens, failed-login counts, lockout data, or other login-security metadata.
Enforce authorization on every server request—client-side role templates are
not a security boundary. Then replace the demo adapter in
`src/services/membersService.js` with that API and provide an explicit loading,
empty, and error state without falling back to the fixture.

## HMS AI Assistant

The floating assistant talks to `POST /api/ai/chat` on the backend. Without
`AI_API_KEY`, the backend returns predefined HMS workflow guidance and labels
those replies as demo responses. It does not access the hospital database or
invent patient, appointment, billing, inventory or other live records.

To enable AI-generated general workflow guidance, configure `AI_API_KEY` on the
backend only. Optionally set `AI_MODEL` (default `gpt-4o-mini`) and
`AI_API_URL` (default `https://api.openai.com/v1/chat/completions`) for a
compatible provider. The API key must never be placed in frontend environment
variables. Prompts sent to a configured provider are handled by that provider;
no live HMS records are attached by this integration.

### Fictional hospital demo knowledge

The chat can also answer deterministically from the fictional sample dataset in
`src/data/` (hospital, departments, facilities, doctor profiles and schedules).
It can provide address-based Google Maps search/directions links, specialty
navigation, and date-specific sample doctor availability. The data is clearly
identified as fictional; an open sample slot is not a booking. The assistant
does not diagnose or provide treatment advice and directs emergency concerns
to local emergency services.

Set `VITE_HMS_CLIENT_ID=demo` in the frontend environment to select the bundled
sample client (this is the default). The data services filter every dataset by
client ID and never fall back to another client's records. Unknown client IDs
receive an explicit unavailable-data response. Replace the static data adapter
in `src/services/hospitalDataService.js` with an authenticated, tenant-scoped
backend adapter before using real hospital data; do not put patient or
appointment records in frontend JSON. `VITE_HMS_CLIENT_ID` selects demo
configuration only and is not an authorization mechanism.

The current frontend is a public landing page with a static dashboard preview;
it does not currently implement sign-in or the operational HMS modules. The
appearance controls are applied to the existing page and its dashboard preview.
