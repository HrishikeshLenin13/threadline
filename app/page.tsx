import { redirect, notFound } from "next/navigation";
import { viewer } from "@/lib/session";
import { timeline } from "@/lib/feed";
import Feed from "./feed";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string; liked?: string }>;
}) {
  const me = await viewer();
  if (!me) redirect("/login");
  const { profile, liked } = await searchParams;
  if (profile && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(profile))
    notFound();
  const data = await timeline(me.id, profile);
  if (profile && !data.members.some((m) => m.id === profile)) notFound();
  return (
    <Feed
      key={profile || liked || "feed"}
      data={data}
      userId={me.id}
      profile={profile}
      liked={!!liked && !profile}
    />
  );
}
