import Link from "next/link";
import { btn, btnGhost, Card, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { garmentsForCreator } from "@/lib/garments";

export default async function CreatorHome() {
  const user = await requireUser("creator");
  const [garments, posts, jobs] = await Promise.all([
    garmentsForCreator(user.userId),
    db.findBy("posts", "creatorId", user.userId),
    db.findBy("tryOnJobs", "requestedBy", user.userId),
  ]);
  const mine = garments.filter((g) => g.ownerId === user.userId).length;

  const tiles = [
    { href: "/creator/wardrobe", n: mine, label: "items in wardrobe" },
    { href: "/creator/studio", n: jobs.length, label: "looks generated" },
    { href: "/creator/posts", n: posts.length, label: "posts" },
  ];

  return (
    <div>
      <PageTitle title={`Hi ${user.displayName} 👋`} subtitle="Add clothes from any brand, then create looks of yourself wearing them." />
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href}>
            <Card className="text-center hover:border-rose-300">
              <p className="text-2xl font-bold">{t.n}</p>
              <p className="text-xs text-zinc-500">{t.label}</p>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/creator/mirror" className={btn}>
          Open live mirror
        </Link>
        <Link href="/creator/studio" className={btnGhost}>
          Upload a photo/video
        </Link>
        <Link href="/creator/wardrobe" className="text-sm font-semibold text-rose-600 underline self-center">
          Add clothes to wardrobe
        </Link>
      </div>
    </div>
  );
}
