"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiClient, getAuthToken } from "@/lib/api/client";

const categories = [
{ value: "ELECTRONICS", label: "Electronics" },
{ value: "ACCESSORIES", label: "Accessories" },
{ value: "BOOKS", label: "Books" },
{ value: "SERVICES", label: "Services" },
{ value: "OTHER", label: "Other" },
];

type CreatedProduct = {
id: string;
name: string;
price: number | string;
};

type CreateProductResponse = {
success: boolean;
data: CreatedProduct;
};

export default function SellProductPage() {
const router = useRouter();

const [name, setName] = useState("");
const [description, setDescription] = useState("");
const [price, setPrice] = useState("");
const [category, setCategory] = useState("ELECTRONICS");
const [whatsappNumber, setWhatsappNumber] = useState("");
const [images, setImages] = useState<File[]>([]);
const [imageError, setImageError] = useState("");
const [error, setError] = useState("");
const [success, setSuccess] = useState("");
const [submitting, setSubmitting] = useState(false);

function handleImages(files: FileList | null) {
setImageError("");
setError("");

if (!files) return;

const selectedFiles = Array.from(files);
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

if (selectedFiles.length > 5) {
  setImageError("You can upload a maximum of 5 images.");
  return;
}

const invalidFile = selectedFiles.find(
  (file) => !allowedTypes.includes(file.type),
);

if (invalidFile) {
  setImageError("Only JPG, PNG, and WebP images are supported.");
  return;
}

const oversizedFile = selectedFiles.find(
  (file) => file.size > 5 * 1024 * 1024,
);

if (oversizedFile) {
  setImageError("Each image must be 5 MB or smaller.");
  return;
}

setImages(selectedFiles);

}

async function handleSubmit(event: FormEvent<HTMLFormElement>) {
event.preventDefault();

setError("");
setSuccess("");

if (!getAuthToken()) {
  setError(
    "You need to log in before listing a product. Log in, then return to this page.",
  );
  return;
}

if (images.length === 0) {
  setImageError("Please upload at least one product image.");
  return;
}

const normalizedPhone = whatsappNumber.trim().replace(/[\s()-]/g, "");

if (!/^\+?[1-9]\d{7,14}$/.test(normalizedPhone)) {
  setError(
    "Enter a valid WhatsApp number with country code, for example +254712345678.",
  );
  return;
}

if (name.trim().length < 3) {
  setError("The product name must contain at least 3 characters.");
  return;
}

if (description.trim().length < 10) {
  setError("Please provide a description of at least 10 characters.");
  return;
}

const numericPrice = Number(price);

if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
  setError("Enter a valid price greater than zero.");
  return;
}

const formData = new FormData();
formData.append("name", name.trim());
formData.append("description", description.trim());
formData.append("price", String(numericPrice));
formData.append("category", category);
formData.append("whatsappNumber", normalizedPhone);

images.forEach((image) => {
  formData.append("images", image);
});

try {
  setSubmitting(true);

  const response = await apiClient<CreateProductResponse>(
    "/marketplace/products",
    {
      method: "POST",
      body: formData,
    },
  );

  setSuccess(
    `"${response.data.name}" was submitted successfully. Redirecting to the Marketplace...`,
  );

  window.setTimeout(() => {
    router.push("/marketplace");
    router.refresh();
  }, 1800);
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "We couldn't list your product. Please try again.",
  );
} finally {
  setSubmitting(false);
}

}

return (
<main className="min-h-screen bg-[#F7F8FC] text-slate-900">
{/* Violet hero */}
<section className="relative isolate overflow-hidden bg-[#211B67] text-white">
<div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#211B67] via-[#29258F] to-[#6C7EEA]" />

    <div className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />
    <div className="absolute -bottom-32 left-1/3 -z-10 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" />

    <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
      <Link
        href="/marketplace"
        className="inline-flex items-center gap-2 text-sm font-semibold text-violet-100 transition hover:text-white"
      >
        <span aria-hidden="true">←</span>
        Back to Marketplace
      </Link>

      <div className="mt-10 max-w-3xl">
        <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
          Seller centre
        </span>

        <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Turn your products
          <span className="block text-cyan-300">
            into opportunities.
          </span>
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-8 text-violet-100 sm:text-lg">
          Have engineering components, electronics, books, tools, or
          services to offer? List them on the Engineering Hub Marketplace
          and make it easier for fellow students to find what they need.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3 text-sm font-medium text-violet-100">
        <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">
          Upload up to 5 images
        </span>
        <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">
          Set your own price
        </span>
        <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2">
          Receive enquiries on WhatsApp
        </span>
      </div>
    </div>
  </section>

  {/* Listing form */}
  <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-violet-700">
            Product information
          </p>
          <h2 className="mt-2 text-2xl font-black sm:text-3xl">
            List a product
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Complete the details below. Fields marked with * are required.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7 p-6 sm:p-8">
          <div>
            <label
              htmlFor="product-name"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              Product name *
            </label>
            <input
              id="product-name"
              name="name"
              required
              minLength={3}
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. ESP32 development board"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </div>

          <div>
            <label
              htmlFor="product-description"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              Product description *
            </label>
            <textarea
              id="product-description"
              name="description"
              required
              minLength={10}
              maxLength={3000}
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the condition, specifications, features, or services offered..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
            <p className="mt-2 text-right text-xs text-slate-400">
              {description.length}/3000 characters
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-price"
                className="mb-2 block text-sm font-bold text-slate-800"
              >
                Price (KSh) *
              </label>
              <div className="flex overflow-hidden rounded-xl border border-slate-200 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-600">
                  KSh
                </span>
                <input
                  id="product-price"
                  name="price"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="1500"
                  className="min-w-0 flex-1 px-4 py-3.5 outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="mb-2 block text-sm font-bold text-slate-800"
              >
                Category *
              </label>
              <select
                id="product-category"
                name="category"
                required
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              >
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="whatsapp-number"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              WhatsApp number *
            </label>
            <input
              id="whatsapp-number"
              name="whatsappNumber"
              type="tel"
              required
              value={whatsappNumber}
              onChange={(event) => setWhatsappNumber(event.target.value)}
              placeholder="+254712345678"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Include the country code so interested buyers can contact you.
            </p>
          </div>

          <div>
            <div className="mb-3">
              <label
                htmlFor="product-images"
                className="block text-sm font-bold text-slate-800"
              >
                Product images *
              </label>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Upload 1–5 clear photos. JPG, PNG, or WebP; maximum 5 MB
                per image.
              </p>
            </div>

            <label
              htmlFor="product-images"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/60 px-5 py-9 text-center transition hover:border-violet-400 hover:bg-violet-50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-2xl text-violet-700">
                ↑
              </span>
              <span className="mt-3 font-bold text-slate-800">
                Choose product images
              </span>
              <span className="mt-1 text-sm text-slate-500">
                Select up to 5 files from your device
              </span>

              <input
                id="product-images"
                name="images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                required={images.length === 0}
                onChange={(event) => handleImages(event.target.files)}
                className="sr-only"
              />
            </label>

            {imageError && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-600">
                {imageError}
              </p>
            )}

            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image, index) => (
                  <div
                    key={`${image.name}-${image.lastModified}`}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="relative aspect-square bg-slate-100">
                      <Image
                        src={URL.createObjectURL(image)}
                        alt={`Selected product image ${index + 1}`}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                    <div className="p-3">
                      <p className="truncate text-xs font-semibold text-slate-700">
                        {image.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {(image.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(error || success) && (
            <div
              role={error ? "alert" : "status"}
              className={`rounded-xl border p-4 text-sm leading-6 ${
                error
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {error || success}

              {error.includes("log in") && (
                <div className="mt-3">
                  <Link
                    href="/login"
                    className="inline-flex rounded-lg bg-violet-700 px-4 py-2 font-bold text-white hover:bg-violet-800"
                  >
                    Go to login
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-between">
            <Link
              href="/marketplace"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-violet-700 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Listing product..." : "List my product"}
            </button>
          </div>

          <p className="text-xs leading-5 text-slate-400">
            By listing a product, you confirm that the information and
            images you provide are accurate and that you have permission
            to offer the item or service.
          </p>
        </form>
      </div>

      {/* Sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#211B67] via-[#29258F] to-[#6C7EEA] p-6 text-white shadow-lg">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
            ✓
          </div>

          <h2 className="mt-5 text-xl font-black">
            Tips for a good listing
          </h2>

          <ul className="mt-5 space-y-4 text-sm leading-6 text-violet-100">
            <li className="flex gap-3">
              <span className="font-black text-cyan-300">01</span>
              <span>Use a clear name that buyers can easily search for.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-black text-cyan-300">02</span>
              <span>Describe the item&apos;s condition and important specifications.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-black text-cyan-300">03</span>
              <span>Upload bright, clear images of the actual product.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-black text-cyan-300">04</span>
              <span>Set a fair price and provide a working WhatsApp number.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="font-extrabold text-slate-900">
            What can you list?
          </h3>

          <div className="mt-4 space-y-3 text-sm text-slate-600">
            {[
              "Electronic components",
              "Engineering tools",
              "Books and learning materials",
              "Accessories and equipment",
              "Technical services",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-black text-violet-700">
                  ✓
                </span>
                {item}
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-sm leading-6 text-slate-500">
              Looking for something instead?
            </p>
            <Link
              href="/marketplace"
              className="mt-3 inline-flex font-bold text-violet-700 hover:text-violet-900"
            >
              Browse Marketplace →
            </Link>
          </div>
        </div>
      </aside>
    </div>
  </section>
</main>

);
}