import { createClient } from "@supabase/supabase-js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run demo seed in production (NODE_ENV=production).");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const allowedUrl = process.env.DEMO_ALLOWED_SUPABASE_URL;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

if (!allowedUrl || url !== allowedUrl) {
  console.error(
    "Refusing to run: NEXT_PUBLIC_SUPABASE_URL must match DEMO_ALLOWED_SUPABASE_URL."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  {
    email: "student.demo@example.com",
    password: "Student@Demo2026",
    full_name: "Demo Student",
    role: "student",
    faculty_id: "fac-feat",
    programme_id: "prog-btech",
    term_id: "term-btech-4",
    branch_id: "22222222-0001-4000-8000-000000000001",
    year: 2,
    semester: 4,
    exam_date: "2026-12-22",
    exam_label: "End-Semester Exams",
  },
  {
    email: "medstudent.demo@example.com",
    password: "MedStudent@Demo2026",
    full_name: "Demo Medical Student",
    role: "student",
    faculty_id: "fac-medicine",
    programme_id: "prog-mbbs",
    term_id: "term-mbbs-1",
    branch_id: null,
    year: 1,
    semester: 1,
    exam_date: "2026-12-28",
    exam_label: "First Professional Exams",
  },
  {
    email: "faculty.demo@example.com",
    password: "Faculty@Demo2026",
    full_name: "Demo Faculty",
    role: "faculty_admin",
    faculty_id: "fac-feat",
    programme_id: "prog-btech",
    term_id: null,
    branch_id: null,
    year: null,
    semester: null,
    exam_date: null,
    exam_label: null,
  },
  {
    email: "admin.demo@example.com",
    password: "Admin@Demo2026",
    full_name: "Demo Admin",
    role: "admin",
    faculty_id: null,
    programme_id: null,
    term_id: null,
    branch_id: null,
    year: null,
    semester: null,
    exam_date: null,
    exam_label: null,
  },
] as const;

async function main() {
  const { data: existingList, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  const userIds: Record<string, string> = {};

  for (const u of DEMO_USERS) {
    const existing = existingList.users.find(
      (x) => x.email?.toLowerCase() === u.email.toLowerCase()
    );

    let uid: string;
    if (existing) {
      const { data: updated, error: updErr } = await supabase.auth.admin.updateUserById(
        existing.id,
        {
          password: u.password,
          email_confirm: true,
          user_metadata: { full_name: u.full_name },
        }
      );
      if (updErr || !updated.user) throw updErr;
      uid = updated.user.id;
    } else {
      const { data: created, error: crtErr } = await supabase.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { full_name: u.full_name },
      });
      if (crtErr || !created.user) throw crtErr;
      uid = created.user.id;
    }

    userIds[u.email] = uid;

    const { error: profErr } = await supabase.from("profiles").upsert({
      id: uid,
      email: u.email,
      full_name: u.full_name,
      role: u.role,
      faculty_id: u.faculty_id,
      programme_id: u.programme_id,
      term_id: u.term_id,
      branch_id: u.branch_id,
      year: u.year,
      semester: u.semester,
      exam_date: u.exam_date,
      exam_label: u.exam_label,
      is_active: true,
    });
    if (profErr) throw profErr;
    console.log(`Seeded ${u.email} (${u.role})`);
  }

  // Seed Engineering student demo data (3 bookmarks, 40% OS progress = 2/5 units, 1 snippet)
  const engId = userIds["student.demo@example.com"];
  if (engId) {
    await supabase.from("bookmarks").delete().eq("user_id", engId);
    await supabase.from("bookmarks").insert([
      { user_id: engId, item_type: "paper", paper_id: "77777777-0001-4000-8000-000000000001", subject_id: "33333333-0001-4000-8000-000000000001" },
      { user_id: engId, item_type: "paper", paper_id: "77777777-0005-4000-8000-000000000005", subject_id: "33333333-0002-4000-8000-000000000002" },
      { user_id: engId, item_type: "topic", topic_id: "66666666-0003-4000-8000-000000000003", subject_id: "33333333-0001-4000-8000-000000000001" },
    ]);

    await supabase.from("progress").upsert([
      { user_id: engId, unit_id: "55555555-0001-4000-8000-000000000001", done: true },
      { user_id: engId, unit_id: "55555555-0002-4000-8000-000000000002", done: true },
    ]);

    await supabase.from("code_snippets").delete().eq("user_id", engId);
    await supabase.from("code_snippets").insert({
      user_id: engId,
      title: "FCFS Scheduling Demo",
      language: "c",
      source_code: '#include <stdio.h>\nint main(){ printf("FCFS Demo\\n"); return 0; }',
      stdin: "",
      is_public: false,
    });
  }

  // Seed Medical student demo data (2 bookmarks)
  const medId = userIds["medstudent.demo@example.com"];
  if (medId) {
    await supabase.from("bookmarks").delete().eq("user_id", medId);
    await supabase.from("bookmarks").insert([
      { user_id: medId, item_type: "subject", subject_id: "33333333-0005-4000-8000-000000000005" },
      { user_id: medId, item_type: "subject", subject_id: "33333333-0006-4000-8000-000000000006" },
    ]);
  }

  // Seed Faculty admin pending uploads (2) & report (1) for FEAT
  const facId = userIds["faculty.demo@example.com"];
  if (facId) {
    await supabase.from("uploads_queue").insert([
      {
        uploaded_by: engId ?? facId,
        branch_id: "22222222-0001-4000-8000-000000000001",
        semester: 4,
        subject_id: "33333333-0001-4000-8000-000000000001",
        title: "OS — End-Sem Dec 2023 (Demo Pending 1)",
        year: 2023,
        exam_type: "end-sem",
        marks: 70,
        file_url: "/api/sample-pdf/os-2023-end-sem",
        status: "pending",
      },
      {
        uploaded_by: engId ?? facId,
        branch_id: "22222222-0001-4000-8000-000000000001",
        semester: 4,
        subject_id: "33333333-0002-4000-8000-000000000002",
        title: "DBMS — Mid-Sem Oct 2023 (Demo Pending 2)",
        year: 2023,
        exam_type: "mid-sem",
        marks: 30,
        file_url: "/api/sample-pdf/dbms-2024-mid-sem",
        status: "pending",
      },
    ]);

    await supabase.from("reports").insert({
      reporter_id: engId ?? null,
      paper_id: "77777777-0001-4000-8000-000000000001",
      subject_name: "Operating Systems",
      reason: "Incorrect year or exam type label",
      details: "Demo report for Engineering faculty review.",
      status: "open",
    });
  }

  console.log("Demo users and data seeded successfully.");
}

main().catch((err) => {
  console.error("Demo seed failed:", err);
  process.exit(1);
});
