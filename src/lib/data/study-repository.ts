import {
  DEFAULT_EXAM_INSTRUCTIONS,
  SEED_OS_FULL_PAPER_QUESTIONS,
} from "@/lib/full-paper/seed-paper";
import {
  SEED_BRANCHES,
  SEED_COLLEGE,
  SEED_PAPERS,
  SEED_PRACTICALS,
  SEED_REPEATED_TOPICS,
  SEED_SUBJECTS,
  SEED_SYLLABUS_VERSIONS,
  SEED_TOPICS,
  SEED_UNITS,
  SEED_VIVA,
} from "@/lib/seed-data";
import { createServerSupabase } from "@/lib/supabase/server";
import type {
  Branch,
  FullPaperPayload,
  Paper,
  PaperQuestion,
  Practical,
  Profile,
  RepeatedTopicSummary,
  Subject,
  SyllabusVersion,
  Unit,
} from "@/lib/types";

export async function getBranches(): Promise<Branch[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return SEED_BRANCHES;

  const { data, error } = await supabase
    .from("branches")
    .select("*")
    .order("name");

  if (error || !data || data.length === 0) return SEED_BRANCHES;
  return data as Branch[];
}

export async function getSubjectsWithCounts(filters?: {
  branchId?: string;
  semester?: number;
}): Promise<Subject[]> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return SEED_SUBJECTS.filter((s) => {
      if (filters?.branchId && s.branch_id !== filters.branchId) return false;
      if (filters?.semester && s.semester !== filters.semester) return false;
      return true;
    }).map((s) => enrichSeedSubject(s));
  }

  let query = supabase.from("subjects").select("*, branch:branches(*)").order("code");
  if (filters?.branchId) query = query.eq("branch_id", filters.branchId);
  if (filters?.semester) query = query.eq("semester", filters.semester);

  const { data: subjects, error } = await query;
  if (error || !subjects) {
    return SEED_SUBJECTS.map((s) => enrichSeedSubject(s));
  }

  const subjectIds = subjects.map((s) => s.id);
  if (subjectIds.length === 0) return [];

  const [{ data: papers }, { data: practicals }, { data: versions }] = await Promise.all([
    supabase
      .from("papers")
      .select("subject_id")
      .in("subject_id", subjectIds)
      .eq("status", "approved"),
    supabase.from("practicals").select("subject_id").in("subject_id", subjectIds),
    supabase
      .from("syllabus_versions")
      .select("id, subject_id, is_default")
      .in("subject_id", subjectIds),
  ]);

  const versionIds = (versions ?? []).map((v) => v.id);
  const { data: units } = versionIds.length
    ? await supabase.from("units").select("syllabus_version_id").in("syllabus_version_id", versionIds)
    : { data: [] };

  return (subjects as Subject[]).map((subject) => {
    const defaultVersion =
      versions?.find((v) => v.subject_id === subject.id && v.is_default) ??
      versions?.find((v) => v.subject_id === subject.id);

    return {
      ...subject,
      paper_count: papers?.filter((p) => p.subject_id === subject.id).length ?? 0,
      practical_count: practicals?.filter((p) => p.subject_id === subject.id).length ?? 0,
      unit_count: defaultVersion
        ? units?.filter((u) => u.syllabus_version_id === defaultVersion.id).length ?? 0
        : 0,
    };
  });
}

function enrichSeedSubject(subject: Subject): Subject {
  const branch = SEED_BRANCHES.find((b) => b.id === subject.branch_id);
  const defaultVersion =
    SEED_SYLLABUS_VERSIONS.find((v) => v.subject_id === subject.id && v.is_default) ??
    SEED_SYLLABUS_VERSIONS.find((v) => v.subject_id === subject.id);
  const unitCount = defaultVersion
    ? SEED_UNITS.filter((u) => u.syllabus_version_id === defaultVersion.id).length
    : 0;
  const paperCount = SEED_PAPERS.filter(
    (p) => p.subject_id === subject.id && p.status === "approved"
  ).length;
  const practicalCount = SEED_PRACTICALS.filter((p) => p.subject_id === subject.id).length;

  return {
    ...subject,
    branch,
    paper_count: paperCount,
    unit_count: unitCount,
    practical_count: practicalCount,
  };
}

export interface SubjectDetailPayload {
  subject: Subject;
  papers: Paper[];
  versions: SyllabusVersion[];
  unitsByVersion: Record<string, Unit[]>;
  practicals: Practical[];
  repeatedTopics: RepeatedTopicSummary[];
}

export async function getSubjectBySlug(slug: string): Promise<SubjectDetailPayload | null> {
  const supabase = await createServerSupabase();

  if (!supabase) {
    const seed = SEED_SUBJECTS.find((s) => s.slug === slug);
    if (!seed) return null;
    const subject = enrichSeedSubject(seed);
    const versions = SEED_SYLLABUS_VERSIONS.filter((v) => v.subject_id === subject.id);
    const unitsByVersion: Record<string, Unit[]> = {};
    for (const v of versions) {
      unitsByVersion[v.id] = SEED_UNITS.filter((u) => u.syllabus_version_id === v.id)
        .sort((a, b) => a.unit_number - b.unit_number)
        .map((u) => ({
          ...u,
          topics: SEED_TOPICS.filter((t) => t.unit_id === u.id).sort(
            (a, b) => a.sort_order - b.sort_order
          ),
        }));
    }
    const practicals = SEED_PRACTICALS.filter((p) => p.subject_id === subject.id)
      .sort((a, b) => a.experiment_number - b.experiment_number)
      .map((p) => ({
        ...p,
        viva_questions: SEED_VIVA.filter((q) => q.practical_id === p.id).sort(
          (a, b) => a.sort_order - b.sort_order
        ),
      }));
    const papers = SEED_PAPERS.filter(
      (p) => p.subject_id === subject.id && p.status === "approved"
    ).sort((a, b) => b.year - a.year);

    return {
      subject,
      papers,
      versions,
      unitsByVersion,
      practicals,
      repeatedTopics: SEED_REPEATED_TOPICS[subject.id] ?? [],
    };
  }

  const { data: subjectData, error } = await supabase
    .from("subjects")
    .select("*, branch:branches(*)")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !subjectData) {
    return null;
  }

  const subject = subjectData as Subject;

  const [{ data: papers }, { data: versions }, { data: practicals }] = await Promise.all([
    supabase
      .from("papers")
      .select("*")
      .eq("subject_id", subject.id)
      .eq("status", "approved")
      .order("year", { ascending: false }),
    supabase
      .from("syllabus_versions")
      .select("*")
      .eq("subject_id", subject.id)
      .order("label", { ascending: false }),
    supabase
      .from("practicals")
      .select("*")
      .eq("subject_id", subject.id)
      .order("experiment_number"),
  ]);

  const versionIds = (versions ?? []).map((v) => v.id);
  const { data: unitsData } = versionIds.length
    ? await supabase
        .from("units")
        .select("*")
        .in("syllabus_version_id", versionIds)
        .order("unit_number")
    : { data: [] };

  const unitIds = (unitsData ?? []).map((u) => u.id);
  const { data: topicsData } = unitIds.length
    ? await supabase.from("topics").select("*").in("unit_id", unitIds).order("sort_order")
    : { data: [] };

  const unitsByVersion: Record<string, Unit[]> = {};
  for (const v of (versions ?? []) as SyllabusVersion[]) {
    unitsByVersion[v.id] = ((unitsData ?? []) as Unit[])
      .filter((u) => u.syllabus_version_id === v.id)
      .map((u) => ({
        ...u,
        topics: (topicsData ?? []).filter((t) => t.unit_id === u.id),
      }));
  }

  const practicalIds = (practicals ?? []).map((p) => p.id);
  const { data: vivaData } = practicalIds.length
    ? await supabase
        .from("viva_questions")
        .select("*")
        .in("practical_id", practicalIds)
        .order("sort_order")
    : { data: [] };

  const enrichedPracticals: Practical[] = ((practicals ?? []) as Practical[]).map((p) => ({
    ...p,
    viva_questions: (vivaData ?? []).filter((v) => v.practical_id === p.id),
  }));

  // Compute most repeated topics from paper_unit_tags
  const paperIds = (papers ?? []).map((p) => p.id);
  let repeatedTopics: RepeatedTopicSummary[] = [];
  if (paperIds.length > 0) {
    const { data: tags } = await supabase
      .from("paper_unit_tags")
      .select("paper_id, unit_id, topic_id, question_count")
      .in("paper_id", paperIds);

    if (tags && tags.length > 0) {
      const grouped = new Map<
        string,
        {
          unit_id: string;
          topic_id: string | null;
          paperIds: Set<string>;
          totalQuestions: number;
        }
      >();
      for (const tag of tags) {
        const key = `${tag.unit_id}:${tag.topic_id ?? "unit"}`;
        const entry = grouped.get(key) ?? {
          unit_id: tag.unit_id,
          topic_id: tag.topic_id,
          paperIds: new Set<string>(),
          totalQuestions: 0,
        };
        entry.paperIds.add(tag.paper_id);
        entry.totalQuestions += tag.question_count ?? 1;
        grouped.set(key, entry);
      }

      repeatedTopics = Array.from(grouped.values())
        .map((entry) => {
          const unit = (unitsData ?? []).find((u) => u.id === entry.unit_id);
          const topic = (topicsData ?? []).find((t) => t.id === entry.topic_id);
          return {
            unit_id: entry.unit_id,
            unit_number: unit?.unit_number ?? 1,
            unit_title: unit?.title ?? "Unit",
            topic_id: entry.topic_id,
            topic_title: topic?.title ?? unit?.title ?? "Core Topic",
            paper_appearances: entry.paperIds.size,
            total_questions: entry.totalQuestions,
          };
        })
        .sort((a, b) => b.paper_appearances - a.paper_appearances || b.total_questions - a.total_questions);
    }
  }

  return {
    subject,
    papers: (papers ?? []) as Paper[],
    versions: (versions ?? []) as SyllabusVersion[],
    unitsByVersion,
    practicals: enrichedPracticals,
    repeatedTopics,
  };
}

export async function getCurrentProfile(): Promise<{
  profile: Profile | null;
  isConfigured: boolean;
}> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return { profile: null, isConfigured: false };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { profile: null, isConfigured: true };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { profile: (profile as Profile | null) ?? null, isConfigured: true };
}

export interface SearchResults {
  subjects: Subject[];
  papers: Array<Paper & { subject_slug: string; subject_name: string }>;
  topics: Array<{
    id: string;
    title: string;
    subtopics: string[];
    unit_title: string;
    subject_name: string;
    subject_slug: string;
  }>;
}

export async function searchStudyContent(rawQuery: string): Promise<SearchResults> {
  const q = rawQuery.trim();
  const terms = q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const supabase = await createServerSupabase();
  if (!supabase) {
    return searchSeedContent(terms);
  }

  const [{ data: subjects }, { data: papers }, { data: topics }] = await Promise.all([
    supabase.from("subjects").select("*, branch:branches(*)"),
    supabase.from("papers").select("*, subject:subjects(name, slug)").eq("status", "approved"),
    supabase
      .from("topics")
      .select("*, unit:units(title, syllabus_version:syllabus_versions(subject:subjects(name, slug)))"),
  ]);

  if (!subjects && !papers && !topics) {
    return searchSeedContent(terms);
  }

  const matchedSubjects = ((subjects ?? []) as Subject[]).filter((s) => {
    if (terms.length === 0) return true;
    const hay = `${s.name} ${s.code} ${s.description ?? ""} ${s.branch?.name ?? ""}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });

  const matchedPapers = ((papers ?? []) as Array<Paper & { subject?: { name: string; slug: string } }>)
    .filter((p) => {
      if (terms.length === 0) return true;
      const hay = `${p.title} ${p.year} ${p.exam_type} ${p.marks} ${p.subject?.name ?? ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    })
    .map((p) => ({
      ...p,
      subject_slug: p.subject?.slug ?? "",
      subject_name: p.subject?.name ?? "",
    }));

  const matchedTopics = ((topics ?? []) as Array<{
    id: string;
    title: string;
    subtopics: string[];
    unit?: { title?: string; syllabus_version?: { subject?: { name?: string; slug?: string } } };
  }>)
    .filter((t) => {
      if (terms.length === 0) return true;
      const hay = `${t.title} ${t.subtopics.join(" ")} ${t.unit?.title ?? ""} ${
        t.unit?.syllabus_version?.subject?.name ?? ""
      }`.toLowerCase();
      return terms.every((term) => hay.includes(term));
    })
    .map((t) => ({
      id: t.id,
      title: t.title,
      subtopics: t.subtopics,
      unit_title: t.unit?.title ?? "Unit",
      subject_name: t.unit?.syllabus_version?.subject?.name ?? "Subject",
      subject_slug: t.unit?.syllabus_version?.subject?.slug ?? "",
    }));

  return {
    subjects: matchedSubjects.slice(0, 12),
    papers: matchedPapers.slice(0, 20),
    topics: matchedTopics.slice(0, 20),
  };
}

function searchSeedContent(terms: string[]): SearchResults {
  const subjects = SEED_SUBJECTS.map(enrichSeedSubject).filter((s) => {
    if (terms.length === 0) return true;
    const hay = `${s.name} ${s.code} ${s.description ?? ""} ${s.branch?.name ?? ""}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });

  const papers = SEED_PAPERS.filter((p) => {
    const subj = SEED_SUBJECTS.find((s) => s.id === p.subject_id);
    if (terms.length === 0) return true;
    const hay = `${p.title} ${p.year} ${p.exam_type} ${p.marks} ${subj?.name ?? ""} ${subj?.code ?? ""}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  }).map((p) => {
    const subj = SEED_SUBJECTS.find((s) => s.id === p.subject_id);
    return {
      ...p,
      subject_slug: subj?.slug ?? "operating-systems",
      subject_name: subj?.name ?? "Subject",
    };
  });

  const topics = SEED_TOPICS.filter((t) => {
    const unit = SEED_UNITS.find((u) => u.id === t.unit_id);
    const version = SEED_SYLLABUS_VERSIONS.find((v) => v.id === unit?.syllabus_version_id);
    const subj = SEED_SUBJECTS.find((s) => s.id === version?.subject_id);
    if (terms.length === 0) return true;
    const hay = `${t.title} ${t.subtopics.join(" ")} ${unit?.title ?? ""} ${subj?.name ?? ""}`.toLowerCase();
    return terms.every((term) => hay.includes(term));
  }).map((t) => {
    const unit = SEED_UNITS.find((u) => u.id === t.unit_id);
    const version = SEED_SYLLABUS_VERSIONS.find((v) => v.id === unit?.syllabus_version_id);
    const subj = SEED_SUBJECTS.find((s) => s.id === version?.subject_id);
    return {
      id: t.id,
      title: t.title,
      subtopics: t.subtopics,
      unit_title: unit?.title ?? "Unit",
      subject_name: subj?.name ?? "Subject",
      subject_slug: subj?.slug ?? "operating-systems",
    };
  });

  return { subjects, papers, topics };
}

export async function getFullPaperById(paperId: string): Promise<FullPaperPayload | null> {
  const supabase = await createServerSupabase();

  if (!supabase) {
    const paper = SEED_PAPERS.find((p) => p.id === paperId) ?? SEED_PAPERS[0];
    if (!paper) return null;
    const subject = SEED_SUBJECTS.find((s) => s.id === paper.subject_id) ?? SEED_SUBJECTS[0];
    const branch = SEED_BRANCHES.find((b) => b.id === subject.branch_id) ?? SEED_BRANCHES[0];

    return {
      paper: {
        ...paper,
        month: paper.month ?? "May",
        pattern: paper.pattern ?? "2024 Pattern",
        max_marks: paper.max_marks ?? 70,
        duration_minutes: paper.duration_minutes ?? 150,
        instructions: paper.instructions ?? DEFAULT_EXAM_INSTRUCTIONS,
      },
      subject,
      branch,
      university_name: SEED_COLLEGE.name,
      questions:
        paper.id === "77777777-0001-4000-8000-000000000001"
          ? SEED_OS_FULL_PAPER_QUESTIONS
          : SEED_OS_FULL_PAPER_QUESTIONS.map((q) => ({ ...q, paper_id: paper.id })),
    };
  }

  const { data: paperData } = await supabase
    .from("papers")
    .select("*, subject:subjects(*, branch:branches(*))")
    .eq("id", paperId)
    .maybeSingle();

  if (!paperData) return null;

  const { data: qData } = await supabase
    .from("paper_questions")
    .select("*, unit:units(unit_number, title), topic:topics(title)")
    .eq("paper_id", paperId)
    .order("q_number")
    .order("sub_part");

  const subject = paperData.subject as Subject & { branch?: Branch };
  const branch = subject?.branch ?? SEED_BRANCHES[0];

  const questions: PaperQuestion[] = (qData ?? []).map((row) => ({
    ...row,
    unit_number: row.unit?.unit_number,
    unit_title: row.unit?.title,
    topic_title: row.topic?.title,
  }));

  return {
    paper: {
      ...(paperData as Paper),
      max_marks: paperData.max_marks ?? 70,
      duration_minutes: paperData.duration_minutes ?? 150,
      instructions: paperData.instructions ?? DEFAULT_EXAM_INSTRUCTIONS,
    },
    subject,
    branch,
    university_name: SEED_COLLEGE.name,
    questions: questions.length > 0 ? questions : SEED_OS_FULL_PAPER_QUESTIONS,
  };
}
