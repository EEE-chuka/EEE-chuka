import ProgrammePage from "@/features/academics/programme-page";

interface ProgrammeRouteProps {
  params: Promise<{
    programmeId: string;
  }>;
}

export default async function Page({
  params,
}: ProgrammeRouteProps) {
  const { programmeId } = await params;

  return <ProgrammePage programmeId={programmeId} />;
}