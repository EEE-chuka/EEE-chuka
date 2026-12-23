# Publication API

This module adds a contributor and editorial workflow while preserving the existing /api/content/news API and NewsArticle records.

## Roles and authorization

Publication roles are independent of the platform's existing PlatformRole and OrganizationRole values:

- CONTRIBUTOR: create and manage own News and Article drafts, submit them, and see own workspace.
- SECTION_EDITOR: review and publish submissions in the assigned scopeCategory.
- EDITOR: review and publish submissions in permitted categories; a null category scope is global.
- ADMIN and SUPER_ADMIN: receive implicit contributor and global editor capabilities. Only platform administrators can grant publication roles.

Grant a role with POST /api/publication/roles using { "userId": "...", "role": "CONTRIBUTOR" }. For a section editor, include scopeCategory. Role grants are deliberately not inferred from student, class representative, club leader, or other organization roles.

## Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/publication/articles | Published articles with q, category, topic, page, and limit filters |
| GET | /api/publication/articles/:slug | Published article detail and public PDF reading copies |
| GET | /api/publication/newsletters | Published newsletter issues |
| GET | /api/publication/newsletters/:slug | Published newsletter issue detail |
| GET | /api/publication/calls-for-papers | Published Calls for Papers |
| GET | /api/publication/calls-for-papers/:slug | Published Call for Papers detail |
| GET | /api/publication/contributors/:slug | Public contributor profile and published works |
| GET | /api/publication/series | Series that contain at least one published article |
| GET | /api/publication/series/:slug | Public series detail and published articles |
| GET | /api/publication/topics | Publication topic catalogue |
| GET | /api/content/news | Existing published News contract; unchanged |

Public article and contributor queries filter unpublished material in the database, not in the frontend.

## Contributor workspace

All routes below require a bearer token and the appropriate publication role.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/publication/workspace/articles | Own Article drafts and workflow state |
| GET | /api/publication/workspace/news | Own News drafts and workflow state |
| GET | /api/publication/workspace/newsletters | Own newsletter issue drafts |
| GET | /api/publication/workspace/calls-for-papers | Own Calls for Papers drafts |
| PUT | /api/publication/contributors/me | Create or update the signed-in contributor profile |
| POST | /api/publication/articles | Create a structured rich-text Article or CONTRIBUTOR_COLUMN draft |
| PATCH | /api/publication/articles/:id | Update an editable own draft; snapshots the previous version |
| POST | /api/publication/articles/:id/submit | Submit an Article for editorial review |
| GET | /api/publication/articles/:id/revisions | Own/editorial Article revision history |
| POST | /api/publication/news | Create a draft using the existing NewsArticle model |
| PATCH | /api/publication/news/:id | Update a News draft; snapshots the previous version |
| POST | /api/publication/news/:id/submit | Submit existing News data for editorial review |
| POST | /api/publication/newsletters | Create a newsletter issue with its own issue metadata and rich-text content |
| PATCH | /api/publication/newsletters/:id | Update an editable newsletter issue |
| POST | /api/publication/newsletters/:id/submit | Submit a newsletter issue for editorial review |
| POST | /api/publication/calls-for-papers | Create a Call for Papers with scope, guidelines, deadline, and submission contact |
| PATCH | /api/publication/calls-for-papers/:id | Update an editable Call for Papers |
| POST | /api/publication/calls-for-papers/:id/submit | Submit a Call for Papers for editorial review |
| GET | /api/publication/news/:id/revisions | Own/editorial News revision history |
| POST | /api/publication/articles/:id/assets | Upload an original PDF or DOCX |
| GET | /api/publication/articles/:id/assets | List own/editorial article assets |
| DELETE | /api/publication/articles/:id/assets/:assetId | Remove an asset from an editable draft |

Article content is a validated JSON document with a doc root and an allow-list of text nodes and marks. Arbitrary HTML is not accepted. Uploads are limited to 20 MiB, PDF/DOCX MIME types, filename extensions, and file-signature checks. Originals are retained in Cloudinary raw storage; only assets explicitly marked PDF_READING_COPY are exposed by public article endpoints.

## Editorial workspace

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/publication/editorial/submissions | Category-scoped News and Article review queue |
| POST | /api/publication/editorial/submissions/:id/reviews | Record COMMENT, REQUEST_CHANGES, APPROVE, or REJECT |
| POST | /api/publication/editorial/submissions/:id/publish | Publish an approved News or Article submission |
| POST | /api/publication/contributors | Create an external contributor profile (editor only) |
| POST | /api/publication/topics | Create a publication topic (editor only) |
| POST | /api/publication/series | Create a publication series (editor only) |
| POST | /api/publication/roles | Grant publication roles (platform admin only) |

A section editor can only review and publish submissions whose category matches their scope. Once a submission is assigned by its first review action, another non-admin editor cannot take it over. An Article cannot be published until an editorial APPROVE decision exists. News retains its existing NewsPublicationStatus enum; the shared submission record carries its editorial review state.

## Workflow states

Article and Contributor Column states are DRAFT → SUBMITTED → IN_REVIEW → APPROVED → PUBLISHED, with CHANGES_REQUESTED and REJECTED review outcomes. A contributor may edit a draft or a changes-requested item and submit a new review request. News keeps its existing publication status field; Newsletter Issues and Calls for Papers have their own domain-specific records and use the same generic editorial submission/review records. Newsletter Issues store issue number/date and structured content. Calls for Papers store scope, submission guidelines, organizer, deadline, and submission URL/email.

Every create, edit, submit, review, and publish operation writes to the existing platform AuditLog. Article and News edits preserve prior versions in their respective revision tables. Newsletter and Call for Papers content has distinct models and is audited through the shared platform audit log.

## Backend validation and API tests

From the backend directory:

~~~bash
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma validate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run typecheck
~~~

The API integration suite requires a disposable PostgreSQL database because it creates and deletes test users and publication records:

~~~powershell
$env:TEST_DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/engineering_hub_test"
npm run test:api
~~~

~~~bash
export TEST_DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/engineering_hub_test"
npm run test:api
~~~

The GitHub Actions workflow .github/workflows/backend-publication-api.yml provisions PostgreSQL, applies migrations, validates the Prisma schema, type-checks the backend, and runs the integration suite on relevant pushes and pull requests.
