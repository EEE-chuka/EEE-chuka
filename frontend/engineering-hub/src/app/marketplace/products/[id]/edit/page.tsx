"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/marketplace-client";

const CATEGORIES = [
  { value: "MERCHANDISE", label: "Merchandise" },
  { value: "ELECTRONICS", label: "Electronics" },
  { value: "ACCESSORIES", label: "Accessories" },
  { value: "BOOKS", label: "Books" },
  { value: "SERVICES", label: "Services" },
  { value: "OTHER", label: "Other" },
] as const;

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ProductCategory = (typeof CATEGORIES)[number]["value"];

type ProductImage =
  | string
  | {
    url?: string;
    secure_url?: string;
    secureUrl?: string;
    imageUrl?: string;
    image_url?: string;
  };

type Product = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  category: ProductCategory;
  whatsappNumber: string;
  images?: ProductImage[] | null;
};

type ProductResponse = {
  success?: boolean;
  message?: string;
  data?: Product | { product?: Product };
};

type ProductForm = {
  name: string;
  description: string;
  price: string;
  category: ProductCategory;
  whatsappNumber: string;
};

const initialForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  category: "OTHER",
  whatsappNumber: "",
};

function getImageUrl(image: ProductImage): string {
  if (typeof image === "string") return image;

  return (
    image.url ??
    image.secure_url ??
    image.secureUrl ??
    image.imageUrl ??
    image.image_url ??
    ""
  );
}

function isSupportedImage(file: File): boolean {
  return ALLOWED_IMAGE_TYPES.includes(file.type);
}

const fieldClass =
  "w-full rounded-xl border border-[#E9DED0] bg-white px-4 py-3 outline-none transition focus:border-[#FF6115] focus:ring-2 focus:ring-[#FF6115]/15";

function EditProductContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params.id;

  const [form, setForm] = useState<ProductForm>(initialForm);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const urls = selectedImages.map((file) => URL.createObjectURL(file));

    // Keep preview URLs in sync with the selected files.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedImages]);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient<ProductResponse>(
        `/marketplace/products/${encodeURIComponent(productId)}`,
      );

      if (response.success === false) {
        throw new Error(response.message || "Could not load this product.");
      }

      const responseData = response.data;

      const product: Product | undefined =
        responseData && "name" in responseData
          ? responseData
          : responseData?.product;

      if (!product) {
        setError("The product information was not returned.");
        return;
      }

      setForm({
        name: product.name ?? "",
        description: product.description ?? "",
        price: String(product.price ?? ""),
        category: product.category ?? "OTHER",
        whatsappNumber: product.whatsappNumber ?? "",
      });

      const imageUrls = (product.images ?? [])
        .map(getImageUrl)
        .filter((url) => url.length > 0);

      setExistingImages(imageUrls);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(
          "/auth/login?next=" +
          encodeURIComponent(`/marketplace/products/${productId}/edit`),
        );
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to load this product.",
      );
    } finally {
      setLoading(false);
    }
  }, [productId, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProduct();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadProduct]);

  function updateField<K extends keyof ProductForm>(
    field: K,
    value: ProductForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setSuccess("");
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (files.length === 0) return;

    setError("");
    setSuccess("");

    if (files.length + selectedImages.length > MAX_IMAGES) {
      setError(
        `You can select up to ${MAX_IMAGES} new images per update. ` +
        `You have already selected ${selectedImages.length}.`,
      );
      return;
    }

    const unsupported = files.find((file) => !isSupportedImage(file));

    if (unsupported) {
      setError("Only JPEG, PNG, and WebP images are supported.");
      return;
    }

    const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE);

    if (oversized) {
      setError("Each image must be 5 MB or smaller.");
      return;
    }

    setSelectedImages((current) => [...current, ...files]);
  }

  function removeSelectedImage(index: number) {
    setSelectedImages((current) =>
      current.filter((_, imageIndex) => imageIndex !== index),
    );
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const name = form.name.trim();
    const description = form.description.trim();
    const price = Number(form.price);
    const whatsappNumber = form.whatsappNumber.trim();

    if (name.length < 3 || name.length > 100) {
      setError("Product name must be between 3 and 100 characters.");
      return;
    }

    if (
      (description.length > 0 && description.length < 3) ||
      description.length > 3000
    ) {
      setError(
        "If provided, the description must be between 3 and 3,000 characters.",
      );
      return;
    }

    if (!Number.isFinite(price) || price <= 0 || price > 100000000) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    if (!/^\+?[1-9]\d{7,14}$/.test(whatsappNumber)) {
      setError(
        "Enter a valid WhatsApp number with country code, for example +254712345678.",
      );
      return;
    }

    setSaving(true);

    try {
      const endpoint = `/marketplace/products/${encodeURIComponent(productId)}`;

      if (selectedImages.length > 0) {
        const body = new FormData();

        body.append("name", name);
        if (description) body.append("description", description);
        body.append("price", String(price));
        body.append("category", form.category);
        body.append("whatsappNumber", whatsappNumber);

        selectedImages.forEach((file) => {
          body.append("images", file);
        });

        await apiClient<ProductResponse>(endpoint, {
          method: "PATCH",
          body,
        });
      } else {
        await apiClient<ProductResponse>(endpoint, {
          method: "PATCH",
          body: JSON.stringify({
            name,
            description,
            price,
            category: form.category,
            whatsappNumber,
          }),
        });
      }

      setSuccess("Your product changes have been saved.");

      window.setTimeout(() => {
        router.push("/marketplace/my-products");
      }, 900);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(
          "/auth/login?next=" +
          encodeURIComponent(`/marketplace/products/${productId}/edit`),
        );
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your changes. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FFFCF4] px-4 py-10 text-[#211A15] sm:px-6 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/marketplace/my-products"
          className="text-sm font-semibold text-[#75685D] transition hover:text-[#FF6115]"
        >
          ← Back to My Products
        </Link>

        <header className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6115]">
            Seller workspace
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Edit product
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#75685D]">
            Update your listing details and manage its images.
          </p>
        </header>

        {loading ? (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-[#E9DED0] bg-white p-10 text-center"
          >
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E9DED0] border-t-[#FF6115]" />
            <p className="mt-4 text-sm text-[#75685D]">
              Loading product details...
            </p>
          </div>
        ) : error && !form.name ? (
          <section
            role="alert"
            className="mt-8 rounded-2xl border border-red-200 bg-white p-6"
          >
            <h2 className="font-bold">Unable to open this product</h2>
            <p className="mt-2 text-sm leading-6 text-[#75685D]">{error}</p>
            <button
              type="button"
              onClick={() => void loadProduct()}
              className="mt-5 rounded-xl bg-[#FF6115] px-4 py-3 text-sm font-bold text-white hover:bg-[#E94F08]"
            >
              Try again
            </button>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6 rounded-3xl border border-[#E9DED0] bg-white p-5 shadow-sm sm:p-8"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
              >
                {success}
              </div>
            )}

            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-bold">Product images</h2>
                <p className="mt-1 text-sm leading-6 text-[#75685D]">
                  View your current images and select new ones to upload. JPEG,
                  PNG, and WebP are supported, up to 5 MB per image.
                </p>
              </div>

              {existingImages.length > 0 ? (
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Current images</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {existingImages.map((url, index) => (
                      <div
                        key={`${url}-${index}`}
                        className="overflow-hidden rounded-xl border border-[#E9DED0] bg-[#FFFCF4]"
                      >
                        <Image
                          src={url}
                          alt={`Current product image ${index + 1}`}
                          width={480}
                          height={144}
                          unoptimized
                          className="h-36 w-full object-cover"
                        />
                        <p className="px-3 py-2 text-xs text-[#75685D]">
                          Current image {index + 1}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[#E9DED0] p-4 text-sm text-[#75685D]">
                  No current images were returned by the product API.
                </p>
              )}

              <div>
                <label
                  htmlFor="images"
                  className="mb-2 block text-sm font-semibold"
                >
                  Select new images
                </label>
                <input
                  id="images"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageSelection}
                  className="block w-full rounded-xl border border-[#E9DED0] p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-[#FFF0E8] file:px-4 file:py-2 file:font-semibold file:text-[#C94408] hover:file:bg-[#FFE4D6]"
                />
                <p className="mt-2 text-xs leading-5 text-[#75685D]">
                  Select up to {MAX_IMAGES} new images per update. Existing
                  images are displayed separately.
                </p>
              </div>

              {selectedImages.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">
                      New image previews
                    </h3>
                    <span className="text-xs text-[#75685D]">
                      {selectedImages.length}/{MAX_IMAGES} selected
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedImages.map((file, index) => (
                      <div
                        key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                        className="overflow-hidden rounded-xl border border-[#E9DED0] bg-white"
                      >
                        {previewUrls[index] && (
                          <Image
                            src={previewUrls[index]}
                            alt={`Preview of ${file.name}`}
                            width={480}
                            height={144}
                            unoptimized
                            className="h-36 w-full object-cover"
                          />
                        )}
                        <div className="space-y-2 p-3">
                          <p
                            className="truncate text-xs font-medium"
                            title={file.name}
                          >
                            {file.name}
                          </p>
                          <p className="text-xs text-[#75685D]">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                          <button
                            type="button"
                            onClick={() => removeSelectedImage(index)}
                            className="text-xs font-semibold text-red-700 hover:text-red-900"
                          >
                            Remove selection
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="border-t border-[#E9DED0]" />

            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-semibold"
              >
                Product name
              </label>
              <input
                id="name"
                required
                minLength={3}
                maxLength={100}
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-semibold"
              >
                Description{" "}
                <span className="font-normal text-[#75685D]">(Optional)</span>
              </label>

              <textarea
                id="description"
                maxLength={3000}
                rows={5}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                className={`${fieldClass} resize-y`}
                placeholder="Describe the product for potential buyers..."
              />

              <p className="mt-1 text-xs text-[#75685D]">
                {form.description.length}/3000 characters. Leave blank if you
                do not want to provide a description.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="price"
                  className="mb-2 block text-sm font-semibold"
                >
                  Price (KES)
                </label>
                <input
                  id="price"
                  required
                  type="number"
                  min="0.01"
                  max="100000000"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => updateField("price", event.target.value)}
                  className={fieldClass}
                />
              </div>

              <div>
                <label
                  htmlFor="category"
                  className="mb-2 block text-sm font-semibold"
                >
                  Category
                </label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value as ProductCategory,
                    )
                  }
                  className={fieldClass}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="whatsappNumber"
                className="mb-2 block text-sm font-semibold"
              >
                WhatsApp number
              </label>
              <input
                id="whatsappNumber"
                required
                type="tel"
                autoComplete="tel"
                placeholder="+254712345678"
                value={form.whatsappNumber}
                onChange={(event) =>
                  updateField("whatsappNumber", event.target.value)
                }
                className={fieldClass}
              />
              <p className="mt-2 text-xs leading-5 text-[#75685D]">
                Include your country code so buyers can contact you.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#E9DED0] pt-6 sm:flex-row sm:justify-end">
              <Link
                href="/marketplace/my-products"
                className="inline-flex items-center justify-center rounded-xl border border-[#E9DED0] px-5 py-3 text-sm font-semibold transition hover:bg-[#F8F3EA]"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center rounded-xl bg-[#FF6115] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving changes..." : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default function EditProductPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FFFCF4] px-4 py-10 text-[#211A15] sm:px-6 sm:py-14">
          <div className="mx-auto max-w-3xl rounded-2xl border border-[#E9DED0] bg-white p-10 text-center text-sm text-[#75685D]">
            Loading product editor…
          </div>
        </main>
      }
    >
      <EditProductContent />
    </Suspense>
  );
}
