import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.ADMIN_SEED_EMAIL;

if (!url || !serviceKey || !adminEmail) {
  console.error(
    "Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_SEED_EMAIL"
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: usersData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let targetUser = usersData.users.find(
    (u) => u.email?.toLowerCase() === adminEmail.toLowerCase()
  );

  if (!targetUser) {
    const { data: invited, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
      adminEmail,
      { data: { full_name: "Clarity Administrator" } }
    );
    if (inviteErr) throw inviteErr;
    targetUser = invited.user;
    console.log(`Invited first admin: ${adminEmail}`);
  }

  const { error: upsertErr } = await supabase.from("profiles").upsert({
    id: targetUser.id,
    email: adminEmail,
    full_name: targetUser.user_metadata?.full_name ?? "Clarity Administrator",
    role: "admin",
    is_active: true,
  });
  if (upsertErr) throw upsertErr;

  await supabase.from("audit_logs").insert({
    user_id: targetUser.id,
    action: "admin_created",
    metadata: { seeded: true, email: adminEmail },
  });

  console.log(`Admin role ensured for ${adminEmail} (${targetUser.id})`);
}

main().catch((err) => {
  console.error("Admin seed failed:", err);
  process.exit(1);
});
