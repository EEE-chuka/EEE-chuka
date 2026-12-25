"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

type Availability = {
  classListId: string;
  classTimetableEnabled: boolean;
  catTimetableEnabled: boolean;
  examTimetableEnabled: boolean;
  examCardsEnabled: boolean;
};

type SettingKey = Exclude<keyof Availability, "classListId">;

const SETTINGS: {
  key: SettingKey;
  title: string;
  description: string;
}[] = [
  {
    key: "classTimetableEnabled",
    title: "Class timetable",
    description: "Allow students in this class to view the published weekly class schedule.",
  },
  {
    key: "catTimetableEnabled",
    title: "CAT timetable",
    description: "Allow students in this class to view published continuous assessment tests.",
  },
  {
    key: "examTimetableEnabled",
    title: "Examination timetable",
    description: "Allow students in this class to view end-semester and supplementary examinations.",
  },
  {
    key: "examCardsEnabled",
    title: "Exam-card service",
    description: "Allow students in this class to upload, view and download their exam cards.",
  },
];

export default function ClassAvailabilityPage() {
  const { classData, isLoading: classLoading } = useClassRep();
  const [settings, setSettings] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async (signal?: AbortSignal) => {
    if (!classData?.id) return;
    try {
      setLoading(true);
      setError("");
      const response = await fetch(
        `/api/academics/availability/${encodeURIComponent(classData.id)}`,
        { cache: "no-store", signal }
      );
      const result = await response.json();
      if (signal?.aborted) return;
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load availability settings.");
      }
      setSettings(result.data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Unable to load availability settings.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [classData]);

  useEffect(() => {
    if (classLoading || !classData?.id || !classData.isMainRepresentative) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => loadSettings(controller.signal));
    return () => controller.abort();
  }, [classLoading, classData, loadSettings]);

  function changeSetting(key: SettingKey, value: boolean) {
    setSettings((current) => current ? { ...current, [key]: value } : current);
    setSuccess("");
  }

  async function saveSettings() {
    if (!classData?.id || !settings) return;
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      const response = await fetch(
        `/api/academics/availability/${encodeURIComponent(classData.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classTimetableEnabled: settings.classTimetableEnabled,
            catTimetableEnabled: settings.catTimetableEnabled,
            examTimetableEnabled: settings.examTimetableEnabled,
            examCardsEnabled: settings.examCardsEnabled,
          }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save availability settings.");
      }
      setSettings(result.data);
      setSuccess("Availability settings saved. Students will now see the services enabled for this class.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save availability settings.");
    } finally {
      setSaving(false);
    }
  }

  const isMainRepresentative = Boolean(classData?.isMainRepresentative);

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Academic Availability"
      description="Control which academic services are visible to your class"
      userName="Class Representative"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
            CLASS MANAGEMENT
          </p>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
            Student service availability
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Choose which services students in {classData?.programme.name ?? "your class"} can access.
            Each setting applies only to this class. Services remain unavailable until you enable them.
          </p>
        </header>

        {classLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
            Loading class availability…
          </div>
        ) : !isMainRepresentative ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-800">Access restricted</h2>
            <p className="mt-2 text-sm text-slate-600">
              Only the assigned main Class Representative can change these settings.
            </p>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
            Loading class availability…
          </div>
        ) : error && !settings ? (
          <div className="rounded-2xl border border-red-100 bg-white p-6">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" onClick={() => void loadSettings()} className="mt-4 rounded-lg bg-[#292469] px-4 py-2 text-sm font-semibold text-white">
              Try again
            </button>
          </div>
        ) : settings ? (
          <>
            <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white">
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2 className="text-sm font-bold text-[#292469]">Available services</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enabling a service makes it available to students in this class. It does not publish content that has not been created.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {SETTINGS.map((item) => (
                  <label key={item.key} className="flex cursor-pointer items-start justify-between gap-5 px-5 py-5 sm:px-6">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800">{item.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={settings[item.key]}
                      onChange={(event) => changeSetting(item.key, event.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#7651B7]"
                    />
                  </label>
                ))}
              </div>
            </section>

            {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {success && <p role="status" className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">{success}</p>}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => void loadSettings()}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
              >
                Discard changes
              </button>
              <button
                type="button"
                onClick={() => void saveSettings()}
                disabled={saving}
                className="rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40368D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save availability"}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
