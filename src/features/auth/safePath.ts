const HOME = '/';
const AUTH_PAGES = ['/login', '/invite'];

/** Where to go after signing in: only a path of this app, never another origin. */
export function safeReturnPath(raw: string | null): string {
  // Browsers treat backslashes as slashes and drop control characters.
  // eslint-disable-next-line no-control-regex
  if (!raw?.startsWith('/') || raw.startsWith('//') || /[\\\u0000-\u001f]/.test(raw)) return HOME;
  const url = new URL(raw, 'http://app.invalid');
  if (url.origin !== 'http://app.invalid' || AUTH_PAGES.includes(url.pathname)) return HOME;
  // Resolving "." and ".." can leave a leading "//", which names another origin.
  if (url.pathname.startsWith('//')) return HOME;
  return url.pathname + url.search + url.hash;
}
