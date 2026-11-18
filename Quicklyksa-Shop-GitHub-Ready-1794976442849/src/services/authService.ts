import {
  User,
  onIdTokenChanged,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType
} from '../firebase';
import { StoreSettings } from '../types';

declare const __STATIC_AUTH_DIGESTS__: string[] | undefined;

interface AdminSessionData {
  authenticated: boolean;
  email: string;
  uid?: string;
  token?: string;
  mode?: 'firebase' | 'server' | 'static-local';
  loggedInAt: string;
}

export const ALLOWED_ADMIN_EMAILS = ['jihadmd120@gmail.com', 'admin@quicklyksa.com'];

function sha256Fallback(input: string): string {
  const utf8 = new TextEncoder().encode(input);
  const words: number[] = [];
  for (let i = 0; i < utf8.length; i++) {
    words[i >> 2] |= utf8[i] << (24 - (i % 4) * 8);
  }
  const bitLen = utf8.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const W = new Array<number>(64);

  for (let i = 0; i < words.length; i += 16) {
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      if (t < 16) {
        W[t] = words[i + t] || 0;
      } else {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }

  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

async function computeSha256Hex(text: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256Fallback(text);
    }
  }
  return sha256Fallback(text);
}

class AuthService {
  private SESSION_KEY = 'quicklyksa_admin_session';
  private firebaseAdminVerified = false;
  private firebaseUser: User | null = null;
  private firebaseIdToken: string | null = null;
  private authInitialized = false;
  private listeners = new Set<() => void>();
  private readyPromise: Promise<void>;
  private resolveReady!: () => void;

  constructor() {
    this.readyPromise = new Promise(resolve => {
      this.resolveReady = resolve;
    });

    if (isFirebaseConfigured) {
      onIdTokenChanged(auth, async user => {
        this.firebaseUser = user;
        if (user) {
          this.firebaseAdminVerified = await this.verifyFirebaseAdminAccess(user);
          if (this.firebaseAdminVerified && user.email) {
            try {
              this.firebaseIdToken = await user.getIdToken();
            } catch {
              this.firebaseIdToken = null;
            }
            this.persistSession({
              authenticated: true,
              email: user.email,
              uid: user.uid,
              mode: 'firebase',
              loggedInAt: new Date().toISOString()
            });
          } else {
            this.firebaseIdToken = null;
            const current = this.getSession();
            if (current?.mode === 'firebase') {
              sessionStorage.removeItem(this.SESSION_KEY);
            }
          }
        } else {
          this.firebaseAdminVerified = false;
          this.firebaseIdToken = null;
          const current = this.getSession();
          if (current?.mode === 'firebase') {
            sessionStorage.removeItem(this.SESSION_KEY);
          }
        }

        if (!this.authInitialized) {
          this.authInitialized = true;
          this.resolveReady();
        }
        this.notify();
      });
    } else {
      this.authInitialized = true;
      this.resolveReady();
    }
  }

  private async verifyFirebaseAdminAccess(user: User): Promise<boolean> {
    if (!user.emailVerified || !user.email) return false;
    const cleanEmail = user.email.trim().toLowerCase();
    if (ALLOWED_ADMIN_EMAILS.includes(cleanEmail)) {
      await this.ensureAdminRegistryDoc(user);
      return true;
    }

    const adminPath = `admins/${user.uid}`;
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      return snap.exists() && snap.data()?.role === 'admin';
    } catch (error) {
      console.warn(`Admin doc check skipped/denied at ${adminPath}:`, error);
      return false;
    }
  }

  private async ensureAdminRegistryDoc(user: User): Promise<void> {
    if (!user.email || !user.uid) return;
    const adminPath = `admins/${user.uid}`;
    try {
      const ref = doc(db, 'admins', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          email: user.email.trim().toLowerCase(),
          role: 'admin',
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, adminPath);
    }
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify(): void {
    this.listeners.forEach(cb => cb());
  }

  public async waitForAuthReady(): Promise<void> {
    await this.readyPromise;
  }

  private persistSession(data: AdminSessionData): void {
    try {
      sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }

  private getSession(): AdminSessionData | null {
    try {
      const raw = sessionStorage.getItem(this.SESSION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw) as AdminSessionData;
      if (data && data.authenticated && data.email) {
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  public isFirebaseAdminAuthenticated(): boolean {
    return Boolean(this.firebaseUser && this.firebaseAdminVerified);
  }

  public isAuthenticated(): boolean {
    if (this.isFirebaseAdminAuthenticated()) {
      return true;
    }
    const session = this.getSession();
    return Boolean(session?.authenticated && session.mode !== 'firebase');
  }

  public getAuthHeaders(): Record<string, string> {
    if (this.firebaseAdminVerified && this.firebaseIdToken) {
      return { Authorization: `Bearer ${this.firebaseIdToken}` };
    }
    const token = this.getSession()?.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  public async getAuthHeadersAsync(): Promise<Record<string, string>> {
    await this.waitForAuthReady();
    if (this.firebaseAdminVerified && this.firebaseUser) {
      try {
        this.firebaseIdToken = await this.firebaseUser.getIdToken();
        if (this.firebaseIdToken) {
          return { Authorization: `Bearer ${this.firebaseIdToken}` };
        }
      } catch {
        // Fallback to cached token or session token
      }
    }
    return this.getAuthHeaders();
  }

  public async verifyServerSession(): Promise<boolean> {
    await this.waitForAuthReady();
    if (this.isFirebaseAdminAuthenticated()) {
      return true;
    }

    const session = this.getSession();
    if (!session || session.mode === 'firebase') {
      sessionStorage.removeItem(this.SESSION_KEY);
      return false;
    }

    if (session.mode === 'static-local') {
      try {
        const res = await fetch('/api/admin/session', {
          headers: this.getAuthHeaders(),
          cache: 'no-store'
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (!data.authenticated) {
            sessionStorage.removeItem(this.SESSION_KEY);
            return false;
          }
          return true;
        }
        return true;
      } catch {
        return true;
      }
    }

    if (!session.token) {
      sessionStorage.removeItem(this.SESSION_KEY);
      return false;
    }

    try {
      const res = await fetch('/api/admin/session', {
        headers: this.getAuthHeaders(),
        cache: 'no-store'
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (!data.authenticated) {
          sessionStorage.removeItem(this.SESSION_KEY);
          return false;
        }
        return true;
      }
      sessionStorage.removeItem(this.SESSION_KEY);
      return false;
    } catch {
      return false;
    }
  }

  public async signInWithGoogle(): Promise<{ success: boolean; error?: string }> {
    if (!isFirebaseConfigured) {
      return { success: false, error: 'Firebase configuration is missing.' };
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const isAllowed = await this.verifyFirebaseAdminAccess(user);

      if (!isAllowed) {
        const emailLabel = user.email || 'Unknown account';
        await firebaseSignOut(auth);
        sessionStorage.removeItem(this.SESSION_KEY);
        this.firebaseAdminVerified = false;
        this.notify();
        return {
          success: false,
          error: `Access denied for "${emailLabel}". Please sign in with your authorized admin Google account (jihadmd120@gmail.com).`
        };
      }

      this.firebaseUser = user;
      this.firebaseAdminVerified = true;
      try {
        this.firebaseIdToken = await user.getIdToken();
      } catch {
        this.firebaseIdToken = null;
      }
      this.persistSession({
        authenticated: true,
        email: user.email || 'jihadmd120@gmail.com',
        uid: user.uid,
        mode: 'firebase',
        loggedInAt: new Date().toISOString()
      });
      this.notify();
      return { success: true };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Google sign-in window was closed before completing.' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          success: false,
          error: 'Sign-in popup was blocked by the browser. Please allow popups for this site and try again.'
        };
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        return {
          success: false,
          error: `Domain "${host}" is not yet authorized in Firebase Console. Go to Firebase Console -> Authentication -> Settings -> Authorized domains and add "${host}".`
        };
      }
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      return { success: false, error: msg };
    }
  }

  private async verifyStaticCredentials(
    cleanInputEmail: string,
    cleanInputPass: string,
    settings?: StoreSettings
  ): Promise<{ success: boolean; error?: string }> {
    const configuredEmail = settings?.adminEmail?.trim().toLowerCase();
    const isEmailAllowed =
      Boolean(configuredEmail && cleanInputEmail === configuredEmail) ||
      ALLOWED_ADMIN_EMAILS.includes(cleanInputEmail);

    if (!isEmailAllowed) {
      return { success: false, error: 'Invalid admin email address.' };
    }

    const configuredLocalPass = settings?.adminPassword?.trim();
    if (configuredLocalPass && cleanInputPass === configuredLocalPass) {
      this.persistSession({
        authenticated: true,
        email: cleanInputEmail,
        mode: 'static-local',
        loggedInAt: new Date().toISOString()
      });
      this.notify();
      return { success: true };
    }

    const expectedDigests =
      typeof __STATIC_AUTH_DIGESTS__ !== 'undefined' && Array.isArray(__STATIC_AUTH_DIGESTS__)
        ? __STATIC_AUTH_DIGESTS__
        : [];

    const candidateDigest = await computeSha256Hex(
      `quicklyksa-static-v1:${cleanInputEmail}:${cleanInputPass}`
    );

    if (expectedDigests.includes(candidateDigest)) {
      this.persistSession({
        authenticated: true,
        email: cleanInputEmail,
        mode: 'static-local',
        loggedInAt: new Date().toISOString()
      });
      this.notify();
      return { success: true };
    }

    return {
      success: false,
      error: 'Incorrect admin email or password. Please verify your credentials.'
    };
  }

  public async login(
    inputEmail: string,
    inputPass: string,
    settings?: StoreSettings
  ): Promise<{ success: boolean; error?: string }> {
    const cleanInputEmail = inputEmail.trim().toLowerCase();
    const cleanInputPass = inputPass.trim();

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanInputEmail, password: cleanInputPass })
      });

      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data.success) {
          this.persistSession({
            authenticated: true,
            email: data.email || cleanInputEmail,
            token: data.token,
            mode: 'server',
            loggedInAt: new Date().toISOString()
          });
          this.notify();
          return { success: true };
        }
        return { success: false, error: data.error || 'Invalid admin credentials.' };
      }

      return await this.verifyStaticCredentials(cleanInputEmail, cleanInputPass, settings);
    } catch {
      return await this.verifyStaticCredentials(cleanInputEmail, cleanInputPass, settings);
    }
  }

  public async logout(): Promise<void> {
    sessionStorage.removeItem(this.SESSION_KEY);
    this.firebaseAdminVerified = false;
    this.firebaseUser = null;
    this.firebaseIdToken = null;
    if (isFirebaseConfigured && auth.currentUser) {
      await firebaseSignOut(auth).catch(() => {});
    }
    fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    this.notify();
  }

  public getSessionEmail(): string | null {
    return this.firebaseUser?.email || this.getSession()?.email || null;
  }
}

export const authService = new AuthService();
