import { currentWord } from "./text-edit";

export const LIVE_REGION_ID = "live-region";

/** Where the skip link goes: the composer on the Studio page, the main content elsewhere. */
export function skipTarget(pathname: string | null): { href: string; label: string } {
  if (pathname === "/" || pathname === null) {
    return { href: "#composer", label: "Skip to the composer" };
  }
  return { href: "#main-content", label: "Skip to the main content" };
}

/**
 * The word that one change to the text finished, or null. Only a single space or newline
 * added after a word counts, so single letters are never announced.
 */
export function completedWord(prev: string, next: string): string | null {
  if (next.length !== prev.length + 1 || !next.startsWith(prev)) return null;
  const added = next[next.length - 1];
  if (added !== " " && added !== "\n") return null;
  const word = currentWord(prev);
  return word === "" ? null : word;
}

type LiveDocument = { getElementById(id: string): { textContent: string | null } | null };

/**
 * Say `message` through the polite live region in layout.tsx. The region is emptied first
 * so the same message twice in a row is still announced.
 */
export function announce(message: string, doc: LiveDocument | undefined = globalThis.document): void {
  const region = doc?.getElementById(LIVE_REGION_ID);
  if (!region || message === "") return;
  region.textContent = "";
  setTimeout(() => {
    region.textContent = message;
  }, 50);
}
