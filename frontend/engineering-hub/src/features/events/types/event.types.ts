export type EventLifecycle = "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
export type EventRegistrationMode = "INTERNAL" | "EXTERNAL" | "BOTH";
export interface EventResource { id: string; type: "IMAGE" | "VIDEO" | "DOCUMENT" | "CONTACT" | "LINK" | "CERTIFICATE" | "OTHER"; title: string; description?: string | null; url?: string | null; albumId?: string | null; mimeType?: string | null; fileSize?: number | null; isPublished: boolean; sortOrder: number; }
export interface EventItem {
  id: string; title: string; slug: string; summary: string; description: string; category: string;
  venue?: string | null; onlineUrl?: string | null; startsAt: string; endsAt: string; timezone: string;
  coverImageUrl?: string | null; coverImagePublicId?: string | null; registrationMode: EventRegistrationMode; registrationUrl?: string | null;
  capacity?: number | null; publicationStatus: string; cancelledAt?: string | null;
  lifecycle?: EventLifecycle; resources?: EventResource[];
  archiveSummary?: string | null; outcomes?: string | null; reportSummary?: string | null;
  archiveContributors?: Array<{ name: string; role?: string; organization?: string; bio?: string }> | null;
  archivePublished?: boolean; archivePublishedAt?: string | null;
  _count?: { registrations?: number; resources?: number };
}
export interface ApiEnvelope<T> { success: boolean; data: T; message?: string; }
