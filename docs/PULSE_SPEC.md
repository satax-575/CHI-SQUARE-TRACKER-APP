**PULSE**

**REMOTE TEAM PROGRESS & ISSUE TRACKING**

> Mobile application product brief, technical architecture, data model, security requirements and implementation plan

|     |
|-----|

| **DOCUMENT**                                                    | **TARGET**                                                        | **STACK**                                   |
|-----------------------------------------------------------------|-------------------------------------------------------------------|---------------------------------------------|
| Build-ready specification for an AI coding editor or developer. | Android-first mobile app. iOS can follow using the same codebase. | React Native • Expo • JavaScript • Supabase |

**PRODUCT PRINCIPLE**

> *WhatsApp remains the conversation channel. This app provides the shared, searchable record of team progress, work and blockers.*

VERSION 1.1 \| 8 DECEMBER 2026

# How to use this specification

This document is the implementation source of truth for the first release. Give it to the coding editor before asking it to modify the project. The editor should inspect the repository, follow the agreed defaults and build one working feature at a time.

## Contents

> 01 Product overview and release scope
>
> 02 Roles, screens and user journeys
>
> 03 Technical architecture and project structure
>
> 04 Database model and data rules
>
> 05 Authentication, permissions and security
>
> 06 UI/UX and application behaviour
>
> 07 Five-day implementation plan
>
> 08 Acceptance criteria and test plan
>
> 09 Deployment and team onboarding
>
> 10 Instructions for the AI coding editor

## Build priority at a glance

| **BUILD FIRST — REQUIRED FOR THE DEMO**                                                                                                                           | **DEFER UNTIL THE CORE APP WORKS**                                                                                                                                    |
|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Sign-in for invited members; shared progress feed; create/edit own update; report issues; issue comments; update issue status; My Work view; basic Team overview. | Push notifications; live chat; file attachments; reactions; comments on progress posts; task assignment; advanced analytics; multiple teams; elaborate admin console. |

## Recommended defaults

| **Decision**     | **Default for the five-day MVP**                                                  |
|------------------|-----------------------------------------------------------------------------------|
| Platform         | Android first; keep the Expo project compatible with iOS.                         |
| Team model       | One internship team; no multiple workspaces.                                      |
| Accounts         | Invite-only accounts created by the admin through Supabase; no public sign-up UI. |
| Progress cadence | Daily updates are encouraged, not technically enforced.                           |
| Issue visibility | All active team members can view issues and comments.                             |
| Issue assignment | Defer assignment; the reporter and admin can change issue status.                 |
| Refresh model    | Pull-to-refresh and refresh on screen focus; realtime is optional and deferred.   |

# 01 Product overview and release scope

The application is a lightweight mobile workspace for a remote internship team. Members publish short progress updates, see what teammates are doing, report blockers and discuss issues in one organised place. It complements WhatsApp; it does not replace team conversations.

## Problem being solved

- Progress updates and blockers become difficult to find in long WhatsApp conversations.

- Team members do not always have visibility into what others are working on or where help is needed.

- There is no single structured record of recent progress, open issues and resolved problems.

## Product outcomes

- A member can post a concise update in under one minute.

- A teammate can quickly understand current work and identify blockers.

- An issue can be reported, discussed and marked as resolved.

- The team can review recent activity without searching chat history.

## Release scope

| **Priority**                | **Features**                                                                                                                                                                                                               |
|-----------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| P0 — Must have              | Authentication for invited members; Team Feed; create/edit own progress updates; shared issue list; create issue; issue detail and comments; issue status updates; My Work view; reliable loading, empty and error states. |
| P1 — Include if time allows | Team member directory; latest-update timestamp per member; simple counts for open and resolved issues; basic issue filters by status and priority.                                                                         |
| Later release               | Push notifications; live chat; attachments; reactions; comments on progress updates; task assignment; advanced analytics; multiple teams; custom invitation management UI.                                                 |

## Out of scope

- A replacement for WhatsApp, Slack or any messaging service.

- A full project-management platform with boards, sprints, dependencies or workload planning.

- AI-generated summaries, video calls, file collaboration or location tracking.

- Complex admin dashboards or public self-service registration.

Scope guardrail: finish P0 before implementing any P1 feature. A smaller working app is better than a broad collection of unfinished screens.

# 02 Roles, screens and user journeys

## User roles

| **Role** | **Permissions**                                                                                                                         |
|----------|-----------------------------------------------------------------------------------------------------------------------------------------|
| Admin    | All member capabilities; view all team content; manage membership using Supabase administration; moderate content; change issue status. |
| Member   | View team content; create and edit own progress updates; report issues; comment on issues; change the status of issues they reported.   |

MVP onboarding: the admin invites team members through the Supabase dashboard. The app provides sign-in, not a public sign-up or invitation-management flow. This avoids exposing privileged account-management operations in the mobile client.

## Primary navigation

| **Tab** | **Purpose**                              | **Main actions**                                                        |
|---------|------------------------------------------|-------------------------------------------------------------------------|
| Home    | Shared team progress feed, newest first. | Read updates; open an update; create a progress update.                 |
| Issues  | Shared issue list and filters.           | Report an issue; open issue details; comment; update permitted status.  |
| My Work | Personal activity view.                  | Review own updates and issues reported; create a new update.            |
| Team    | Lightweight member overview.             | See member names and latest update timestamps; view simple team counts. |

## Screen requirements

| **Screen**           | **Required content and behaviour**                                                                                                                                    |
|----------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Sign in              | Email/password sign-in; validation; loading and error feedback; no public registration.                                                                               |
| Home / Feed          | Newest progress updates; author, project/task, update summary, status and timestamp; pull-to-refresh; paginated list.                                                 |
| Create / Edit Update | Project/task; completed work (optional); working on (required); blocker (optional); status; save/cancel.                                                              |
| Issues               | Issue title, priority, category, status, reporter and created date; simple status/priority filters; report action.                                                    |
| Issue Detail         | Full description; reporter; category; priority; current status; chronological comments; add-comment field; reporter/admin can edit permitted issue fields and status. |
| My Work              | Signed-in member’s recent updates and reported issues; unresolved issue count; create-update action.                                                                  |
| Team                 | Approved/active member list and latest update time; counts for open and resolved issues.                                                                              |

## Core user journeys

> 1\. Member opens the app, signs in with an invited account and lands on the Home feed.
>
> 2\. Member taps the create action, enters completed work and current work, optionally adds a blocker, selects a status and posts the update.
>
> 3\. Another member sees the new update in the shared feed after refresh or screen focus.
>
> 4\. A member reports an issue with title, description, category and priority. The issue appears in the shared Issues list.
>
> 5\. Teammates open the issue and add comments. The reporter or an admin changes its status to In Progress or Resolved.
>
> 6\. A member opens My Work to review their own updates and issues they reported.

# 03 Technical architecture and project structure

## Chosen stack

| **Layer**       | **Choice**                 | **Responsibility**                                                                           |
|-----------------|----------------------------|----------------------------------------------------------------------------------------------|
| Mobile app      | React Native + Expo        | Build and run the Android application; retain the option to support iOS.                     |
| Language        | JavaScript                 | Application logic and UI behaviour.                                                          |
| Navigation      | Expo Router                | File-based screens and four-tab navigation. Use one routing approach consistently.           |
| UI styling      | React Native StyleSheet    | Native styles and reusable visual tokens; avoid adding a styling framework unless necessary. |
| Backend         | Supabase                   | Authentication, PostgreSQL database and Row Level Security.                                  |
| Data access     | Supabase JavaScript client | Read and write through authenticated sessions and database policies.                         |
| Version control | Git + GitHub               | Source history, safe checkpoints and collaboration.                                          |
| Android build   | EAS Build                  | Generate an installable APK for internal testing and demonstration.                          |

## Architecture flow

| **Layer**              | **What happens here**                                                                          |
|------------------------|------------------------------------------------------------------------------------------------|
| Screens and navigation | Expo Router screens display the feed, forms, issues, personal view and team overview.          |
| Feature logic          | Small feature modules validate input and coordinate loading, success and error states.         |
| Service layer          | Functions such as updateService and issueService encapsulate Supabase queries.                 |
| Supabase client        | Maintains the signed-in user session and sends requests using the public client key.           |
| Supabase backend       | Auth identifies users; PostgreSQL stores records; RLS decides which rows each user may access. |

## Suggested repository structure

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p>pulse/</p>
<p>app/</p>
<p>(auth)/</p>
<p>sign-in.js</p>
<p>(tabs)/</p>
<p>_layout.js</p>
<p>index.js # Home feed</p>
<p>issues.js</p>
<p>my-work.js</p>
<p>team.js</p>
<p>updates/</p>
<p>create.js</p>
<p>edit/[id].js</p>
<p>issues/</p>
<p>create.js</p>
<p>[id].js</p>
<p>_layout.js</p>
<p>components/</p>
<p>AppButton.js</p>
<p>AppInput.js</p>
<p>Avatar.js</p>
<p>EmptyState.js</p>
<p>LoadingState.js</p>
<p>ErrorState.js</p>
<p>ProgressUpdateCard.js</p>
<p>IssueCard.js</p>
<p>StatusBadge.js</p>
<p>services/</p>
<p>profileService.js</p>
<p>updateService.js</p>
<p>issueService.js</p>
<p>commentService.js</p>
<p>lib/</p>
<p>supabase.js</p>
<p>constants/</p>
<p>colors.js</p>
<p>status.js</p>
<p>assets/</p>
<p>supabase/</p>
<p>migrations/</p>
<p>app.json</p>
<p>package.json</p>
<p>.env.example</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

This is a guide, not a requirement to create empty folders in advance. Keep the implementation small. Screens should render UI; service modules should own database queries; reusable components should handle repeated interface patterns.

## Implementation conventions

- Use functional components and React hooks. Keep each screen focused and reasonably small.

- Keep Supabase queries out of screen components; call service functions instead.

- Use a small Auth context/provider for the signed-in session. Do not introduce Redux for this MVP.

- Use reusable components for buttons, text fields, cards, status badges and loading/empty/error states.

- Use pagination for the feed and issue list rather than loading unlimited records.

# 04 Database model and data rules

Use PostgreSQL through Supabase. Store timestamps as timestamptz and use UUID primary keys. Keep schema changes in SQL migration files committed to the repository.

## Core tables

| **Table**        | **Columns**                                                                                                                                    | **Purpose**                                                    |
|------------------|------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| profiles         | id UUID PK → auth.users.id; full_name; avatar_url nullable; role (admin/member); is_active boolean; created_at; updated_at                     | Member identity and role metadata. Never store passwords here. |
| progress_updates | id UUID PK; user_id FK → profiles.id; project_name; completed_text nullable; working_on; blocker_text nullable; status; created_at; updated_at | A member’s structured progress update.                         |
| issues           | id UUID PK; reporter_id FK → profiles.id; title; description; category; priority; status; created_at; updated_at; resolved_at nullable         | Shared issue and blocker tracking.                             |
| issue_comments   | id UUID PK; issue_id FK → issues.id; user_id FK → profiles.id; body; created_at                                                                | Discussion attached to an issue.                               |

## Allowed values

| **Field**               | **Allowed values**                             |
|-------------------------|------------------------------------------------|
| profiles.role           | admin, member                                  |
| progress_updates.status | in_progress, completed, blocked                |
| issues.category         | technical, resource, dependency, access, other |
| issues.priority         | low, medium, high                              |
| issues.status           | open, in_progress, resolved                    |

## Relationships

- One profile can create many progress updates.

- One profile can report many issues.

- One issue can have many comments.

- One profile can write many issue comments.

## Data and query rules

- Generate created_at and updated_at on the backend. Update updated_at whenever an editable record changes.

- Use indexes on progress_updates(created_at DESC), progress_updates(user_id, created_at DESC), issues(status, created_at DESC), and issue_comments(issue_id, created_at).

- Use database CHECK constraints or enums for status, priority, category and role values.

- Trim user input. Suggested limits: title 3–100 characters; project name up to 100 characters; update/comment/description text up to 2,000 characters.

- Set resolved_at when an issue becomes resolved; clear it if an issue is reopened.

- Home feed query: newest updates first, with pagination. My Work query: updates and reported issues filtered by the signed-in user ID.

- Issue detail query: one issue plus comments ordered oldest to newest. Team view: member list and latest update timestamps.

Avoid adding an assignee field, reactions, attachments or multiple-team identifiers in the first schema unless the core app is already complete.

# 05 Authentication, permissions and security

## Authentication approach

- Use Supabase Auth with email/password sign-in for the first release.

- Disable public self-registration in the app. The admin invites team members through Supabase administration.

- Create a profiles row for each invited auth user using a secure database trigger or an explicit trusted onboarding step.

- Default new users to role=member. Set the initial admin role through a trusted admin-side operation, not through the mobile app.

- Allow sign-out and restore the session on app relaunch using the documented React Native-compatible Supabase session storage setup.

## Permission matrix

| **Resource / action**            | **Member**     | **Admin**                    |
|----------------------------------|----------------|------------------------------|
| Read active team profiles        | Yes            | Yes                          |
| Edit own profile display fields  | Yes            | Yes                          |
| Change role or is_active         | No             | Trusted admin operation only |
| Read progress updates            | Yes            | Yes                          |
| Create progress update as self   | Yes            | Yes                          |
| Edit/delete own update           | Yes            | Yes                          |
| Moderate another member’s update | No             | Yes                          |
| Read issues and comments         | Yes            | Yes                          |
| Create issue as self             | Yes            | Yes                          |
| Comment on issue as self         | Yes            | Yes                          |
| Edit own reported issue details  | Yes — own only | Yes                          |
| Change issue status              | Reporter only  | Any issue                    |
| Promote self / approve self      | No             | Trusted admin operation only |

## RLS requirements

- Enable RLS on every table exposed through the Supabase API.

- Allow reads only to authenticated users whose profile is active.

- For progress_updates INSERT, require user_id = auth.uid(). For UPDATE/DELETE, allow the owner or admin.

- For issues INSERT, require reporter_id = auth.uid(). Allow shared reads to active members. For UPDATE, allow the reporter to update only their own issue and the admin to update any issue; prevent changing reporter_id.

- For issue_comments INSERT, require user_id = auth.uid() and require the parent issue to be visible to the current active member.

- Prevent ordinary members from changing profiles.role or profiles.is_active, even if they craft a direct API request.

- Test policies with at least two member accounts and one admin account.

## Secrets and client configuration

| **Variable**                         | **Purpose**                                                         |
|--------------------------------------|---------------------------------------------------------------------|
| EXPO_PUBLIC_SUPABASE_URL             | Supabase project URL.                                               |
| EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Project publishable key (or legacy anon key) used with RLS enabled. |

Never put the Supabase service-role key in mobile code, Expo public environment variables, the Git repository or an APK. Never disable RLS to make a query work. Add a .env.example containing placeholder values; keep the real .env file out of Git.

# 06 UI/UX and application behaviour

## Visual direction

The app should look calm, modern and minimal: generous whitespace, clear typography, a light neutral background, dark readable text and one restrained accent colour. Avoid the appearance of a dense enterprise dashboard.

| **Element** | **Guideline**                                                         |
|-------------|-----------------------------------------------------------------------|
| Background  | Warm off-white or very light neutral.                                 |
| Text        | Deep charcoal/navy with high contrast.                                |
| Accent      | One muted accent for primary actions, selected tabs and focus states. |
| Cards       | Simple rounded cards with subtle borders; use shadows sparingly.      |
| Typography  | Strong screen titles, readable body text and muted metadata.          |
| Spacing     | Consistent spacing scale and aligned card/form edges.                 |
| Icons       | Use one consistent icon set; do not mix unrelated icon styles.        |
| Motion      | Short, purposeful transitions only; no decorative animation overload. |

## Interaction and state requirements

- Every data-driven screen must support loading, empty, error and populated states.

- Disable submit buttons while a save is in progress to prevent duplicate records.

- Show clear success or failure feedback after every create or update action.

- Do not pretend an offline write succeeded. Show a retry message if the request fails.

- Use pull-to-refresh and refresh data when a screen regains focus.

- Use confirmation before delete actions. Provide a useful empty state with a clear next action.

- Make the interface usable on smaller Android screens; the keyboard must not cover important form actions.

- Use touch targets around 44 dp or larger, visible labels and accessible text contrast.

## Realtime and notifications

Realtime subscriptions and push notifications are not required for the first release. Reliable manual refresh is sufficient for the five-day demo. Add realtime only after the feed and issue workflows are stable. Push notifications belong in a later release.

# 07 Five-day implementation plan

| **Day** | **Work focus**                                                                                                                     | **Definition of done**                                                                                             |
|---------|------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| 1       | Create Expo project; configure Expo Router, theme and reusable primitives; create Supabase project, schema and RLS; wire sign-in.  | App launches on an Android device; navigation works; invited user can sign in; database and policies are in place. |
| 2       | Implement progress update service, create/edit form, Home feed and My Work.                                                        | Two members can sign in, post updates and see one another’s updates; members can edit only their own.              |
| 3       | Implement issue list, create issue, issue detail, comments and status changes.                                                     | One member reports an issue; another can view and comment; reporter/admin can change status.                       |
| 4       | Implement basic Team view; finish filters, validation, loading/empty/error states, pagination and refresh; test RLS and polish UI. | Core flows work across multiple accounts; no critical permission or navigation defects.                            |
| 5       | Regression test; fix defects; prepare installable Android APK; onboard team members; rehearse demo.                                | A tested APK is available and team members can sign in and use the main workflows.                                 |

## If the schedule slips

Keep authentication, shared feed, progress posting, issue reporting and issue comments. Simplify or defer the Team overview first. Then defer advanced filters and decorative refinements. Do not sacrifice RLS, data integrity or a working Android build.

## Recommended development order

> 1\. Build and test one complete vertical slice before styling every screen: sign in → read feed → create update → verify it appears for another user.
>
> 2\. Next build the issue flow end-to-end: create → read → comment → change status.
>
> 3\. Then add My Work and Team summaries using the existing services and tables.
>
> 4\. Finish with responsive layout, edge cases, security tests and the Android build.

# 08 Acceptance criteria and test plan

## Definition of done

- An invited member can sign in and restore their session after closing and reopening the app.

- An active member can see progress updates posted by other active members.

- A member can create and edit their own progress update with current work, status and optional completed work/blocker.

- A member cannot edit or delete another member’s progress update.

- A member can report an issue with title, description, category and priority.

- All active members can read shared issues and comments.

- A member can comment on an issue; the author and timestamp are displayed correctly.

- The reporter or an admin can move an issue between Open, In Progress and Resolved.

- My Work shows the signed-in member’s own updates and reported issues.

- The Team screen shows member names and accurate latest-update timestamps; it does not falsely claim someone is online.

- The app handles empty, loading, validation, network and server-error states without crashing.

- RLS blocks unauthorised reads and writes even when UI restrictions are bypassed.

- The Android APK installs on a test device and connects to the intended Supabase project.

## Minimum test matrix

| **Area**         | **Test cases**                                                                                                     |
|------------------|--------------------------------------------------------------------------------------------------------------------|
| Authentication   | Valid invited login; invalid password; inactive account; sign-out; session restore.                                |
| Progress updates | Create valid update; missing required field; edit own update; attempt to edit another user’s update; refresh feed. |
| Issues           | Create issue; empty/invalid title; filter status; change status; check resolved_at behaviour.                      |
| Comments         | Add comment; reject empty comment; verify author and chronological order.                                          |
| Permissions      | Member cannot change role/is_active, modify another user’s update or change another reporter’s issue status.       |
| Network          | Slow connection; failed read; failed write; retry; prevent double submit.                                          |
| Device/UI        | Small screen; keyboard/form scroll; back navigation; app relaunch; fresh installation.                             |

# 09 Deployment and team onboarding

## Build and distribution

- Use Expo Go for quick development testing where practical.

- Keep Supabase schema and RLS migrations in the repository and apply them to the target project before the demo.

- Configure an EAS preview profile for internal distribution with android.buildType set to apk, then create an installable APK (for example, eas build --platform android --profile preview).

- Distribute the APK through a trusted team channel or internal link. Tell testers that Android may ask them to allow installation from that source.

- Create the initial admin account securely. Do not hard-code admin credentials.

- Keep the source repository private if it contains internship-specific implementation details; never commit real credentials.

An APK is suitable for internal testing and a five-day demonstration. A Play Store release is a separate task and may require additional setup, policy work and review time.

## Team onboarding flow

> 1\. Admin invites the team member through Supabase Auth.
>
> 2\. Member installs the APK and signs in with the invited account.
>
> 3\. Member opens Home to review team updates.
>
> 4\. Member posts a daily progress update and reports blockers when needed.
>
> 5\. Team members use Issues to discuss and track resolution; WhatsApp remains the place for ongoing conversation.

# 10 Instructions for the AI coding editor

Treat this document as the product and engineering source of truth. Build incrementally, preserve existing work and do not expand scope without a clear reason.

## Required working method

> 1\. Inspect the existing repository before editing. Preserve established conventions and do not overwrite files blindly.
>
> 2\. Summarise the current project state and provide a short implementation plan before substantial changes.
>
> 3\. Use React Native + Expo + JavaScript + Expo Router. Do not replace the requested mobile app with a web-only application.
>
> 4\. Implement the P0 scope first. Do not add deferred features unless all P0 acceptance criteria pass.
>
> 5\. Separate screens, reusable components and Supabase service functions. Keep database queries out of large UI components.
>
> 6\. Create SQL migrations for tables, constraints, indexes, triggers and RLS policies. Commit them in the repository.
>
> 7\. Never expose the service-role key in client code and never weaken RLS to bypass a development issue.
>
> 8\. Build one vertical slice at a time and test it before moving to the next feature.
>
> 9\. Use demo seed data only in development and label it clearly. Do not present fabricated activity as live team data.
>
> 10\. Do not leave dead buttons or placeholder screens for required features. Remove a deferred control or mark it clearly as unavailable.
>
> 11\. Run available lint/build checks after meaningful changes and fix errors before continuing.
>
> 12\. Test with at least two member accounts and one admin account.
>
> 13\. At handoff, provide exact setup commands, environment variable names, Supabase migration steps, test steps and Android build commands.

## First instruction to give the coding editor

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p>Read the complete implementation specification before changing code.</p>
<p>First inspect the existing repository and report its current structure,</p>
<p>installed dependencies and any missing configuration. Then propose a</p>
<p>short plan that follows the five-day priorities in this document.</p>
<p>Implement the app incrementally, beginning with Expo setup, Supabase</p>
<p>authentication, database migrations and RLS. Do not generate the whole</p>
<p>app in one pass. After each feature, run the relevant checks and explain</p>
<p>what works, what remains and how I can test it on an Android device.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>
