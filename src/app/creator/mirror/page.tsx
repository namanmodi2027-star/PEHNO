import { EmptyState, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { garmentsForCreator } from "@/lib/garments";
import { Mirror } from "./mirror";

export default async function MirrorPage() {
  const user = await requireUser("creator");
  const garments = await garmentsForCreator(user.userId);

  return (
    <div>
      <PageTitle
        title="Live mirror"
        subtitle="See outfits on you live through your camera, then capture a photo or clip for the AI to make realistic. The camera stays on your device."
      />
      {garments.length === 0 ? (
        <EmptyState text="Add some clothes to your wardrobe first." href="/creator/wardrobe" cta="Go to wardrobe" />
      ) : (
        <Mirror garments={garments} />
      )}
    </div>
  );
}
