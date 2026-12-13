import { count, desc, eq, sql } from "drizzle-orm";
import { users, posts, comments, reactions } from "@/db/schema";
import { database } from "@/db/client";
import { publicFields } from "./session";
export async function timeline(me: string, profile?: string) {
  const db = database();
  const [members, entries, discussion, likes] = await db.batch([
    db
      .select({
        ...publicFields,
        total: count(posts.id),
        recent: sql<string>`max(${posts.created})`,
      })
      .from(users)
      .leftJoin(posts, eq(users.id, posts.userId))
      .groupBy(users.id)
      .orderBy(sql`max(${posts.created}) desc nulls last`, desc(users.created)),
    db
      .select()
      .from(posts)
      .where(profile ? eq(posts.userId, profile) : undefined)
      .orderBy(desc(posts.created)),
    db.select().from(comments).orderBy(comments.created),
    db
      .select({
        postId: reactions.postId,
        total: count(),
        mine: sql<boolean>`bool_or(${reactions.userId}=${me})`,
      })
      .from(reactions)
      .groupBy(reactions.postId),
  ]);
  const authors = new Map(members.map((m) => [m.id, m]));
  const byPost = new Map(likes.map((r) => [r.postId, r]));
  const threads = Map.groupBy(discussion, (c) => c.postId);
  return {
    members,
    commentCount: discussion.length,
    entries: entries.map((p) => ({
      ...p,
      author: authors.get(p.userId)!,
      likes: byPost.get(p.id)?.total ?? 0,
      mine: byPost.get(p.id)?.mine ?? false,
      replies: (threads.get(p.id) ?? []).map((c) => ({
        ...c,
        author: authors.get(c.userId)!,
      })),
    })),
  };
}
export type FeedData = Awaited<ReturnType<typeof timeline>>;
export type Member = FeedData["members"][number];
export type Entry = FeedData["entries"][number];
