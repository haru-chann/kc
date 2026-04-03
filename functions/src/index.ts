import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

/**
 * Callable Function to assign or revoke admin custom claims.
 * Only existing admins can call this function.
 */
export const manageAdminClaim = functions.https.onCall(async (data, context) => {
  // 1. Verify caller is an admin
  if (context.auth?.token.admin !== true) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Only full administrators can assign or revoke admin roles."
    );
  }

  const targetEmail = data.email;
  const makeAdmin = data.makeAdmin === true;

  if (!targetEmail) {
    throw new functions.https.HttpsError("invalid-argument", "Target email is required.");
  }

  try {
    // 2. Lookup the user by email
    const user = await admin.auth().getUserByEmail(targetEmail);

    // 3. Set the custom claim
    await admin.auth().setCustomUserClaims(user.uid, { admin: makeAdmin });

    // Optional: Write role to Firestore (kept here for backwards compatibility if needed, 
    // although client should ONLY use token claims)
    await admin.firestore().collection("users").doc(user.uid).set(
      { role: makeAdmin ? "admin" : "user" },
      { merge: true }
    );

    return { 
      message: `Successfully ${makeAdmin ? "granted" : "revoked"} admin claim for ${targetEmail}.`,
      uid: user.uid
    };
  } catch (error: any) {
    throw new functions.https.HttpsError("internal", error.message);
  }
});

/**
 * Triggered Function to clean up Storage files when a property is permanently deleted.
 */
export const onPropertyDeleted = functions.firestore
  .document("properties/{propertyId}")
  .onDelete(async (snap, context) => {
    const propertyData = snap.data();
    const userId = propertyData.userId;

    if (!userId) return null;

    // A robust property cleanup would verify specific paths in the bucket.
    // For now, this is a placeholder demonstrating the hook, since deleting all files for a 
    // user path might affect other properties if they share a generic directory.
    // Assuming bucket path structure includes property ID somehow or exact image URLs:
    
    // const bucket = admin.storage().bucket();
    // propertyData.images?.forEach(async (url: string) => { ... decode path and delete });

    console.log(`Property ${context.params.propertyId} deleted. Cleanup triggered.`);
    return null;
  });
