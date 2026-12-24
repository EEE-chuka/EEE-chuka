import { EventResourceType } from "../../generated/prisma/client";
import cloudinary from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

type Actor = { id: string; platformRole: string; organizationRoles: string[] };
type UploadFile = Express.Multer.File;

const allowedTypes = new Set(Object.values(EventResourceType));
const fileTypes = new Set<EventResourceType>([
  EventResourceType.IMAGE,
  EventResourceType.VIDEO,
  EventResourceType.DOCUMENT,
  EventResourceType.CERTIFICATE,
  EventResourceType.OTHER,
]);

function assertManager(actor: Actor) {
  if (
    actor.platformRole !== "ADMIN" &&
    actor.platformRole !== "SUPER_ADMIN" &&
    !actor.organizationRoles.includes("CLUB_LEADER") &&
    !actor.organizationRoles.includes("CLASS_REP")
  ) {
    throw new AppError("You do not have permission to manage event resources.", 403, "FORBIDDEN");
  }
}

async function assertEventExists(eventId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) throw new AppError("Event not found.", 404, "EVENT_NOT_FOUND");
  return event;
}

function cloudinaryResourceType(type: EventResourceType): "image" | "video" | "raw" {
  if (type === EventResourceType.IMAGE) return "image";
  if (type === EventResourceType.VIDEO) return "video";
  return "raw";
}

function uploadToCloudinary(file: UploadFile, type: EventResourceType) {
  return new Promise<{ publicId: string; url: string; resourceType: string }>((resolve, reject) => {
    const resourceType = cloudinaryResourceType(type);
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder: "engineering-hub/events",
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(new AppError("Event resource upload failed.", 502, "EVENT_RESOURCE_UPLOAD_FAILED"));
          return;
        }
        resolve({ publicId: result.public_id, url: result.secure_url, resourceType });
      }
    );
    stream.end(file.buffer);
  });
}

async function removeFromCloudinary(publicId: string, type: EventResourceType) {
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: cloudinaryResourceType(type),
    type: "upload",
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new AppError("Could not remove the event resource from storage.", 502, "EVENT_RESOURCE_DELETE_FAILED");
  }
}

function validateResourceInput(input: any, file?: UploadFile) {
  const type = input.type as EventResourceType;
  if (!allowedTypes.has(type)) throw new AppError("A valid event resource type is required.", 400, "INVALID_EVENT_RESOURCE_TYPE");
  if (!String(input.title || "").trim()) throw new AppError("Resource title is required.", 400, "EVENT_RESOURCE_TITLE_REQUIRED");
  if (fileTypes.has(type) && !file) throw new AppError("A file is required for this resource type.", 400, "EVENT_RESOURCE_FILE_REQUIRED");
  if ((type === EventResourceType.LINK || type === EventResourceType.CONTACT) && !String(input.url || "").trim() && !input.metadata) {
    throw new AppError("A URL or contact metadata is required.", 400, "EVENT_RESOURCE_DETAILS_REQUIRED");
  }
  if (file && type === EventResourceType.IMAGE && !file.mimetype.startsWith("image/")) {
    throw new AppError("Image resources must be image files.", 400, "INVALID_EVENT_RESOURCE_FILE");
  }
  if (file && type === EventResourceType.VIDEO && !file.mimetype.startsWith("video/")) {
    throw new AppError("Video resources must be video files.", 400, "INVALID_EVENT_RESOURCE_FILE");
  }
  if (file && (type === EventResourceType.DOCUMENT || type === EventResourceType.CERTIFICATE) &&
      !["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.mimetype)) {
    throw new AppError("Documents must be PDF or Word files.", 400, "INVALID_EVENT_RESOURCE_FILE");
  }
}

export async function listEventResources(eventId: string, actor: Actor) {
  assertManager(actor);
  await assertEventExists(eventId);
  return prisma.eventResource.findMany({
    where: { eventId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function createEventResource(eventId: string, input: any, actor: Actor, file?: UploadFile) {
  assertManager(actor);
  await assertEventExists(eventId);
  validateResourceInput(input, file);
  if (input.albumId) {
    const album = await prisma.eventAlbum.findFirst({ where: { id: String(input.albumId), eventId } });
    if (!album) throw new AppError("The selected album does not belong to this event.", 400, "INVALID_EVENT_ALBUM");
  }
  const type = input.type as EventResourceType;
  let uploaded: { publicId: string; url: string; resourceType: string } | undefined;
  if (file) uploaded = await uploadToCloudinary(file, type);

  try {
    return await prisma.eventResource.create({
      data: {
        eventId,
        albumId: input.albumId ? String(input.albumId) : null,
        type,
        title: String(input.title).trim(),
        description: input.description ? String(input.description).trim() : null,
        url: uploaded?.url ?? (input.url ? String(input.url).trim() : null),
        publicId: uploaded?.publicId ?? null,
        mimeType: file?.mimetype ?? null,
        fileSize: file?.size ?? null,
        metadata: input.metadata && typeof input.metadata === "object" ? input.metadata : undefined,
        sortOrder: Number.isInteger(Number(input.sortOrder)) ? Number(input.sortOrder) : 0,
        isPublished: input.isPublished === true || input.isPublished === "true",
        uploadedById: actor.id,
      },
    });
  } catch (error) {
    if (uploaded) await removeFromCloudinary(uploaded.publicId, type).catch(() => undefined);
    throw error;
  }
}

export async function updateEventResource(eventId: string, resourceId: string, input: any, actor: Actor) {
  assertManager(actor);
  const existing = await prisma.eventResource.findFirst({ where: { id: resourceId, eventId } });
  if (!existing) throw new AppError("Event resource not found.", 404, "EVENT_RESOURCE_NOT_FOUND");
  const data: any = {};
  if (input.title !== undefined) {
    if (!String(input.title).trim()) throw new AppError("Resource title cannot be empty.", 400, "EVENT_RESOURCE_TITLE_REQUIRED");
    data.title = String(input.title).trim();
  }
  if (input.description !== undefined) data.description = input.description ? String(input.description).trim() : null;
  if (input.url !== undefined) data.url = input.url ? String(input.url).trim() : null;
  if (input.albumId !== undefined) {
    if (input.albumId) {
      const album = await prisma.eventAlbum.findFirst({ where: { id: String(input.albumId), eventId } });
      if (!album) throw new AppError("The selected album does not belong to this event.", 400, "INVALID_EVENT_ALBUM");
      data.albumId = String(input.albumId);
    } else {
      data.albumId = null;
    }
  }
  if (input.metadata !== undefined) data.metadata = input.metadata;
  if (input.sortOrder !== undefined) {
    const order = Number(input.sortOrder);
    if (!Number.isInteger(order) || order < 0) throw new AppError("Sort order must be a non-negative integer.", 400, "INVALID_SORT_ORDER");
    data.sortOrder = order;
  }
  if (input.isPublished !== undefined) data.isPublished = input.isPublished === true || input.isPublished === "true";
  return prisma.eventResource.update({ where: { id: existing.id }, data });
}

export async function deleteEventResource(eventId: string, resourceId: string, actor: Actor) {
  assertManager(actor);
  const resource = await prisma.eventResource.findFirst({ where: { id: resourceId, eventId } });
  if (!resource) throw new AppError("Event resource not found.", 404, "EVENT_RESOURCE_NOT_FOUND");

  // Remove the stored asset first. If Cloudinary rejects deletion, keep the
  // database records intact so the resource can be retried.
  if (resource.publicId) await removeFromCloudinary(resource.publicId, resource.type);

  await prisma.$transaction(async (tx) => {
    // Clear the event cover only when it still points to this exact resource.
    // Match by public ID where available, with URL fallback for legacy records.
    await tx.event.updateMany({
      where: {
        id: eventId,
        OR: [
          ...(resource.publicId ? [{ coverImagePublicId: resource.publicId }] : []),
          ...(resource.url ? [{ coverImageUrl: resource.url }] : []),
        ],
      },
      data: { coverImageUrl: null, coverImagePublicId: null },
    });

    await tx.eventResource.delete({ where: { id: resource.id } });
  });

  return { message: "Event resource deleted successfully." };
}
