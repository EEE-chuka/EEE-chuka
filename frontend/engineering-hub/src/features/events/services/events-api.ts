import type { ApiEnvelope, EventItem } from "../types/event.types";
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers }, cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) throw new Error(payload?.message || "The event request could not be completed.");
  return (payload as ApiEnvelope<T>).data;
}
export const getPublishedEvents = () => request<EventItem[]>("/api/content/events");
export const getEventBySlug = (slug: string) => request<EventItem>(`/api/content/events/${encodeURIComponent(slug)}`);
export const getManagedEvents = () => request<EventItem[]>("/api/content/events/manage");
export const createEvent = (input: Partial<EventItem>) => request<EventItem>("/api/content/events", { method: "POST", body: JSON.stringify(input) });
export const updateEvent = (id: string, input: Partial<EventItem>) => request<EventItem>(`/api/content/events/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
export const publishEvent = (id: string) => request<EventItem>(`/api/content/events/${encodeURIComponent(id)}/publish`, { method: "POST" });
