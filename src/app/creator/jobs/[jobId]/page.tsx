import Link from "next/link";
import { notFound } from "next/navigation";
import { btnGhost, Card, MediaView, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getGarments } from "@/lib/garments";
import { fileUrl } from "@/lib/storage";
import { SavePostForm } from "./save-post-form";

export default async function JobPage(props: PageProps<"/creator/jobs/[jobId]">) {
  const user = await requireUser("creator");
  const { jobId } = await props.params;
  const job = await db.get("tryOnJobs", jobId);
  if (!job || job.requestedBy !== user.userId) notFound();
  const garments = await getGarments(job.garmentIds);
  const needsApproval = garments.some((g) => g.brandId);

  return (
    <div className="space-y-6">
      <PageTitle title="Your look" subtitle={garments.map((g) => `${g.name} (${g.brandName})`).join(" + ")} />

      {job.status === "done" && job.resultMediaKey ? (
        <>
          <div className="mx-auto max-w-md">
            <MediaView src={fileUrl(job.resultMediaKey)} mediaType={job.mediaType} isMock={job.isMock} garments={garments} />
          </div>
          <Card>
            <SavePostForm jobId={job.jobId} needsApproval={needsApproval} />
          </Card>
        </>
      ) : job.status === "failed" ? (
        <Card className="text-sm text-red-600">Generation failed: {job.error}</Card>
      ) : (
        <Card className="text-sm">Still generating… refresh in a few seconds.</Card>
      )}

      <Link href="/creator/studio" className={btnGhost}>
        ← Make another look
      </Link>
    </div>
  );
}
