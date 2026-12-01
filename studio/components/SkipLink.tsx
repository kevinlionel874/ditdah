"use client";

import { usePathname } from "next/navigation";
import { skipTarget } from "@/lib/accessibility";

/** First Tab stop on every page. It jumps to the composer (or the main content on other pages). */
export default function SkipLink() {
  const { href, label } = skipTarget(usePathname());
  return (
    <a href={href} className="skip-link">
      {label}
    </a>
  );
}
