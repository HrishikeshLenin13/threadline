import { redirect } from "next/navigation";
import { viewer } from "@/lib/session";
import Auth from "../auth";
export default async function Signup() {
  if (await viewer()) redirect("/");
  return <Auth signup />;
}
