// Security headers expected on every page (SEC-030, SEC-031). Used by the tests
// before publishing, and by check-live.ts on the published application.
const EXPECTED: Record<string, string> = {
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; " +
    "manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin',
};

// Asks browsers to send no network error report (CFW-026). Not in the list above:
// Cloudflare can replace it online, where check-live.ts only prints it.
export const NO_NETWORK_REPORTS = '{"report_to":"none","max_age":0}';

// Header names must be lowercase. Returns one line per problem.
export function headerProblems(headers: Record<string, string>): string[] {
  const problems = Object.entries(EXPECTED)
    .filter(([name, value]) => headers[name] !== value)
    .map(([name, value]) => `${name}: expected "${value}", got "${headers[name] ?? 'nothing'}"`);
  if (headers['set-cookie']) problems.push('set-cookie: no cookie is allowed');
  return problems;
}
