import { EmptyState, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { garmentsForCreator } from "@/lib/garments";
import { StudioForm } from "./studio-form";

export default async function StudioPage() {
  const user = await requireUser("creator");
  const garments = await garmentsForCreator(user.userId);

  return (
    <div>
      <PageTitle
        title="Studio"
        subtitle="Upload a photo or a short video of yourself, pick an outfit (mix brands!), and generate your look. Prefer your camera? Use the Live mirror."
      />
      {garments.length === 0 ? (
        <EmptyState text="Your wardrobe is empty. Add some clothes first." href="/creator/wardrobe" cta="Go to wardrobe" />
      ) : (
        <StudioForm garments={garments} />
      )}
    </div>
  );
}
