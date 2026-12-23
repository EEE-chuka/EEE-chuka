# News & Articles implementation audit

Audit date: 2026-12-04
Working branch: `feature/news-articles`
Base branch: `backend/setup`

## Current implementation

### Public frontend

- `/news-and-articles` is a server-rendered route that loads published News records through the existing content API.
- The landing page provides a featured/latest story, a client-side category filter, text search, and collection teasers.
- `/news-and-articles/[slug]` renders an individual published News record.
- The article body is currently treated as newline-separated plain text. It is not yet a rich-text document renderer.
- The collection cards for Articles, Newsletters, Calls for Papers, and Contributor Columns are presentation-only placeholders. They do not imply those workflows are implemented.
- The current News API returns all published News records to the frontend; pagination and server-side filtering are not implemented.

### Backend and persistence

- The Prisma schema already contains `NewsArticle` and `NewsPublicationStatus`; do not create a duplicate News table.
- The existing News API lives in `backend/src/modules/content` and shares a controller, route file, and service with Events and content reports.
- Existing News operations include public list/detail, administrator list/create/update/publish/status management.
- Existing News management authorization is restricted to platform `ADMIN` and `SUPER_ADMIN`. It does not yet implement the proposed Contributor, Editor, or Section Editor roles.
- The current News model stores `authorName` as text and links `createdById` to `User`; it has no public contributor profile or series relationship.
- `NewsPublicationStatus` currently contains `DRAFT`, `SCHEDULED`, `PUBLISHED`, `HIDDEN`, `ARCHIVED`, and `WITHDRAWN`. There is no review-state entity or revision history.
- The backend already has Cloudinary configuration and upload patterns. Homepage hero upload currently demonstrates image upload, but a publication media/document service is not yet present.
- The API uses the existing authenticated-user middleware and Prisma-backed user identity. A second authentication system is unnecessary.

## Constraints for the next implementation stage

1. Extend the existing content domain; do not duplicate NewsArticle or introduce a second user/authentication system.
2. Preserve existing News endpoints and their response contracts while adding new capabilities.
3. Keep public publication reads limited to published records. Drafts and editorial material must remain protected server-side.
4. Do not grant contributor permissions by broadening the existing administrator check. Introduce explicit publication permissions and enforce them in backend services.
5. Link contributor profiles to existing User accounts where possible; allow external/invited authors to be designed without requiring a second account system.
6. Preserve original uploaded documents in managed storage. PDF and DOCX handling should be separate from image-only upload validation.
7. Add schema changes through additive Prisma migrations. Do not rewrite or remove existing News records as part of the first migration.
8. Introduce article-specific content and metadata separately from News-specific fields. Avoid turning NewsArticle into a nullable catch-all for newsletters and calls for papers.

## Recommended delivery order

### Stage 2A — publication foundation

- Define the shared publication identity and lifecycle strategy around existing News data.
- Add contributor profiles, topic/discipline metadata, and publication series.
- Add explicit contributor/editor permissions integrated with existing user identity.
- Add editorial submission/review records and audit events.
- Add additive migrations and preserve existing News rows and URLs.

### Stage 2B — article publishing

- Add a distinct long-form Article content record linked to the shared publication identity.
- Support rich-text content with a validated document format rather than rendering arbitrary HTML.
- Add PDF and DOCX upload metadata, original-file retention, and browser PDF reading.
- Add contributor draft, submission, editorial review, revision, and publication workflows.

### Stage 2C — contributor experience

- Add public contributor profile pages and series pages.
- Add contributor workspace for own drafts and submission status.
- Add editorial workspace for review and publication management.

### Later stages

Newsletter issues and Calls for Papers should be built on the same publication foundation, with their own domain-specific fields and workflows. Email delivery and full peer review remain out of scope for the initial release.

## Immediate frontend correction

The landing page previously removed the hero story from the story grid even when a search or category filter was active. That caused matching results to disappear if the hero story did not match the selected filter, and could hide the only matching result. The grid now excludes the hero story only in the unfiltered default view. The hero label now says "Latest story" because the current data model does not yet support an explicit editorial featured flag.
