import { Suspense } from "react";
import type { Metadata } from "next";
import { CertificateVerificationClient } from "@/features/events/components/certificate-verification-client";

type Props = { params: Promise<{ code: string }> };

export const metadata: Metadata = {
  title: "Certificate Verification | Engineering Hub",
};

async function CertificateVerificationContent({ params }: Props) {
  const { code } = await params;
  return <CertificateVerificationClient code={code} />;
}

function CertificateVerificationFallback() {
  return (
    <main className="min-h-screen bg-[#F0F4F8] px-5 py-12 text-[#102A43] sm:px-8">
      <div className="mx-auto max-w-4xl rounded-3xl border border-[#D9E2EC] bg-white p-12 text-center text-sm text-slate-500">
        Loading certificate verification…
      </div>
    </main>
  );
}

export default function CertificateVerificationPage(props: Props) {
  return (
    <Suspense fallback={<CertificateVerificationFallback />}>
      <CertificateVerificationContent params={props.params} />
    </Suspense>
  );
}
