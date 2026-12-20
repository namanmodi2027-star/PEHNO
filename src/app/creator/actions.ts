"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { newId, now } from "@/lib/ids";
import { IMAGE_TYPES, saveUpload, VIDEO_TYPES } from "@/lib/storage";
import { tidyBrand } from "@/lib/brands";
import { garmentsForCreator } from "@/lib/garments";
import { getProvider } from "@/lib/tryon";
import { CATEGORIES, type ApprovalState, type Category, type Garment, type MediaType } from "@/lib/types";

export type FormState = { error?: string; ok?: string };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function safeUrl(raw: string) {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

// Add a clothing item from ANY brand to the creator's wardrobe.
export async function addWardrobeItem(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("creator");
  const name = text(form, "item");
  const brandName = tidyBrand(text(form, "brand"));
  const category = text(form, "category") as Category;
  const priceRaw = text(form, "price");
  const productUrlRaw = text(form, "productUrl");

  if (!name || !brandName) return { error: "Item name and brand are required." };
  if (!CATEGORIES.includes(category)) return { error: "Pick a category." };
  const productUrl = safeUrl(productUrlRaw);
  if (productUrlRaw && !productUrl) return { error: "Product link must start with https://" };

  let imageKey: string;
  try {
    imageKey = await saveUpload("garments", form.get("image") as File, IMAGE_TYPES, 10);
  } catch (e) {
    return { error: (e as Error).message };
  }

  await db.put("garments", {
    garmentId: newId(),
    source: "creator_added",
    ownerId: user.userId,
    brandName,
    name,
    category,
    imageKey,
    price: priceRaw ? Number(priceRaw) || undefined : undefined,
    productUrl,
    isUnreleased: false,
    status: "active",
    stats: { views: 0, tryOns: 0, clicks: 0 },
    createdAt: now(),
  });
  revalidatePath("/creator/wardrobe");
  return { ok: `Added "${name}" to your wardrobe.` };
}

export async function archiveWardrobeItem(form: FormData) {
  const user = await requireUser("creator");
  const g = await db.get("garments", text(form, "garmentId"));
  if (g && g.ownerId === user.userId) await db.put("garments", { ...g, status: "archived" });
  revalidatePath("/creator/wardrobe");
}

// Studio: upload photo/video + pick outfit -> run the try-on provider.
export async function createTryOn(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("creator");
  const file = form.get("media") as File | null;
  const garmentIds = [...new Set(form.getAll("garmentIds").map(String))];

  if (!file || file.size === 0) return { error: "Upload a photo or short video of yourself." };
  if (garmentIds.length === 0) return { error: "Pick at least one clothing item." };
  if (garmentIds.length > 4) return { error: "Pick up to 4 items per look." };

  const allowed = new Map((await garmentsForCreator(user.userId)).map((g) => [g.garmentId, g]));
  const garments = garmentIds.map((id) => allowed.get(id)).filter((g): g is Garment => !!g);
  if (garments.length !== garmentIds.length) return { error: "One of the items is no longer available." };

  const mediaType: MediaType = VIDEO_TYPES.includes(file.type) ? "video" : "image";
  const provider = getProvider();
  if (!provider.supports.includes(mediaType)) return { error: `${provider.name} can't do ${mediaType} yet.` };

  let personMediaKey: string;
  try {
    personMediaKey =
      mediaType === "video"
        ? await saveUpload("people", file, VIDEO_TYPES, 50)
        : await saveUpload("people", file, IMAGE_TYPES, 10);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const jobId = newId();
  const job = {
    jobId,
    requestedBy: user.userId,
    source: "creator" as const,
    garmentIds,
    mediaType,
    personMediaKey,
    status: "processing" as const,
    provider: provider.name,
    isMock: provider.name === "mock",
    costUsd: 0,
    createdAt: now(),
  };
  await db.put("tryOnJobs", job);
  await track("tryon_started", { creatorId: user.userId, garmentIds });

  // The mock finishes in ~1s, so we wait here. Real providers take longer —
  // then this moves to a background Lambda and the result page polls.
  try {
    const result = await provider.generate({ mediaType, personMediaKey, garments });
    await db.put("tryOnJobs", { ...job, status: "done", ...result });
    await track("tryon_completed", { creatorId: user.userId, garmentIds });
  } catch (e) {
    await db.put("tryOnJobs", { ...job, status: "failed", error: (e as Error).message });
  }
  redirect(`/creator/jobs/${jobId}`);
}

// Turn a finished try-on into a post. Posts with items from Pehno brands wait
// for each brand's approval; posts with only creator-added items publish now.
export async function savePost(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("creator");
  const job = await db.get("tryOnJobs", text(form, "jobId"));
  if (!job || job.requestedBy !== user.userId || job.status !== "done" || !job.resultMediaKey) {
    return { error: "That try-on isn't ready." };
  }
  const caption = text(form, "caption").slice(0, 500);

  const garments = await Promise.all(job.garmentIds.map((id) => db.get("garments", id)));
  const brandApprovals: Record<string, ApprovalState> = {};
  for (const g of garments) if (g?.brandId) brandApprovals[g.brandId] = "pending";
  const needsApproval = Object.keys(brandApprovals).length > 0;

  const postId = newId();
  await db.put("posts", {
    postId,
    creatorId: user.userId,
    tryOnJobId: job.jobId,
    garmentIds: job.garmentIds,
    mediaType: job.mediaType,
    mediaKey: job.resultMediaKey,
    caption,
    aiLabel: "Virtually styled",
    brandApprovals,
    status: needsApproval ? "pending_approval" : "published",
    createdAt: now(),
    publishedAt: needsApproval ? undefined : now(),
  });
  redirect("/creator/posts");
}
