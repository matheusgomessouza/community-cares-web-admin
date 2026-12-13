export const RESET_TOKEN_KEY = "reset-password-token";

/**
 * Next.js 14 keeps its first URL, with the "#token=" part, in its router tree
 * in history.state, so the session history of the tab keeps the token. The
 * component removes the token only after hydration, too late for that tree.
 * This function runs as an inline script in <head>, before hydration.
 *
 * The function must not use a name from outside its body: the layout sends
 * its source text to the browser.
 */
export function moveResetTokenToSession() {
  try {
    if (!/\/reset-password\/?$/.test(window.location.pathname)) return;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) return;
    // If the storage throws, the URL keeps the token and the component reads it.
    window.sessionStorage.setItem("reset-password-token", token);
    window.history.replaceState(null, "", window.location.pathname);
  } catch {
    // See the comment above setItem.
  }
}

export const moveResetTokenScript = `(${moveResetTokenToSession.toString()})();`;
