// One-off: hash every password still stored as plaintext.
//
//   node scripts/hash-legacy-passwords.mjs            # dry run, only counts
//   node scripts/hash-legacy-passwords.mjs --apply    # actually rewrites rows
//
// Safe to re-run: rows already in scrypt format are skipped, and each row is updated only if it
// still holds the plaintext value we read (so a concurrent login-time upgrade is never clobbered).
// Hash format and parameters must match lib/password.ts.
import "dotenv/config";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import pg from "pg";

const N = 16384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

const hashPassword = (password) =>
    new Promise((resolve, reject) => {
        const salt = randomBytes(16);
        scryptCb(password, salt, KEY_LENGTH, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (err, key) =>
            err
                ? reject(err)
                : resolve(["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$"))
        );
    });

const apply = process.argv.includes("--apply");
if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
    const { rows } = await client.query(`SELECT id, password FROM "User" WHERE password NOT LIKE 'scrypt$%'`);
    console.log(`${rows.length} user(s) with a plaintext password`);

    if (!apply) {
        console.log("Dry run. Re-run with --apply to hash them.");
    } else {
        let updated = 0;
        for (const row of rows) {
            const hashed = await hashPassword(row.password);
            const res = await client.query(`UPDATE "User" SET password = $1 WHERE id = $2 AND password = $3`, [
                hashed,
                row.id,
                row.password,
            ]);
            updated += res.rowCount ?? 0;
        }
        console.log(`Hashed ${updated} password(s).`);
    }
} finally {
    await client.end();
}
