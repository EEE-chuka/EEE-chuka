import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

type Actor = { id: string; platformRole: string; organizationRoles: string[] };
const manager = (u: Actor) =>
  u.platformRole === "ADMIN" ||
  u.platformRole === "SUPER_ADMIN" ||
  u.organizationRoles.includes("CLUB_LEADER") ||
  u.organizationRoles.includes("CLASS_REP");
const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);

function assertManager(user: Actor) {
  if (!manager(user))
    throw new AppError(
      "You do not have permission to manage content.",
      403,
      "FORBIDDEN",
    );
}
function assertNewsAdmin(user: Actor) {
  if (
    user.platformRole !== "ADMIN" &&
    user.platformRole !== "SUPER_ADMIN"
  ) {
    throw new AppError(
      "Only administrators can manage Engineering Hub News.",
      403,
      "FORBIDDEN",
    );
  }
}
function date(value: unknown, field: string) {
  const d = new Date(String(value));
  if (!value || Number.isNaN(d.getTime()))
    throw new AppError(`A valid ${field} is required.`, 400, "INVALID_DATE");
  return d;
}

export async function listEvents() {
  const now = new Date();
  return prisma.event
    .findMany({
      where: { publicationStatus: "PUBLISHED" },
      include: {
        resources: { where: { isPublished: true }, orderBy: { sortOrder: "asc" } },
        financialConfig: true,
        certificateConfig: { select: { enabled: true, certificateTitle: true } },
        _count: { select: { registrations: { where: { status: "REGISTERED" } } } },
      },
      orderBy: { startsAt: "asc" },
    })
    .then((rows) =>
      rows.map((row) => ({
        ...row,
        lifecycle: row.cancelledAt
          ? "CANCELLED"
          : row.endsAt < now
            ? "COMPLETED"
            : row.startsAt <= now
              ? "ONGOING"
              : "UPCOMING",
      })),
    );
}
export async function getEvent(slug: string) {
  const event = await prisma.event.findFirst({
    where: { slug, publicationStatus: "PUBLISHED" },
    include: {
      resources: { where: { isPublished: true }, orderBy: { sortOrder: "asc" } },
      financialConfig: true,
      certificateConfig: { select: { enabled: true, certificateTitle: true } },
      albums: { where: { isPublished: true }, include: { resources: { where: { isPublished: true }, orderBy: { sortOrder: "asc" } } }, orderBy: { createdAt: "desc" } },
      _count: { select: { registrations: { where: { status: "REGISTERED" } } } },
    },
  });
  if (!event) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  const now = new Date();
  return {
    ...event,
    lifecycle: event.cancelledAt
      ? "CANCELLED"
      : event.endsAt < now
        ? "COMPLETED"
        : event.startsAt <= now
          ? "ONGOING"
          : "UPCOMING",
  };
}
export async function createEvent(input: any, user: Actor) {
  assertManager(user);
  const startsAt = date(input.startsAt, "start date");
  const endsAt = date(input.endsAt, "end date");
  if (endsAt <= startsAt)
    throw new AppError(
      "Event end must be after its start.",
      400,
      "INVALID_EVENT_DATES",
    );
  if (
    !input.title?.trim() ||
    !input.summary?.trim() ||
    !input.description?.trim() ||
    !input.category?.trim()
  )
    throw new AppError(
      "Title, summary, description and category are required.",
      400,
      "EVENT_FIELDS_REQUIRED",
    );
  if (input.registrationMode && !["INTERNAL", "EXTERNAL", "BOTH"].includes(input.registrationMode))
    throw new AppError("Invalid event registration mode.", 400, "INVALID_REGISTRATION_MODE");
  if (input.registrationMode === "EXTERNAL" && !input.registrationUrl)
    throw new AppError(
      "An external registration URL is required.",
      400,
      "REGISTRATION_URL_REQUIRED",
    );
  if (input.registrationUrl) {
    try { new URL(input.registrationUrl); } catch { throw new AppError("Registration URL must be a valid absolute URL.", 400, "INVALID_REGISTRATION_URL"); }
  }
  const capacity = input.capacity === undefined || input.capacity === null || input.capacity === "" ? null : Number(input.capacity);
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1))
    throw new AppError("Capacity must be a positive whole number.", 400, "INVALID_CAPACITY");
  const slug =
    slugify(input.slug || input.title) +
    "-" +
    Math.random().toString(36).slice(2, 7);
  return prisma.event.create({
    data: {
      title: input.title.trim(),
      slug,
      summary: input.summary.trim(),
      description: input.description,
      category: input.category.trim(),
      venue: input.venue || null,
      onlineUrl: input.onlineUrl || null,
      startsAt,
      endsAt,
      timezone: input.timezone || "Africa/Nairobi",
      coverImageUrl: input.coverImageUrl || null,
      coverImagePublicId: input.coverImagePublicId || null,
      registrationMode: input.registrationMode || "INTERNAL",
      registrationUrl: input.registrationUrl || null,
      capacity,
      classListId: input.classListId || null,
      createdById: user.id,
      publicationStatus: "DRAFT",
    },
  });
}
export async function publishEvent(id: string, user: Actor) {
  assertManager(user);
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  return prisma.event.update({
    where: { id },
    data: {
      publicationStatus: "PUBLISHED",
      publishedAt: new Date(),
      cancelledAt: null,
    },
  });
}
export async function registerForEvent(id: string, user: Actor) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id } });
    if (!event || event.publicationStatus !== "PUBLISHED" || event.cancelledAt)
      throw new AppError("Event is not available for registration.", 404, "EVENT_NOT_AVAILABLE");
    if (event.registrationMode === "EXTERNAL")
      throw new AppError("This event uses external registration.", 400, "EXTERNAL_REGISTRATION");
    const existing = await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId: id, userId: user.id } } });
    if (existing?.status === "REGISTERED") return existing;
    const registeredCount = await tx.eventRegistration.count({ where: { eventId: id, status: "REGISTERED" } });
    const isFull = event.capacity !== null && registeredCount >= event.capacity;
    if (isFull) {
      if (existing?.status === "WAITLISTED") return existing;
      const last = await tx.eventRegistration.aggregate({ where: { eventId: id, status: "WAITLISTED" }, _max: { waitlistPosition: true } });
      const waitlistPosition = (last._max.waitlistPosition || 0) + 1;
      return tx.eventRegistration.upsert({
        where: { eventId_userId: { eventId: id, userId: user.id } },
        create: { eventId: id, userId: user.id, status: "WAITLISTED", waitlistPosition, waitlistedAt: new Date() },
        update: { status: "WAITLISTED", waitlistPosition, waitlistedAt: new Date(), cancelledAt: null, cancellationReason: null },
      });
    }
    return tx.eventRegistration.upsert({
      where: { eventId_userId: { eventId: id, userId: user.id } },
      create: { eventId: id, userId: user.id },
      update: { status: "REGISTERED", waitlistPosition: null, waitlistedAt: null, cancelledAt: null, cancellationReason: null },
    });
  }, { isolationLevel: "Serializable" });
}

export async function cancelEventRegistration(eventId: string, user: Actor, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const registration = await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: user.id } } });
    if (!registration || !["REGISTERED", "WAITLISTED"].includes(registration.status))
      throw new AppError("No active registration found.", 404, "REGISTRATION_NOT_FOUND");
    const cancelled = await tx.eventRegistration.update({ where: { id: registration.id }, data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: reason?.trim() || null } });
    if (registration.status === "REGISTERED") {
      const next = await tx.eventRegistration.findFirst({ where: { eventId, status: "WAITLISTED" }, orderBy: [{ waitlistPosition: "asc" }, { createdAt: "asc" }] });
      if (next) {
        await tx.eventRegistration.update({ where: { id: next.id }, data: { status: "REGISTERED", waitlistPosition: null, waitlistedAt: null } });
        const remaining = await tx.eventRegistration.findMany({ where: { eventId, status: "WAITLISTED" }, orderBy: [{ waitlistPosition: "asc" }, { createdAt: "asc" }], select: { id: true } });
        for (let index = 0; index < remaining.length; index++) {
          await tx.eventRegistration.update({ where: { id: remaining[index].id }, data: { waitlistPosition: index + 1 } });
        }
      }
    }
    return cancelled;
  }, { isolationLevel: "Serializable" });
}

export async function listNews() {
  return prisma.newsArticle.findMany({
    where: { publicationStatus: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      category: true,
      tags: true,
      coverImageUrl: true,
      authorName: true,
      publishedAt: true,
    },
  });
}

export async function getNews(slug: string) {
  const article = await prisma.newsArticle.findFirst({
    where: { slug, publicationStatus: "PUBLISHED" },
  });

  if (!article)
    throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");

  return article;
}

export async function listManagedNews(user: Actor) {
  assertNewsAdmin(user);

  return prisma.newsArticle.findMany({
    orderBy: { updatedAt: "desc" },
  });
}

export async function createNews(input: any, user: Actor) {
  assertNewsAdmin(user);

  if (
    !input.title?.trim() ||
    !input.excerpt?.trim() ||
    !input.body?.trim() ||
    !input.category?.trim()
  ) {
    throw new AppError(
      "Title, excerpt, body and category are required.",
      400,
      "ARTICLE_FIELDS_REQUIRED",
    );
  }

  const slug =
    slugify(input.slug || input.title) +
    "-" +
    Math.random().toString(36).slice(2, 7);

  const tags = Array.isArray(input.tags)
    ? input.tags
        .filter((tag: unknown) => typeof tag === "string")
        .map((tag: string) => tag.trim())
        .filter(Boolean)
    : [];

  return prisma.newsArticle.create({
    data: {
      title: input.title.trim(),
      slug,
      excerpt: input.excerpt.trim(),
      body: input.body,
      category: input.category.trim(),
      tags,
      coverImageUrl: input.coverImageUrl || null,
      coverImagePublicId: input.coverImagePublicId || null,
      authorName: input.authorName?.trim() || null,
      createdById: user.id,
    },
  });
}

export async function updateNews(
  id: string,
  input: any,
  user: Actor,
) {
  assertNewsAdmin(user);

  const existing = await prisma.newsArticle.findUnique({
    where: { id },
  });

  if (!existing)
    throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");

  const data: any = {};

  for (const key of [
    "title",
    "excerpt",
    "body",
    "category",
    "coverImageUrl",
    "coverImagePublicId",
    "authorName",
  ]) {
    if (input[key] !== undefined) {
      data[key] =
        input[key] === ""
          ? null
          : input[key];
    }
  }

  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) {
      throw new AppError(
        "Tags must be provided as an array.",
        400,
        "INVALID_ARTICLE_TAGS",
      );
    }

    data.tags = input.tags
      .filter((tag: unknown) => typeof tag === "string")
      .map((tag: string) => tag.trim())
      .filter(Boolean);
  }

  if (
    data.title !== undefined &&
    (typeof data.title !== "string" || !data.title.trim())
  ) {
    throw new AppError("Title cannot be empty.", 400, "INVALID_ARTICLE_TITLE");
  }

  if (
    data.excerpt !== undefined &&
    (typeof data.excerpt !== "string" || !data.excerpt.trim())
  ) {
    throw new AppError("Excerpt cannot be empty.", 400, "INVALID_ARTICLE_EXCERPT");
  }

  if (
    data.body !== undefined &&
    (typeof data.body !== "string" || !data.body.trim())
  ) {
    throw new AppError("Article body cannot be empty.", 400, "INVALID_ARTICLE_BODY");
  }

  if (
    data.category !== undefined &&
    (typeof data.category !== "string" || !data.category.trim())
  ) {
    throw new AppError("Category cannot be empty.", 400, "INVALID_ARTICLE_CATEGORY");
  }

  return prisma.newsArticle.update({
    where: { id },
    data,
  });
}

export async function publishNews(id: string, user: Actor) {
  assertNewsAdmin(user);

  const article = await prisma.newsArticle.findUnique({
    where: { id },
  });

  if (!article)
    throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");

  if (
    !article.title.trim() ||
    !article.excerpt.trim() ||
    !article.body.trim() ||
    !article.category.trim()
  ) {
    throw new AppError(
      "The article must have a title, excerpt, body and category before publishing.",
      400,
      "ARTICLE_NOT_READY",
    );
  }

  return prisma.newsArticle.update({
    where: { id },
    data: {
      publicationStatus: "PUBLISHED",
      publishedAt: article.publishedAt || new Date(),
    },
  });
}

export async function updateNewsStatus(
  id: string,
  input: any,
  user: Actor,
) {
  assertNewsAdmin(user);

  const article = await prisma.newsArticle.findUnique({
    where: { id },
  });

  if (!article)
    throw new AppError("Article not found.", 404, "ARTICLE_NOT_FOUND");

  const allowed = [
    "DRAFT",
    "HIDDEN",
    "ARCHIVED",
    "WITHDRAWN",
  ];

  if (!allowed.includes(input.status)) {
    throw new AppError(
      "Invalid News publication status.",
      400,
      "INVALID_NEWS_STATUS",
    );
  }

  return prisma.newsArticle.update({
    where: { id },
    data: {
      publicationStatus: input.status,
    },
  });
}

export async function reportContent(input: any, user: Actor) {
  if (
    !["EVENT", "NEWS"].includes(input.contentType) ||
    !input.contentId ||
    !input.reason?.trim()
  )
    throw new AppError(
      "Content type, content ID and reason are required.",
      400,
      "INVALID_REPORT",
    );
  return prisma.contentReport.create({
    data: {
      contentType: input.contentType,
      contentId: input.contentId,
      reason: input.reason.trim(),
      details: input.details || null,
      reportedById: user.id,
    },
  });
}
export async function moderateReport(id: string, input: any, user: Actor) {
  if (user.platformRole !== "ADMIN" && user.platformRole !== "SUPER_ADMIN")
    throw new AppError(
      "Only administrators can moderate reports.",
      403,
      "FORBIDDEN",
    );
  if (!["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"].includes(input.status))
    throw new AppError(
      "Invalid moderation status.",
      400,
      "INVALID_REPORT_STATUS",
    );
  return prisma.contentReport.update({
    where: { id },
    data: {
      status: input.status,
      resolutionNote: input.resolutionNote || null,
      moderatedById: user.id,
    },
  });
}
export async function listReports(user: Actor) {
  if (user.platformRole !== "ADMIN" && user.platformRole !== "SUPER_ADMIN")
    throw new AppError(
      "Only administrators can view reports.",
      403,
      "FORBIDDEN",
    );
  return prisma.contentReport.findMany({ orderBy: { createdAt: "desc" } });
}

// Event management operations
export async function listManagedEvents(user: Actor) {
  assertManager(user);
  const now = new Date();
  const rows = await prisma.event.findMany({
    where: manager(user) ? {} : { createdById: user.id },
    include: {
      _count: {
        select: {
          registrations: { where: { status: "REGISTERED" } },
          resources: true,
        },
      },
    },
    orderBy: { startsAt: "desc" },
  });
  return rows.map((event) => ({
    ...event,
    lifecycle: event.cancelledAt
      ? "CANCELLED"
      : event.endsAt < now
        ? "COMPLETED"
        : event.startsAt <= now
          ? "ONGOING"
          : "UPCOMING",
  }));
}

export async function updateEvent(id: string, input: any, user: Actor) {
  assertManager(user);
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  const startsAt =
    input.startsAt !== undefined
      ? date(input.startsAt, "start date")
      : existing.startsAt;
  const endsAt =
    input.endsAt !== undefined
      ? date(input.endsAt, "end date")
      : existing.endsAt;
  if (endsAt <= startsAt)
    throw new AppError(
      "Event end must be after its start.",
      400,
      "INVALID_EVENT_DATES",
    );
  if (
    input.registrationMode === "EXTERNAL" &&
    !(input.registrationUrl || existing.registrationUrl)
  )
    throw new AppError(
      "An external registration URL is required.",
      400,
      "REGISTRATION_URL_REQUIRED",
    );
  const data: any = {};
  for (const key of [
    "title",
    "summary",
    "description",
    "category",
    "venue",
    "onlineUrl",
    "registrationMode",
    "registrationUrl",
    "timezone",
    "coverImageUrl",
    "coverImagePublicId",
    "archiveSummary",
    "outcomes",
    "reportSummary",
  ]) {
    if (input[key] !== undefined)
      data[key] = input[key] === "" ? null : input[key];
  }
  if (input.archiveContributors !== undefined) {
    if (!Array.isArray(input.archiveContributors)) throw new AppError("Event contributors must be a list.", 400, "INVALID_ARCHIVE_CONTRIBUTORS");
    data.archiveContributors = input.archiveContributors.map((person: any) => ({
      name: String(person?.name || "").trim().slice(0, 160),
      role: String(person?.role || "").trim().slice(0, 120),
      organization: String(person?.organization || "").trim().slice(0, 160),
      bio: String(person?.bio || "").trim().slice(0, 1000),
    })).filter((person: any) => person.name && (person.role || person.organization));
  }
  if (input.archivePublished !== undefined) {
    const publishArchive = input.archivePublished === true || input.archivePublished === "true";
    if (publishArchive && existing.endsAt > new Date()) throw new AppError("An event archive can only be published after the event has ended.", 409, "EVENT_NOT_COMPLETED");
    data.archivePublished = publishArchive;
    data.archivePublishedAt = publishArchive ? (existing.archivePublishedAt || new Date()) : null;
  }
  if (input.capacity !== undefined) {
    const capacity =
      input.capacity === null || input.capacity === ""
        ? null
        : Number(input.capacity);
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1))
      throw new AppError(
        "Capacity must be a positive whole number.",
        400,
        "INVALID_CAPACITY",
      );
    data.capacity = capacity;
  }
  if (input.classListId !== undefined)
    data.classListId = input.classListId || null;
  data.startsAt = startsAt;
  data.endsAt = endsAt;
  return prisma.event.update({ where: { id }, data });
}

export async function updateEventStatus(id: string, input: any, user: Actor) {
  assertManager(user);
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  const status = input.status;
  const allowed = [
    "DRAFT",
    "SCHEDULED",
    "PUBLISHED",
    "HIDDEN",
    "ARCHIVED",
    "WITHDRAWN",
    "CANCELLED",
    "RESCHEDULED",
  ];
  if (!allowed.includes(status))
    throw new AppError("Invalid event status.", 400, "INVALID_EVENT_STATUS");
  if (status === "CANCELLED")
    return prisma.event.update({
      where: { id },
      data: { cancelledAt: new Date() },
    });
  if (status === "RESCHEDULED") {
    const startsAt = date(input.startsAt, "new start date");
    const endsAt = date(input.endsAt, "new end date");
    if (endsAt <= startsAt)
      throw new AppError(
        "Event end must be after its start.",
        400,
        "INVALID_EVENT_DATES",
      );
    return prisma.event.update({
      where: { id },
      data: {
        startsAt,
        endsAt,
        cancelledAt: null,
        publicationStatus: "PUBLISHED",
      },
    });
  }
  return prisma.event.update({
    where: { id },
    data: {
      publicationStatus: status,
      cancelledAt: null,
      ...(status === "PUBLISHED" ? { publishedAt: new Date() } : {}),
    },
  });
}
