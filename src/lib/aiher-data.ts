import type {
  Faculty,
  Institute,
  PaperTemplate,
  Programme,
  Term,
  UserRole,
} from "./types";

export const AIHER_FACULTIES: Faculty[] = [
  { id: "fac-medicine", name: "Faculty of Medicine", short_name: "Medicine", slug: "medicine" },
  { id: "fac-dental", name: "Faculty of Dental Sciences", short_name: "Dental", slug: "dental" },
  { id: "fac-ayurveda", name: "Faculty of Ayurveda", short_name: "Ayurveda", slug: "ayurveda" },
  { id: "fac-physio", name: "Faculty of Physiotherapy", short_name: "Physiotherapy", slug: "physiotherapy" },
  { id: "fac-nursing", name: "Faculty of Nursing", short_name: "Nursing", slug: "nursing" },
  { id: "fac-pharmacy", name: "Faculty of Pharmacy", short_name: "Pharmacy", slug: "pharmacy" },
  { id: "fac-allied", name: "Faculty of Allied Health Sciences", short_name: "Allied Health", slug: "allied-health" },
  { id: "fac-feat", name: "Faculty of Engineering and Technology", short_name: "FEAT", slug: "engineering" },
];

export const AIHER_INSTITUTES: Institute[] = [
  { id: "inst-jnmc", faculty_id: "fac-medicine", name: "Jawaharlal Nehru Medical College", short_name: "JNMC" },
  { id: "inst-dmmc", faculty_id: "fac-medicine", name: "Datta Meghe Medical College", short_name: "DMMC" },
  { id: "inst-spdc", faculty_id: "fac-dental", name: "Sharad Pawar Dental College", short_name: "SPDC" },
  { id: "inst-mgacrc", faculty_id: "fac-ayurveda", name: "Mahatma Gandhi Ayurved College, Hospital & Research Centre", short_name: "MGACRC" },
  { id: "inst-rnpc", faculty_id: "fac-physio", name: "Ravi Nair Physiotherapy College", short_name: "RNPC" },
  { id: "inst-srmmcon", faculty_id: "fac-nursing", name: "Smt. Radhikabai Meghe Memorial College of Nursing", short_name: "SRMMCON" },
  { id: "inst-dmcp", faculty_id: "fac-pharmacy", name: "Datta Meghe College of Pharmacy", short_name: "DMCP" },
  { id: "inst-sahs", faculty_id: "fac-allied", name: "School of Allied Health Sciences", short_name: "SAHS" },
  { id: "inst-feat", faculty_id: "fac-feat", name: "Faculty of Engineering and Technology", short_name: "FEAT" },
];

export const AIHER_PROGRAMMES: Programme[] = [
  { id: "prog-mbbs", faculty_id: "fac-medicine", institute_id: "inst-jnmc", name: "MBBS", slug: "mbbs", term_type: "professional_year", duration_terms: 4 },
  { id: "prog-mdms", faculty_id: "fac-medicine", institute_id: "inst-jnmc", name: "MD / MS", slug: "md-ms", term_type: "professional_year", duration_terms: 3 },
  { id: "prog-bds", faculty_id: "fac-dental", institute_id: "inst-spdc", name: "BDS", slug: "bds", term_type: "professional_year", duration_terms: 4 },
  { id: "prog-mds", faculty_id: "fac-dental", institute_id: "inst-spdc", name: "MDS", slug: "mds", term_type: "professional_year", duration_terms: 3 },
  { id: "prog-bams", faculty_id: "fac-ayurveda", institute_id: "inst-mgacrc", name: "BAMS", slug: "bams", term_type: "professional_year", duration_terms: 4 },
  { id: "prog-bpt", faculty_id: "fac-physio", institute_id: "inst-rnpc", name: "BPT", slug: "bpt", term_type: "semester", duration_terms: 8 },
  { id: "prog-bsc-nursing", faculty_id: "fac-nursing", institute_id: "inst-srmmcon", name: "B.Sc Nursing", slug: "bsc-nursing", term_type: "semester", duration_terms: 8 },
  { id: "prog-bpharm", faculty_id: "fac-pharmacy", institute_id: "inst-dmcp", name: "B.Pharm", slug: "bpharm", term_type: "semester", duration_terms: 8 },
  { id: "prog-ahs", faculty_id: "fac-allied", institute_id: "inst-sahs", name: "B.Sc Allied Health", slug: "allied-health-bsc", term_type: "semester", duration_terms: 6 },
  { id: "prog-btech", faculty_id: "fac-feat", institute_id: "inst-feat", name: "B.Tech / B.E.", slug: "btech", term_type: "semester", duration_terms: 8 },
  { id: "prog-mtech", faculty_id: "fac-feat", institute_id: "inst-feat", name: "M.Tech", slug: "mtech", term_type: "semester", duration_terms: 4 },
];

export const AIHER_TERMS: Term[] = [
  // MBBS Professional Years
  { id: "term-mbbs-1", programme_id: "prog-mbbs", name: "First Professional", sort_order: 1 },
  { id: "term-mbbs-2", programme_id: "prog-mbbs", name: "Second Professional", sort_order: 2 },
  { id: "term-mbbs-3a", programme_id: "prog-mbbs", name: "Third Part 1", sort_order: 3 },
  { id: "term-mbbs-3b", programme_id: "prog-mbbs", name: "Third Part 2", sort_order: 4 },
  // B.Tech Semesters
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    id: `term-btech-${n}`,
    programme_id: "prog-btech",
    name: `Semester ${n}`,
    sort_order: n,
  })),
];

export const AIHER_PAPER_TEMPLATES: PaperTemplate[] = [
  {
    id: "tpl-btech-70",
    programme_id: "prog-btech",
    name: "Engineering End-Semester (70 Marks)",
    max_marks: 70,
    duration_minutes: 150,
    instructions: [
      "Attempt Q1 or Q2, Q3 or Q4, Q5 or Q6, Q7 or Q8.",
      "Neat diagrams must be drawn wherever necessary.",
      "Figures to the right indicate full marks.",
      "Assume suitable data, if necessary.",
      "Use of scientific calculator is allowed.",
    ],
    structure: {
      pairs: [
        { pair: 1, marks: 17, subParts: [6, 6, 5] },
        { pair: 2, marks: 18, subParts: [6, 6, 6] },
        { pair: 3, marks: 17, subParts: [6, 6, 5] },
        { pair: 4, marks: 18, subParts: [6, 6, 6] },
      ],
    },
  },
  {
    id: "tpl-mbbs-100",
    programme_id: "prog-mbbs",
    name: "MBBS Theory Paper I / II (100 Marks)",
    max_marks: 100,
    duration_minutes: 180,
    instructions: [
      "Answer all questions in Section A and Section B in separate answer books.",
      "Draw neat labelled diagrams wherever necessary.",
      "Figures to the right indicate full marks.",
    ],
    structure: {
      sections: [
        { name: "Section A", longEssay: { count: 1, marks: 10 }, shortNotes: { count: 4, marks: 5 }, shortAnswers: { count: 5, marks: 3 } },
        { name: "Section B", longEssay: { count: 1, marks: 10 }, shortNotes: { count: 4, marks: 5 }, shortAnswers: { count: 5, marks: 3 } },
      ],
    },
  },
];

export function canFacultyAdminEdit(params: {
  role: UserRole | null | undefined;
  actorFacultyId: string | null | undefined;
  targetFacultyId: string | null | undefined;
}): boolean {
  if (params.role === "admin") return true;
  if (params.role === "faculty_admin") {
    return Boolean(params.actorFacultyId && params.actorFacultyId === params.targetFacultyId);
  }
  return false;
}

export function isEngineeringProgramme(programmeId: string | null | undefined): boolean {
  if (!programmeId) return true;
  return programmeId === "prog-btech" || programmeId === "prog-mtech";
}

export function validateTemplateMarks(
  template: PaperTemplate,
  sectionMarks: number[]
): { valid: boolean; total: number; expected: number } {
  const total = sectionMarks.reduce((acc, m) => acc + m, 0);
  return {
    valid: total === template.max_marks,
    total,
    expected: template.max_marks,
  };
}
