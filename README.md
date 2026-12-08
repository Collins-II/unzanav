# UNZA Student App

UNZA student companion web app for campus navigation, timetable support, student chat,
and lecture room bookings.

## Central admin integration

This app connects to the UNZA admin app through `lib/portal.ts`, which is the single
integration entrypoint used by server-side routes and booking services.

Required environment variables:

- `ADMIN_APP_URL` (for local development: `http://localhost:3001`)
- `STUDENT_APP_API_KEY` (must match the key configured on the admin app)

The integration key is never exposed to browser code. Browser requests go through this
app's internal API routes. Integration clients require HTTPS for non-loopback hosts,
reject redirects, and use normal certificate verification. HTTP is allowed only for
local loopback development.

For production, configure both deployment projects (for example, both Vercel projects):

1. Set `ADMIN_APP_URL` on the student project to the deployed admin app's HTTPS
   origin, not `localhost`.
2. Set the same nonempty, high-entropy `STUDENT_APP_API_KEY` on both the student
   and admin projects, in the environment used by each deployment. Keep it
   server-only; do not use a `NEXT_PUBLIC_` prefix.
3. Configure both apps to use the same MongoDB cluster **and database**. The
   database must support transactions. The student app prefers `MONGODB_URI`
   over `MONGODB_URL` when both are set.
4. Redeploy both projects after changing their environment variables. Set each
   app's `NEXTAUTH_URL` to its own production HTTPS origin and use distinct,
   strong `NEXTAUTH_SECRET` values.

Check `GET /api/programmes` on the student deployment after redeploying. A
successful response contains `programmes`; staff must configure the real
programme catalogue before registration can work. A 503 with **Student
integration is not configured.** comes from the admin app and means its
`STUDENT_APP_API_KEY` is absent or empty. **Central admin integration is not
configured.** instead means the student app lacks a valid `ADMIN_APP_URL` or
key. A 401 from the admin integration indicates mismatched keys; a 502 means the
student server could not reach the configured admin URL. Do not share the keys
when reporting or diagnosing errors.

## Development

Use Node.js 20.9 or later.

```bash
npm ci
npm run dev
```

App URL: `http://localhost:3000`

Development uses Webpack, matching the production build. In this local setup,
Turbopack repeatedly sent `HMR hash mismatch` reload commands and interrupted
signed-in requests. Use `npm run dev` to keep the verified development mode.

### Shared student UI

Use the emerald `--brand` palette and semantic background/card/border tokens in `app/globals.css`.
`PageHeader`, `ui-card`/`app-panel`, `ui-input`, and `ui-btn`/`primary-button` provide
shared headings, rounded surfaces, form controls and actions. Keep red and amber for
errors and warnings; avoid introducing a separate blue/purple accent theme. Public
wayfinding maps retain their map/category colours. Shared dialogs use the native
dialog top layer for keyboard focus and Escape dismissal, and animations respect
the system's reduced-motion preference.

The student profile supports headline/bio/skills editing, profile visibility,
academic-sharing consent, imported academic information and milestones. Edits
are drafts until saved; Cancel discards them. Employer verification requests and
academic-based internship matching are not offered on this page: employer
requests are no longer serviced here, and current opportunity suggestions use
skills only. Existing records and backend consent settings are not deleted.

Students, connections, leaderboards and profiles share the student community
navigation. `/students?view=connections` manages received/sent requests and
accepted professional connections using the same actions as student profiles.
Endorse skills from a student's profile; endorsement totals update after a
successful request. Peer endorsements are not academic or professional credentials.
The directory searches student IDs, headlines, bios and skill names; skill filters
match any comma-separated name, case-insensitively. Directory pages are zero-based
in the API and one-based in the UI. Leaderboard categories have shareable URLs
(for example `/leaderboard?type=points`); equal scores share a competition rank
in every category. Academic sharing and profile visibility remain enforced by the API.

### Checking external services

Start the admin portal on `http://localhost:3001` and InternBridge on
`http://localhost:4000`, then run `node scripts/check-integrations.mjs --development` from this app.
The command verifies authenticated response shapes for all central admin integration
GET endpoints and InternBridge opportunities/applications without printing keys or
student records. Student-scoped checks use a nonexistent diagnostic identifier;
an explicit `STUDENT_NOT_FOUND` confirms routing/authentication, not student eligibility.
The `--development` flag loads the same environment files as `next dev`; omit it to
check the production-style environment. Restart the student server after changing
environment variables.
Writes and real student workflows must be verified separately with an approved test account.
Use InternBridge's `npm run dev` launcher so its MongoDB DNS configuration is
preloaded in Next.js workers. These local servers do not provide HTTPS unless
explicitly configured with trusted certificates; never disable TLS verification.
The admin development server on port 3001 normally serves HTTP, so use
`http://localhost:3001` unless a trusted HTTPS listener has actually been configured.
For remote InternBridge, configure its HTTPS origin; a timeout requires checking
network access and the deployment before its authentication can be verified.
After an uncertain booking write, check My bookings before retrying to avoid
accidentally submitting the same request twice.

If timetable requests time out against a remote admin origin while developing
locally, check `ADMIN_APP_URL` and restart the student server so it uses the
current environment. A sponsorship `DATABASE_UNAVAILABLE` response indicates
that MongoDB could not be reached; check cluster availability and network access,
then retry. It is not evidence that there are no active sponsors.

### MongoDB connection stability

Each server process (here and in the central admin) opens one MongoDB client
and keeps it for its lifetime. When the network drops, the driver reconnects
on its own. The app does not create a new client during an outage, because
that would leak sockets. It retries only a failed *initial* connection. Each
app recycles idle sockets after 30 s and times out stalled sockets after 20 s,
so retryable reads and writes switch to a fresh connection. It also waits up
to 20 s for a server before returning `503 DATABASE_UNAVAILABLE`. SRV lookups
use `DNS_SERVERS` (comma-separated). The default is `8.8.8.8,1.1.1.1`, because
some local resolvers refuse SRV queries. Logs contain only error names and codes.

These settings make the app recover faster. They cannot prevent outages caused
by a network that resets established TLS connections. If the logs often show
"connection lost", check your router/NAT, firewall or antivirus TLS
inspection, VPN, or ISP.

## Academic assignment and assessments

Registration uses the administrator-managed programme catalogue, which assigns department and campus automatically. The profile editor cannot change programme, department, campus or year; contact campus staff for academic reassignment. Existing legacy students are not assigned a guessed campus. Administrators must configure real programme mappings before new self-registration.

Administrators can import course results in the admin portal as drafts and review each row before releasing or discarding a batch. Students can view only their own released results at Academic results; a later released batch supersedes an earlier result with the same student, course, academic year and semester. Released and discarded batches retain their source and actor information. This workflow does not calculate C.A or standing, and the page is not an official transcript. The old academic write and sync endpoints are disabled; legacy course data is not automatically migrated. Both applications must use the same transaction-capable MongoDB database. Verify import, release, correction and access controls against an isolated database before use.

Students can opt in on their professional profile to share their C.A and academic standing with viewers allowed by their profile visibility. Public profiles that opt in may also appear on the academic leaderboard and in standing-filtered searches. Sharing is off by default, including for existing profiles; students can turn it off at any time. This setting does not grant employers academic verification.

Students can request, accept and remove professional connections and endorse skills on profiles they can view. Skill endorsement counts are reconstructed from server-owned endorsements when a profile is edited. These actions require a transaction-capable MongoDB deployment.

The profile displays three permanent one-time milestones, worth 20 points each: a profile with a headline, bio and skill; the first accepted professional connection; and the first internship application. Awards are added atomically with the triggering action and are not removed if the underlying profile or connection later changes. **Check existing milestones** reconciles currently observable older profiles, active connections and applications; a previously removed connection cannot be reconstructed. The milestone points leaderboard includes only public profiles with at least one milestone; tied scores share the same rank. Points are informational.

The legacy HTTP sample-data seed endpoints are disabled. The legacy admin statistics API returns `null` for unimplemented revenue and unavailable system measurements rather than presenting estimates as actual data.

Before deploying networking, a database administrator must reconcile the indexes on the shared `connections` collection. Legacy user connections and professional connections store different fields in that collection. An older non-partial unique `from_1_to_1` index rejects multiple legacy records; an older non-partial unique `user1_1_user2_1` index rejects multiple professional records. During a coordinated maintenance window, back up the database, stop connection writes, inspect existing indexes and duplicates, and replace those two indexes with the partial unique indexes declared in the corresponding model schemas. Ensure the sparse unique `pairKey` index is present, and review existing professional records for reverse-direction duplicates before enabling writes; existing records do not automatically acquire a pair key. The application attempts to create schema indexes automatically but cannot replace an incompatible existing index; verify the database indexes explicitly. The professional directional index is named `professional_pair_unique`.

Careers displays opportunities from InternBridge and tracks applications there. Configure server-only `INTERNBRIDGE_URL` (locally `http://localhost:4000`, production `https://internbridge-v1.vercel.app`) and `INTERNBRIDGE_API_KEY`, matching InternBridge's `CAMPUS_API_KEY`; use a strong unique key and HTTPS in production. The local InternBridge development server uses HTTP unless HTTPS is explicitly configured. If its health endpoint responds but authenticated requests fail, check InternBridge's database connection and DNS configuration. The student server logs upstream HTTP 401 and 5xx status codes without logging credentials or response bodies. `/opportunities` redirects to the InternBridge feed. Legacy campus-managed graduate and bursary listings are no longer published to students. No historical records are deleted or automatically migrated.

The application and optional profile sync send profile details to InternBridge; academic results are sent only when the imported-academic sharing setting is enabled. **Turning that setting off does not currently remove GPA or course records previously sent to InternBridge.** Do not rely on it as withdrawal of previously shared data. The integration requires end-to-end validation and a secure consent-revocation mechanism before production use.

An application remains submitted if its subsequent course-results sync or local milestone update fails; the student is shown a warning. If submission times out or returns an unexpected upstream response, check My applications before retrying.

Students can search exam-prep links by course code or name. Resources are links, not uploaded files; administrators must verify permission, safety and accuracy before publishing. Links open third-party sites, which have their own privacy policies.

Administrators can schedule labelled sponsorships from approved companies on wayfinding, the timetable or the timetable's notices panel. Sponsorships appear only while published, within their scheduled interval and while the company remains approved. Sponsor information is public on the navigation page, refreshes periodically, and does not change campus notices or navigation. Scheduling uses the administrator's local time; times are saved as UTC. These workflows require the same MongoDB database in both applications and need end-to-end testing against an isolated database before deployment.

The opportunities page offers skill matches from the first 50 InternBridge listings. Matching is informational and does not determine eligibility.

Students can privately view an administrator-imported C.A on their professional profile. A separate, initially disabled consent allows current and future imported C.A values to appear on that profile for viewers allowed by its visibility settings; it can be withdrawn at any time. Existing academic-sharing and matching preferences do not grant this consent. Imported values are not included in directory filters or academic leaderboards, and the import does not assign an academic standing.

The AI career advisor uses an independently operated local model service, not an external provider. Set `CAREER_AI_MODEL` to an installed model; use `CAREER_AI_PROTOCOL=ollama` (default) or `llama.cpp`. Optionally set `CAREER_AI_URL` to a loopback HTTP address (defaults to `http://127.0.0.1:11434` for Ollama or `http://127.0.0.1:8080` for llama.cpp). Without a configured and running service the advisor reports that it is unavailable. The question is sent to that local service; student profiles are not sent automatically. Small models can give unreliable advice.

For the local Windows development setup using llama.cpp and the small SmolLM2 model, start the model service again after a reboot with:

```powershell
& "$env:LOCALAPPDATA\UNZANavigatorAI\server-b12905\llama-server.exe" --model "$env:LOCALAPPDATA\UNZANavigatorAI\SmolLM2-135M-Instruct-Q4_K_M.gguf" --alias unzanav-career --host 127.0.0.1 --port 11435 --ctx-size 2048 --threads 2 --n-gpu-layers 0 --cors-origins localhost
```

Set `CAREER_AI_PROTOCOL=llama.cpp`, `CAREER_AI_URL=http://127.0.0.1:11435` and `CAREER_AI_MODEL=unzanav-career` in the student app's local development environment.

The service is unauthenticated and reachable by other processes on this computer; use it only in a trusted local environment. Restricting CORS does not protect it from other local users.

Students can opt into the peer mentor directory and request mentorship. Only the participants can see request messages, and only the mentor can accept or decline a request. Either participant can end an accepted mentorship. A pair currently has one request record; declined or ended requests cannot yet be reopened.

Administrators can verify alumni on existing student accounts in the admin portal. Verified active alumni may opt in to share a career story and separately accept referral requests. Students may request a recommendation for their own active application. The alumnus may decline or send it to the hiring company; either party can revoke it. Recommendations are hidden during anonymous initial review, and revoked or unverified alumni recommendations are not shown to employers. The alumni page currently shows the 50 most recent applications and 100 most recent referral records.

Approved employers can create capacity-limited workshops and close registration from their workspace. Active students can browse and enroll in upcoming workshops offered by approved companies; only the hosting company can view attendee names. After a workshop starts, its employer can confirm an enrolled student's attendance and issue a downloadable attendance certificate. This is an employer assertion, not an independently verified credential; there is no public certificate verification or revocation mechanism.

Employers may opt into an initial anonymous review when creating an internship. During applied/reviewing stages, the employer application list omits the candidate identity, application text and alumni recommendations; they become visible after leaving those stages. This is not a guarantee of anonymity outside this workflow.

Students may separately opt in at Analytics privacy to share an age band for 365 days. The account-linked selection is excluded after expiry and deleted by MongoDB's TTL index; withdrawal deletes it immediately. Only active students are included, and only administrators can view a report with groups of at least 10, rounded into ranges of 10. Database operators can access the underlying records. This is not a guarantee against re-identification or differencing, and cannot retract reports already copied. No gender, disability or ethnicity information is requested; employers have no analytics access. Review privacy, retention, access and legal requirements before deployment.

The home map and scrollable location list share one campus selection and default to the current database profile's assigned campus. Anonymous visitors see public campus places without requesting authenticated room availability. Booking summary times use Africa/Lusaka.

**Quizzes, tests & exams** lists published assessments for the student's exact programme/year. In-person assessments reserve teaching rooms and link to navigation. Online multiple-choice attempts are timed on the server, single-attempt, save each answer and mark final/expired submissions. Scores appear after the window closes; answer keys remain server-only. This does not provide remote proctoring or essay marking.

## Campus-only maps

The map supports Great East Road and Ridgeway campus switching, restricts panning/zoom to the selected campus, and masks areas outside its outline. Only locations with coordinates inside a supported UNZA boundary appear as map markers. Off-campus GPS positions do not move the map away from the university. Routes that leave the selected campus are not displayed as verified on-campus navigation.

Outlines in `lib/campus-geography.ts` must stay synchronized with the portal's `lib/campus/geography.ts`. Sources are OpenStreetMap [relation 9374733](https://www.openstreetmap.org/relation/9374733) and [way 369606883](https://www.openstreetmap.org/way/369606883), retrieved 2026-11-05, copyright OpenStreetMap contributors under [ODbL](https://www.openstreetmap.org/copyright). They are navigation outlines, not cadastral surveys.

## Study Circle resources

Circle members can share links and PDF or DOCX files up to 4 MB on the resource shelf or attach them to a study session. The in-app PDF reader provides page and zoom controls; PDFs can also be downloaded, while DOCX files are downloaded. Resources remain on the shelf if their session is removed. Files are not virus-scanned, so only open material you trust and have permission to share.

### Live study room

Each Study Circle has a live room for up to 8 participants with microphone,
camera and screen sharing, plus the circle's resource shelf for reading and
downloading documents during the call. Audio and video flow directly between
the participants' browsers (WebRTC); the server only relays small connection
signals, which expire within a minute. A standard STUN server is used for
network discovery and learns only the caller's public address — override it
with `NEXT_PUBLIC_STUN_URLS` (comma-separated `stun:`/`stuns:` URLs). There is
no TURN relay, so peers behind very strict NATs may fail to connect; a student
who declines microphone and camera access can still join to watch and listen.
Browsers require HTTPS (or localhost) for microphone, camera and screen
capture. Calls are not recorded by the app.

## Validation and production launch

Run before deployment:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

Production:

```bash
npm start
```
