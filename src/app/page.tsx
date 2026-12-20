import Link from "next/link";
import { redirect } from "next/navigation";
import { btn, btnGhost } from "@/components/ui";
import { currentUser } from "@/lib/auth/session";

export default async function Home() {
  const user = await currentUser();
  if (user) redirect(`/${user.role}`);

  return (
    <div className="py-10 text-center">
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
        Wear it <span className="text-rose-600">before it exists.</span>
      </h1>
      <p className="mx-auto mt-4 max-w-md text-zinc-600">
        Creators make try-on photos and videos with outfits from any brand, without physical samples. Brands
        see which designs people want before they manufacture them.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/login?role=creator" className={btn}>
          I&apos;m a creator
        </Link>
        <Link href="/login?role=brand" className={btnGhost}>
          I&apos;m a brand
        </Link>
      </div>
    </div>
  );
}
