import "server-only";

import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash, type ScryptOptions } from "node:crypto";

/**
 * Password hashing with Node's built-in scrypt (no native deps, works on Alpine).
 *
 * Stored format: scrypt$<N>$<r>$<p>$<salt b64>$<hash b64>
 * Parameters are stored with each hash so they can be raised later without breaking old hashes.
 * Keep in sync with scripts/hash-legacy-passwords.mjs.
 */
const PREFIX = "scrypt";
const N = 16384; // CPU/memory cost (~16 MiB per hash)
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

const scrypt = (password: string, salt: Buffer, keylen: number, options: ScryptOptions) =>
    new Promise<Buffer>((resolve, reject) => {
        scryptCb(password, salt, keylen, { ...options, maxmem: 64 * 1024 * 1024 }, (err, key) =>
            err ? reject(err) : resolve(key)
        );
    });

export const isPasswordHash = (stored: string) => stored.startsWith(`${PREFIX}$`);

export const hashPassword = async (password: string): Promise<string> => {
    const salt = randomBytes(SALT_BYTES);
    const key = await scrypt(password, salt, KEY_LENGTH, { N, r: R, p: P });
    return [PREFIX, N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
};

/** Constant-time comparison of two strings of possibly different length. */
const safeEqualStrings = (a: string, b: string) =>
    timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export type VerifyResult = { ok: boolean; needsRehash: boolean };

/**
 * Verifies a password against a stored value.
 * Accounts created before hashing was introduced still hold plaintext; those verify with a
 * constant-time compare and report needsRehash so the caller can upgrade them on login.
 */
export const verifyPassword = async (password: string, stored: string): Promise<VerifyResult> => {
    if (!isPasswordHash(stored)) {
        return { ok: safeEqualStrings(password, stored), needsRehash: true };
    }

    const parts = stored.split("$");
    if (parts.length !== 6) return { ok: false, needsRehash: false };

    const [, nStr, rStr, pStr, saltB64, hashB64] = parts;
    const n = Number(nStr);
    const r = Number(rStr);
    const p = Number(pStr);
    if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
        return { ok: false, needsRehash: false };
    }

    const expected = Buffer.from(hashB64, "base64");
    const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, { N: n, r, p });
    const ok = actual.length === expected.length && timingSafeEqual(actual, expected);

    return { ok, needsRehash: ok && (n !== N || r !== R || p !== P) };
};

// Precomputed so unknown-email logins spend the same time as wrong-password logins.
let dummyHash: Promise<string> | null = null;

/** Burns one scrypt computation; call when the user doesn't exist to avoid timing-based email enumeration. */
export const verifyAgainstDummy = async (password: string) => {
    dummyHash ??= hashPassword("timing-equalizer-not-a-real-password");
    await verifyPassword(password, await dummyHash);
};
