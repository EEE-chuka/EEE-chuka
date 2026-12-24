
"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

interface HeroSlide {
  id: string;
  title: string;
  description: string | null;
  altText: string | null;
  imageUrl: string;
  buttonText: string | null;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  format?: string | null;
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface SlideForm {
  title: string;
  description: string;
  altText: string;
  buttonText: string;
  linkUrl: string;
  sortOrder: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
}

const emptyForm: SlideForm = {
  title: "",
  description: "",
  altText: "",
  buttonText: "",
  linkUrl: "",
  sortOrder: "0",
  isActive: false,
  startsAt: "",
  endsAt: "",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-2 focus:ring-[#6C7EEA]/10";

const labelClass = "text-sm font-semibold text-[#344054]";

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString();
}

function getErrorMessage(result: unknown, fallback: string) {
  if (
    result &&
    typeof result === "object" &&
    "message" in result &&
    typeof result.message === "string"
  ) {
    return result.message;
  }

  return fallback;
}

export function HeroSlideManager() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);

  const [form, setForm] = useState<SlideForm>(emptyForm);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  // --------------------------------------------------
  // LOAD HERO SLIDES
  // --------------------------------------------------

  const loadSlides = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/homepage/slides", {
        method: "GET",
        cache: "no-store",
      });

      const result: ApiResponse<HeroSlide[]> = await response.json();

      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(
          getErrorMessage(result, "Failed to load homepage slides.")
        );
      }

      setSlides(
        [...result.data].sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load homepage slides."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSlides();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadSlides]);

  // --------------------------------------------------
  // IMAGE PREVIEW
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedImage) {
      const timer = window.setTimeout(() => {
        setImagePreview("");
      }, 0);

      return () => window.clearTimeout(timer);
    }

    const objectUrl = URL.createObjectURL(selectedImage);
    const timer = window.setTimeout(() => {
      setImagePreview(objectUrl);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedImage]);

  // --------------------------------------------------
  // FORM HELPERS
  // --------------------------------------------------

  function updateField<K extends keyof SlideForm>(
    field: K,
    value: SlideForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openCreateForm() {
    setEditingSlide(null);
    setForm(emptyForm);
    setSelectedImage(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  }

  function openEditForm(slide: HeroSlide) {
    setEditingSlide(slide);

    setForm({
      title: slide.title,
      description: slide.description ?? "",
      altText: slide.altText ?? "",
      buttonText: slide.buttonText ?? "",
      linkUrl: slide.linkUrl ?? "",
      sortOrder: String(slide.sortOrder),
      isActive: slide.isActive,
      startsAt: toLocalDateTime(slide.startsAt),
      endsAt: toLocalDateTime(slide.endsAt),
    });

    setSelectedImage(null);
    setError("");
    setSuccess("");
    setIsFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setIsFormOpen(false);
    setEditingSlide(null);
    setForm(emptyForm);
    setSelectedImage(null);
    setError("");
  }

  // --------------------------------------------------
  // CREATE / UPDATE HERO SLIDE
  // --------------------------------------------------

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Please provide a title for the hero slide.");
      return;
    }

    if (!editingSlide && !selectedImage) {
      setError("Please select an image for the hero slide.");
      return;
    }

    if (
      form.buttonText.trim() &&
      !form.linkUrl.trim()
    ) {
      setError("A button link is required when button text is provided.");
      return;
    }

    if (
      form.startsAt &&
      form.endsAt &&
      new Date(form.endsAt).getTime() <=
      new Date(form.startsAt).getTime()
    ) {
      setError("The ending date must be later than the starting date.");
      return;
    }

    const sortOrder = Number(form.sortOrder);

    if (!Number.isSafeInteger(sortOrder) || sortOrder < 0) {
      setError("Sort order must be a non-negative whole number.");
      return;
    }

    const formData = new FormData();

    formData.append("title", form.title.trim());
    formData.append("description", form.description);
    formData.append("altText", form.altText);
    formData.append("buttonText", form.buttonText);
    formData.append("linkUrl", form.linkUrl);
    formData.append("sortOrder", String(sortOrder));
    formData.append("isActive", String(form.isActive));
    formData.append("startsAt", form.startsAt);
    formData.append("endsAt", form.endsAt);

    if (selectedImage) {
      formData.append("image", selectedImage);
    }

    setSaving(true);

    try {
      const endpoint = editingSlide
        ? `/api/homepage/slides/${encodeURIComponent(editingSlide.id)}`
        : "/api/homepage/slides";

      const response = await fetch(endpoint, {
        method: editingSlide ? "PATCH" : "POST",
        body: formData,
      });

      const result: ApiResponse<HeroSlide> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(
            result,
            editingSlide
              ? "Failed to update hero slide."
              : "Failed to create hero slide."
          )
        );
      }

      setSuccess(
        editingSlide
          ? "Hero slide updated successfully."
          : "Hero slide created successfully."
      );

      setIsFormOpen(false);
      setEditingSlide(null);
      setForm(emptyForm);
      setSelectedImage(null);

      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving the slide."
      );
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // DELETE HERO SLIDE
  // --------------------------------------------------

  async function handleDelete(slide: HeroSlide) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${slide.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(slide.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/homepage/slides/${encodeURIComponent(slide.id)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Failed to delete hero slide.")
        );
      }

      setSuccess("Hero slide deleted successfully.");

      await loadSlides();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete hero slide."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6C7EEA]">
            Homepage content
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#172033] sm:text-3xl">
            Hero slides
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#667085]">
            Manage the images and messages displayed in the Engineering Hub
            homepage carousel.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#6C7EEA] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#596BD6]"
        >
          + Add hero slide
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#EAECF0] bg-white p-5">
          <p className="text-sm text-[#667085]">Total slides</p>
          <p className="mt-2 text-3xl font-bold text-[#172033]">
            {slides.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAECF0] bg-white p-5">
          <p className="text-sm text-[#667085]">Active slides</p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {slides.filter((slide) => slide.isActive).length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#EAECF0] bg-white p-5">
          <p className="text-sm text-[#667085]">Inactive slides</p>
          <p className="mt-2 text-3xl font-bold text-[#667085]">
            {slides.filter((slide) => !slide.isActive).length}
          </p>
        </div>
      </div>

      {/* Slide list */}
      <section className="rounded-2xl border border-[#EAECF0] bg-white">
        <div className="flex items-center justify-between border-b border-[#EAECF0] px-5 py-4">
          <div>
            <h2 className="font-semibold text-[#172033]">
              Homepage carousel
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Slides are ordered by their display order.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSlides()}
            disabled={loading}
            className="rounded-lg border border-[#EAECF0] px-3 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 p-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-[#F2F4F7]"
              />
            ))}
          </div>
        ) : slides.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-2xl text-[#6C7EEA]">
              +
            </div>

            <h3 className="mt-4 font-semibold text-[#172033]">
              No hero slides yet
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#667085]">
              Create your first hero slide to start managing the homepage
              carousel.
            </p>

            <button
              type="button"
              onClick={openCreateForm}
              className="mt-5 rounded-xl bg-[#6C7EEA] px-5 py-3 text-sm font-semibold text-white hover:bg-[#596BD6]"
            >
              Create first slide
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EAECF0]">
            {slides.map((slide) => (
              <article
                key={slide.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-[#F2F4F7] sm:w-44">
                  <Image
                    src={slide.imageUrl}
                    alt={slide.altText || slide.title}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, 176px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#172033]">
                      {slide.title}
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${slide.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                        }`}
                    >
                      {slide.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {slide.description && (
                    <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#667085]">
                      {slide.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#667085]">
                    <span>Order: {slide.sortOrder}</span>
                    <span>Starts: {formatDate(slide.startsAt)}</span>
                    <span>Ends: {formatDate(slide.endsAt)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2 sm:flex-col">
                  <button
                    type="button"
                    onClick={() => openEditForm(slide)}
                    className="rounded-lg border border-[#D0D5DD] px-4 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(slide)}
                    disabled={deletingId === slide.id}
                    className="rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === slide.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Create / edit form */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#101828]/60 p-4 sm:p-8">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAECF0] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#172033]">
                  {editingSlide ? "Edit hero slide" : "Create hero slide"}
                </h2>

                <p className="mt-1 text-xs text-[#667085]">
                  Configure the content displayed on the homepage.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-lg px-3 py-2 text-xl text-[#667085] hover:bg-[#F2F4F7] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {/* Image */}
              <div>
                <label className={labelClass} htmlFor="hero-image">
                  Hero image {!editingSlide && "*"}
                </label>

                <div className="mt-2 grid gap-4 sm:grid-cols-[1fr_180px]">
                  <div>
                    <input
                      id="hero-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) =>
                        setSelectedImage(event.target.files?.[0] ?? null)
                      }
                      className={inputClass}
                    />

                    <p className="mt-2 text-xs leading-5 text-[#667085]">
                      Supported formats: JPEG, PNG and WebP. Leave this empty
                      when editing if you want to keep the existing image.
                    </p>
                  </div>

                  <div className="relative h-28 overflow-hidden rounded-xl border border-[#EAECF0] bg-[#F2F4F7]">
                    {imagePreview || editingSlide?.imageUrl ? (
                      <Image
                        src={imagePreview || editingSlide?.imageUrl || ""}
                        alt="Hero slide preview"
                        fill
                        unoptimized
                        sizes="180px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#98A2B3]">
                        Image preview
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Text content */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="hero-title">
                    Slide title *
                  </label>

                  <input
                    id="hero-title"
                    required
                    maxLength={200}
                    className={inputClass}
                    placeholder="e.g. Learn. Connect. Build."
                    value={form.title}
                    onChange={(event) =>
                      updateField("title", event.target.value)
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="hero-description">
                    Description
                  </label>

                  <textarea
                    id="hero-description"
                    rows={3}
                    className={inputClass}
                    placeholder="Describe what visitors should know..."
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="hero-alt">
                    Image alternative text
                  </label>

                  <input
                    id="hero-alt"
                    className={inputClass}
                    placeholder="Describe the image for accessibility"
                    value={form.altText}
                    onChange={(event) =>
                      updateField("altText", event.target.value)
                    }
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="hero-button">
                    Button text
                  </label>

                  <input
                    id="hero-button"
                    className={inputClass}
                    placeholder="e.g. Explore Engineering"
                    value={form.buttonText}
                    onChange={(event) =>
                      updateField("buttonText", event.target.value)
                    }
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="hero-link">
                    Button link
                  </label>

                  <input
                    id="hero-link"
                    className={inputClass}
                    placeholder="https://example.com or /marketplace"
                    value={form.linkUrl}
                    onChange={(event) =>
                      updateField("linkUrl", event.target.value)
                    }
                  />
                </div>
              </div>

              {/* Display settings */}
              <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
                <h3 className="font-semibold text-[#172033]">
                  Display settings
                </h3>

                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="hero-order">
                      Display order
                    </label>

                    <input
                      id="hero-order"
                      type="number"
                      min="0"
                      step="1"
                      required
                      className={inputClass}
                      value={form.sortOrder}
                      onChange={(event) =>
                        updateField("sortOrder", event.target.value)
                      }
                    />

                    <p className="mt-1 text-xs text-[#667085]">
                      Lower numbers appear first.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 sm:pt-7">
                    <input
                      id="hero-active"
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        updateField("isActive", event.target.checked)
                      }
                      className="h-4 w-4 rounded border-gray-300 text-[#6C7EEA] focus:ring-[#6C7EEA]"
                    />

                    <label
                      htmlFor="hero-active"
                      className="text-sm font-semibold text-[#344054]"
                    >
                      Make this slide active
                    </label>
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="hero-start">
                      Start displaying
                    </label>

                    <input
                      id="hero-start"
                      type="datetime-local"
                      className={inputClass}
                      value={form.startsAt}
                      onChange={(event) =>
                        updateField("startsAt", event.target.value)
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="hero-end">
                      Stop displaying
                    </label>

                    <input
                      id="hero-end"
                      type="datetime-local"
                      className={inputClass}
                      value={form.endsAt}
                      onChange={(event) =>
                        updateField("endsAt", event.target.value)
                      }
                    />
                  </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-[#667085]">
                  A slide is publicly displayed only when it is active and
                  within its scheduled dates. Leave the dates empty for no
                  scheduling restriction.
                </p>
              </div>

              {/* Form error */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#EAECF0] pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#6C7EEA] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#596BD6] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingSlide
                      ? "Save changes"
                      : "Create slide"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
