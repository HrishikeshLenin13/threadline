"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useRef,
  useEffect,
  useState,
  useTransition,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronRight,
  Ellipsis,
  Heart,
  House,
  LogOut,
  MessageCircle,
  Pencil,
  RefreshCw,
  Search,
  SquarePen,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import type { Entry, Member, FeedData } from "@/lib/feed";
import { Brand, Theme, Spinner, mutate, message } from "./ui";

const href = (person: Member) => "/?profile=" + person.id;
const Notices = createContext<(text: string, error?: boolean) => void>(
  () => {},
);
function Avatar({ person, size = 40 }: { person: Member; size?: number }) {
  const words = person.name.split(/\s+/);
  return (
    <span
      aria-hidden="true"
      className={"avatar color" + person.color}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {words[0][0]}
      {words.length > 1 ? words.at(-1)?.[0] : ""}
    </span>
  );
}
function Face({ person, size }: { person: Member; size?: number }) {
  return (
    <Link
      prefetch={false}
      aria-label={person.name + " profile"}
      href={href(person)}
    >
      <Avatar person={person} size={size} />
    </Link>
  );
}
function Name({ person }: { person: Member }) {
  return (
    <Link prefetch={false} className="author" href={href(person)}>
      {person.name}
    </Link>
  );
}
function relative(date: Date, now: number) {
  const m = Math.floor((now - date.getTime()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return m + "m";
  if (m < 1440) return Math.floor(m / 60) + "h";
  if (m < 10080) return Math.floor(m / 1440) + "d";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function Stamp({ date, now }: { date: Date; now: number }) {
  return (
    <time
      suppressHydrationWarning
      title={date.toLocaleString()}
      dateTime={date.toISOString()}
    >
      {relative(date, now)}
    </time>
  );
}

function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon"
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Dropdown({
  label,
  trigger,
  items,
  align = "end",
}: {
  label: string;
  trigger: ReactNode;
  items: [string, ReactNode, () => void][];
  align?: "start" | "end";
}) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="icon" aria-label={label}>
        {trigger}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          sideOffset={5}
          align={align}
          className="popup"
          collisionPadding={12}
        >
          {items.map(([name, icon, click]) => (
            <Menu.Item
              key={name}
              className={name === "Delete post" ? "danger" : ""}
              onSelect={() => requestAnimationFrame(click)}
            >
              {icon}
              {name}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
function useUpdate() {
  const [busy, set] = useState(false),
    [refreshing, start] = useTransition(),
    router = useRouter(),
    notify = useContext(Notices);
  async function run(
    action: string,
    params: Record<string, unknown>,
    success: string,
    done: () => void,
    fail?: () => void,
  ) {
    if (busy || refreshing) return;
    set(true);
    try {
      await mutate(action, params);
      start(() => {
        router.refresh();
        done();
      });
      if (success) notify(success);
    } catch (e) {
      fail?.();
      notify(message(e), true);
    } finally {
      set(false);
    }
  }
  return { pending: busy || refreshing, run };
}

function Composer({
  person,
  entry,
  close,
}: {
  person: Member;
  entry?: Entry;
  close?: () => void;
}) {
  const [text, write] = useState(entry?.body ?? "");
  const { pending, run } = useUpdate();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (close) ref.current?.focus();
  }, [close]);
  return (
    <form
      className={"composer " + (close ? "" : "panel")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        run(
          entry ? "edit" : "create",
          { body: text, id: entry?.id },
          entry ? "Post updated" : "Post published",
          () => {
            write("");
            close?.();
            if (!close) ref.current?.blur();
          },
        );
      }}
    >
      <Face person={person} />
      <div className="grow min-w-0">
        <textarea
          ref={ref}
          rows={2}
          maxLength={500}
          aria-label={entry ? "Edit text" : "Post text"}
          value={text}
          disabled={pending}
          placeholder="What’s on your mind?"
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
              e.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="flex items-center justify-end gap-4">
          <span className="counter">{text.length} / 500</span>
          <button className="primary" disabled={!text.trim() || pending}>
            {pending ? <Spinner /> : entry ? "Save changes" : "Post"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Post({ item, me, now }: { item: Entry; me: Member; now: number }) {
  const [open, toggle] = useState(false),
    [dialog, show] = useState(""),
    [reply, write] = useState("");
  const [liked, like] = useState<boolean | null>(null);
  const mine = liked ?? item.mine;
  const update = useUpdate(),
    reaction = useUpdate();
  const { author, id } = item;
  return (
    <article>
      <Face person={author} />
      <div className="grow min-w-0">
        <div className="row posthead">
          <div className="by">
            <Name person={author} />
            <span>·</span>
            <Stamp date={item.created} now={now} />
            {item.updated > item.created && <small>Edited</small>}
          </div>
          <Dropdown
            label="Post options"
            trigger={<Ellipsis />}
            items={[
              ["Edit post", <Pencil key="edit" />, () => show("edit")],
              ["Delete post", <Trash2 key="delete" />, () => show("delete")],
            ]}
          />
        </div>
        <p className="copy">{item.body}</p>
        <div className="actions flex items-center">
          <button
            className={mine ? "heart active" : "heart"}
            aria-label={mine ? "Unlike" : "Like"}
            aria-pressed={mine}
            disabled={reaction.pending}
            onClick={() => {
              like(!mine);
              reaction.run(
                "like",
                { id, liked: !mine },
                "",
                () => like(null),
                () => like(null),
              );
            }}
          >
            <Heart fill={mine ? "currentColor" : "none"} />
            {item.likes + Number(mine) - Number(item.mine)}
          </button>
          <button
            className={open ? "active" : ""}
            aria-expanded={open}
            aria-label="Comments"
            onClick={() => toggle(!open)}
          >
            <MessageCircle />
            {item.replies.length}
          </button>
        </div>
        <div className={"thread " + (open ? "expanded" : "")} inert={!open}>
          <div>
            {open && (
              <>
                <div className="replies">
                  {item.replies.map((c) => (
                    <div className="reply" key={c.id}>
                      <Face size={30} person={c.author} />
                      <div className="min-w-0">
                        <div className="by">
                          <Name person={c.author} />
                          <span>·</span>
                          <Stamp date={c.created} now={now} />
                        </div>
                        <p className="copy">{c.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  className="replyform"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (reply.trim())
                      update.run(
                        "comment",
                        { id, body: reply },
                        "Comment posted",
                        () => write(""),
                      );
                  }}
                >
                  <Avatar person={me} size={30} />
                  <div className="relative grow min-w-0">
                    <textarea
                      rows={1}
                      disabled={update.pending}
                      maxLength={500}
                      aria-label="Comment"
                      placeholder="Write a comment…"
                      value={reply}
                      onChange={(e) => write(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                    />
                    <button
                      className="primary"
                      aria-label="Send comment"
                      disabled={update.pending || !reply.trim()}
                    >
                      {update.pending ? <Spinner /> : <ArrowUp />}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
      {dialog === "edit" && (
        <Dialog title="Edit post" close={() => show("")}>
          <Composer entry={item} person={author} close={() => show("")} />
        </Dialog>
      )}
      {dialog === "delete" && (
        <Dialog title="Delete post?" close={() => show("")}>
          <p>
            This will permanently remove the post, comments, and likes for
            everyone.
          </p>
          <div className="flex gap-3 justify-end">
            <button className="secondary" onClick={() => show("")}>
              Cancel
            </button>
            <button
              className="primary destructive"
              disabled={update.pending}
              onClick={() =>
                update.run("delete", { id }, "Post deleted", () => show(""))
              }
            >
              {update.pending ? <Spinner /> : "Delete"}
            </button>
          </div>
        </Dialog>
      )}
    </article>
  );
}

function PersonList({
  people,
  close,
}: {
  people: Member[];
  close?: () => void;
}) {
  return (
    <div className="people">
      {people.map((p) => (
        <Link key={p.id} prefetch={false} href={href(p)} onClick={close}>
          <Avatar person={p} size={36} />
          <div className="min-w-0 grow">
            <strong className="block truncate">{p.name}</strong>
            <span>
              {p.total} {p.total === 1 ? "post" : "posts"}
            </span>
          </div>
          <ChevronRight size={16} />
        </Link>
      ))}
    </div>
  );
}
export default function Feed({
  data,
  userId,
  profile,
  liked,
}: {
  data: FeedData;
  userId: string;
  profile?: string;
  liked: boolean;
}) {
  const { members, entries } = data;
  const me = members.find((p) => p.id === userId)!,
    person = members.find((p) => p.id === profile);
  const [dialog, show] = useState(""),
    [query, search] = useState(""),
    [finding, find] = useState(false);
  const [notice, notify] = useState<{ text: string; error?: boolean } | null>(
    null,
  );
  const [now, tick] = useState(() => Date.now()),
    [refreshing, start] = useTransition();
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => notify(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  const filtered = entries.filter(
    (p) =>
      (!liked || p.mine) &&
      [p.author.name, p.body]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const nav = (
    <>
      <Link
        aria-label="Feed"
        className={"navlink " + (!profile && !liked ? "selected" : "")}
        href="/"
      >
        <House />
        <span>Feed</span>
      </Link>
      <Link
        aria-label="Liked"
        className={"navlink " + (liked ? "selected" : "")}
        href="/?liked=1"
      >
        <Heart />
        <span>Liked</span>
      </Link>
      <button
        aria-label="New post"
        className="primary new"
        onClick={() => show("create")}
      >
        <SquarePen />
        <span>New post</span>
      </button>
      <Link
        href={href(me)}
        aria-label="Profile"
        className={"navlink " + (profile === userId ? "selected" : "")}
      >
        <UserRound />
        <span>Profile</span>
      </Link>
    </>
  );
  const account = (
    <Dropdown
      label="Account options"
      trigger={<Ellipsis />}
      align="end"
      items={[
        [
          "My profile",
          <UserRound key="profile" />,
          () => router.push(href(me)),
        ],
        [
          "Log out",
          <LogOut key="out" />,
          async () => {
            try {
              await mutate("logout");
              location.replace("/login");
            } catch (e) {
              notify({ text: message(e), error: true });
            }
          },
        ],
      ]}
    />
  );
  const total = members.reduce((a, m) => a + m.total, 0);
  return (
    <Notices.Provider value={(text, error) => notify({ text, error })}>
      <div className="shell">
        <aside className="left">
          <Link href="/">
            <Brand />
          </Link>
          <nav>{nav}</nav>
          <div className="bottom">
            <Theme />
            <div className="account row">
              <Link className="flex gap-3 items-center min-w-0" href={href(me)}>
                <Avatar size={36} person={me} />
                <strong className="truncate">{me.name}</strong>
              </Link>
              {account}
            </div>
          </div>
        </aside>
        <main className="min-w-0">
          <header className="mobile row">
            <Link href="/">
              <Brand />
            </Link>
            <div className="flex">
              <Theme />
              {account}
            </div>
          </header>
          <div className="row heading">
            <div className="flex gap-3 items-center">
              {(person || liked) && (
                <Link className="icon" aria-label="Back to feed" href="/">
                  <ArrowLeft />
                </Link>
              )}
              <h1>{person ? "Profile" : liked ? "Liked posts" : "Feed"}</h1>
            </div>
            <div className="flex gap-1">
              <button
                className="icon"
                onClick={() => {
                  find(!finding);
                  search("");
                }}
                aria-label="Search posts"
              >
                {finding ? <X /> : <Search />}
              </button>
              <button
                title="Refresh"
                className="icon"
                aria-label="Refresh"
                disabled={refreshing}
                onClick={() => {
                  start(() => {
                    router.refresh();
                    tick(Date.now());
                  });
                }}
              >
                <RefreshCw className={refreshing ? "animate-spin" : ""} />
              </button>
            </div>
          </div>
          {finding && (
            <input
              autoFocus
              className="search"
              type="search"
              placeholder="Search by name or post text"
              aria-label="Search by name or post text"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {person ? (
            <section className="panel profile">
              <Avatar person={person} size={68} />
              <h2>{person.name}</h2>
              <p>{person.bio}</p>
              <div>
                Joined{" "}
                {person.created.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}{" "}
                <span>·</span> {person.total}{" "}
                {person.total === 1 ? "post" : "posts"}
              </div>
            </section>
          ) : (
            !liked && !finding && <Composer person={me} />
          )}
          <section aria-label="Posts" className="panel stream">
            {filtered.map((p) => (
              <Post key={p.id} item={p} me={me} now={now} />
            ))}
            {!filtered.length && (
              <div className="empty">
                <h2>
                  {query
                    ? "No matching posts"
                    : liked
                      ? "No likes yet"
                      : "No posts yet"}
                </h2>
                <p>
                  {query
                    ? "Try another name or phrase."
                    : liked
                      ? "Tap the heart on a post to see it here."
                      : person && person.id !== userId
                        ? "Check back later."
                        : "Share something with the community."}
                </p>
              </div>
            )}
          </section>
        </main>
        <aside className="right">
          <section className="panel community">
            <h2>
              <UsersRound />
              Community
            </h2>
            <div className="counts">
              {[
                [members.length, "Members"],
                [total, "Posts"],
                [data.commentCount, "Comments"],
              ].map(([n, label]) => (
                <div key={label}>
                  <strong>{n}</strong>
                  {label}
                </div>
              ))}
            </div>
          </section>
          <section className="panel activeList">
            <h2>Active members</h2>
            <PersonList people={members.filter((p) => p.total).slice(0, 5)} />
            <button onClick={() => show("members")}>
              View all members <ChevronRight size={16} />
            </button>
          </section>
        </aside>
        <nav className="mobile">
          {nav}
          <button className="navlink" onClick={() => show("members")}>
            <UsersRound />
            <span>People</span>
          </button>
        </nav>
        {dialog === "create" && (
          <Dialog title="New post" close={() => show("")}>
            <Composer
              person={me}
              close={() => {
                show("");
                router.push("/");
                window.scrollTo(0, 0);
              }}
            />
          </Dialog>
        )}
        {dialog === "members" && (
          <Dialog title="Community members" close={() => show("")}>
            <PersonList people={members} close={() => show("")} />
          </Dialog>
        )}
        {notice && (
          <div
            popover="manual"
            ref={(node) => {
              if (node && !node.matches(":popover-open")) node.showPopover();
            }}
            className="toast"
            role="status"
          >
            {notice.error ? <X /> : <Check />}
            {notice.text}
          </div>
        )}
      </div>
    </Notices.Provider>
  );
}
