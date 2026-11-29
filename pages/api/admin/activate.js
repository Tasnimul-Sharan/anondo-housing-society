import { apiHandler, database } from "../../../lib/recruitment/server.mjs";
import { RequestError } from "../../../lib/recruitment/validation.mjs";

// Allows a pre-authorized administrator in public.recruitment_admins (e.g. migrated from Supabase)
// whose account does not yet exist in neon_auth."user" to confirm eligibility before initial sign-up.
export default apiHandler(["GET"], async (req, res) => {
  const email = String(req.query?.email || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new RequestError("Enter a valid email address.");
  }

  const db = database();
  const adminRes = await db.query(
    "SELECT email, user_id FROM public.recruitment_admins WHERE email = $1 LIMIT 1",
    [email]
  );
  if (!adminRes.rows.length) {
    return res.status(200).json({ canActivate: false });
  }

  try {
    const existingAuth = await db.query(
      'SELECT id FROM neon_auth."user" WHERE lower(email) = $1 LIMIT 1',
      [email]
    );
    return res.status(200).json({ canActivate: existingAuth.rows.length === 0 });
  } catch {
    return res.status(200).json({ canActivate: false });
  }
});
