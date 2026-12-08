import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_EMAILS = [
  "student.demo@example.com",
  "medstudent.demo@example.com",
  "faculty.demo@example.com",
  "admin.demo@example.com",
];

async function main() {
  const { data: list, error } = await supabase.auth.admin.listUsers();
  if (error) throw error;

  for (const email of DEMO_EMAILS) {
    const user = list.users.find((u) => u.email?.toLowerCase() === email);
    if (user) {
      await supabase.auth.admin.deleteUser(user.id);
      console.log(`Deleted demo user: ${email}`);
    }
  }

  console.log("All demo users removed.");
}

main().catch((err) => {
  console.error("Failed to remove demo users:", err);
  process.exit(1);
});
