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
app's internal API routes.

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

## Academic assignment and assessments

Registration uses the administrator-managed programme catalogue, which assigns department and campus automatically. The profile editor cannot change programme, department, campus or year; contact campus staff for academic reassignment. Existing legacy students are not assigned a guessed campus. Administrators must configure real programme mappings before new self-registration.

Administrators can import course results in the admin portal as drafts and review each row before releasing or discarding a batch. Students can view only their own released results at Academic results; a later released batch supersedes an earlier result with the same student, course, academic year and semester. Released and discarded batches retain their source and actor information. This workflow does not calculate C.A or standing, and the page is not an official transcript. The old academic write and sync endpoints are disabled; legacy course data is not automatically migrated. Both applications must use the same transaction-capable MongoDB database. Verify import, release, correction and access controls against an isolated database before use.

Students can opt in on their professional profile to share their C.A and academic standing with viewers allowed by their profile visibility. Public profiles that opt in may also appear on the academic leaderboard and in standing-filtered searches. Sharing is off by default, including for existing profiles; students can turn it off at any time. This setting does not grant employers academic verification.

Students can request, accept and remove professional connections and endorse skills on profiles they can view. Skill endorsement counts are reconstructed from server-owned endorsements when a profile is edited. These actions require a transaction-capable MongoDB deployment.

The profile displays three permanent one-time milestones, worth 20 points each: a profile with a headline, bio and skill; the first accepted professional connection; and the first internship application. Awards are added atomically with the triggering action and are not removed if the underlying profile or connection later changes. **Check existing milestones** reconciles currently observable older profiles, active connections and applications; a previously removed connection cannot be reconstructed. The milestone points leaderboard includes only public profiles with at least one milestone; tied scores share the same rank. Points are informational.

The legacy HTTP sample-data seed endpoints are disabled. The legacy admin statistics API returns `null` for unimplemented revenue and unavailable system measurements rather than presenting estimates as actual data.

Before deploying networking, a database administrator must reconcile the indexes on the shared `connections` collection. Legacy user connections and professional connections store different fields in that collection. An older non-partial unique `from_1_to_1` index rejects multiple legacy records; an older non-partial unique `user1_1_user2_1` index rejects multiple professional records. During a coordinated maintenance window, back up the database, stop connection writes, inspect existing indexes and duplicates, and replace those two indexes with the partial unique indexes declared in the corresponding model schemas. Ensure the sparse unique `pairKey` index is present, and review existing professional records for reverse-direction duplicates before enabling writes; existing records do not automatically acquire a pair key. The application attempts to create schema indexes automatically but cannot replace an incompatible existing index; verify the database indexes explicitly. The professional directional index is named `professional_pair_unique`.

Signed-in students can apply to active internships before their application deadline and view their own applications under My Applications. Administrators create and manage companies and separate employer accounts in the admin portal. Employers sign in at `/employer/login` to submit internships and review applications for their assigned approved company. New listings require administrator approval; edits to active listings hide them until reapproved, while retaining existing applications. Rejected listings include administrator feedback and may be edited and resubmitted. Previously active listings remain published. Administrators must deliver initial passwords securely; deactivation, reassignment, password reset and company approval revocation invalidate or block access. Internship creation, approval, applications and notifications require a MongoDB deployment that supports transactions. The workflow has not yet been verified end to end against an isolated live database and is not production-ready.

Active students can browse administrator-published graduate opportunities and bursaries, and search exam-prep links by course code or name. Graduate and bursary applications are external: eligibility is informational and the platform does not track those applications. Opportunities stop appearing at their deadline. Resources are links, not uploaded files; administrators must verify permission, safety and accuracy before publishing. Links open third-party sites, which have their own privacy policies.

Administrators can schedule labelled sponsorships from approved companies on wayfinding, the timetable or the timetable's notices panel. Sponsorships appear only while published, within their scheduled interval and while the company remains approved. Sponsor information is public on the navigation page, refreshes periodically, and does not change campus notices or navigation. Scheduling uses the administrator's local time; times are saved as UTC. These workflows require the same MongoDB database in both applications and need end-to-end testing against an isolated database before deployment.

After independently confirming that an internship was completed, an administrator can record completion from the admin portal's Companies & employer accounts page. An accepted offer alone does not qualify a student to review a company. Active students with a confirmed completion may publish one anonymous review per company; the application records the confirming administrator and time. Only reviews linked to a currently confirmed application contribute to displayed ratings. Administrators can revoke a confirmation with a recorded reason; linked reviews are retained but hidden until that same application is confirmed again. A hidden review still counts toward the one-review-per-company limit. Older reviews without completion evidence remain in the database but are not displayed or included in ratings; affected students may submit a new review after confirmation.

Employers can add comma-separated required skills and an optional minimum C.A to internship listings. The student internship page shows up to ten matches based on case-insensitive exact skill names, ranking by the fraction of required skills matched. Only active, unexpired listings from approved companies are considered; the search is limited to the 500 most recent such listings and indicates when it is truncated. With a separate, revocable profile opt-in, a C.A from an academic record marked with a past or current verification date can break equal skill-match ties against an employer's stated minimum. It is not sent to employers through this feature; without an eligible record the match remains skills-only. Administrators can import C.A records in the admin portal after checking an authoritative source; the application does not independently verify the source. Imported C.A values do not update the separate legacy profile academic information. Demographics are never used. Matching does not infer skill equivalence or automatically decide application eligibility.

Students can privately view an administrator-imported C.A on their professional profile. A separate, initially disabled consent allows current and future imported C.A values to appear on that profile for viewers allowed by its visibility settings; it can be withdrawn at any time. Existing academic-sharing and matching preferences do not grant this consent. Imported values are not included in directory filters or academic leaderboards, and the import does not assign an academic standing.

For an accepted offer, the hiring employer may propose a skill attestation from the application workspace. The student receives an in-app notification and can approve, decline, or withdraw publication on their profile. Only approved attestations are visible to people permitted to view that profile. These are employer assertions, not independently checked credentials. Only the 100 most recent requests and published attestations are shown.

Employers can edit or close active listings (without rejecting existing applications), schedule or reschedule interviews, share outcomes and feedback, schedule additional rounds after recording an outcome, and send text offer letters. Completed rounds are retained for the employer and student. Students can view a status timeline, respond to pending offers or withdraw an active application. Scheduling, feedback and offers create in-app student notifications in the same MongoDB transaction.

Interview email reminders use SendGrid and an external scheduler; they are not active until configured. Set `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` (a verified SendGrid sender), and a random `CRON_SECRET` of at least 32 characters on the student server. Configure a scheduler to call `GET /api/jobs/interview-reminders` over HTTPS with `Authorization: Bearer <CRON_SECRET>` every five minutes and monitor non-200 responses. The job processes at most 20 upcoming interviews per call, starting 24 hours before the interview (or at the next run for interviews scheduled within that window), and respects the student's email notification preference. It retries failures; delivery is at least once, so timeouts or crashes after provider acceptance may cause duplicates. SendGrid receives the student's email address and interview time. Scheduling and delivery have not been verified with a real provider or scheduler.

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

## Validation and production launch

Run before deployment:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

Production:

```bash
npm start
```
