import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma";
import cloudinary from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";

type Actor = { id: string; platformRole: string; organizationRoles: string[] };
type RoleGrant = { role: string; scopeCategory: string | null };
type UploadFile = Express.Multer.File;

const isAdmin = (actor: Actor) =>
  actor.platformRole === "ADMIN" || actor.platformRole === "SUPER_ADMIN";

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "publication";

async function grants(actor: Actor): Promise<RoleGrant[]> {
  if (isAdmin(actor)) return [{ role: "EDITOR", scopeCategory: null }, { role: "CONTRIBUTOR", scopeCategory: null }];
  return prisma.publicationRoleAssignment.findMany({
    where: { userId: actor.id },
    select: { role: true, scopeCategory: true },
  });
}

async function requireContributor(actor: Actor) {
  const roles = await grants(actor);
  if (!roles.some((r) => ["CONTRIBUTOR", "EDITOR", "SECTION_EDITOR"].includes(r.role))) {
    throw new AppError("A publication contributor role is required.", 403, "PUBLICATION_ROLE_REQUIRED");
  }
  return roles;
}

async function requireEditor(actor: Actor, category?: string) {
  const roles = await grants(actor);
  const permitted = roles.some((r) =>
    ["EDITOR", "SECTION_EDITOR"].includes(r.role) &&
    (!category || !r.scopeCategory || r.scopeCategory === category),
  );
  if (!permitted) throw new AppError("You do not have editorial permission for this publication.", 403, "EDITORIAL_PERMISSION_REQUIRED");
  return roles;
}

async function requireGlobalEditor(actor: Actor) {
  const roles = await grants(actor);
  if (!roles.some((r) => r.role === "EDITOR" && !r.scopeCategory)) {
    throw new AppError("A global editor permission is required for this operation.", 403, "GLOBAL_EDITOR_REQUIRED");
  }
}

function extractDocumentText(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new AppError("Article content must be a structured rich-text document.", 400, "INVALID_ARTICLE_CONTENT");
  }
  const root = value as Record<string, unknown>;
  if (root.type !== "doc" || !Array.isArray(root.content)) {
    throw new AppError("Article content must use a document root with a content array.", 400, "INVALID_ARTICLE_CONTENT");
  }
  const allowed = new Set(["doc", "paragraph", "heading", "bulletList", "orderedList", "listItem", "blockquote", "codeBlock", "text", "hardBreak", "horizontalRule"]);
  const marks = new Set(["bold", "italic", "underline", "strike", "code", "link"]);
  let nodeCount = 0;
  const parts: string[] = [];
  const visit = (node: unknown, depth: number) => {
    if (!node || typeof node !== "object" || Array.isArray(node) || depth > 12) {
      throw new AppError("Article content contains an invalid or excessively nested node.", 400, "INVALID_ARTICLE_CONTENT");
    }
    nodeCount += 1;
    if (nodeCount > 5000) throw new AppError("Article content exceeds the document complexity limit.", 400, "ARTICLE_CONTENT_TOO_LARGE");
    const item = node as Record<string, unknown>;
    if (typeof item.type !== "string" || !allowed.has(item.type)) {
      throw new AppError("Article content contains an unsupported node type.", 400, "INVALID_ARTICLE_CONTENT");
    }
    if (item.type === "text") {
      if (typeof item.text !== "string" || item.text.length > 100000) throw new AppError("Invalid rich-text text node.", 400, "INVALID_ARTICLE_CONTENT");
      parts.push(item.text);
    }
    if (item.marks !== undefined) {
      if (!Array.isArray(item.marks) || item.marks.some((mark) => !mark || typeof mark !== "object" || !marks.has(String((mark as Record<string, unknown>).type)))) {
        throw new AppError("Article content contains an unsupported text mark.", 400, "INVALID_ARTICLE_CONTENT");
      }
      for (const mark of item.marks as Record<string, unknown>[]) {
        if (mark.type === "link") {
          const href = (mark.attrs as Record<string, unknown> | undefined)?.href;
          if (typeof href !== "string" || !/^https?:\/\//i.test(href)) throw new AppError("Rich-text links must use HTTP or HTTPS URLs.", 400, "INVALID_ARTICLE_LINK");
        }
      }
    }
    if (item.content !== undefined) {
      if (!Array.isArray(item.content)) throw new AppError("Rich-text node content must be an array.", 400, "INVALID_ARTICLE_CONTENT");
      for (const child of item.content) visit(child, depth + 1);
    }
  };
  visit(root, 0);
  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  if (text.length > 200000) throw new AppError("Article content exceeds the 200,000 character limit.", 400, "ARTICLE_CONTENT_TOO_LARGE");
  if (!text) throw new AppError("Article content cannot be empty.", 400, "ARTICLE_CONTENT_REQUIRED");
  return text;
}

function validateArticleInput(input: any, partial = false) {
  if (!partial && (!String(input.title || "").trim() || !String(input.excerpt || "").trim() || !String(input.category || "").trim())) {
    throw new AppError("Title, excerpt and category are required.", 400, "ARTICLE_FIELDS_REQUIRED");
  }
  if (input.title !== undefined && (typeof input.title !== "string" || input.title.trim().length < 5 || input.title.trim().length > 180)) {
    throw new AppError("Title must contain between 5 and 180 characters.", 400, "INVALID_ARTICLE_TITLE");
  }
  if (input.excerpt !== undefined && (typeof input.excerpt !== "string" || input.excerpt.trim().length < 20 || input.excerpt.trim().length > 500)) {
    throw new AppError("Excerpt must contain between 20 and 500 characters.", 400, "INVALID_ARTICLE_EXCERPT");
  }
  if (input.category !== undefined && (typeof input.category !== "string" || !input.category.trim() || input.category.trim().length > 80)) {
    throw new AppError("A valid article category is required.", 400, "INVALID_ARTICLE_CATEGORY");
  }
  if (input.format !== undefined && !["ARTICLE", "CONTRIBUTOR_COLUMN"].includes(input.format)) {
    throw new AppError("Article format must be ARTICLE or CONTRIBUTOR_COLUMN.", 400, "INVALID_ARTICLE_FORMAT");
  }
  const plainText = input.content !== undefined ? extractDocumentText(input.content) : undefined;
  if (input.tags !== undefined && (!Array.isArray(input.tags) || input.tags.length > 20 || input.tags.some((tag: unknown) => typeof tag !== "string" || tag.trim().length > 40))) {
    throw new AppError("Tags must be an array of at most 20 strings, each no longer than 40 characters.", 400, "INVALID_ARTICLE_TAGS");
  }
  return plainText;
}

async function profileForUser(actor: Actor) {
  const existing = await prisma.contributorProfile.findUnique({ where: { userId: actor.id } });
  if (existing) return existing;
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } });
  if (!user) throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
  const displayName = user.name.trim() || "Contributor";
  return prisma.contributorProfile.create({
    data: {
      userId: actor.id,
      displayName,
      email: user.email,
      slug: `${slugify(displayName)}-${randomUUID().slice(0, 8)}`,
    },
  });
}

async function audit(actorId: string, action: string, entityId: string, description: string, metadata?: object) {
  await prisma.auditLog.create({
    data: { actorId, action, entityType: "PUBLICATION", entityId, description, ...(metadata ? { metadata } : {}) },
  });
}

function canEdit(article: { createdById: string }, actor: Actor) {
  return isAdmin(actor) || article.createdById === actor.id;
}

export async function listPublicArticles(query: any) {
  const where: any = { status: "PUBLISHED" };
  if (typeof query.category === "string" && query.category.trim()) where.category = query.category.trim();
  if (typeof query.format === "string" && ["ARTICLE", "CONTRIBUTOR_COLUMN"].includes(query.format)) where.format = query.format;
  if (typeof query.topic === "string" && query.topic.trim()) where.topics = { some: { topic: { slug: query.topic.trim() } } };
  if (typeof query.q === "string" && query.q.trim()) {
    const q = query.q.trim();
    where.OR = [{ title: { contains: q, mode: "insensitive" } }, { excerpt: { contains: q, mode: "insensitive" } }, { plainText: { contains: q, mode: "insensitive" } }];
  }
  const page = Math.max(1, Number.parseInt(String(query.page || "1"), 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(String(query.limit || "12"), 10) || 12));
  const [items, total] = await prisma.$transaction([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        authorProfile: { select: { displayName: true, slug: true, avatarUrl: true } },
        series: { select: { title: true, slug: true } },
        topics: { include: { topic: { select: { name: true, slug: true } } } },
        assets: { where: { type: "PDF_READING_COPY" }, select: { id: true, fileName: true, mimeType: true, fileSize: true, url: true } },
      },
    }),
    prisma.article.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getPublicArticle(slug: string) {
  const article = await prisma.article.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      authorProfile: { select: { displayName: true, slug: true, bio: true, avatarUrl: true } },
      series: { select: { title: true, slug: true } },
      topics: { include: { topic: { select: { name: true, slug: true } } } },
      assets: { where: { type: "PDF_READING_COPY" }, select: { id: true, fileName: true, mimeType: true, fileSize: true, url: true } },
    },
  });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  return article;
}

export async function listWorkspaceNews(actor: Actor) {
  await requireContributor(actor);
  return prisma.newsArticle.findMany({
    where: { createdById: actor.id },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createNewsDraft(input: any, actor: Actor) {
  await requireContributor(actor);
  if (!String(input.title || "").trim() || !String(input.excerpt || "").trim() || !String(input.body || "").trim() || !String(input.category || "").trim()) {
    throw new AppError("Title, excerpt, body and category are required.", 400, "ARTICLE_FIELDS_REQUIRED");
  }
  let profile: Awaited<ReturnType<typeof profileForUser>>;
  if (input.authorProfileId) {
    await requireEditor(actor, input.category);
    const selectedProfile = await prisma.contributorProfile.findUnique({ where: { id: String(input.authorProfileId) } });
    if (!selectedProfile) throw new AppError("Contributor profile not found.", 404, "CONTRIBUTOR_NOT_FOUND");
    profile = selectedProfile;
  } else {
    profile = await profileForUser(actor);
  }
  const news = await prisma.newsArticle.create({
    data: {
      title: input.title.trim(),
      slug: `${slugify(input.slug || input.title)}-${randomUUID().slice(0, 7)}`,
      excerpt: input.excerpt.trim(),
      body: input.body.trim(),
      category: input.category.trim(),
      tags: Array.isArray(input.tags) ? input.tags.filter((tag: unknown) => typeof tag === "string").map((tag: string) => tag.trim()).filter(Boolean) : [],
      coverImageUrl: input.coverImageUrl || null,
      coverImagePublicId: input.coverImagePublicId || null,
      authorName: profile.displayName,
      contributorProfileId: profile.id,
      createdById: actor.id,
    },
  });
  await audit(actor.id, "NEWS_DRAFT_CREATED", news.id, "Created a News draft.");
  return news;
}

export async function updateNewsDraft(id: string, input: any, actor: Actor) {
  const existing = await prisma.newsArticle.findUnique({ where: { id }, include: { _count: { select: { revisions: true } } } });
  if (!existing) throw new AppError("News article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(existing, actor)) throw new AppError("You can only edit your own News drafts.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (existing.publicationStatus !== "DRAFT") throw new AppError("This News article is no longer editable.", 409, "ARTICLE_NOT_EDITABLE");
  const data: any = {};
  for (const key of ["title", "excerpt", "body", "category", "authorName", "coverImageUrl", "coverImagePublicId"]) {
    if (input[key] !== undefined) {
      if (["title", "excerpt", "body", "category"].includes(key) && (typeof input[key] !== "string" || !input[key].trim())) {
        throw new AppError(`${key} cannot be empty.`, 400, "INVALID_NEWS_FIELD");
      }
      data[key] = input[key] === "" ? null : typeof input[key] === "string" ? input[key].trim() : input[key];
    }
  }
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) throw new AppError("Tags must be an array.", 400, "INVALID_ARTICLE_TAGS");
    data.tags = input.tags.filter((tag: unknown) => typeof tag === "string").map((tag: string) => tag.trim()).filter(Boolean);
  }
  return prisma.$transaction(async (tx) => {
    await tx.newsArticleRevision.create({
      data: { newsArticleId: id, version: existing._count.revisions + 1, title: existing.title, excerpt: existing.excerpt, body: existing.body, category: existing.category, tags: existing.tags, changeNote: typeof input.changeNote === "string" ? input.changeNote.trim() : null, createdById: actor.id },
    });
    const updated = await tx.newsArticle.update({ where: { id }, data });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "NEWS_DRAFT_UPDATED", entityType: "PUBLICATION", entityId: id, description: "Updated a News draft." } });
    return updated;
  });
}

export async function submitNews(id: string, input: any, actor: Actor) {
  await requireContributor(actor);
  const news = await prisma.newsArticle.findUnique({ where: { id } });
  if (!news) throw new AppError("News article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(news, actor)) throw new AppError("You can only submit your own News articles.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (news.publicationStatus !== "DRAFT") throw new AppError("This News article is not in a submittable state.", 409, "ARTICLE_ALREADY_SUBMITTED");
  const submission = await prisma.editorialSubmission.create({
    data: { entityType: "NEWS", entityId: news.id, category: news.category, message: typeof input.message === "string" ? input.message.trim() : null, submittedById: actor.id },
  });
  await audit(actor.id, "NEWS_SUBMITTED", news.id, "Submitted a News article for editorial review.", { submissionId: submission.id });
  return submission;
}

export async function listPublicNewsletterIssues() {
  return prisma.newsletterIssue.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ issueDate: "desc" }, { publishedAt: "desc" }],
    select: { id: true, title: true, slug: true, summary: true, category: true, issueNumber: true, issueDate: true, pdfUrl: true, publishedAt: true },
  });
}

export async function getPublicNewsletterIssue(slug: string) {
  const issue = await prisma.newsletterIssue.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!issue) throw new AppError("Newsletter issue not found.", 404, "NEWSLETTER_NOT_FOUND");
  return issue;
}

export async function listWorkspaceNewsletterIssues(actor: Actor) {
  await requireContributor(actor);
  return prisma.newsletterIssue.findMany({ where: { createdById: actor.id }, orderBy: { updatedAt: "desc" } });
}

export async function createNewsletterIssue(input: any, actor: Actor) {
  await requireContributor(actor);
  const plainText = extractDocumentText(input.content);
  const title = String(input.title || "").trim();
  const summary = String(input.summary || "").trim();
  const category = String(input.category || "").trim();
  if (title.length < 5 || title.length > 180 || summary.length < 20 || summary.length > 500 || !category) {
    throw new AppError("Newsletter title, a 20–500 character summary, and category are required.", 400, "NEWSLETTER_FIELDS_REQUIRED");
  }
  const issueNumber = input.issueNumber === undefined || input.issueNumber === null || input.issueNumber === "" ? null : Number(input.issueNumber);
  if (issueNumber !== null && (!Number.isInteger(issueNumber) || issueNumber < 1)) throw new AppError("Issue number must be a positive whole number.", 400, "INVALID_NEWSLETTER_ISSUE_NUMBER");
  const issueDate = input.issueDate ? new Date(input.issueDate) : null;
  if (issueDate && Number.isNaN(issueDate.getTime())) throw new AppError("Issue date must be a valid date.", 400, "INVALID_NEWSLETTER_ISSUE_DATE");
  const pdfUrl = input.pdfUrl ? String(input.pdfUrl).trim() : null;
  if (pdfUrl && !/^https?:\\/\\//i.test(pdfUrl)) throw new AppError("Newsletter PDF URL must use HTTP or HTTPS.", 400, "INVALID_NEWSLETTER_PDF_URL");
  const issue = await prisma.newsletterIssue.create({
    data: { title, slug: `${slugify(input.slug || title)}-${randomUUID().slice(0, 7)}`, summary, content: input.content, plainText, category, issueNumber, issueDate, pdfUrl, createdById: actor.id },
  });
  await audit(actor.id, "NEWSLETTER_DRAFT_CREATED", issue.id, "Created a newsletter issue draft.");
  return issue;
}

export async function updateNewsletterIssue(id: string, input: any, actor: Actor) {
  const issue = await prisma.newsletterIssue.findUnique({ where: { id } });
  if (!issue) throw new AppError("Newsletter issue not found.", 404, "NEWSLETTER_NOT_FOUND");
  if (!canEdit(issue, actor)) throw new AppError("You can only edit your own newsletter drafts.", 403, "PUBLICATION_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(issue.status)) throw new AppError("This newsletter issue is not editable.", 409, "PUBLICATION_NOT_EDITABLE");
  const data: any = {};
  for (const key of ["title", "summary", "category", "pdfUrl"]) {
    if (input[key] !== undefined) data[key] = input[key] === "" ? null : String(input[key]).trim();
  }
  if (data.title !== undefined && data.title.length < 5) throw new AppError("Newsletter title is too short.", 400, "INVALID_NEWSLETTER_TITLE");
  if (data.summary !== undefined && data.summary.length < 20) throw new AppError("Newsletter summary is too short.", 400, "INVALID_NEWSLETTER_SUMMARY");
  if (data.pdfUrl && !/^https?:\\/\\//i.test(data.pdfUrl)) throw new AppError("Newsletter PDF URL must use HTTP or HTTPS.", 400, "INVALID_NEWSLETTER_PDF_URL");
  if (input.content !== undefined) { data.content = input.content; data.plainText = extractDocumentText(input.content); }
  if (input.issueNumber !== undefined) {
    const value = input.issueNumber === null || input.issueNumber === "" ? null : Number(input.issueNumber);
    if (value !== null && (!Number.isInteger(value) || value < 1)) throw new AppError("Issue number must be a positive whole number.", 400, "INVALID_NEWSLETTER_ISSUE_NUMBER");
    data.issueNumber = value;
  }
  if (input.issueDate !== undefined) {
    const value = input.issueDate ? new Date(input.issueDate) : null;
    if (value && Number.isNaN(value.getTime())) throw new AppError("Issue date must be a valid date.", 400, "INVALID_NEWSLETTER_ISSUE_DATE");
    data.issueDate = value;
  }
  const updated = await prisma.newsletterIssue.update({ where: { id }, data });
  await audit(actor.id, "NEWSLETTER_DRAFT_UPDATED", id, "Updated a newsletter issue draft.");
  return updated;
}

export async function submitNewsletterIssue(id: string, input: any, actor: Actor) {
  await requireContributor(actor);
  const issue = await prisma.newsletterIssue.findUnique({ where: { id } });
  if (!issue) throw new AppError("Newsletter issue not found.", 404, "NEWSLETTER_NOT_FOUND");
  if (!canEdit(issue, actor)) throw new AppError("You can only submit your own newsletter issues.", 403, "PUBLICATION_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(issue.status)) throw new AppError("This newsletter issue is already in the editorial workflow.", 409, "PUBLICATION_ALREADY_SUBMITTED");
  const submission = await prisma.editorialSubmission.create({ data: { entityType: "NEWSLETTER", entityId: id, category: issue.category, message: typeof input.message === "string" ? input.message.trim() : null, submittedById: actor.id } });
  await prisma.newsletterIssue.update({ where: { id }, data: { status: "SUBMITTED" } });
  await audit(actor.id, "NEWSLETTER_SUBMITTED", id, "Submitted a newsletter issue for editorial review.", { submissionId: submission.id });
  return submission;
}

export async function listPublicCallsForPapers() {
  const calls = await prisma.callForPapers.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ submissionDeadline: "asc" }, { publishedAt: "desc" }],
  });
  const now = new Date();
  return calls.map((call) => ({ ...call, isOpen: call.submissionDeadline.getTime() > now.getTime() }));
}

export async function getPublicCallForPapers(slug: string) {
  const call = await prisma.callForPapers.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!call) throw new AppError("Call for Papers not found.", 404, "CALL_FOR_PAPERS_NOT_FOUND");
  return { ...call, isOpen: call.submissionDeadline.getTime() > Date.now() };
}

export async function listWorkspaceCallsForPapers(actor: Actor) {
  await requireContributor(actor);
  return prisma.callForPapers.findMany({ where: { createdById: actor.id }, orderBy: { updatedAt: "desc" } });
}

export async function createCallForPapers(input: any, actor: Actor) {
  await requireContributor(actor);
  const title = String(input.title || "").trim();
  const summary = String(input.summary || "").trim();
  const scope = String(input.scope || "").trim();
  const submissionGuidelines = String(input.submissionGuidelines || "").trim();
  const organizer = String(input.organizer || "").trim();
  const category = String(input.category || "").trim();
  const deadline = new Date(input.submissionDeadline);
  if (title.length < 5 || summary.length < 20 || !scope || !submissionGuidelines || !organizer || !category || !input.submissionDeadline || Number.isNaN(deadline.getTime())) {
    throw new AppError("Title, summary, scope, submission guidelines, organizer, category and a valid deadline are required.", 400, "CALL_FOR_PAPERS_FIELDS_REQUIRED");
  }
  const submissionUrl = input.submissionUrl ? String(input.submissionUrl).trim() : null;
  const submissionEmail = input.submissionEmail ? String(input.submissionEmail).trim().toLowerCase() : null;
  if (!submissionUrl && !submissionEmail) throw new AppError("Provide a submission URL or email address.", 400, "CALL_FOR_PAPERS_CONTACT_REQUIRED");
  if (submissionUrl && !/^https?:\/\//i.test(submissionUrl)) throw new AppError("Submission URL must use HTTP or HTTPS.", 400, "INVALID_SUBMISSION_URL");
  if (submissionEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submissionEmail)) throw new AppError("Submission email is invalid.", 400, "INVALID_SUBMISSION_EMAIL");
  const call = await prisma.callForPapers.create({
    data: { title, slug: `${slugify(input.slug || title)}-${randomUUID().slice(0, 7)}`, summary, scope, submissionGuidelines, organizer, category, submissionDeadline: deadline, submissionUrl, submissionEmail, tags: Array.isArray(input.tags) ? input.tags.filter((x: unknown) => typeof x === "string").map((x: string) => x.trim()).filter(Boolean) : [], createdById: actor.id },
  });
  await audit(actor.id, "CALL_FOR_PAPERS_CREATED", call.id, "Created a Call for Papers draft.");
  return call;
}

export async function updateCallForPapers(id: string, input: any, actor: Actor) {
  const existing = await prisma.callForPapers.findUnique({ where: { id } });
  if (!existing) throw new AppError("Call for Papers not found.", 404, "CALL_FOR_PAPERS_NOT_FOUND");
  if (!canEdit(existing, actor)) throw new AppError("You can only edit your own Calls for Papers.", 403, "PUBLICATION_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(existing.status)) throw new AppError("This Call for Papers is not editable.", 409, "PUBLICATION_NOT_EDITABLE");
  const data: any = {};
  for (const key of ["title", "summary", "scope", "submissionGuidelines", "organizer", "category", "submissionUrl", "submissionEmail"]) {
    if (input[key] !== undefined) data[key] = input[key] === "" ? null : String(input[key]).trim();
  }
  if (input.submissionDeadline !== undefined) {
    const deadline = new Date(input.submissionDeadline);
    if (Number.isNaN(deadline.getTime())) throw new AppError("Submission deadline must be a valid date.", 400, "INVALID_SUBMISSION_DEADLINE");
    data.submissionDeadline = deadline;
  }
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) throw new AppError("Tags must be an array.", 400, "INVALID_ARTICLE_TAGS");
    data.tags = input.tags.filter((x: unknown) => typeof x === "string").map((x: string) => x.trim()).filter(Boolean);
  }
  const nextUrl = data.submissionUrl === undefined ? existing.submissionUrl : data.submissionUrl;
  const nextEmail = data.submissionEmail === undefined ? existing.submissionEmail : data.submissionEmail;
  if (!nextUrl && !nextEmail) throw new AppError("Provide a submission URL or email address.", 400, "CALL_FOR_PAPERS_CONTACT_REQUIRED");
  if (nextUrl && !/^https?:\/\//i.test(nextUrl)) throw new AppError("Submission URL must use HTTP or HTTPS.", 400, "INVALID_SUBMISSION_URL");
  if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) throw new AppError("Submission email is invalid.", 400, "INVALID_SUBMISSION_EMAIL");
  const updated = await prisma.callForPapers.update({ where: { id }, data });
  await audit(actor.id, "CALL_FOR_PAPERS_UPDATED", id, "Updated a Call for Papers draft.");
  return updated;
}

export async function submitCallForPapers(id: string, input: any, actor: Actor) {
  await requireContributor(actor);
  const call = await prisma.callForPapers.findUnique({ where: { id } });
  if (!call) throw new AppError("Call for Papers not found.", 404, "CALL_FOR_PAPERS_NOT_FOUND");
  if (!canEdit(call, actor)) throw new AppError("You can only submit your own Calls for Papers.", 403, "PUBLICATION_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(call.status)) throw new AppError("This Call for Papers is already in the editorial workflow.", 409, "PUBLICATION_ALREADY_SUBMITTED");
  const submission = await prisma.editorialSubmission.create({ data: { entityType: "CALL_FOR_PAPERS", entityId: id, category: call.category, message: typeof input.message === "string" ? input.message.trim() : null, submittedById: actor.id } });
  await prisma.callForPapers.update({ where: { id }, data: { status: "SUBMITTED" } });
  await audit(actor.id, "CALL_FOR_PAPERS_SUBMITTED", id, "Submitted a Call for Papers for editorial review.", { submissionId: submission.id });
  return submission;
}

export async function listWorkspaceArticles(actor: Actor) {
  await requireContributor(actor);
  return prisma.article.findMany({
    where: { createdById: actor.id },
    orderBy: { updatedAt: "desc" },
    include: { authorProfile: { select: { displayName: true, slug: true } }, series: { select: { title: true, slug: true } } },
  });
}

export async function createArticle(input: any, actor: Actor) {
  await requireContributor(actor);
  const plainText = validateArticleInput(input);
  let profile: Awaited<ReturnType<typeof profileForUser>>;
  if (input.authorProfileId) {
    await requireEditor(actor, input.category);
    const selectedProfile = await prisma.contributorProfile.findUnique({ where: { id: String(input.authorProfileId) } });
    if (!selectedProfile) throw new AppError("Contributor profile not found.", 404, "CONTRIBUTOR_NOT_FOUND");
    profile = selectedProfile;
  } else {
    profile = await profileForUser(actor);
  }
  const slug = `${slugify(input.slug || input.title)}-${randomUUID().slice(0, 7)}`;
  const topicIds: string[] = Array.isArray(input.topicIds) ? input.topicIds.filter((id: unknown) => typeof id === "string") : [];
  if (topicIds.length) {
    const count = await prisma.publicationTopic.count({ where: { id: { in: topicIds } } });
    if (count !== new Set(topicIds).size) throw new AppError("One or more selected topics do not exist.", 400, "INVALID_ARTICLE_TOPICS");
  }
  const article = await prisma.article.create({
    data: {
      title: input.title.trim(),
      slug,
      excerpt: input.excerpt.trim(),
      content: input.content,
      plainText: plainText!,
      category: input.category.trim(),
      format: input.format || "ARTICLE",
      tags: Array.isArray(input.tags) ? input.tags.map((tag: string) => tag.trim()) : [],
      coverImageUrl: input.coverImageUrl || null,
      coverImagePublicId: input.coverImagePublicId || null,
      authorProfileId: profile.id,
      createdById: actor.id,
      seriesId: input.seriesId || null,
      ...(topicIds.length ? { topics: { create: topicIds.map((topicId) => ({ topicId })) } } : {}),
    },
  });
  await audit(actor.id, "ARTICLE_CREATED", article.id, "Created an article draft.");
  return article;
}

export async function updateArticle(id: string, input: any, actor: Actor) {
  const existing = await prisma.article.findUnique({ where: { id }, include: { _count: { select: { revisions: true } } } });
  if (!existing) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(existing, actor)) throw new AppError("You can only edit your own article drafts.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(existing.status)) throw new AppError("This article cannot be edited in its current workflow state.", 409, "ARTICLE_NOT_EDITABLE");
  const plainText = validateArticleInput(input, true);
  const topicIds: string[] | undefined = input.topicIds === undefined ? undefined : input.topicIds.filter((id: unknown) => typeof id === "string");
  if (topicIds) {
    const count = await prisma.publicationTopic.count({ where: { id: { in: topicIds } } });
    if (count !== new Set(topicIds).size) throw new AppError("One or more selected topics do not exist.", 400, "INVALID_ARTICLE_TOPICS");
  }
  const data: any = {};
  for (const key of ["title", "excerpt", "category", "coverImageUrl", "coverImagePublicId", "seriesId"]) {
    if (input[key] !== undefined) data[key] = input[key] === "" ? null : typeof input[key] === "string" ? input[key].trim() : input[key];
  }
  if (input.content !== undefined) { data.content = input.content; data.plainText = plainText; }
  if (input.tags !== undefined) data.tags = input.tags.map((tag: string) => tag.trim());
  return prisma.$transaction(async (tx) => {
    await tx.articleRevision.create({
      data: {
        articleId: existing.id,
        version: existing._count.revisions + 1,
        title: existing.title,
        excerpt: existing.excerpt,
        content: existing.content as any,
        plainText: existing.plainText,
        changeNote: typeof input.changeNote === "string" ? input.changeNote.trim() : null,
        createdById: actor.id,
      },
    });
    if (topicIds) {
      await tx.articleTopic.deleteMany({ where: { articleId: id } });
      if (topicIds.length) await tx.articleTopic.createMany({ data: topicIds.map((topicId) => ({ articleId: id, topicId })) });
    }
    const updated = await tx.article.update({ where: { id }, data });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "ARTICLE_UPDATED", entityType: "PUBLICATION", entityId: id, description: "Updated an article draft." } });
    return updated;
  });
}

export async function submitArticle(id: string, input: any, actor: Actor) {
  await requireContributor(actor);
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(article, actor)) throw new AppError("You can only submit your own articles.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(article.status)) throw new AppError("This article is already in the editorial workflow.", 409, "ARTICLE_ALREADY_SUBMITTED");
  const result = await prisma.$transaction(async (tx) => {
    const submission = await tx.editorialSubmission.create({
      data: { entityType: "ARTICLE", entityId: article.id, category: article.category, message: typeof input.message === "string" ? input.message.trim() : null, submittedById: actor.id },
    });
    await tx.article.update({ where: { id }, data: { status: "SUBMITTED" } });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "ARTICLE_SUBMITTED", entityType: "PUBLICATION", entityId: id, description: "Submitted an article for editorial review.", metadata: { submissionId: submission.id } } });
    return submission;
  });
  return result;
}

export async function listEditorialSubmissions(actor: Actor) {
  const roles = await requireEditor(actor);
  const submissions = await prisma.editorialSubmission.findMany({
    where: { status: { in: ["PENDING", "IN_REVIEW", "APPROVED"] } },
    include: {
      submittedBy: { select: { id: true, name: true, email: true } },
      assignedEditor: { select: { id: true, name: true } },
      reviews: { orderBy: { createdAt: "asc" }, include: { reviewer: { select: { id: true, name: true } } } },
    },
    orderBy: { submittedAt: "asc" },
  });
  const rows = await Promise.all(submissions.map(async (submission) => {
    const item = submission.entityType === "ARTICLE"
      ? await prisma.article.findUnique({ where: { id: submission.entityId }, select: { id: true, title: true, slug: true, excerpt: true, category: true, status: true, updatedAt: true } })
      : submission.entityType === "NEWS"
        ? await prisma.newsArticle.findUnique({ where: { id: submission.entityId }, select: { id: true, title: true, slug: true, excerpt: true, category: true, publicationStatus: true, updatedAt: true } })
        : submission.entityType === "NEWSLETTER"
          ? await prisma.newsletterIssue.findUnique({ where: { id: submission.entityId }, select: { id: true, title: true, slug: true, summary: true, category: true, status: true, updatedAt: true } })
          : await prisma.callForPapers.findUnique({ where: { id: submission.entityId }, select: { id: true, title: true, slug: true, summary: true, category: true, status: true, updatedAt: true } });
    return { ...submission, item };
  }));
  return rows.filter((row) =>
    row.item &&
    (!row.assignedEditorId || row.assignedEditorId === actor.id || isAdmin(actor)) &&
    roles.some((role) =>
      (role.role === "EDITOR" && (!role.scopeCategory || role.scopeCategory === row.item!.category)) ||
      (role.role === "SECTION_EDITOR" && (!role.scopeCategory || role.scopeCategory === row.item!.category)),
    ),
  );
}

export async function reviewSubmission(id: string, input: any, actor: Actor) {
  const submission = await prisma.editorialSubmission.findUnique({ where: { id } });
  if (!submission) throw new AppError("Editorial submission not found.", 404, "SUBMISSION_NOT_FOUND");
  const article = submission.entityType === "ARTICLE" ? await prisma.article.findUnique({ where: { id: submission.entityId } }) : null;
  const news = submission.entityType === "NEWS" ? await prisma.newsArticle.findUnique({ where: { id: submission.entityId } }) : null;
  const newsletter = submission.entityType === "NEWSLETTER" ? await prisma.newsletterIssue.findUnique({ where: { id: submission.entityId } }) : null;
  const callForPapers = submission.entityType === "CALL_FOR_PAPERS" ? await prisma.callForPapers.findUnique({ where: { id: submission.entityId } }) : null;
  const category = article?.category ?? news?.category ?? newsletter?.category ?? callForPapers?.category;
  if (!category) throw new AppError("Submitted publication not found.", 404, "PUBLICATION_NOT_FOUND");
  await requireEditor(actor, category);
  if (submission.assignedEditorId && submission.assignedEditorId !== actor.id && !isAdmin(actor)) {
    throw new AppError("This submission is assigned to another editor.", 403, "SUBMISSION_ASSIGNED_TO_ANOTHER_EDITOR");
  }
  if (!["PENDING", "IN_REVIEW"].includes(submission.status)) throw new AppError("This submission is no longer open for review.", 409, "SUBMISSION_NOT_REVIEWABLE");
  const decision = input.decision;
  if (!["COMMENT", "REQUEST_CHANGES", "APPROVE", "REJECT"].includes(decision)) throw new AppError("A valid editorial decision is required.", 400, "INVALID_EDITORIAL_DECISION");
  if (decision !== "COMMENT" && !String(input.comment || "").trim()) throw new AppError("A review comment is required for this decision.", 400, "EDITORIAL_COMMENT_REQUIRED");
  return prisma.$transaction(async (tx) => {
    const review = await tx.editorialReview.create({ data: { submissionId: id, reviewerId: actor.id, decision, comment: input.comment ? String(input.comment).trim() : null } });
    const nextStatus = decision === "REQUEST_CHANGES" ? "CHANGES_REQUESTED" : decision === "APPROVE" ? "APPROVED" : decision === "REJECT" ? "REJECTED" : "IN_REVIEW";
    await tx.editorialSubmission.update({
      where: { id },
      data: { status: nextStatus, assignedEditorId: submission.assignedEditorId || actor.id, resolvedAt: decision === "COMMENT" ? null : new Date() },
    });
    if (article) await tx.article.update({ where: { id: article.id }, data: { status: nextStatus } });
    if (newsletter) await tx.newsletterIssue.update({ where: { id: newsletter.id }, data: { status: nextStatus } });
    if (callForPapers) await tx.callForPapers.update({ where: { id: callForPapers.id }, data: { status: nextStatus } });
    await tx.auditLog.create({ data: { actorId: actor.id, action: `PUBLICATION_REVIEW_${decision}`, entityType: "PUBLICATION", entityId: submission.entityId, description: `Editorial decision: ${decision}.`, metadata: { submissionId: id, entityType: submission.entityType } } });
    return review;
  });
}

export async function publishSubmission(id: string, actor: Actor) {
  const submission = await prisma.editorialSubmission.findUnique({ where: { id } });
  if (!submission) throw new AppError("Editorial submission not found.", 404, "SUBMISSION_NOT_FOUND");
  if (submission.status !== "APPROVED") throw new AppError("A submission must be approved before publication.", 409, "SUBMISSION_NOT_APPROVED");
  if (submission.assignedEditorId && submission.assignedEditorId !== actor.id && !isAdmin(actor)) throw new AppError("This submission is assigned to another editor.", 403, "SUBMISSION_ASSIGNED_TO_ANOTHER_EDITOR");
  if (submission.entityType === "ARTICLE") {
    const article = await prisma.article.findUnique({ where: { id: submission.entityId } });
    if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
    await requireEditor(actor, article.category);
    const published = await prisma.article.update({ where: { id: article.id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    await audit(actor.id, "ARTICLE_PUBLISHED", article.id, "Published an approved article.");
    return published;
  }
  if (submission.entityType === "NEWS") {
    const news = await prisma.newsArticle.findUnique({ where: { id: submission.entityId } });
    if (!news) throw new AppError("News article not found.", 404, "ARTICLE_NOT_FOUND");
    await requireEditor(actor, news.category);
    const published = await prisma.newsArticle.update({ where: { id: news.id }, data: { publicationStatus: "PUBLISHED", publishedAt: news.publishedAt || new Date() } });
    await audit(actor.id, "NEWS_PUBLISHED", news.id, "Published an approved News article.");
    return published;
  }
  if (submission.entityType === "NEWSLETTER") {
    const issue = await prisma.newsletterIssue.findUnique({ where: { id: submission.entityId } });
    if (!issue) throw new AppError("Newsletter issue not found.", 404, "NEWSLETTER_NOT_FOUND");
    await requireEditor(actor, issue.category);
    const published = await prisma.newsletterIssue.update({ where: { id: issue.id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    await audit(actor.id, "NEWSLETTER_PUBLISHED", issue.id, "Published an approved newsletter issue.");
    return published;
  }
  const call = await prisma.callForPapers.findUnique({ where: { id: submission.entityId } });
  if (!call) throw new AppError("Call for Papers not found.", 404, "CALL_FOR_PAPERS_NOT_FOUND");
  await requireEditor(actor, call.category);
  const published = await prisma.callForPapers.update({ where: { id: call.id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
  await audit(actor.id, "CALL_FOR_PAPERS_PUBLISHED", call.id, "Published an approved Call for Papers.");
  return published;
}

export async function publishArticle(id: string, actor: Actor) {
  const submission = await prisma.editorialSubmission.findFirst({
    where: { entityType: "ARTICLE", entityId: id, status: "APPROVED" },
    orderBy: { submittedAt: "desc" },
  });
  if (!submission) throw new AppError("An approved editorial submission is required before publication.", 409, "ARTICLE_NOT_APPROVED");
  return publishSubmission(submission.id, actor);
}

export async function upsertContributorProfile(input: any, actor: Actor) {
  await requireContributor(actor);
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { name: true, email: true } });
  if (!user) throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
  const displayName = String(input.displayName || user.name).trim();
  if (displayName.length < 2 || displayName.length > 100) throw new AppError("Display name must contain 2 to 100 characters.", 400, "INVALID_CONTRIBUTOR_NAME");
  const current = await prisma.contributorProfile.findUnique({ where: { userId: actor.id } });
  const data: any = {
    displayName,
    email: input.email === undefined ? user.email : input.email || null,
    bio: input.bio === undefined ? undefined : String(input.bio).slice(0, 2000),
    avatarUrl: input.avatarUrl === undefined ? undefined : input.avatarUrl || null,
    websiteUrl: input.websiteUrl === undefined ? undefined : input.websiteUrl || null,
    expertise: input.expertise === undefined ? undefined : Array.isArray(input.expertise) ? input.expertise.filter((x: unknown) => typeof x === "string").map((x: string) => x.trim()).filter(Boolean).slice(0, 12) : [],
    isPublic: input.isPublic === undefined ? true : input.isPublic === true,
  };
  if (current) return prisma.contributorProfile.update({ where: { id: current.id }, data });
  return prisma.contributorProfile.create({ data: { ...data, userId: actor.id, slug: `${slugify(displayName)}-${randomUUID().slice(0, 8)}` } });
}

export async function createExternalContributor(input: any, actor: Actor) {
  await requireGlobalEditor(actor);
  const displayName = String(input.displayName || "").trim();
  if (displayName.length < 2 || displayName.length > 100) throw new AppError("Contributor display name must contain 2 to 100 characters.", 400, "INVALID_CONTRIBUTOR_NAME");
  const email = input.email ? String(input.email).trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("A valid contributor email is required.", 400, "INVALID_CONTRIBUTOR_EMAIL");
  return prisma.contributorProfile.create({
    data: {
      displayName,
      slug: `${slugify(input.slug || displayName)}-${randomUUID().slice(0, 8)}`,
      email,
      bio: input.bio ? String(input.bio).slice(0, 2000) : null,
      avatarUrl: input.avatarUrl || null,
      websiteUrl: input.websiteUrl || null,
      expertise: Array.isArray(input.expertise) ? input.expertise.filter((x: unknown) => typeof x === "string").map((x: string) => x.trim()).filter(Boolean).slice(0, 12) : [],
      isPublic: input.isPublic !== false,
    },
  });
}

export async function getContributor(slug: string) {
  const profile = await prisma.contributorProfile.findFirst({
    where: { slug, isPublic: true },
    select: { id: true, displayName: true, slug: true, bio: true, avatarUrl: true, websiteUrl: true, expertise: true, articles: { where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true, slug: true, excerpt: true, category: true, format: true, publishedAt: true } },
      news: { where: { publicationStatus: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true, slug: true, excerpt: true, category: true, publishedAt: true } } },
  });
  if (!profile) throw new AppError("Contributor not found.", 404, "CONTRIBUTOR_NOT_FOUND");
  return profile;
}

export async function listTopics() {
  return prisma.publicationTopic.findMany({ orderBy: { name: "asc" } });
}

export async function createTopic(input: any, actor: Actor) {
  await requireGlobalEditor(actor);
  const name = String(input.name || "").trim();
  if (name.length < 2 || name.length > 80) throw new AppError("Topic name must contain 2 to 80 characters.", 400, "INVALID_TOPIC_NAME");
  return prisma.publicationTopic.create({ data: { name, slug: slugify(input.slug || name), description: input.description ? String(input.description).trim() : null } });
}

export async function listSeries() {
  return prisma.publicationSeries.findMany({
    where: { articles: { some: { status: "PUBLISHED" } } },
    orderBy: { title: "asc" },
    include: { _count: { select: { articles: { where: { status: "PUBLISHED" } } } } },
  });
}

export async function createSeries(input: any, actor: Actor) {
  await requireGlobalEditor(actor);
  const title = String(input.title || "").trim();
  if (title.length < 3 || title.length > 120) throw new AppError("Series title must contain 3 to 120 characters.", 400, "INVALID_SERIES_TITLE");
  return prisma.publicationSeries.create({ data: { title, slug: `${slugify(input.slug || title)}-${randomUUID().slice(0, 6)}`, description: input.description ? String(input.description).trim() : null, coverImageUrl: input.coverImageUrl || null, createdById: actor.id } });
}


export async function getPublicSeries(slug: string) {
  const series = await prisma.publicationSeries.findFirst({
    where: { slug, articles: { some: { status: "PUBLISHED" } } },
    include: { articles: { where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true, slug: true, excerpt: true, category: true, publishedAt: true, coverImageUrl: true, authorProfile: { select: { displayName: true, slug: true } } } } },
  });
  if (!series) throw new AppError("Publication series not found.", 404, "SERIES_NOT_FOUND");
  return series;
}

export async function listArticleRevisions(id: string, actor: Actor) {
  const article = await prisma.article.findUnique({ where: { id }, select: { id: true, createdById: true, category: true } });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(article, actor)) await requireEditor(actor, article.category);
  return prisma.articleRevision.findMany({ where: { articleId: id }, orderBy: { version: "desc" }, include: { createdBy: { select: { id: true, name: true } } } });
}

export async function listNewsRevisions(id: string, actor: Actor) {
  const news = await prisma.newsArticle.findUnique({ where: { id }, select: { id: true, createdById: true, category: true } });
  if (!news) throw new AppError("News article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(news, actor)) await requireEditor(actor, news.category);
  return prisma.newsArticleRevision.findMany({ where: { newsArticleId: id }, orderBy: { version: "desc" }, include: { createdBy: { select: { id: true, name: true } } } });
}

export async function listArticleAssets(id: string, actor: Actor) {
  const article = await prisma.article.findUnique({ where: { id }, select: { id: true, createdById: true, category: true } });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(article, actor)) await requireEditor(actor, article.category);
  return prisma.publicationAsset.findMany({ where: { articleId: id }, orderBy: { createdAt: "desc" } });
}

export async function deleteArticleAsset(id: string, assetId: string, actor: Actor) {
  const article = await prisma.article.findUnique({ where: { id }, select: { id: true, createdById: true, status: true } });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(article, actor)) throw new AppError("You can only manage files attached to your own articles.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(article.status)) throw new AppError("Files cannot be removed after submission.", 409, "ARTICLE_NOT_EDITABLE");
  const asset = await prisma.publicationAsset.findFirst({ where: { id: assetId, articleId: id } });
  if (!asset) throw new AppError("Publication asset not found.", 404, "PUBLICATION_ASSET_NOT_FOUND");
  const removed = await cloudinary.uploader.destroy(asset.publicId, { resource_type: "raw", type: "upload" });
  if (removed.result !== "ok" && removed.result !== "not found") throw new AppError("Could not remove the original file from storage.", 502, "PUBLICATION_ASSET_DELETE_FAILED");
  await prisma.publicationAsset.delete({ where: { id: asset.id } });
  await audit(actor.id, "PUBLICATION_ASSET_DELETED", id, "Removed an original publication file.", { assetId });
  return { message: "Publication file removed." };
}

export async function grantPublicationRole(input: any, actor: Actor) {
  if (!isAdmin(actor)) throw new AppError("Only platform administrators can grant publication roles.", 403, "FORBIDDEN");
  if (!input.userId || !["CONTRIBUTOR", "EDITOR", "SECTION_EDITOR"].includes(input.role)) throw new AppError("A valid user and publication role are required.", 400, "INVALID_PUBLICATION_ROLE");
  const user = await prisma.user.findUnique({ where: { id: String(input.userId) }, select: { id: true } });
  if (!user) throw new AppError("User account not found.", 404, "USER_NOT_FOUND");
  return prisma.publicationRoleAssignment.create({ data: { userId: user.id, role: input.role, scopeCategory: input.role === "SECTION_EDITOR" ? String(input.scopeCategory || "").trim() || null : null, grantedById: actor.id } });
}

export async function uploadArticleAsset(id: string, input: any, actor: Actor, file?: UploadFile) {
  if (!file) throw new AppError("A PDF or DOCX file is required.", 400, "PUBLICATION_FILE_REQUIRED");
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");
  if (!canEdit(article, actor)) throw new AppError("You can only upload files to your own article drafts.", 403, "ARTICLE_OWNERSHIP_REQUIRED");
  if (!["DRAFT", "CHANGES_REQUESTED"].includes(article.status)) throw new AppError("Files can only be added while an article is editable.", 409, "ARTICLE_NOT_EDITABLE");
  const mime = file.mimetype;
  const originalName = file.originalname.toLowerCase();
  const isPdf = mime === "application/pdf" && originalName.endsWith(".pdf") && file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  const isDocx = mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && originalName.endsWith(".docx") && file.buffer.subarray(0, 2).toString("hex") === "504b";
  if (!isPdf && !isDocx) throw new AppError("The uploaded file does not match a supported PDF or DOCX format.", 400, "INVALID_PUBLICATION_FILE");
  if (input.type !== undefined && !["MANUSCRIPT", "SUPPORTING_DOCUMENT", "PDF_READING_COPY"].includes(input.type)) {
    throw new AppError("Invalid publication asset type.", 400, "INVALID_PUBLICATION_ASSET_TYPE");
  }
  const type = input.type || "SUPPORTING_DOCUMENT";
  if (type === "PDF_READING_COPY" && !isPdf) throw new AppError("Only PDF files can be uploaded as browser reading copies.", 400, "INVALID_PUBLICATION_FILE");
  const uploaded = await new Promise<{ publicId: string; url: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ resource_type: "raw", folder: "engineering-hub/publications/originals", use_filename: true, unique_filename: true, overwrite: false }, (error, result) => {
      if (error || !result) return reject(new AppError("Publication file upload failed.", 502, "PUBLICATION_UPLOAD_FAILED"));
      resolve({ publicId: result.public_id, url: result.secure_url });
    });
    stream.end(file.buffer);
  });
  try {
    return await prisma.publicationAsset.create({ data: { articleId: id, type, fileName: file.originalname.slice(0, 255), mimeType: mime, fileSize: file.size, url: uploaded.url, publicId: uploaded.publicId, uploadedById: actor.id } });
  } catch (error) {
    await cloudinary.uploader.destroy(uploaded.publicId, { resource_type: "raw" }).catch(() => undefined);
    throw error;
  }
}
