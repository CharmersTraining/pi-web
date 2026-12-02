/**
 * A browser sign-in sends the browser back to an address on the computer where
 * pi runs, which pi also gives as the manual-code prompt's placeholder (for
 * example `http://127.0.0.1:1455/auth/callback`). A browser on another computer
 * cannot reach that address and shows an error page instead; the error page's
 * address is what pi needs pasted.
 */

function isLoopbackHostname(hostname: string): boolean {
  const name = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return name === "localhost" || name.endsWith(".localhost") || name === "::1" || /^127\.\d+\.\d+\.\d+$/.test(name);
}

/**
 * The origin the browser will be sent back to (`http://127.0.0.1:1455`), when
 * the prompt's placeholder is a loopback address and this page was not opened
 * by a loopback name, so the browser may be on another computer. Else null.
 */
export function unreachableRedirectOrigin(placeholder: string | null, pageHostname: string): string | null {
  if (!placeholder || isLoopbackHostname(pageHostname)) return null;
  try {
    const url = new URL(placeholder);
    if (url.protocol !== "http:" || !isLoopbackHostname(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}
