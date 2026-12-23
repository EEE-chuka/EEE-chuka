
import PublishedResources from "@/features/resources/published-resources";

export default function ResourcesPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PublishedResources />
      </div>
    </main>
  );
}
