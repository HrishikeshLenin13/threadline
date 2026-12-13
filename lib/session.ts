import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { sessions, users } from "@/db/schema";
import { database } from "@/db/client";
const key = "threadline_session";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const publicFields = {
  id: users.id,
  name: users.name,
  bio: users.bio,
  created: users.created,
  color: users.color,
};
export async function viewer() {
  const token = (await cookies()).get(key)?.value;
  if (!token) return null;
  const [user] = await database()
    .select(publicFields)
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.digest, digest(token)), gt(sessions.expires, new Date())),
    );
  return user ?? null;
}
export async function signIn(userId: string, secure: boolean) {
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 30 * 86400000);
  await database()
    .insert(sessions)
    .values({ digest: digest(token), expires, userId });
  (await cookies()).set(key, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    expires,
  });
}
export async function signOut() {
  const jar = await cookies(),
    token = jar.get(key)?.value;
  if (token)
    await database()
      .delete(sessions)
      .where(eq(sessions.digest, digest(token)));
  jar.delete(key);
}
