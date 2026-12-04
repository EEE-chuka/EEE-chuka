import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { Express } from "express";

if (!process.env.TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL is required. Use a disposable PostgreSQL database; this suite deletes its test records.");
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = process.env.JWT_SECRET || "publication-api-test-secret";
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || "publication-test";
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || "publication-test-key";
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "publication-test-secret";

let app: Express;
let prisma: typeof import("../src/lib/prisma").prisma;
let generateToken: typeof import("../src/lib/jwt").generateToken;
let server: Server | undefined;
let baseUrl = "";
let contributorId = "";
let editorId = "";
let outsiderId = "";
let contributorToken = "";
let editorToken = "";
let outsiderToken = "";
let articleId = "";
let submissionId = "";
let newsId = "";
let newsSubmissionId = "";
const suffix = randomUUID().slice(0, 8);

function auth(token: string) {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

async function request(path: string, token?: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  const body = await response.json().catch(() => null);
  return { response, body };
}

const document = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "This integration-test article contains enough meaningful content to validate the editorial workflow." }] },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Engineering context" }] },
    { type: "paragraph", content: [{ type: "text", text: "Structured rich text is validated and stored as JSON rather than rendered as arbitrary HTML." }] },
  ],
};

before(async () => {
  const [appModule, prismaModule, jwtModule] = await Promise.all([
    import("../src/app"),
    import("../src/lib/prisma"),
    import("../src/lib/jwt"),
  ]);
  app = appModule.default;
  prisma = prismaModule.prisma;
  generateToken = jwtModule.generateToken;
  await prisma.$connect();
  const [contributor, editor, outsider] = await Promise.all([
    prisma.user.create({ data: { name: "API Test Contributor", email: `contributor-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "API Test Editor", email: `editor-${suffix}@example.test` } }),
    prisma.user.create({ data: { name: "API Test Outsider", email: `outsider-${suffix}@example.test` } }),
  ]);
  contributorId = contributor.id;
  editorId = editor.id;
  outsiderId = outsider.id;
  await Promise.all([
    prisma.publicationRoleAssignment.create({ data: { userId: contributorId, role: "CONTRIBUTOR" } }),
    prisma.publicationRoleAssignment.create({ data: { userId: editorId, role: "EDITOR" } }),
  ]);
  contributorToken = generateToken(contributorId);
  editorToken = generateToken(editorId);
  outsiderToken = generateToken(outsiderId);
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not start test API server.");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  if (articleId) await prisma.article.deleteMany({ where: { id: articleId } });
  if (newsId) await prisma.newsArticle.deleteMany({ where: { id: newsId } });
  if (submissionId || newsSubmissionId) await prisma.editorialSubmission.deleteMany({ where: { id: { in: [submissionId, newsSubmissionId].filter(Boolean) } } });
  await prisma.contributorProfile.deleteMany({ where: { userId: contributorId } });
  await prisma.publicationRoleAssignment.deleteMany({ where: { userId: { in: [contributorId, editorId, outsiderId] } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: [contributorId, editorId, outsiderId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [contributorId, editorId, outsiderId] } } });
  await prisma.$disconnect();
});

test("publication API enforces draft privacy, ownership, review and publication lifecycle", async () => {
  const noAuth = await request("/api/publication/workspace/articles");
  assert.equal(noAuth.response.status, 401, "workspace must require authentication");

  const created = await request("/api/publication/articles", contributorToken, {
    method: "POST",
    body: JSON.stringify({
      title: "API integration article",
      excerpt: "A sufficiently descriptive excerpt for the publication API integration test.",
      category: "Engineering",
      content: document,
      tags: ["api", "testing"],
    }),
  });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  articleId = created.body.data.id;
  const slug = created.body.data.slug;
  assert.equal(created.body.data.status, "DRAFT");

  const hiddenFromPublicList = await request("/api/publication/articles");
  assert.equal(hiddenFromPublicList.response.status, 200);
  assert.equal(hiddenFromPublicList.body.data.items.some((item: any) => item.id === articleId), false);

  const hiddenDetail = await request(`/api/publication/articles/${slug}`);
  assert.equal(hiddenDetail.response.status, 404);

  const outsiderWorkspace = await request("/api/publication/workspace/articles", outsiderToken);
  assert.equal(outsiderWorkspace.response.status, 403);

  const outsiderEdit = await request(`/api/publication/articles/${articleId}`, outsiderToken, {
    method: "PATCH",
    body: JSON.stringify({ title: "Attempted unauthorized edit" }),
  });
  assert.equal(outsiderEdit.response.status, 403);

  const invalidPdfForm = new FormData();
  invalidPdfForm.append("type", "PDF_READING_COPY");
  invalidPdfForm.append("file", new Blob(["this is not a PDF"], { type: "application/pdf" }), "spoofed.pdf");
  const invalidPdfResponse = await fetch(`${baseUrl}/api/publication/articles/${articleId}/assets`, {
    method: "POST",
    headers: { Authorization: `Bearer ${contributorToken}` },
    body: invalidPdfForm,
  });
  assert.equal(invalidPdfResponse.status, 400, "MIME type alone must not bypass PDF signature validation");

  const update = await request(`/api/publication/articles/${articleId}`, contributorToken, {
    method: "PATCH",
    body: JSON.stringify({ changeNote: "First editorial draft refinement", content: document }),
  });
  assert.equal(update.response.status, 200, JSON.stringify(update.body));
  assert.equal(await prisma.articleRevision.count({ where: { articleId } }), 1);

  const submitted = await request(`/api/publication/articles/${articleId}/submit`, contributorToken, {
    method: "POST",
    body: JSON.stringify({ message: "Please review this article." }),
  });
  assert.equal(submitted.response.status, 201, JSON.stringify(submitted.body));
  submissionId = submitted.body.data.id;

  const inbox = await request("/api/publication/editorial/submissions", editorToken);
  assert.equal(inbox.response.status, 200, JSON.stringify(inbox.body));
  assert.equal(inbox.body.data.some((item: any) => item.id === submissionId), true);

  const reviewed = await request(`/api/publication/editorial/submissions/${submissionId}/reviews`, editorToken, {
    method: "POST",
    body: JSON.stringify({ decision: "APPROVE", comment: "Approved for publication." }),
  });
  assert.equal(reviewed.response.status, 201, JSON.stringify(reviewed.body));

  const contributorPublish = await request(`/api/publication/editorial/submissions/${submissionId}/publish`, contributorToken, { method: "POST" });
  assert.equal(contributorPublish.response.status, 403, "contributors cannot publish approved submissions");

  const published = await request(`/api/publication/editorial/submissions/${submissionId}/publish`, editorToken, { method: "POST" });
  assert.equal(published.response.status, 200, JSON.stringify(published.body));
  assert.equal(published.body.data.status, "PUBLISHED");

  const publicDetail = await request(`/api/publication/articles/${slug}`);
  assert.equal(publicDetail.response.status, 200, JSON.stringify(publicDetail.body));
  assert.match(publicDetail.body.data.plainText, /structured rich text/i);

  const newsDraft = await request("/api/publication/news", contributorToken, {
    method: "POST",
    body: JSON.stringify({
      title: "API integration News item",
      excerpt: "A sufficiently descriptive excerpt for the News publication integration test.",
      body: "This News draft uses the existing NewsArticle table and its established public API contract.",
      category: "Engineering",
      tags: ["news", "api"],
    }),
  });
  assert.equal(newsDraft.response.status, 201, JSON.stringify(newsDraft.body));
  newsId = newsDraft.body.data.id;
  const newsRevision = await request(`/api/publication/news/${newsId}`, contributorToken, {
    method: "PATCH",
    body: JSON.stringify({ changeNote: "Clarified the News draft", body: "This revised News draft keeps the original News model while recording a revision." }),
  });
  assert.equal(newsRevision.response.status, 200, JSON.stringify(newsRevision.body));
  assert.equal(await prisma.newsArticleRevision.count({ where: { newsArticleId: newsId } }), 1);

  const newsSubmitted = await request(`/api/publication/news/${newsId}/submit`, contributorToken, {
    method: "POST",
    body: JSON.stringify({ message: "Please review this News item." }),
  });
  assert.equal(newsSubmitted.response.status, 201, JSON.stringify(newsSubmitted.body));
  newsSubmissionId = newsSubmitted.body.data.id;

  const newsReviewed = await request(`/api/publication/editorial/submissions/${newsSubmissionId}/reviews`, editorToken, {
    method: "POST",
    body: JSON.stringify({ decision: "APPROVE", comment: "Approved for publication." }),
  });
  assert.equal(newsReviewed.response.status, 201, JSON.stringify(newsReviewed.body));

  const newsPublished = await request(`/api/publication/editorial/submissions/${newsSubmissionId}/publish`, editorToken, { method: "POST" });
  assert.equal(newsPublished.response.status, 200, JSON.stringify(newsPublished.body));
  assert.equal(newsPublished.body.data.publicationStatus, "PUBLISHED");

  const publicNews = await request("/api/content/news");
  assert.equal(publicNews.response.status, 200);
  assert.equal(publicNews.body.data.some((item: any) => item.id === newsId), true);
});
