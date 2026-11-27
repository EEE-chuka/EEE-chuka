import type { Metadata } from "next";
import { CertificateVerificationClient } from "@/features/events/components/certificate-verification-client";
type Props = { params: Promise<{ code: string }> };
export const metadata: Metadata = { title: "Certificate Verification | Engineering Hub" };
export default async function CertificateVerificationPage({ params }: Props) {
  const { code } = await params;
  return <CertificateVerificationClient code={code}/>;
}
