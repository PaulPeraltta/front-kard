"use client";

import { usePathname } from "next/navigation";
import AppFooter from "./AppFooter";

const HIDDEN_ON = ["/login", "/register", "/verify"];

export default function ConditionalFooter() {
  const pathname = usePathname();
  if (HIDDEN_ON.some(p => pathname.startsWith(p))) return null;
  return <AppFooter />;
}
