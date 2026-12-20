import Link from "next/link";
import { Card, EmptyState, MediaView, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { fileUrl } from "@/lib/storage";

const STATUS = {
  published: { text: "Public", cls: "bg-green-100 text-green-800" },
  pending_approval: { text: "Waiting for brand approval", cls: "bg-amber-100 text-amber-800" },
  rejected: { text: "Rejected by brand", cls: "bg-red-100 text-red-800" },
};

export default async function PostsPage() {
  const user = await requireUser("creator");
  const posts = await db.findBy("posts", "creatorId", user.userId);

  return (
    <div>
      <PageTitle title="Your posts" />
      {posts.length === 0 ? (
        <EmptyState text="No posts yet." href="/creator/studio" cta="Make a look" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {posts.map((p) => (
            <Card key={p.postId} className="space-y-2">
              <MediaView src={fileUrl(p.mediaKey)} mediaType={p.mediaType} />
              <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[p.status].cls}`}>
                {STATUS[p.status].text}
              </span>
              {p.caption && <p className="text-sm">{p.caption}</p>}
              {p.status === "published" && (
                <Link href={`/p/${p.postId}`} className="block text-sm font-semibold text-rose-600 underline">
                  Open public link →
                </Link>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
