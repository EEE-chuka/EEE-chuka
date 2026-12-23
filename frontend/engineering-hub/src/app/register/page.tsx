

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getPostAuthDestination } from "@/lib/api/auth/redirect-after-auth";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Moon,
  Sun,
  ArrowRight,
  Loader2,
} from "lucide-react";

import { registerSchema } from "@/features/auth/schemas/register.schema";

type RegisterErrors = {
  name?: string;
  email?: string;
  password?: string;
};

export default function RegisterPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    setErrorMessage("");
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);

    const formValues = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    };

    // Validate using the shared Zod schema.
    const validation = registerSchema.safeParse(formValues);

    if (!validation.success) {
      const errors: RegisterErrors = {};

      for (const issue of validation.error.issues) {
        const field = issue.path[0] as keyof RegisterErrors;

        if (!errors[field]) {
          errors[field] = issue.message;
        }
      }

      setFieldErrors(errors);
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error?.message ||
            data.message ||
            "Registration failed. Please try again."
        );
      }

      // The BFF has set the HTTP-only authentication cookie.
      const destination = await getPostAuthDestination();

      router.replace(destination);
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-5 py-8 transition-colors duration-300 ${
        darkMode
          ? "bg-[#101426] text-white"
          : "bg-[#eaf0ff] text-[#101b42]"
      }`}
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute -left-36 -top-36 h-[340px] w-[340px] rounded-full border-2 border-white/80 shadow-[0_15px_45px_rgba(52,115,255,0.22)] sm:h-[430px] sm:w-[430px]" />

      <div className="pointer-events-none absolute -right-32 top-[15%] h-48 w-48 rounded-full border border-white/80 shadow-[0_10px_45px_rgba(52,115,255,0.18)] sm:h-64 sm:w-64" />

      <div className="pointer-events-none absolute -bottom-36 -left-32 h-80 w-80 rounded-full border-2 border-white/80 shadow-[0_0_50px_rgba(52,115,255,0.2)] sm:h-[420px] sm:w-[420px]" />

      <div className="pointer-events-none absolute -bottom-36 -right-40 h-80 w-80 rounded-full border border-white/80 shadow-[0_0_60px_rgba(52,115,255,0.2)] sm:h-[450px] sm:w-[450px]" />

      {/* Theme toggle */}
      <button
        type="button"
        onClick={() => setDarkMode(!darkMode)}
        aria-label="Toggle theme"
        className={`absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 shadow-[0_8px_25px_rgba(40,70,150,0.15)] backdrop-blur-xl transition sm:right-8 sm:top-8 sm:h-12 sm:w-12 ${
          darkMode ? "bg-white/10" : "bg-white/60"
        }`}
      >
        {darkMode ? (
          <Sun size={20} className="text-yellow-300" />
        ) : (
          <Moon size={20} className="text-[#101b42]" />
        )}
      </button>

      {/* Registration composition */}
      <div className="relative z-10 flex w-full max-w-[360px] flex-col items-center">

        {/* Heading */}
        <header className="mb-5 w-full text-center sm:mb-6">
          <h1
            className={`text-[32px] font-extrabold leading-tight tracking-tight sm:text-[36px] ${
              darkMode ? "text-white" : "text-[#101b42]"
            }`}
          >
            Create Account
          </h1>

          <p
            className={`mt-2 text-[10px] font-medium tracking-[0.28em] sm:text-xs ${
              darkMode ? "text-blue-200/70" : "text-[#58688f]"
            }`}
          >
            JOIN THE ENGINEERING HUB
          </p>
        </header>

        {/* Registration card */}
        <section
          className={`w-full rounded-[26px] border p-5 backdrop-blur-2xl sm:rounded-[30px] sm:p-6 ${
            darkMode
              ? "border-white/15 bg-white/[0.07] shadow-[0_20px_60px_rgba(0,0,0,0.3)]"
              : "border-white/80 bg-white/35 shadow-[0_20px_55px_rgba(65,105,180,0.17),inset_0_2px_10px_rgba(255,255,255,0.8)]"
          }`}
        >
          <form className="space-y-4" onSubmit={handleRegister}>

            {/* Full name */}
            <div className="relative">
              <UserRound
                size={19}
                strokeWidth={2.2}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#60749e]"
              />

              <input
                type="text"
                name="name"
                placeholder="Full Name"
                autoComplete="name"
                required
                disabled={isLoading}
                aria-invalid={!!fieldErrors.name}
                className={`h-[50px] w-full rounded-xl border border-white/90 pl-12 pr-3 text-[13px] outline-none backdrop-blur-xl transition placeholder:text-[#8290ae] focus:border-blue-400 focus:ring-4 focus:ring-blue-400/15 disabled:opacity-60 ${
                  darkMode
                    ? "bg-white/10 text-white"
                    : "bg-white/40 text-[#101b42] shadow-[0_6px_16px_rgba(55,90,160,0.09),inset_0_2px_6px_rgba(255,255,255,0.9)]"
                }`}
              />

              {fieldErrors.name && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-red-500">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="relative">
              <Mail
                size={19}
                strokeWidth={2.2}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#60749e]"
              />

              <input
                type="email"
                name="email"
                placeholder="Email Address"
                autoComplete="email"
                required
                disabled={isLoading}
                aria-invalid={!!fieldErrors.email}
                className={`h-[50px] w-full rounded-xl border border-white/90 pl-12 pr-3 text-[13px] outline-none backdrop-blur-xl transition placeholder:text-[#8290ae] focus:border-blue-400 focus:ring-4 focus:ring-blue-400/15 disabled:opacity-60 ${
                  darkMode
                    ? "bg-white/10 text-white"
                    : "bg-white/40 text-[#101b42] shadow-[0_6px_16px_rgba(55,90,160,0.09),inset_0_2px_6px_rgba(255,255,255,0.9)]"
                }`}
              />

              {fieldErrors.email && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-red-500">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="relative">
              <LockKeyhole
                size={19}
                strokeWidth={2.2}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#60749e]"
              />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create Password"
                autoComplete="new-password"
                required
                disabled={isLoading}
                aria-invalid={!!fieldErrors.password}
                className={`h-[50px] w-full rounded-xl border border-white/90 pl-12 pr-11 text-[13px] outline-none backdrop-blur-xl transition placeholder:text-[#8290ae] focus:border-blue-400 focus:ring-4 focus:ring-blue-400/15 disabled:opacity-60 ${
                  darkMode
                    ? "bg-white/10 text-white"
                    : "bg-white/40 text-[#101b42] shadow-[0_6px_16px_rgba(55,90,160,0.09),inset_0_2px_6px_rgba(255,255,255,0.9)]"
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={isLoading}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#60749e] transition hover:text-[#292469]"
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>

              {fieldErrors.password && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-red-500">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Password guidance */}
            <p
              className={`-mt-1 pl-2 text-[10px] ${
                darkMode ? "text-blue-100/60" : "text-[#7180a0]"
              }`}
            >
              Password must contain at least 8 characters.
            </p>

            {/* Backend error */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-300/70 bg-red-100/70 px-3 py-2.5 text-xs font-medium text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {/* Register button */}
            <button
              type="submit"
              disabled={isLoading}
              className="group relative flex h-[53px] w-full items-center justify-center rounded-full border border-white/80 bg-gradient-to-r from-blue-500 via-blue-700 to-indigo-700 text-sm font-bold text-white shadow-[0_10px_24px_rgba(37,99,235,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_15px_30px_rgba(37,99,235,0.45)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  Creating account...
                </span>
              ) : (
                <>
                  Create Account

                  <span className="absolute right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition group-hover:translate-x-1 group-hover:bg-white/25">
                    <ArrowRight size={21} />
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Login link */}
          <p
            className={`mt-5 text-center text-[11px] sm:text-xs ${
              darkMode ? "text-blue-100/70" : "text-[#526489]"
            }`}
          >
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-blue-600 hover:underline"
            >
              Login here
            </Link>
          </p>
        </section>

        {/* Footer */}
        <footer className="mt-6 text-center">
          <p
            className={`text-[9px] font-bold tracking-[0.24em] sm:text-[10px] ${
              darkMode ? "text-blue-200/60" : "text-[#53658b]"
            }`}
          >
            LEARN <span className="mx-1">•</span>
            INNOVATE <span className="mx-1">•</span>
            ENGINEER
          </p>

          <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-[#292469]" />

          <p className="mt-2 text-[9px] font-semibold tracking-[0.2em] text-[#68799d]">
            CHUKA UNIVERSITY
          </p>
        </footer>
      </div>
    </main>
  );
}