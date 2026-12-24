
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Settings,
  Store,
  Clock,
  MessageCircle,
  Megaphone,
  Wrench,
  RefreshCw,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type SettingKey =
  | "marketplace.advertisement_fee"
  | "marketplace.listing_duration_days"
  | "marketplace.inquiry_unlock_fee"
  | "elections.advertisement_fee"
  | "platform.maintenance_mode";

type SettingValue = number | boolean;

type SystemSetting = {
  key: SettingKey;
  value: SettingValue;
  description: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    message?: string;
  };
};

type SettingConfig = {
  key: SettingKey;
  title: string;
  description: string;
  category: string;
  icon: typeof Store;
  type: "number" | "boolean";
  unit?: string;
};

const SETTING_CONFIGS: SettingConfig[] = [
  {
    key: "marketplace.advertisement_fee",
    title: "Product advertisement fee",
    description:
      "The amount sellers pay to publish a product on the marketplace.",
    category: "Marketplace",
    icon: Store,
    type: "number",
    unit: "KES",
  },
  {
    key: "marketplace.listing_duration_days",
    title: "Product listing duration",
    description:
      "The number of days a published marketplace product remains active.",
    category: "Marketplace",
    icon: Clock,
    type: "number",
    unit: "Days",
  },
  {
    key: "marketplace.inquiry_unlock_fee",
    title: "Inquiry contact unlock fee",
    description:
      "The amount a seller pays to unlock a buyer's private contact details.",
    category: "Marketplace",
    icon: MessageCircle,
    type: "number",
    unit: "KES",
  },
  {
    key: "elections.advertisement_fee",
    title: "Election advertisement fee",
    description:
      "The configurable fee for publishing an election candidate advertisement.",
    category: "Elections",
    icon: Megaphone,
    type: "number",
    unit: "KES",
  },
  {
    key: "platform.maintenance_mode",
    title: "Platform maintenance mode",
    description:
      "Controls whether the platform maintenance mode is enabled.",
    category: "Platform",
    icon: Wrench,
    type: "boolean",
  },
];

const DEFAULT_VALUES: Record<SettingKey, SettingValue> = {
  "marketplace.advertisement_fee": 50,
  "marketplace.listing_duration_days": 7,
  "marketplace.inquiry_unlock_fee": 10,
  "elections.advertisement_fee": 50,
  "platform.maintenance_mode": false,
};

export default function SystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [values, setValues] =
    useState<Record<SettingKey, SettingValue>>(DEFAULT_VALUES);

  const [reasons, setReasons] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<SettingKey | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/settings", {
        cache: "no-store",
      });

      const result: ApiResponse<SystemSetting[]> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
          result.message ||
          "Unable to load system settings."
        );
      }

      const records = Array.isArray(result.data)
        ? result.data
        : [];

      setSettings(records);

      setValues((current) => {
        const next = { ...current };

        for (const setting of records) {
          next[setting.key] = setting.value;
        }

        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load system settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer the initial request so its state updates run outside the effect body.
    const timeoutId = window.setTimeout(() => {
      void loadSettings();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadSettings]);

  function updateValue(key: SettingKey, value: SettingValue) {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateReason(key: SettingKey, reason: string) {
    setReasons((current) => ({
      ...current,
      [key]: reason,
    }));
  }

  async function saveSetting(config: SettingConfig) {
    try {
      setSavingKey(config.key);
      setError("");
      setSuccess("");

      const value = values[config.key];

      if (config.type === "number") {
        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value <= 0
        ) {
          throw new Error(
            `${config.title} must be a positive number.`
          );
        }

        if (
          config.key === "marketplace.listing_duration_days" &&
          !Number.isInteger(value)
        ) {
          throw new Error(
            "Product listing duration must be a whole number of days."
          );
        }
      }

      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key: config.key,
          value,
          reason: reasons[config.key]?.trim() || undefined,
        }),
      });

      const result: ApiResponse<SystemSetting> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
          result.message ||
          `Unable to update ${config.title}.`
        );
      }

      setSuccess(`${config.title} updated successfully.`);

      updateReason(config.key, "");

      await loadSettings();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update setting."
      );
    } finally {
      setSavingKey(null);
    }
  }

  function getSettingUpdatedAt(key: SettingKey) {
    return settings.find((setting) => setting.key === key)?.updatedAt;
  }

  const marketplaceSettings = SETTING_CONFIGS.filter(
    (setting) => setting.category === "Marketplace"
  );

  const electionSettings = SETTING_CONFIGS.filter(
    (setting) => setting.category === "Elections"
  );

  const platformSettings = SETTING_CONFIGS.filter(
    (setting) => setting.category === "Platform"
  );

  function renderSetting(config: SettingConfig) {
    const Icon = config.icon;
    const value = values[config.key];
    const isSaving = savingKey === config.key;
    const updatedAt = getSettingUpdatedAt(config.key);

    return (
      <article
        key={config.key}
        className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-[#F0ECFA] p-3 text-[#51418D]">
            <Icon size={21} />
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-[#292469]">
              {config.title}
            </h3>

            <p className="mt-1 text-sm leading-6 text-gray-500">
              {config.description}
            </p>
          </div>
        </div>

        {config.type === "number" ? (
          <div className="mt-5">
            <label
              htmlFor={config.key}
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500"
            >
              New value ({config.unit})
            </label>

            <div className="relative">
              <input
                id={config.key}
                type="number"
                min="0.01"
                step={
                  config.key === "marketplace.listing_duration_days"
                    ? "1"
                    : "0.01"
                }
                value={typeof value === "number" ? value : ""}
                onChange={(event) =>
                  updateValue(
                    config.key,
                    event.target.value === ""
                      ? 0
                      : Number(event.target.value)
                  )
                }
                disabled={isSaving || loading}
                className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 pr-20 text-lg font-bold text-[#292469] outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15 disabled:opacity-50"
              />

              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                {config.unit}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-[#E9E3F5] bg-[#FCFBFE] p-4">
            <div>
              <p className="text-sm font-semibold text-gray-700">
                Maintenance status
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {value ? "Maintenance mode is enabled." : "Maintenance mode is disabled."}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={value === true}
              disabled={isSaving || loading}
              onClick={() =>
                updateValue(config.key, !(value === true))
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${value
                  ? "bg-[#51418D]"
                  : "bg-gray-300"
                } disabled:opacity-50`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${value ? "left-6" : "left-1"
                  }`}
              />
            </button>
          </div>
        )}

        <div className="mt-4">
          <label
            htmlFor={`reason-${config.key}`}
            className="mb-2 block text-xs font-semibold text-gray-600"
          >
            Reason for change (optional)
          </label>

          <textarea
            id={`reason-${config.key}`}
            value={reasons[config.key] ?? ""}
            onChange={(event) =>
              updateReason(config.key, event.target.value)
            }
            maxLength={500}
            rows={2}
            placeholder="Explain why this setting is being changed..."
            disabled={isSaving || loading}
            className="w-full resize-none rounded-xl border border-gray-200 bg-[#FCFBFE] px-3 py-2.5 text-sm outline-none focus:border-[#9274D5] disabled:opacity-50"
          />

          <p className="mt-1 text-right text-[11px] text-gray-400">
            {(reasons[config.key] ?? "").length}/500
          </p>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#F0EDF5] pt-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-gray-400">
            {updatedAt
              ? `Last updated ${new Date(updatedAt).toLocaleString()}`
              : "Waiting for setting data"}
          </p>

          <button
            type="button"
            onClick={() => void saveSetting(config)}
            disabled={loading || isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}

            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="System Settings"
      description="Configure platform fees and operational settings."
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Platform configuration
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              System Settings
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              Configure marketplace charges, election advertising fees and
              platform maintenance.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSettings()}
            disabled={loading || savingKey !== null}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCD5ED] bg-white px-4 py-3 text-sm font-semibold text-[#51418D] transition hover:bg-[#F7F5FB] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh settings
          </button>
        </section>

        {/* Notifications */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {/* Information */}
        <section className="flex items-start gap-3 rounded-2xl border border-[#E9E3F5] bg-white p-5">
          <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
            <ShieldCheck size={21} />
          </span>

          <div>
            <h2 className="font-bold text-[#292469]">
              Configuration and audit history
            </h2>

            <p className="mt-1 text-sm leading-6 text-gray-500">
              Changes are recorded by the backend with the previous value,
              new value, administrator and optional reason. Only a Super
              Administrator can change maintenance mode.
            </p>
          </div>
        </section>

        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E9E3F5] bg-white p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading system settings...
          </div>
        ) : (
          <>
            {/* Marketplace */}
            <section className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Store size={19} className="text-[#51418D]" />
                  <h2 className="text-lg font-bold text-[#292469]">
                    Marketplace settings
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Configure product publishing and inquiry fees.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {marketplaceSettings.map(renderSetting)}
              </div>
            </section>

            {/* Elections */}
            <section className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Megaphone size={19} className="text-[#51418D]" />
                  <h2 className="text-lg font-bold text-[#292469]">
                    Election settings
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Configure candidate advertisement charges.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {electionSettings.map(renderSetting)}
              </div>
            </section>

            {/* Platform */}
            <section className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Settings size={19} className="text-[#51418D]" />
                  <h2 className="text-lg font-bold text-[#292469]">
                    Platform settings
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Configure platform-wide operational behaviour.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {platformSettings.map(renderSetting)}
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
