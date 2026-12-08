import { NextRequest } from "next/server";

const PAPER_CONTENT: Record<string, { title: string; lines: string[] }> = {
  "os-2024-end-sem": {
    title: "CS401 Operating Systems — End-Sem May 2024 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Explain the 5-state process transition diagram and Process Control Block (PCB).",
      "Q2 (14M): Solve Round Robin (q=4) and SRTF scheduling for the given arrival/burst table.",
      "Q3 (14M): Write a semaphore-based solution for the Bounded-Buffer Producer-Consumer problem.",
      "Q4 (14M): Apply Banker's safety algorithm to determine if the system state is safe.",
      "Q5 (14M): Compare FIFO, LRU, and Optimal page replacement on reference string 7,0,1,2,0,3,0,4.",
    ],
  },
  "os-2024-mid-sem": {
    title: "CS401 Operating Systems — Mid-Sem March 2024 (30 Marks)",
    lines: [
      "Time: 90 Minutes | Max Marks: 30 | Source: Department Academic Repository",
      "Q1 (10M): Differentiate user-level threads and kernel-level threads with scheduling trade-offs.",
      "Q2 (10M): Compute average waiting time for FCFS vs Priority scheduling.",
      "Q3 (10M): State the four Coffman conditions for deadlock with a resource allocation graph.",
    ],
  },
  "os-2023-end-sem": {
    title: "CS401 Operating Systems — End-Sem May 2023 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Explain dual-mode kernel operation and system call execution flow.",
      "Q2 (14M): Solve Dining Philosophers synchronization without deadlock using semaphores.",
      "Q3 (14M): Calculate effective memory access time with a 92% TLB hit ratio.",
      "Q4 (14M): Illustrate Belady's anomaly with a 3-frame vs 4-frame FIFO example.",
      "Q5 (14M): Compare SSTF, SCAN, and C-SCAN disk scheduling for head at cylinder 53.",
    ],
  },
  "os-2022-re-exam": {
    title: "CS401 Operating Systems — Re-Exam Nov 2022 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Explain critical section requirements: mutual exclusion, progress, bounded waiting.",
      "Q2 (14M): Trace Banker's resource-request algorithm for P1 requesting (1, 0, 2).",
      "Q3 (14M): Describe thrashing and the working-set page-fault frequency strategy.",
    ],
  },
  "dbms-2024-end-sem": {
    title: "CS402 Database Management Systems — End-Sem May 2024 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Convert an ER diagram with weak entities into relational tables.",
      "Q2 (14M): Normalize relation R(A,B,C,D,E) into 3NF and BCNF; test lossless join.",
      "Q3 (14M): Construct a precedence graph to test conflict serializability of schedule S.",
      "Q4 (14M): Explain Strict Two-Phase Locking and ARIES recovery checkpoints.",
    ],
  },
  "dbms-2024-mid-sem": {
    title: "CS402 Database Management Systems — Mid-Sem March 2024 (30 Marks)",
    lines: [
      "Time: 90 Minutes | Max Marks: 30 | Source: Department Academic Repository",
      "Q1 (15M): Write relational algebra expressions for division and outer join queries.",
      "Q2 (15M): Find canonical cover of functional dependencies and candidate keys.",
    ],
  },
  "cn-2024-end-sem": {
    title: "CS403 Computer Networks — End-Sem May 2024 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Subnet 192.168.10.0/24 into 4 equal subnets using CIDR masks.",
      "Q2 (14M): Trace Dijkstra's link-state routing algorithm on the 6-node topology.",
      "Q3 (14M): Explain TCP slow start, AIMD congestion avoidance, and 3-way handshake.",
    ],
  },
  "thermo-2022-end-sem": {
    title: "ME301 Engineering Thermodynamics — End-Sem Dec 2022 (70 Marks)",
    lines: [
      "Time: 3 Hours | Max Marks: 70 | Source: University Exam Cell Archive",
      "Q1 (14M): Derive Steady Flow Energy Equation (SFEE) for a nozzle and turbine.",
      "Q2 (14M): Prove Clausius inequality and compute entropy change of an irreversible mixing.",
      "Q3 (14M): Analyze thermal efficiency of a Carnot cycle operating between 900K and 300K.",
    ],
  },
  "os-lab-manual-template": {
    title: "CS401 Operating Systems — Lab Manual Template",
    lines: [
      "Clarity Lab Manual Template | Department of Computer Engineering",
      "Experiment Header: Title, Aim, Software/Compiler Environment, Date",
      "1. Problem Statement & Algorithm Steps",
      "2. Well-Commented Source Code & Gantt / Allocation Diagram",
      "3. Sample Test Case Inputs & Observed Output Table",
      "4. Conclusion & Viva Preparation Notes",
    ],
  },
};

function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildMinimalPdf(title: string, lines: string[]): Uint8Array {
  const streamLines: string[] = [
    "BT",
    "/F1 15 Tf",
    "54 750 Td",
    `(${escapePdfText("Clarity — Study Archive")}) Tj`,
    "0 -26 Td",
    "/F1 13 Tf",
    `(${escapePdfText(title)}) Tj`,
    "0 -28 Td",
    "/F1 10.5 Tf",
  ];

  for (const line of lines) {
    streamLines.push(`(${escapePdfText(line)}) Tj`);
    streamLines.push("0 -18 Td");
  }

  streamLines.push("0 -24 Td");
  streamLines.push(
    `(${escapePdfText("Generated locally as a sample preview PDF. Official exam papers retain original archive attribution.")}) Tj`
  );
  streamLines.push("ET");

  const streamBody = streamLines.join("\n");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamBody, "utf8")} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const entry = PAPER_CONTENT[slug] ?? {
    title: `Clarity Study Document — ${slug.replace(/-/g, " ")}`,
    lines: [
      "Prepared for offline and in-app PDF viewing in Clarity.",
      "Includes syllabus-aligned questions, unit references, and source attribution.",
    ],
  };

  const pdfBytes = buildMinimalPdf(entry.title, entry.lines);
  const download = request.nextUrl.searchParams.get("download") === "1";

  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${slug}.pdf"`,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
