import admin from "firebase-admin";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import fs from "fs";

// Usage: node scripts/set-admin.js <user-email>

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const serviceAccountPath = join(__dirname, "serviceAccountKey.json");

if (!fs.existsSync(serviceAccountPath)) {
  console.error("❌ ERROR: serviceAccountKey.json not found in the scripts folder!");
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const args = process.argv.slice(2);
const target = args[0];

if (!target) {
  console.error("❌ ERROR: Please provide the email address or UID of the user.");
  console.log("Usage: node scripts/set-admin.js <email-or-uid>");
  process.exit(1);
}

async function makeAdmin() {
  try {
    let user;
    // Check if target looks like a UID (no @ symbol)
    if (target.includes("@")) {
      user = await admin.auth().getUserByEmail(target);
    } else {
      user = await admin.auth().getUser(target);
    }
    
    // 1. Set Firebase Auth Custom Claim
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log("✅ Custom Claim set: admin = true");
    
    // 2. ALSO write to Firestore so the app can read it immediately without token refresh
    const db = admin.firestore();
    await db.collection("users").doc(user.uid).set({ role: "admin" }, { merge: true });
    console.log("✅ Firestore role set: role = admin");
    
    console.log(`\n🎉 SUCCESS: ${user.email} is now a full admin!`);
    console.log(`User UID: ${user.uid}`);
    console.log("\n👉 Please log out and log back in on the website to see the Admin Dashboard.");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ ERROR:");
    console.error(error.message);
    process.exit(1);
  }
}

makeAdmin();
