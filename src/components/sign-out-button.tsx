"use client";
import { signOutDemo } from "@/lib/local-store";
export function SignOutButton() {
  return <button className="sign-out" onClick={()=>{signOutDemo();window.location.assign("/sign-in");}}>Sign out</button>;
}
