// Accounts for the demo are kept in this browser. Passwords are stored only as salted hashes.
// This shows a full sign-in flow; it is not server-side security.
export type Method = "email" | "mobile";
export type User = { method: Method; value: string; name: string };
type Account = User & { salt: string; hash: string };

export function cleanContact(method: Method, input: string): string | null {
  if (method === "email") {
    const email = input.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email) ? email : null;
  }
  const mobile = input.replace(/[\s()-]/g, "");
  return /^\+?\d{10,15}$/.test(mobile) ? mobile : null;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150_000 }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}

const ACCOUNTS = "workradar-accounts";
const SESSION = "workradar-user";
const listeners = new Set<() => void>();

function accounts(): Account[] {
  try {
    const list = JSON.parse(localStorage.getItem(ACCOUNTS) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const readSession = () => localStorage.getItem(SESSION) ?? "";

export function parseUser(raw: string): User | null {
  try {
    const user = JSON.parse(raw) as User;
    return user && typeof user.name === "string" && typeof user.value === "string" ? user : null;
  } catch {
    return null;
  }
}

function setSession(user: User | null) {
  if (user) localStorage.setItem(SESSION, JSON.stringify({ method: user.method, value: user.value, name: user.name }));
  else localStorage.removeItem(SESSION);
  listeners.forEach((l) => l());
}

/** Each returns an error message, or null when the person is now signed in. */
export async function createAccount(method: Method, contact: string, name: string, password: string): Promise<string | null> {
  const value = cleanContact(method, contact);
  if (!value) return method === "email" ? "Enter a valid email address." : "Enter a mobile number with 10 to 15 digits.";
  if (!name.trim()) return "Enter your name.";
  if (password.length < 8) return "Use a password with at least 8 characters.";
  const list = accounts();
  if (list.some((a) => a.value === value)) return "An account already exists. Use Sign in.";
  const salt = crypto.randomUUID();
  const account: Account = { method, value, name: name.trim(), salt, hash: await hashPassword(password, salt) };
  localStorage.setItem(ACCOUNTS, JSON.stringify([...list, account]));
  setSession(account);
  return null;
}

export async function signIn(method: Method, contact: string, password: string): Promise<string | null> {
  const value = cleanContact(method, contact);
  const account = accounts().find((a) => a.value === value);
  if (!account || account.hash !== (await hashPassword(password, account.salt))) return "Those details do not match an account on this device.";
  setSession(account);
  return null;
}

export const signInDemo = () => setSession({ method: "email", value: "demo@workradar.app", name: "Ananya" });
export const signOut = () => setSession(null);

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
