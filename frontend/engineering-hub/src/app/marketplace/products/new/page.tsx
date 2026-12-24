
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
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

type ProductForm = {
  name: string;
  description: string;
  price: string;
  category: string;
  whatsappNumber: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

type PaymentState =
  | "idle"
  | "initiating"
  | "pending"
  | "unknown"
  | "confirmed"
  | "failed";

type AccountGate =
  | "checking"
  | "ready"
  | "login"
  | "email"
  | "saving"
  | "error";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#E9DED0] bg-white px-4 py-3 text-sm text-[#211A15] outline-none transition placeholder:text-[#A59A8D] focus:border-[#FF6115] focus:ring-2 focus:ring-[#FF6115]/15";

const labelClass = "text-sm font-semibold text-[#211A15]";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractProductId(response: ApiResponse): string | null {
  const data = isRecord(response.data) ? response.data : null;
  const product = isRecord(data?.product) ? data.product : null;
  const id = product?.id ?? data?.id ?? data?.productId;

  return typeof id === "string" || typeof id === "number"
    ? String(id)
    : null;
}

function extractPaymentStatus(response: ApiResponse): string | null {
  const data = isRecord(response.data) ? response.data : null;
  const payment = isRecord(data?.payment) ? data.payment : null;
  const status = payment?.status ?? data?.status ?? data?.paymentStatus;

  return typeof status === "string" ? status.toUpperCase() : null;
}

function extractProductStatus(response: ApiResponse): string | null {
  const data = isRecord(response.data) ? response.data : null;
  const product = isRecord(data?.product) ? data.product : null;
  const status = product?.status ?? data?.productStatus;

  return typeof status === "string" ? status.toUpperCase() : null;
}

function extractAdvertisementFee(
  response: ApiResponse,
): { amount: number; durationDays: number } | null {
  const data = isRecord(response.data) ? response.data : null;
  const fee = isRecord(data?.advertisementFee)
    ? data.advertisementFee
    : null;

  const amount = Number(fee?.amount);
  const durationDays = Number(fee?.durationDays);

  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(durationDays) ||
    durationDays <= 0
  ) {
    return null;
  }

  return { amount, durationDays };
}

function normalizeKenyanMobile(value: string): string | null {
  const phone = value.replace(/[\s()-]/g, "");

  if (/^0[17]\d{8}$/.test(phone)) {
    return `254${phone.slice(1)}`;
  }

  if (/^\+?254[17]\d{8}$/.test(phone)) {
    return phone.replace(/^\+/, "");
  }

  return null;
}

function normalizeWhatsAppNumber(value: string): string {
  const phone = value.replace(/[\s()-]/g, "");

  if (/^0[17]\d{8}$/.test(phone)) {
    return `+254${phone.slice(1)}`;
  }

  if (/^254[17]\d{8}$/.test(phone)) {
    return `+${phone}`;
  }

  if (/^\+?254[17]\d{8}$/.test(phone)) {
    return phone.startsWith("+") ? phone : `+${phone}`;
  }

  if (/^\+[1-9]\d{9,14}$/.test(phone)) {
    return phone;
  }

  if (/^[1-9]\d{9,14}$/.test(phone)) {
    return `+${phone}`;
  }

  return phone;
}

function validateWhatsAppNumber(value: string): boolean {
  const phone = value.replace(/[\s()-]/g, "");

  return (
    /^0[17]\d{8}$/.test(phone) ||
    /^254[17]\d{8}$/.test(phone) ||
    /^\+?254[17]\d{8}$/.test(phone) ||
    /^\+[1-9]\d{9,14}$/.test(phone) ||
    /^[1-9]\d{9,14}$/.test(phone)
  );
}

export default function NewProductPage() {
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [accountGate, setAccountGate] = useState<AccountGate>("checking");
  const [sellerEmail, setSellerEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [gateError, setGateError] = useState("");

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);

  const [listingFee, setListingFee] = useState<number | null>(null);
  const [listingDurationDays, setListingDurationDays] = useState<number | null>(
    null,
  );

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    // Keep preview URLs in sync with the selected files.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  useEffect(() => {
    let active = true;

    async function checkSellerAccount() {
      try {
        const response = await apiClient<ApiResponse>("/auth/me");

        if (!active) return;

        const account = isRecord(response.data) ? response.data : null;
        const email = account?.email;

        if (typeof email === "string" && email.trim()) {
          setSellerEmail(email);
          setAccountGate("ready");
        } else {
          setAccountGate("email");
        }
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          setAccountGate("login");
        } else {
          setGateError(
            error instanceof Error
              ? error.message
              : "Unable to check your account.",
          );
          setAccountGate("error");
        }
      }
    }

    checkSellerAccount();

    return () => {
      active = false;
    };
  }, []);

  async function saveSellerEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError("");

    const normalizedEmail = sellerEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setAccountGate("saving");

    try {
      const response = await apiClient<ApiResponse>("/auth/email", {
        method: "PATCH",
        body: JSON.stringify({ email: normalizedEmail }),
      });

      if (response.success === false) {
        throw new Error(
          response.message || "Unable to save your email address.",
        );
      }

      setSellerEmail(normalizedEmail);
      setAccountGate("ready");
    } catch (error) {
      setEmailError(
        error instanceof Error
          ? error.message
          : "Unable to save your email address.",
      );
      setAccountGate("email");
    }
  }

  function updateField(field: keyof ProductForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setNotice(null);
  }

  function handleImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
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

    if (!validateWhatsAppNumber(form.whatsappNumber)) {
      nextErrors.whatsappNumber =
        "Enter a valid number, e.g. +254712345678 or 0712345678.";
    }

    if (images.length === 0) {
      nextErrors.images = "Upload at least one product image.";
    } else if (images.length > MAX_IMAGES) {
      nextErrors.images = "You can upload a maximum of five images.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (accountGate !== "ready") {
      setNotice({
        type: "error",
        message: "Complete the account check before submitting your listing.",
      });
      return;
    }

    if (!validate()) return;

    const body = new FormData();

    body.append("name", form.name.trim());

    const description = form.description.trim();
    if (description) body.append("description", description);

    body.append("price", String(Number(form.price)));
    body.append("category", form.category);
    body.append(
      "whatsappNumber",
      normalizeWhatsAppNumber(form.whatsappNumber),
    );

    images.forEach((image) => body.append("images", image));

    setIsSubmitting(true);

    try {
      const response = await apiClient<ApiResponse>(
        "/marketplace/products",
        {
          method: "POST",
          body,
        },
      );

      if (response.success === false) {
        throw new Error(response.message || "The listing request failed.");
      }

      const productId = extractProductId(response);

      if (!productId) {
        setNotice({
          type: "error",
          message:
            "The server response did not contain a recognized product ID. Check My Listings before submitting again to avoid creating a duplicate.",
        });
        return;
      }

      const advertisementFee = extractAdvertisementFee(response);

      setListingFee(advertisementFee?.amount ?? null);
      setListingDurationDays(advertisementFee?.durationDays ?? null);

      setCreatedProductId(productId);
      setPaymentState("idle");
      setPaymentPhone("");
      setPaymentMessage("");

      setNotice({
        type: "success",
        message:
          "Your listing has been created. Continue to the payment step below if a listing fee is required.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setAccountGate("login");
      } else if (
        error instanceof ApiError &&
        error.status === 400 &&
        error.message.toLowerCase().includes("email")
      ) {
        setAccountGate("email");
        setEmailError("An email address is required before posting.");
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

  async function initiateListingPayment() {
    if (!createdProductId) return;

    if (listingFee === null) {
      setPaymentMessage(
        "The listing fee could not be confirmed from the server response. Check My Listings before continuing.",
      );
      return;
    }

    const phoneNumber = normalizeKenyanMobile(paymentPhone);

    if (!phoneNumber) {
      setPaymentMessage(
        "Enter a valid Kenyan mobile number, such as 0712345678 or 254712345678.",
      );
      return;
    }

    if (
      paymentState === "initiating" ||
      paymentState === "confirmed" ||
      paymentState === "unknown"
    ) {
      return;
    }

    if (paymentState === "pending") {
      setPaymentMessage(
        "Check the existing payment status before requesting another payment prompt.",
      );
      return;
    }

    setPaymentState("initiating");
    setPaymentMessage("");

    try {
      const response = await apiClient<ApiResponse>(
        `/marketplace/products/${encodeURIComponent(createdProductId)}/payments/stk-push`,
        {
          method: "POST",
          body: JSON.stringify({ phoneNumber }),
        },
      );

      if (response.success === false) {
        throw new Error(
          response.message || "The payment request was rejected.",
        );
      }

      const paymentData = isRecord(response.data) ? response.data : null;

      setPaymentState("pending");
      setPaymentMessage(
        (typeof paymentData?.message === "string" &&
          paymentData.message) ||
        response.message ||
        "Payment prompt requested. Complete the M-Pesa prompt on your phone, then check the payment status.",
      );
    } catch (error) {
      setPaymentState("unknown");
      setPaymentMessage(
        error instanceof Error
          ? `${error.message} Check payment status before trying again.`
          : "The payment request outcome is uncertain. Check payment status before trying again.",
      );
    }
  }

  async function checkListingPaymentStatus() {
    if (!createdProductId || isCheckingPayment) return;

    setIsCheckingPayment(true);
    setPaymentMessage("");

    try {
      const response = await apiClient<ApiResponse>(
        `/marketplace/products/${encodeURIComponent(createdProductId)}/payments/status`,
      );

      if (response.success === false) {
        throw new Error(response.message || "Could not check payment status.");
      }

      const status = extractPaymentStatus(response);
      const productStatus = extractProductStatus(response);

      if (status === "CONFIRMED") {
        setPaymentState("confirmed");

        setPaymentMessage(
          productStatus === "PUBLISHED"
            ? "Payment is confirmed and your listing has been published."
            : `Payment is confirmed. Your listing status is ${productStatus ?? "not yet available"}. Publication may still require review.`,
        );
      } else if (
        status === "FAILED" ||
        status === "CANCELLED" ||
        status === "CANCELED" ||
        status === "REJECTED"
      ) {
        setPaymentState("failed");

        setPaymentMessage(
          "The payment was not completed. You may retry after the previous request is no longer pending.",
        );
      } else {
        setPaymentState("pending");

        setPaymentMessage(
          `Payment status: ${status ?? "unknown"}; listing status: ${productStatus ?? "unknown"}. Complete the M-Pesa prompt if it is still open, then check again. Do not retry while payment is pending or uncertain.`,
        );
      }
    } catch (error) {
      setPaymentMessage(
        error instanceof Error
          ? error.message
          : "Could not check payment status. Please try again.",
      );
    } finally {
      setIsCheckingPayment(false);
    }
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

        <form
          onSubmit={handleSubmit}
          className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr]"
        >
          <section className="space-y-6 rounded-3xl border border-[#E9DED0] bg-white p-5 shadow-sm sm:p-8">
            <div>
              <h2 className="text-lg font-bold">Product information</h2>
              <p className="mt-1 text-sm text-[#75685D]">
                Tell buyers exactly what you&apos;re offering.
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
                If provided, the description must contain at least 3
                characters.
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

                <div className="mt-2 flex overflow-hidden rounded-xl border border-[#E9DED0] bg-white focus-within:border-[#FF6115]">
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
                  <p className="mt-2 text-sm text-red-600">
                    {errors.category}
                  </p>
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
              <h2 className="text-lg font-bold">Product photos</h2>

              <p className="mt-1 text-sm leading-6 text-[#75685D]">
                Add up to five images. Use clear photos that show the item
                accurately.
              </p>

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
                      className="relative h-32 overflow-hidden rounded-xl border border-[#E9DED0] bg-[#F8F3EA]"
                    >
                      <Image
                        src={src}
                        alt={`Product preview ${index + 1}`}
                        fill
                        sizes="(max-width: 640px) 50vw, 240px"
                        unoptimized
                        className="object-cover"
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
                The backend enforces its own image upload rules.
              </p>
            </section>

            <section className="rounded-3xl border border-[#F5D3C1] bg-[#FFF1E8] p-5 sm:p-7">
              <h2 className="font-bold">Before you publish</h2>

              <p className="mt-2 text-sm leading-6 text-[#75685D]">
                Your listing may require an M-Pesa payment. Publication
                depends on the status confirmed by the backend and any required
                review.
              </p>
            </section>

            {notice && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 text-sm leading-6 ${notice.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                  }`}
              >
                {notice.message}

                {notice.type === "error" &&
                  notice.message.toLowerCase().includes("log in") && (
                    <Link
                      href={`/auth/login?next=${encodeURIComponent("/marketplace/products/new")}`}
                      className="mt-2 block font-bold underline"
                    >
                      Log in to your account →
                    </Link>
                  )}
              </div>
            )}

            {createdProductId && (
              <section className="rounded-3xl border border-[#E9DED0] bg-white p-5 shadow-sm sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#FF6115]">
                  Step 2
                </p>

                <h2 className="mt-2 text-lg font-bold">Pay listing fee</h2>

                {listingFee !== null ? (
                  <div className="mt-3">
                    <p className="text-2xl font-bold">
                      KSh {listingFee.toLocaleString("en-KE")}
                    </p>

                    {listingDurationDays !== null && (
                      <p className="mt-1 text-sm text-[#75685D]">
                        Listing duration: {listingDurationDays} days
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-amber-800">
                    The backend did not return a valid advertisement fee and
                    listing duration. Check My Listings or contact support
                    before attempting payment.
                  </p>
                )}

                <p className="mt-3 text-sm leading-6 text-[#75685D]">
                  Enter the Kenyan mobile number that should receive the
                  M-Pesa prompt. Complete the prompt on your phone to authorize
                  payment.
                </p>

                <label
                  htmlFor="payment-phone"
                  className={`${labelClass} mt-5 block`}
                >
                  M-Pesa phone number
                </label>

                <input
                  id="payment-phone"
                  className={inputClass}
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 0712345678"
                  value={paymentPhone}
                  onChange={(event) => setPaymentPhone(event.target.value)}
                  disabled={
                    paymentState === "initiating" ||
                    paymentState === "unknown" ||
                    paymentState === "confirmed"
                  }
                />

                <button
                  type="button"
                  onClick={initiateListingPayment}
                  disabled={
                    paymentState === "initiating" ||
                    paymentState === "pending" ||
                    paymentState === "unknown" ||
                    paymentState === "confirmed" ||
                    listingFee === null
                  }
                  className="mt-4 w-full rounded-xl bg-[#FF6115] px-5 py-3 font-bold text-white transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {paymentState === "initiating"
                    ? "Requesting payment..."
                    : paymentState === "confirmed"
                      ? "Payment confirmed"
                      : paymentState === "pending" ||
                        paymentState === "unknown"
                        ? "Payment pending"
                        : paymentState === "failed"
                          ? "Retry payment"
                          : "Pay with M-Pesa"}
                </button>

                {(paymentState === "pending" ||
                  paymentState === "unknown" ||
                  paymentState === "failed") && (
                    <button
                      type="button"
                      onClick={checkListingPaymentStatus}
                      disabled={isCheckingPayment}
                      className="mt-3 w-full rounded-xl border border-[#E9DED0] px-5 py-3 text-sm font-semibold hover:bg-[#FFFCF4] disabled:opacity-50"
                    >
                      {isCheckingPayment
                        ? "Checking status..."
                        : "Check payment status"}
                    </button>
                  )}

                {paymentMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`mt-4 text-sm leading-6 ${paymentState === "confirmed"
                        ? "text-emerald-700"
                        : paymentState === "failed"
                          ? "text-red-700"
                          : "text-[#75685D]"
                      }`}
                  >
                    {paymentMessage}
                  </p>
                )}

                {paymentState === "confirmed" && (
                  <Link
                    href="/marketplace/my-products"
                    className="mt-4 inline-flex text-sm font-semibold text-[#FF6115] hover:underline"
                  >
                    View My Listings →
                  </Link>
                )}
              </section>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting ||
                Boolean(createdProductId) ||
                accountGate !== "ready"
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6115] px-5 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Submitting listing..."
                : createdProductId
                  ? "Listing created"
                  : accountGate === "checking"
                    ? "Checking account..."
                    : "Submit listing"}
            </button>
          </aside>
        </form>
      </div>

      {/* Seller account popup */}
      {accountGate !== "ready" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#211A15]/60 px-4 py-6 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-account-title"
            className="w-full max-w-md rounded-3xl border border-[#E9DED0] bg-white p-6 shadow-2xl sm:p-8"
          >
            {accountGate === "checking" && (
              <div className="py-6 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#F5D3C1] border-t-[#FF6115]" />
                <p className="mt-5 text-sm font-medium text-[#75685D]">
                  Checking your seller account...
                </p>
              </div>
            )}

            {accountGate === "login" && (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF6115]">
                  Seller account
                </p>

                <h2
                  id="seller-account-title"
                  className="mt-3 text-2xl font-bold"
                >
                  Log in to continue
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#75685D]">
                  You need to log in or create an account before you can list
                  a product. After authentication, you will return here to
                  continue.
                </p>

                <Link
                  href={`/auth/login?next=${encodeURIComponent("/marketplace/products/new")}`}
                  className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#FF6115] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08]"
                >
                  Log in
                </Link>

                <Link
                  href={`/auth/register?next=${encodeURIComponent("/marketplace/products/new")}`}
                  className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#E9DED0] px-5 py-3 text-sm font-semibold text-[#211A15] transition hover:bg-[#FFFCF4]"
                >
                  Create an account
                </Link>

                <Link
                  href="/marketplace"
                  className="mt-5 block text-center text-sm font-medium text-[#75685D] hover:text-[#FF6115]"
                >
                  Back to Marketplace
                </Link>
              </>
            )}

            {(accountGate === "email" || accountGate === "saving") && (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF6115]">
                  Seller account
                </p>

                <h2
                  id="seller-account-title"
                  className="mt-3 text-2xl font-bold"
                >
                  Add your email address
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#75685D]">
                  Your account does not have an email address yet. Add one to
                  continue posting your product. You can proceed immediately;
                  email verification is not required at this stage.
                </p>

                <form onSubmit={saveSellerEmail} className="mt-6">
                  <label htmlFor="seller-email" className={labelClass}>
                    Email address
                  </label>

                  <input
                    id="seller-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={sellerEmail}
                    onChange={(event) => {
                      setSellerEmail(event.target.value);
                      setEmailError("");
                    }}
                    placeholder="you@example.com"
                    className={inputClass}
                    disabled={accountGate === "saving"}
                  />

                  {emailError && (
                    <p role="alert" className="mt-2 text-sm text-red-600">
                      {emailError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={accountGate === "saving"}
                    className="mt-5 w-full rounded-xl bg-[#FF6115] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {accountGate === "saving"
                      ? "Saving email..."
                      : "Save email and continue"}
                  </button>
                </form>

                <p className="mt-4 text-center text-xs leading-5 text-[#75685D]">
                  Your email will be saved to your Engineering Hub account.
                </p>
              </>
            )}

            {accountGate === "error" && (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                  Account check failed
                </p>

                <h2
                  id="seller-account-title"
                  className="mt-3 text-2xl font-bold"
                >
                  Unable to check your account
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#75685D]">
                  {gateError}
                </p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-6 w-full rounded-xl bg-[#FF6115] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08]"
                >
                  Try again
                </button>

                <Link
                  href="/marketplace"
                  className="mt-4 block text-center text-sm font-medium text-[#75685D] hover:text-[#FF6115]"
                >
                  Back to Marketplace
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}