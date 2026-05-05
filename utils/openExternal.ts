/**
 * Opens an external URL correctly in all contexts:
 * - iOS PWA standalone: navigates the WebView to the URL so iOS intercepts it
 *   and opens it in Safari (or the relevant app, e.g. bank app via universal link).
 * - Everything else: standard window.open in a new tab.
 */
export function openExternal(url: string): void {
  if (typeof window === "undefined") return;

  const isIOSStandalone =
    /iPhone|iPad|iPod/.test(navigator.userAgent) &&
    (window.navigator as any).standalone === true;

  if (isIOSStandalone) {
    // Navigating the current window causes iOS to intercept the URL
    // and hand it off to Safari or the appropriate native app.
    window.location.href = url;
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
