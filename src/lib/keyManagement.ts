import { generateSecretKey, getPublicKey } from 'nostr-tools';
import { nip19 } from 'nostr-tools';

export interface KeyPair {
  secretKey: Uint8Array;
  publicKey: string;
  nsec: string;
  npub: string;
}

/**
 * Generate a new ephemeral keypair for betting
 */
export function generateKeyPair(): KeyPair {
  const secretKey = generateSecretKey();
  const publicKey = getPublicKey(secretKey);
  const nsec = nip19.nsecEncode(secretKey);
  const npub = nip19.npubEncode(publicKey);

  return {
    secretKey,
    publicKey,
    nsec,
    npub,
  };
}

/**
 * Decode an nsec to get the secret key
 */
export function decodeNsec(nsec: string): Uint8Array {
  const decoded = nip19.decode(nsec);
  if (decoded.type !== 'nsec') {
    throw new Error('Invalid nsec');
  }
  return decoded.data;
}

/**
 * Store key in localStorage
 */
export function storeKey(nsec: string): void {
  localStorage.setItem('propbet:nsec', nsec);
}

/**
 * Retrieve key from localStorage
 */
export function getStoredKey(): string | null {
  return localStorage.getItem('propbet:nsec');
}

/**
 * Clear stored key
 */
export function clearStoredKey(): void {
  localStorage.removeItem('propbet:nsec');
}

/**
 * Create a return URL with the nsec embedded
 */
export function createReturnUrl(nsec: string): string {
  const url = new URL(window.location.origin);
  url.pathname = '/edit';
  url.searchParams.set('key', nsec);
  return url.toString();
}

/**
 * Extract nsec from URL params
 */
export function getNsecFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('key');
}
