import { randomBytes } from "node:crypto";
import { count } from "drizzle-orm";
import { database } from "./client";
import { posts, comments, reactions, users } from "./schema";
import { people, stories } from "./stories";
import { hashPassword } from "../lib/password";
const db = database();
const credentials = [process.env.DEMO_ONE, process.env.DEMO_TWO];
if (
  credentials.some((p) => !p || p.length < 12 || p.length > 128) ||
  credentials[0] === credentials[1]
)
  throw Error("Provide two different demo passwords of 12–128 characters");
const id = (kind: number, index: number) =>
  `00000000-0000-4000-800${kind}-${String(index + 1).padStart(12, "0")}`;
const ago = (minutes: number) => new Date(Date.now() - 60000 * minutes);
const stamp = (minutes: number) => ({
  created: ago(minutes),
  updated: ago(minutes),
});
const members = [];
for (const [i, [name, bio]] of people.entries()) {
  members.push({
    id: id(1, i),
    name,
    email: name.split(" ")[0].toLowerCase() + "@example.com",
    bio,
    color: i % 8,
    password: await hashPassword(
      credentials[i] ?? randomBytes(24).toString("hex"),
    ),
    ...stamp(1440 * (100 - i * 6)),
  });
}
const entries: (typeof posts.$inferInsert)[] = [];
const replies: (typeof comments.$inferInsert)[] = [];
const likes: (typeof reactions.$inferInsert)[] = [];
for (const [i, [author, body, ...thread]] of stories.entries()) {
  const postId = id(2, i),
    minutes =
      [9, 27, 52, 84, 129, 167, 222, 247, 333][i] ??
      i * 171 - 1040 + (i % 3) * 25;
  entries.push({ id: postId, body, userId: id(1, author), ...stamp(minutes) });
  thread.forEach((body, j) => {
    const offset = 1 + ((i * 7 + j * 3 + 2) % 11);
    const answer =
      /^(Yes[!,]|Only a couple|Two wrenches|Absolutely\.|Until four|If it has|Already did|A chunky|Escape\.|Small Things|Pretty smooth|By about|Lost both|Friday just|Come by|Close enough|Still thinking)/.test(
        body,
      );
    replies.push({
      body,
      postId,
      id: id(3, i * 10 + j),
      userId: id(1, answer ? author : (author + offset) % 12),
      ...stamp(minutes * (1 - (j + 1) / (thread.length + 1))),
    });
  });
  const total = [8, 6, 10, 4, 7][i] ?? 2 + ((i * 11) % 7);
  for (let j = 0; j < total; j++)
    likes.push({
      userId: id(1, (author + 1 + ((j + i * 3) % 11)) % 12),
      postId,
      ...stamp((minutes * (j + 1)) / (total + 1)),
    });
}
await db.batch([
  db.insert(users).values(members).onConflictDoNothing(),
  db.insert(posts).values(entries).onConflictDoNothing(),
  db.insert(comments).values(replies).onConflictDoNothing(),
  db.insert(reactions).values(likes).onConflictDoNothing(),
]);
for (const [name, table] of Object.entries({
  users,
  posts,
  comments,
  reactions,
}))
  console.log(name, (await db.select({ count: count() }).from(table))[0].count);
