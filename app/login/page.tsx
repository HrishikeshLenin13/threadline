import { redirect } from "next/navigation";
import { viewer } from "@/lib/session";
import Auth from "../auth";
export default async function Login() {
  if (await viewer()) redirect("/");
  return <Auth />;
}
