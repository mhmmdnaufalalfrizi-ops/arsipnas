// Usage: node scripts/set-super-admin.mjs email@domain.com
// Requires: npm i firebase-admin (jalankan di mesin Anda) dan scripts/serviceAccount.json
import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const email = process.argv[2];
if (!email) { console.error('Berikan email.'); process.exit(1); }

const sa = JSON.parse(readFileSync(new URL('./serviceAccount.json', import.meta.url)));
admin.initializeApp({ credential: admin.credential.cert(sa) });

const user = await admin.auth().getUserByEmail(email);
await admin.auth().setCustomUserClaims(user.uid, { superAdmin: true });
console.log(`Super Admin diset untuk ${email}. Logout lalu login ulang.`);
