import { Card, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";

// Brand dashboard: garment upload, approvals and stats come in the next step.
export default async function BrandHome() {
  const user = await requireUser("brand");
  return (
    <div>
      <PageTitle title={user.brandName ?? user.displayName} subtitle="Brand dashboard" />
      <Card className="text-sm text-zinc-600">Coming next: upload designs, approve creator posts, see views / try-ons / clicks.</Card>
    </div>
  );
}
