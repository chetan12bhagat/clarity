export type UserRole = "student" | "contributor" | "faculty_admin" | "admin";
export type TermType = "semester" | "professional_year";
export type PracticalType = "lab" | "osce" | "spotter";
export type ExamType = "mid-sem" | "end-sem" | "re-exam";
export type PaperStatus = "pending" | "approved" | "rejected";
export type ReportStatus = "open" | "resolved" | "dismissed";
export type BloomLevel = "Remember" | "Understand" | "Apply" | "Analyze";
export type SubPart = "a" | "b" | "c";

export interface Faculty {
  id: string;
  name: string;
  short_name: string;
  slug: string;
}

export interface Institute {
  id: string;
  faculty_id: string;
  name: string;
  short_name: string;
}

export interface Programme {
  id: string;
  faculty_id: string;
  institute_id: string | null;
  name: string;
  slug: string;
  term_type: TermType;
  duration_terms: number;
}

export interface Term {
  id: string;
  programme_id: string;
  name: string;
  sort_order: number;
}

export interface PaperTemplate {
  id: string;
  programme_id: string;
  name: string;
  max_marks: number;
  duration_minutes: number;
  instructions: string[];
  structure: Record<string, unknown>;
}

export interface College {
  id: string;
  name: string;
  short_name: string;
  city: string | null;
}

export interface Branch {
  id: string;
  college_id: string;
  name: string;
  code: string;
  slug: string;
  total_semesters: number;
}

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  branch_id: string | null;
  year: number | null;
  semester: number | null;
  exam_date: string | null;
  exam_label: string | null;
  low_data_mode: boolean;
}

export interface Subject {
  id: string;
  branch_id: string;
  semester: number;
  code: string;
  name: string;
  slug: string;
  credits: number;
  description: string | null;
  marking_scheme: string | null;
  reference_books: string[];
  download_count: number;
  branch?: Branch;
  paper_count?: number;
  unit_count?: number;
  practical_count?: number;
}

export interface SyllabusVersion {
  id: string;
  subject_id: string;
  label: string;
  is_default: boolean;
  source_credit: string | null;
}

export interface Topic {
  id: string;
  unit_id: string;
  title: string;
  subtopics: string[];
  sort_order: number;
}

export interface Unit {
  id: string;
  syllabus_version_id: string;
  unit_number: number;
  title: string;
  hours: number;
  description: string | null;
  topics?: Topic[];
}

export interface Paper {
  id: string;
  subject_id: string;
  title: string;
  year: number;
  month?: string | null;
  pattern?: string | null;
  exam_type: ExamType;
  marks: number;
  max_marks?: number;
  duration_minutes?: number;
  instructions?: string[];
  is_model_paper?: boolean;
  file_url: string;
  file_size_bytes: number | null;
  source_credit: string | null;
  source_url?: string | null;
  uploaded_by: string | null;
  status: PaperStatus;
  download_count: number;
  created_at: string;
  subject?: Subject;
}

export interface PaperQuestion {
  id: string;
  paper_id: string;
  q_number: number; // 1..8
  pair_group: number; // 1..4
  sub_part: SubPart;
  text: string;
  marks: number;
  unit_id: string;
  topic_id: string | null;
  co: string; // CO1..CO5
  bloom_level: BloomLevel;
  has_diagram: boolean;
  model_answer: string | null;
  unit_title?: string;
  unit_number?: number;
  topic_title?: string;
}

export interface FullPaperPayload {
  paper: Paper;
  subject: Subject;
  branch: Branch;
  university_name: string;
  questions: PaperQuestion[];
}

export interface RepeatedTopicSummary {
  unit_id: string;
  unit_number: number;
  unit_title: string;
  topic_id: string | null;
  topic_title: string;
  paper_appearances: number;
  total_questions: number;
}

export interface VivaQuestion {
  id: string;
  practical_id: string;
  question: string;
  answer: string;
  sort_order: number;
}

export interface Practical {
  id: string;
  subject_id: string;
  experiment_number: number;
  title: string;
  aim: string;
  theory: string;
  procedure: string;
  sample_code: string | null;
  sample_language?: "c" | "cpp" | "java" | "python" | "javascript";
  sample_stdin?: string;
  expected_output?: string;
  diagram_note: string | null;
  lab_manual_url: string | null;
  source_credit: string | null;
  viva_questions?: VivaQuestion[];
}

export interface CodeSnippet {
  id: string;
  user_id: string;
  title: string;
  language: "c" | "cpp" | "java" | "python" | "javascript";
  source_code: string;
  stdin: string;
  practical_id: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  compile_output: string;
  status: string;
  time: string | null;
  memory: number | null;
}

export interface Bookmark {
  id: string;
  user_id: string;
  item_type: "paper" | "topic" | "subject";
  paper_id: string | null;
  topic_id: string | null;
  subject_id: string | null;
  created_at: string;
  paper?: Paper;
  topic?: Topic;
  subject?: Subject;
}

export interface StudyNote {
  id: string;
  user_id: string;
  subject_id: string | null;
  paper_id: string | null;
  topic_id: string | null;
  title: string;
  content: string;
  updated_at: string;
  subject_name?: string;
}

export interface UploadQueueItem {
  id: string;
  uploaded_by: string;
  branch_id: string;
  semester: number;
  subject_id: string;
  title: string;
  year: number;
  exam_type: ExamType;
  marks: number;
  unit_ids: string[];
  source_credit: string | null;
  file_url: string;
  notes: string | null;
  status: PaperStatus;
  review_note: string | null;
  created_at: string;
  subject_name?: string;
  branch_name?: string;
}

export interface ReportItem {
  id: string;
  reporter_id: string | null;
  paper_id: string | null;
  subject_name: string | null;
  reason: string;
  details: string | null;
  contact_email: string | null;
  status: ReportStatus;
  created_at: string;
  paper_title?: string;
}

export interface RecentItem {
  id: string;
  item_type: "subject" | "paper" | "practical";
  label: string;
  href: string;
  viewed_at: string;
}
