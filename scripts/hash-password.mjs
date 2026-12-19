import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error(
    'Usage: npm run hash-password -- "YourStrongPassword" (minimum 8 characters)'
  );
  process.exit(1);
}

const salt = bcrypt.genSaltSync(12);
const hash = bcrypt.hashSync(password, salt);
const escaped = hash.replace(/\$/g, "\\$");
const b64 = Buffer.from(hash, "utf-8").toString("base64");

console.log("\n=== Mivaan Collection Admin Credentials ===\n");
console.log("# For Vercel Environment Variables (paste raw):");
console.log("ADMIN_PASSWORD_HASH=" + hash);
console.log("\n# For Next.js .env.local (escape $ so dotenv-expand keeps the hash intact):");
console.log("ADMIN_PASSWORD_HASH=" + escaped);
console.log("# Or use base64 (works everywhere without escaping):");
console.log("ADMIN_PASSWORD_HASH_B64=" + b64);
console.log("\nSESSION_SECRET=" + crypto.randomBytes(32).toString("hex") + "\n");
