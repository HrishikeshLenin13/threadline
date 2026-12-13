import { and, eq, lt, sql } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { database } from "@/db/client";
import {
  sessions,
  users,
  posts,
  comments,
  reactions,
  limits,
} from "@/db/schema";
import { digest, viewer, signIn, signOut } from "@/lib/session";
import { validateAccount } from "@/lib/validate";
import { hashPassword, verify } from "@/lib/password";
const error = (message: string, status = 400) =>
  Response.json({ error: message }, { status });
const ok = () => Response.json({ ok: true });
const str = (value: unknown) => (typeof value === "string" ? value : "");
async function limited(key: string, max: number) {
  const db = database(),
    expires = new Date(Date.now() + 600000);
  const [record] = await db
    .insert(limits)
    .values({ key: digest(key), hits: 1, expires })
    .onConflictDoUpdate({
      target: limits.key,
      set: {
        hits: sql`case when ${limits.expires}<now() then 1 else ${limits.hits}+1 end`,
        expires: sql`case when ${limits.expires}<now() then ${expires.toISOString()}::timestamptz else ${limits.expires} end`,
      },
    })
    .returning({ hits: limits.hits });
  if (randomInt(100) === 0)
    await db.batch([
      db.delete(limits).where(lt(limits.expires, new Date())),
      db.delete(sessions).where(lt(sessions.expires, new Date())),
    ]);
  return record.hits > max;
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (
      !origin ||
      new URL(origin).host !== req.headers.get("host") ||
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return error("Please reload this page.", 403);
    if (Number(req.headers.get("content-length")) > 16384)
      return error("Request too long.", 413);
    const input = await req.json().catch(() => null);
    if (!input || typeof input.action !== "string")
      return error("Invalid request.");
    const { action } = input,
      db = database();
    if (action === "logout") {
      await signOut();
      return ok();
    }
    if (action === "signup" || action === "login") {
      const name = str(input.name).trim(),
        email = str(input.email).trim().toLowerCase(),
        password = str(input.password);
      const issue = validateAccount(action, name, email, password);
      if (issue) return error(issue);
      const ip = req.headers.get("x-nf-client-connection-ip") ?? "local";
      if (
        (await limited("auth:" + ip, 60)) ||
        (await limited("account:" + email, 20))
      )
        return error("Too many attempts. Try again in 10 minutes.", 429);
      let id: string;
      if (action === "signup") {
        const [result] = await db
          .insert(users)
          .values({
            name,
            email,
            password: await hashPassword(password),
            color: randomInt(8),
          })
          .onConflictDoNothing()
          .returning({ id: users.id });
        if (!result)
          return error(
            "This email is already registered. Try signing in.",
            409,
          );
        id = result.id;
      } else {
        const [account] = await db
          .select()
          .from(users)
          .where(eq(users.email, email));
        if (!(await verify(password, account?.password)))
          return error("Incorrect email or password.", 401);
        id = account.id;
      }
      await signIn(id, origin.startsWith("https://"));
      return ok();
    }
    const me = await viewer();
    if (!me) return error("Please sign in again.", 401);
    const userId = me.id,
      postId = str(input.id),
      body = str(input.body).trim();
    if (await limited("write:" + userId, 180))
      return error("Take a short break and try again.", 429);
    if (
      action !== "create" &&
      !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(postId)
    )
      return error("Invalid post.");
    if (
      ["create", "edit", "comment"].includes(action) &&
      (!body || body.length > 500 || body.includes("\0"))
    )
      return error("Use between 1 and 500 characters.");
    const missing = () =>
      error("This post has been deleted. Refresh the feed.", 404);
    // Shared editing is intentional. Only the body and edit time can change.
    const target = eq(posts.id, postId);
    switch (action) {
      case "create":
        await db.insert(posts).values({ userId, body });
        break;
      case "edit":
        if (
          !(
            await db
              .update(posts)
              .set({ body, updated: new Date() })
              .where(target)
              .returning({ id: posts.id })
          ).length
        )
          return missing();
        break;
      case "delete":
        if (
          !(await db.delete(posts).where(target).returning({ id: posts.id }))
            .length
        )
          return missing();
        break;
      case "comment":
        await db.insert(comments).values({ userId, postId, body });
        break;
      case "like":
        if (typeof input.liked !== "boolean")
          return error("Choose like or unlike.");
        if (input.liked)
          await db
            .insert(reactions)
            .values({ postId, userId })
            .onConflictDoNothing();
        else
          await db
            .delete(reactions)
            .where(
              and(eq(reactions.postId, postId), eq(reactions.userId, userId)),
            );
        break;
      default:
        return error("Unknown action.");
    }
    return ok();
  } catch (e) {
    if (e instanceof Error && (e.cause as { code?: string })?.code === "23503")
      return error("Post no longer available.", 404);
    return error("Something went wrong. Please try again.", 503);
  }
}
