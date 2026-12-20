import { notFound } from "next/navigation";
import { Card, GarmentTile, MediaView } from "@/components/ui";
import { track } from "@/lib/analytics";
import { db } from "@/lib/db";
import { getGarments } from "@/lib/garments";
import { fileUrl } from "@/lib/storage";

// PUBLIC post page (no login). Only published posts are visible.
// "Try it on me" for viewers is added in the viewer step.
export default async function PublicPost(props: PageProps<"/p/[postId]">) {
  const { postId } = await props.params;
  const post = await db.get("posts", postId);
  if (!post || post.status !== "published") notFound();

  const [creator, garments] = await Promise.all([db.get("users", post.creatorId), getGarments(post.garmentIds)]);
  await track("post_view", { postId, creatorId: post.creatorId, garmentIds: post.garmentIds });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <MediaView src={fileUrl(post.mediaKey)} mediaType={post.mediaType} />
      <Card>
        <p className="text-sm font-semibold">@{creator?.handle}</p>
        {post.caption && <p className="mt-1 text-sm">{post.caption}</p>}
        <p className="mt-2 text-xs text-zinc-500">
          This image was created with AI virtual try-on. Real garments may look different.
        </p>
      </Card>
      <h2 className="font-semibold">In this look</h2>
      <div className="grid grid-cols-2 gap-3">
        {garments.map((g) => (
          <GarmentTile key={g.garmentId} g={g}>
            {g.productUrl && (
              <a href={g.productUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 block text-xs font-semibold text-rose-600 underline">
                View product →
              </a>
            )}
          </GarmentTile>
        ))}
      </div>
    </div>
  );
}
