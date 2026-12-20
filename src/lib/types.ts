// The Pehno data model. Each type below becomes one DynamoDB table on AWS.
// Locally they all live in .data/db.json.

export type Role = "creator" | "brand";

export interface User {
  userId: string;
  role: Role;
  displayName: string;
  handle: string; // e.g. "riya.styles"
  brandName?: string; // only for role = "brand"
  createdAt: string; // ISO date
}

export const CATEGORIES = [
  "top",
  "bottom",
  "dress",
  "kurta",
  "saree",
  "lehenga",
  "outerwear",
  "footwear",
  "accessory",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

// A clothing item. Two ways it gets into Pehno:
//  - "brand_catalog": a brand on Pehno uploaded it (can be unreleased, needs approval).
//  - "creator_added": a creator added an item from ANY brand to their own wardrobe.
export interface Garment {
  garmentId: string;
  source: "brand_catalog" | "creator_added";
  ownerId: string; // the user who uploaded it
  brandId?: string; // set when a brand on Pehno owns it -> posts need its approval
  brandName: string; // shown on posts, e.g. "FabIndia"
  name: string;
  category: Category;
  imageKey: string; // file in storage
  price?: number; // INR
  productUrl?: string; // buy / pre-order link
  isUnreleased: boolean;
  status: "active" | "archived";
  stats: { views: number; tryOns: number; clicks: number };
  createdAt: string;
}

export type MediaType = "image" | "video";

// One generation request: "put these garments on this person".
export interface TryOnJob {
  jobId: string;
  requestedBy: string; // userId, or "anon:<sessionId>" for viewers
  source: "creator" | "viewer";
  garmentIds: string[]; // an outfit can mix brands
  mediaType: MediaType; // photo or video output
  personMediaKey: string; // the uploaded photo/video of the person
  resultMediaKey?: string;
  status: "queued" | "processing" | "done" | "failed";
  provider: string; // "mock" for now
  isMock: boolean; // true -> UI shows a "mock result" banner
  costUsd: number;
  error?: string;
  createdAt: string;
  expiresAt?: string; // viewer jobs auto-delete (privacy)
}

export type ApprovalState = "pending" | "approved" | "rejected";

export interface Post {
  postId: string;
  creatorId: string;
  tryOnJobId: string;
  garmentIds: string[];
  mediaType: MediaType;
  mediaKey: string;
  caption: string;
  aiLabel: "Virtually styled"; // always present, cannot be removed
  // One entry per Pehno brand whose garment appears in the post.
  // Empty = no brand approval needed (creator-added items only).
  brandApprovals: Record<string, ApprovalState>;
  status: "pending_approval" | "published" | "rejected";
  createdAt: string;
  publishedAt?: string;
}

export interface Approval {
  approvalId: string;
  postId: string;
  brandId: string;
  decision: "approved" | "rejected";
  note?: string;
  decidedBy: string;
  decidedAt: string;
}

export type EventType = "post_view" | "tryon_started" | "tryon_completed" | "link_click";

export interface AnalyticsEvent {
  eventId: string;
  type: EventType;
  postId?: string;
  garmentId?: string;
  brandId?: string;
  creatorId?: string;
  sessionId?: string;
  createdAt: string;
}

// Table name -> record type, used by the database adapter.
export interface Tables {
  users: User;
  garments: Garment;
  tryOnJobs: TryOnJob;
  posts: Post;
  approvals: Approval;
  events: AnalyticsEvent;
}

export const ID_FIELD: { [K in keyof Tables]: keyof Tables[K] & string } = {
  users: "userId",
  garments: "garmentId",
  tryOnJobs: "jobId",
  posts: "postId",
  approvals: "approvalId",
  events: "eventId",
};
