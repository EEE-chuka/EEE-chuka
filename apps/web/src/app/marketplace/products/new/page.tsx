"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError, getAuthToken } from "@/lib/api/client";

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

type ProductForm = {
  name: string;
  description: string;
  price: string;
  category: string;
  whatsappNumber: string;
};

type CreateProductResponse = {
  success: boolean;
  data?: unknown;
  message?: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#E9DED0] bg-white px-4 py-3 text-sm text-[#211A15] outline-none transition placeholder:text-[#A59A8D] focus:border-[#FF6115] focus:ring-2 focus:ring-[#FF6115]/15";

const labelClass = "text-sm font-semibold text-[#211A15]";

export default function NewProductPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProductForm>({
    name: "",
    description: "",
    price: "",
    category: "ELECTRONICS",
    whatsappNumber: "",
  });

  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    setIsAuthenticated(Boolean(getAuthToken()));
    setCheckingAuth(false);
  }, []);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  function updateField(field: keyof ProductForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setNotice(null);
  }

  function handleImageSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!selectedFiles.length) return;

    const nextImages = [...images];

    for (const file of selectedFiles) {
      if (!file.type.startsWith("image/")) {
        setNotice({
          type: "error",
          message: `${file.name} is not a supported image file.`,
        });
        continue;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setNotice({
          type: "error",
          message: `${file.name} exceeds the 5 MB image limit.`,
        });
        continue;
      }

      if (nextImages.length >= MAX_IMAGES) {
        setNotice({
          type: "error",
          message: "You can upload a maximum of five images.",
        });
        break;
      }

      nextImages.push(file);
    }

    setImages(nextImages);
    setErrors((current) => ({ ...current, images: "" }));
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
  }

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};

    if (!form.name.trim()) {
      nextErrors.name = "Enter a product name.";
    } else if (form.name.trim().length > 100) {
      nextErrors.name = "Use 100 characters or fewer.";
    }

    const description = form.description.trim();

    if (description.length > 0 && description.length < 3) {
      nextErrors.description =
        "If provided, the description must be at least 3 characters.";
    }

    const price = Number(form.price);
    if (!form.price.trim() || !Number.isFinite(price) || price <= 0) {
      nextErrors.price = "Enter a price greater than zero.";
    }

    if (!CATEGORIES.some((item) => item.value === form.category)) {
      nextErrors.category = "Choose a valid category.";
    }

    const phone = form.whatsappNumber.replace(/[\s()-]/g, "");
    if (!/^\+?\d{10,15}$/.test(phone)) {
      nextErrors.whatsappNumber =
        "Enter a valid WhatsApp number, including country code if needed.";
    }

    if (images.length > MAX_IMAGES) {
      nextErrors.images = "You can upload a maximum of five images.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (!isAuthenticated) {
      setNotice({
        type: "error",
        message: "Please log in before creating a product listing.",
      });
      return;
    }

    if (!validate()) return;

    const body = new FormData();
    body.append("name", form.name.trim());
    const description = form.description.trim();

    if (description) {
      body.append("description", description);
    }
    body.append("price", String(Number(form.price)));
    body.append("category", form.category);
    body.append("whatsappNumber", form.whatsappNumber.trim());

    images.forEach((image) => body.append("images", image));

    setIsSubmitting(true);

    try {
      const response = await apiClient<CreateProductResponse>(
        "/marketplace/products",
        {
          method: "POST",
          body,
        },
      );

      setNotice({
        type: "success",
        message:
          response.message ??
          "The product request was accepted. Check the listing and payment status before assuming it is published.",
      });

      // Do not automatically redirect or claim publication:
      // the backend may require a listing payment first.
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setIsAuthenticated(false);
        setNotice({
          type: "error",
          message: "Your session may have expired. Please log in again.",
        });
      } else if (error instanceof ApiError && error.status === 403) {
        setNotice({
          type: "error",
          message: "Your account is not allowed to create this listing.",
        });
      } else {
        setNotice({
          type: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not create the listing. Please try again.",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-[#FFFCF4] px-5 py-20">
        <p className="text-center text-sm text-[#75685D]">
          Checking your session...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFFCF4] px-4 py-10 text-[#211A15] sm:px-6 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#75685D] transition hover:text-[#FF6115]"
        >
          <span aria-hidden="true">←</span>
          Back to Marketplace
        </Link>

        <header className="mt-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6115]">
            Seller workspace
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
            List something <span className="text-[#FF6115]">great.</span>
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#75685D] sm:text-base">
            Share your product with the Engineering Hub community. Add clear
            details and photos so buyers know what you offer.
          </p>
        </header>

        {!isAuthenticated && (
          <section className="mt-8 rounded-2xl border border-[#E9DED0] bg-white p-5 sm:p-6">
            <h2 className="font-semibold">Log in to sell</h2>
            <p className="mt-2 text-sm leading-6 text-[#75685D]">
              You can prepare the form below, but you need an authenticated
              account to submit a listing.
            </p>
            <p className="mt-3 text-xs leading-5 text-[#75685D]">
              Connect this button to your existing login route when we confirm
              its URL.
            </p>
          </section>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr]"
        >
          <section className="space-y-6 rounded-3xl border border-[#E9DED0] bg-white p-5 shadow-sm sm:p-8">
            <div>
              <h2 className="text-lg font-bold">Product information</h2>
              <p className="mt-1 text-sm text-[#75685D]">
                Tell buyers exactly what you're offering.
              </p>
            </div>

            <div>
              <label htmlFor="product-name" className={labelClass}>
                Product name
              </label>
              <input
                id="product-name"
                className={inputClass}
                placeholder="e.g. ESP32 development board"
                value={form.name}
                maxLength={100}
                onChange={(event) => updateField("name", event.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="mt-2 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="product-description" className={labelClass}>
                Description{" "}
                <span className="font-normal text-[#75685D]">(Optional)</span>
              </label>
              <textarea
                id="product-description"
                className={`${inputClass} min-h-36 resize-y`}
                placeholder="Describe the condition, features, and anything a buyer should know..."
                value={form.description}
                rows={5}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                aria-invalid={Boolean(errors.description)}
              />
              <p className="mt-2 text-xs leading-5 text-[#75685D]">
                Add details to help buyers understand your product. If you
                provide a description, use at least 3 characters.
              </p>

              {errors.description && (
                <p className="mt-2 text-sm text-red-600">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="product-price" className={labelClass}>
                  Selling price
                </label>
                <div className="mt-2 flex overflow-hidden rounded-xl border border-[#E9DED0] bg-white focus-within:border-[#FF6115] focus-within:ring-2 focus-within:ring-[#FF6115]/15">
                  <span className="flex items-center border-r border-[#E9DED0] bg-[#F8F3EA] px-3 text-sm font-semibold">
                    KSh
                  </span>
                  <input
                    id="product-price"
                    className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="1500"
                    value={form.price}
                    onChange={(event) =>
                      updateField("price", event.target.value)
                    }
                    aria-invalid={Boolean(errors.price)}
                  />
                </div>
                {errors.price && (
                  <p className="mt-2 text-sm text-red-600">{errors.price}</p>
                )}
              </div>

              <div>
                <label htmlFor="product-category" className={labelClass}>
                  Category
                </label>
                <select
                  id="product-category"
                  className={inputClass}
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-2 text-sm text-red-600">{errors.category}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="whatsapp-number" className={labelClass}>
                WhatsApp number
              </label>
              <input
                id="whatsapp-number"
                className={inputClass}
                type="tel"
                autoComplete="tel"
                placeholder="e.g. +254712345678"
                value={form.whatsappNumber}
                onChange={(event) =>
                  updateField("whatsappNumber", event.target.value)
                }
                aria-invalid={Boolean(errors.whatsappNumber)}
              />
              <p className="mt-2 text-xs leading-5 text-[#75685D]">
                Buyers can use this number to contact you about the product.
              </p>
              {errors.whatsappNumber && (
                <p className="mt-2 text-sm text-red-600">
                  {errors.whatsappNumber}
                </p>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-[#E9DED0] bg-white p-5 shadow-sm sm:p-7">
              <div>
                <h2 className="text-lg font-bold">Product photos</h2>
                <p className="mt-1 text-sm leading-6 text-[#75685D]">
                  Add up to five images. Use clear photos that show the item
                  accurately.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImageSelection}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={images.length >= MAX_IMAGES}
                className="mt-5 flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E9DED0] bg-[#FFFCF4] px-4 py-6 text-center transition hover:border-[#FF6115] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="text-2xl text-[#FF6115]" aria-hidden="true">
                  +
                </span>
                <span className="mt-2 text-sm font-semibold">
                  Choose images
                </span>
                <span className="mt-1 text-xs text-[#75685D]">
                  {images.length} of {MAX_IMAGES} selected · 5 MB max each
                </span>
              </button>

              {previews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {previews.map((src, index) => (
                    <div
                      key={`${images[index].name}-${index}`}
                      className="relative overflow-hidden rounded-xl border border-[#E9DED0] bg-[#F8F3EA]"
                    >
                      <img
                        src={src}
                        alt={`Product preview ${index + 1}`}
                        className="h-32 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute right-2 top-2 rounded-full bg-[#211A15]/85 px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#211A15]"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {errors.images && (
                <p className="mt-3 text-sm text-red-600">{errors.images}</p>
              )}

              <p className="mt-4 text-xs leading-5 text-[#75685D]">
                The backend remains responsible for enforcing its own file
                types, size limits, and upload rules.
              </p>
            </section>

            <section className="rounded-3xl border border-[#F5D3C1] bg-[#FFF1E8] p-5 sm:p-7">
              <h2 className="font-bold">Before you publish</h2>
              <p className="mt-2 text-sm leading-6 text-[#75685D]">
                Submitting a listing may require an M-Pesa payment. Your product
                is not considered published until the backend confirms the
                required payment and listing status.
              </p>
            </section>

            {notice && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 text-sm leading-6 ${
                  notice.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {notice.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !isAuthenticated}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6115] px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Submitting listing..." : "Submit listing"}
            </button>

            {!isAuthenticated && (
              <p className="text-center text-xs leading-5 text-[#75685D]">
                Log in to enable listing submission.
              </p>
            )}
          </aside>
        </form>
      </div>
    </main>
  );
}
