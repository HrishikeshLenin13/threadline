import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
const id = () => uuid().defaultRandom().primaryKey();
const dates = () => ({
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updated: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
export const users = pgTable("users", {
  id: id(),
  email: text().unique().notNull(),
  password: text().notNull(),
  name: text().notNull(),
  bio: text().default("New here on Threadline.").notNull(),
  color: integer().notNull(),
  ...dates(),
});
const author = () =>
  uuid()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
export const sessions = pgTable(
  "sessions",
  {
    digest: text().primaryKey(),
    userId: author(),
    expires: timestamp({ withTimezone: true }).notNull(),
    ...dates(),
  },
  (t) => [
    index("session_expiry").on(t.expires),
    index("user_sessions").on(t.userId),
  ],
);
export const posts = pgTable(
  "posts",
  { id: id(), userId: author(), body: text().notNull(), ...dates() },
  (t) => [
    index("timeline").on(t.created),
    index("by_author").on(t.userId, t.created),
  ],
);
const parent = () =>
  uuid()
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" });
export const comments = pgTable(
  "comments",
  {
    id: id(),
    userId: author(),
    postId: parent(),
    body: text().notNull(),
    ...dates(),
  },
  (t) => [
    index("discussion").on(t.postId, t.created),
    index("commenter").on(t.userId),
  ],
);
export const reactions = pgTable(
  "reactions",
  { userId: author(), postId: parent(), ...dates() },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("likes").on(t.userId),
  ],
);
export const limits = pgTable(
  "limits",
  {
    key: text().primaryKey(),
    hits: integer().notNull(),
    expires: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [index("limits_expiry").on(t.expires)],
);
