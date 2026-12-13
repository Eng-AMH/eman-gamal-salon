import { pbkdf2Sync, randomUUID } from "node:crypto";
const [,, user, pass, name] = process.argv;
if (!user || !pass || pass.length < 10) { console.error("usage: node mkadmin.mjs <username> <password(10+ chars)> [display name]"); process.exit(1); }
const salt = randomUUID();
const hash = pbkdf2Sync(pass, salt, 100000, 32, "sha256").toString("base64url");
const q = s => s.replace(/'/g, "''");
console.log(`INSERT INTO users(username,hash,salt,name,role,active) VALUES('${q(user.toLowerCase())}','${hash}','${salt}','${q(name || user)}','admin',1);`);
