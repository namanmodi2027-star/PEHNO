import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { currentUser } from "@/lib/auth/session";
import { logout } from "./login/actions";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pehno — wear it before it exists",
  description: "AI try-on content for creators and brands.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await currentUser();
  const nav =
    user?.role === "creator"
      ? [
          ["/creator/mirror", "Live mirror"],
          ["/creator/studio", "Studio"],
          ["/creator/wardrobe", "Wardrobe"],
          ["/creator/posts", "Posts"],
        ]
      : user?.role === "brand"
        ? [["/brand", "Dashboard"]]
        : [];

  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-3">
            <Link href={user ? `/${user.role}` : "/"} className="text-xl font-black tracking-tight text-rose-600">
              pehno
            </Link>
            <nav className="flex flex-1 gap-3 overflow-x-auto text-sm font-medium text-zinc-600">
              {nav.map(([href, text]) => (
                <Link key={href} href={href} className="hover:text-zinc-900">
                  {text}
                </Link>
              ))}
            </nav>
            {user ? (
              <form action={logout} className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="hidden sm:inline">@{user.handle}</span>
                <button className="underline hover:text-zinc-900">Log out</button>
              </form>
            ) : (
              <Link href="/login" className="text-sm font-semibold text-rose-600">
                Log in
              </Link>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
