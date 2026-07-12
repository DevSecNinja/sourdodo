// Client-side identity for the shared household. In the local demo (no
// Cloudflare Access), the person is chosen in the UI and stored here, then sent
// as a hint header so feedings/bakes are attributed. In production the server
// derives identity from the Access-authenticated email and ignores this hint.

const KEY = 'sourdodo:me';

export function getStoredPerson(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setStoredPerson(name: string): void {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    /* storage unavailable — ignore */
  }
}

/** Header hint used only in the local demo bypass; ignored in production. */
export function identityHeaders(): Record<string, string> {
  const person = getStoredPerson();
  return person ? { 'X-Sourdodo-User': person } : {};
}
