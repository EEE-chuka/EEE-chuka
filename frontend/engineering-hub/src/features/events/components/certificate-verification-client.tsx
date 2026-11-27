"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, Printer, ShieldAlert } from "lucide-react";
type Certificate = { valid: boolean; certificateNumber: string; status: string; issuedAt: string; participant: string; event: { title: string; startsAt: string; endsAt: string }; revokedAt?: string | null; revocationReason?: string | null };
export function CertificateVerificationClient({ code }: { code: string }) {
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(`/api/content/events/certificates/verify/${encodeURIComponent(code)}`).then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || "Certificate not found.");
      setCertificate(data.data);
    }).catch((e) => setError(e instanceof Error ? e.message : "Verification failed."));
  }, [code]);
  return <main className="min-h-screen bg-[#F0F4F8] px-5 py-12 text-[#102A43] sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E]"><ArrowLeft size={16}/> Events</Link>
      <div className="mt-8 rounded-3xl border border-[#D9E2EC] bg-white p-7 shadow-sm sm:p-12">
        {error ? <div className="py-12 text-center"><ShieldAlert size={42} className="mx-auto text-red-600"/><h1 className="mt-5 text-2xl font-semibold">Certificate not verified</h1><p className="mt-3 text-sm text-slate-500">{error}</p></div> : !certificate ? <p className="py-12 text-center text-sm text-slate-500">Verifying certificate…</p> :
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#0F766E]">Engineering Hub · Chuka University</p>
          <div className="mx-auto mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-[#CBF3EF]">{certificate.valid ? <BadgeCheck size={34} className="text-[#0F766E]"/> : <ShieldAlert size={34} className="text-red-600"/>}</div>
          <p className={`mt-5 text-xs font-bold uppercase tracking-[.18em] ${certificate.valid ? "text-[#0F766E]" : "text-red-600"}`}>{certificate.valid ? "Verified certificate" : "Certificate revoked"}</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">Certificate of Participation</h1>
          <p className="mt-8 text-sm text-[#627D98]">This certifies that</p>
          <p className="mt-3 text-3xl font-semibold text-[#102A43]">{certificate.participant}</p>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#486581]">participated in</p>
          <p className="mt-2 text-xl font-semibold">{certificate.event.title}</p>
          <p className="mt-3 text-sm text-[#627D98]">{new Date(certificate.event.startsAt).toLocaleDateString("en-KE")} – {new Date(certificate.event.endsAt).toLocaleDateString("en-KE")}</p>
          <div className="mx-auto mt-9 max-w-lg border-t border-[#D9E2EC] pt-6 text-xs text-[#627D98]"><p>Certificate number: <strong className="text-[#102A43]">{certificate.certificateNumber}</strong></p><p className="mt-2">Issued: {new Date(certificate.issuedAt).toLocaleDateString("en-KE")}</p>{!certificate.valid && <p className="mt-3 text-red-600">{certificate.revocationReason || "This certificate has been revoked."}</p>}</div>
          {certificate.valid && <button onClick={() => window.print()} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white print:hidden"><Printer size={16}/> Print / Save as PDF</button>}
        </div>}
      </div>
    </div>
    <style jsx global>{`@media print { body { background: white !important; } main { min-height: auto !important; padding: 0 !important; background: white !important; } main > div > a { display: none !important; } main > div > div { border: 0 !important; box-shadow: none !important; } }`}</style>
  </main>;
}
