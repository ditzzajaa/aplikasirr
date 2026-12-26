const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {setGlobalOptions} = require("firebase-functions/v2");
const admin = require("firebase-admin");
admin.initializeApp();
setGlobalOptions({region:"europe-west1",maxInstances:5});

exports.createMember = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated","Silakan login terlebih dahulu.");
  const caller = await admin.database().ref(`users/${request.auth.uid}`).get();
  if (!caller.exists() || caller.val().role !== "admin") {
    throw new HttpsError("permission-denied","Hanya Admin yang dapat membuat akun.");
  }
  const {username,name,password} = request.data || {};
  if (typeof username !== "string" || !/^[a-z0-9._-]{3,24}$/.test(username)) {
    throw new HttpsError("invalid-argument","Username tidak valid.");
  }
  if (typeof name !== "string" || !name.trim() || name.length > 70) {
    throw new HttpsError("invalid-argument","Nama member tidak valid.");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new HttpsError("invalid-argument","Password minimal 8 karakter.");
  }
  const email = `${username}@raja-bunga.local`;
  try {
    const user = await admin.auth().createUser({email,password,displayName:name.trim(),disabled:false});
    await admin.database().ref(`users/${user.uid}`).set({
      username,name:name.trim(),role:"member",createdAt:admin.database.ServerValue.TIMESTAMP,createdBy:request.auth.uid
    });
    return {uid:user.uid,username};
  } catch (err) {
    if (err.code === "auth/email-already-exists") throw new HttpsError("already-exists","Username sudah digunakan.");
    console.error("createMember failed",err);
    throw new HttpsError("internal","Tidak dapat membuat akun member.");
  }
});