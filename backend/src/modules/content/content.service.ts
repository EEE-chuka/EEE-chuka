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
  return event;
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
  if (input.registrationMode === "EXTERNAL" && !input.registrationUrl)
    throw new AppError(
      "An external registration URL is required.",
      400,
      "REGISTRATION_URL_REQUIRED",
    );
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
      capacity: input.capacity !== undefined && input.capacity !== null && input.capacity !== "" ? Number(input.capacity) : null,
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

    const existing = await tx.eventRegistration.findUnique({
      where: { eventId_userId: { eventId: id, userId: user.id } },
    });
    if (existing?.status === "REGISTERED") return existing;

    const registeredCount = await tx.eventRegistration.count({
      where: { eventId: id, status: "REGISTERED" },
    });
    const isFull = event.capacity !== null && registeredCount >= event.capacity;

    if (isFull) {
      if (existing?.status === "WAITLISTED") return existing;
      const last = await tx.eventRegistration.aggregate({
        where: { eventId: id, status: "WAITLISTED" },
        _max: { waitlistPosition: true },
      });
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
    const registration = await tx.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId: user.id } },
    });
    if (!registration || !["REGISTERED", "WAITLISTED"].includes(registration.status))
      throw new AppError("No active registration found.", 404, "REGISTRATION_NOT_FOUND");
    const cancelled = await tx.eventRegistration.update({
      where: { id: registration.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: reason?.trim() || null },
    });

    if (registration.status === "REGISTERED") {
      const next = await tx.eventRegistration.findFirst({
        where: { eventId, status: "WAITLISTED" },
        orderBy: [{ waitlistPosition: "asc" }, { createdAt: "asc" }],
      });
      if (next) {
        await tx.eventRegistration.update({
          where: { id: next.id },
          data: { status: "REGISTERED", waitlistPosition: null, waitlistedAt: null },
        });
        const remaining = await tx.eventRegistration.findMany({
          where: { eventId, status: "WAITLISTED" },
          orderBy: [{ waitlistPosition: "asc" }, { createdAt: "asc" }],
          select: { id: true },
        });
        for (let index = 0; index < remaining.length; index++) {
          await tx.eventRegistration.update({ where: { id: remaining[index].id }, data: { waitlistPosition: index + 1 } });
        }
      }
    }
    return cancelled;
  }, { isolationLevel: "Serializable" });
}

