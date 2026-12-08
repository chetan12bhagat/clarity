import { NextRequest, NextResponse } from "next/server";
import { validateFullPaper } from "@/lib/full-paper/validation";
import type { BloomLevel, PaperQuestion } from "@/lib/types";

interface GenerateUnitInput {
  id: string;
  unit_number: number;
  title: string;
  topics: Array<{ id: string; title: string }>;
}

interface GenerateRequestBody {
  subjectName: string;
  subjectCode: string;
  pattern: string;
  month: string;
  year: number;
  units: GenerateUnitInput[];
}

function buildFallbackQuestions(units: GenerateUnitInput[]): PaperQuestion[] {
  const pairConfigs: Array<{
    pair: number;
    marks: [number, number, number];
    verbs: [string, string, string];
    blooms: [BloomLevel, BloomLevel, BloomLevel];
  }> = [
    { pair: 1, marks: [6, 6, 5], verbs: ["Define and explain", "Draw and explain", "Differentiate between concepts in"], blooms: ["Remember", "Understand", "Understand"] },
    { pair: 2, marks: [6, 6, 6], verbs: ["Solve a numerical problem on", "Explain", "Compare approaches in"], blooms: ["Apply", "Understand", "Analyze"] },
    { pair: 3, marks: [6, 6, 5], verbs: ["Define", "Solve and trace", "Explain"], blooms: ["Remember", "Apply", "Understand"] },
    { pair: 4, marks: [6, 6, 6], verbs: ["Derive and explain", "Solve", "Analyze"], blooms: ["Understand", "Apply", "Analyze"] },
  ];

  const questions: PaperQuestion[] = [];
  for (let i = 0; i < 4; i++) {
    const cfg = pairConfigs[i];
    const unit = units[i] ?? units[0];
    const topicA = unit.topics[0]?.title ?? unit.title;
    const topicB = unit.topics[1]?.title ?? unit.title;

    for (const offset of [0, 1]) {
      const qNum = cfg.pair * 2 - 1 + offset;
      (["a", "b", "c"] as const).forEach((sub, idx) => {
        const chosenTopic = offset === 0 ? topicA : topicB;
        questions.push({
          id: `gen-${qNum}-${sub}`,
          paper_id: "draft",
          q_number: qNum,
          pair_group: cfg.pair,
          sub_part: sub,
          text: `${cfg.verbs[idx]} ${chosenTopic} (${unit.title})${offset === 1 ? " with a neat example" : ""}.`,
          marks: cfg.marks[idx],
          unit_id: unit.id,
          topic_id: unit.topics[0]?.id ?? null,
          co: `CO${cfg.pair}`,
          bloom_level: cfg.blooms[idx],
          has_diagram: idx === 1,
          model_answer: null,
          unit_number: unit.unit_number,
          unit_title: unit.title,
          topic_title: chosenTopic,
        });
      });
    }
  }
  return questions;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateRequestBody;
    if (!body.units || body.units.length === 0) {
      return NextResponse.json(
        { error: "Select a subject with at least one syllabus unit." },
        { status: 400 }
      );
    }

    let questions: PaperQuestion[] | null = null;
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      const prompt = `Generate a 70-mark university End Semester Examination paper for ${body.subjectCode} ${body.subjectName} (${body.pattern}, ${body.month} ${body.year}).
Use ONLY these syllabus units and topics:
${JSON.stringify(body.units.slice(0, 4))}
Structure:
- Pair 1 (Q1 or Q2, Unit 1): a=6, b=6, c=5 (17 marks)
- Pair 2 (Q3 or Q4, Unit 2): a=6, b=6, c=6 (18 marks)
- Pair 3 (Q5 or Q6, Unit 3): a=6, b=6, c=5 (17 marks)
- Pair 4 (Q7 or Q8, Unit 4): a=6, b=6, c=6 (18 marks)
Return ONLY a JSON array of 24 objects with keys: q_number (1-8), pair_group (1-4), sub_part ("a"|"b"|"c"), text, marks, unit_id, co ("CO1"-"CO4"), bloom_level ("Remember"|"Understand"|"Apply"|"Analyze"), has_diagram (boolean).`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as Array<Partial<PaperQuestion>>;
          const mapped: PaperQuestion[] = parsed.map((item, idx) => ({
            id: `gen-${idx}`,
            paper_id: "draft",
            q_number: Number(item.q_number ?? 1),
            pair_group: Number(item.pair_group ?? 1),
            sub_part: (item.sub_part as "a" | "b" | "c") ?? "a",
            text: String(item.text ?? ""),
            marks: Number(item.marks ?? 6),
            unit_id: String(item.unit_id ?? body.units[0].id),
            topic_id: null,
            co: String(item.co ?? "CO1"),
            bloom_level: (item.bloom_level as BloomLevel) ?? "Understand",
            has_diagram: Boolean(item.has_diagram),
            model_answer: null,
          }));
          if (validateFullPaper(mapped).valid) {
            questions = mapped;
          }
        }
      }
    }

    if (!questions) {
      questions = buildFallbackQuestions(body.units);
    }

    const validation = validateFullPaper(questions);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Generated paper failed 70-mark validation", details: validation.errors },
        { status: 422 }
      );
    }

    return NextResponse.json({
      is_model_paper: true,
      label: "Model / Practice paper",
      questions,
      validation,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate paper" },
      { status: 500 }
    );
  }
}
