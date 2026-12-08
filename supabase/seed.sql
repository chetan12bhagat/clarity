-- =============================================================================
-- Clarity Study App — Seed Data
-- 1 College, 6 Branches, Computer Sem 4 (OS, DBMS, CN) + Mechanical Thermodynamics
-- =============================================================================

insert into public.colleges (id, name, short_name, city)
values (
  '11111111-1111-4111-8111-111111111111',
  'Savitribai Phule Institute of Engineering & Technology',
  'SPIET',
  'Pune'
)
on conflict (id) do nothing;

-- Branches: Computer, IT, Mechanical, Civil, Electrical, E&TC
insert into public.branches (id, college_id, name, code, slug, total_semesters)
values
  ('22222222-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Computer Engineering', 'COMP', 'computer', 8),
  ('22222222-0002-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Information Technology', 'IT', 'it', 8),
  ('22222222-0003-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Mechanical Engineering', 'MECH', 'mechanical', 8),
  ('22222222-0004-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Civil Engineering', 'CIVIL', 'civil', 8),
  ('22222222-0005-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Electrical Engineering', 'ELEC', 'electrical', 8),
  ('22222222-0006-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Electronics & Telecommunication', 'ENTC', 'entc', 8)
on conflict (id) do nothing;

-- Subjects: Computer Sem 4 (Operating Systems, DBMS, Computer Networks) + Mechanical Sem 3 (Thermodynamics)
insert into public.subjects (id, branch_id, semester, code, name, slug, credits, description, marking_scheme, reference_books, download_count)
values
  (
    '33333333-0001-4000-8000-000000000001',
    '22222222-0001-4000-8000-000000000001',
    4,
    'CS401',
    'Operating Systems',
    'operating-systems',
    4,
    'Process scheduling, synchronization, deadlocks, memory management, virtual memory, and file systems.',
    '30 Marks Mid-Sem + 70 Marks End-Sem (25 Marks Term Work & Practical)',
    '["Silberschatz, Galvin, Gagne — Operating System Concepts (10th Ed.)", "Andrew S. Tanenbaum — Modern Operating Systems"]'::jsonb,
    342
  ),
  (
    '33333333-0002-4000-8000-000000000002',
    '22222222-0001-4000-8000-000000000001',
    4,
    'CS402',
    'Database Management Systems',
    'dbms',
    4,
    'Relational model, SQL, normalization, indexing, transaction processing, concurrency control, and recovery.',
    '30 Marks Mid-Sem + 70 Marks End-Sem (25 Marks Lab & Mini Project)',
    '["Korth, Silberschatz, Sudarshan — Database System Concepts", "Elmasri & Navathe — Fundamentals of Database Systems"]'::jsonb,
    298
  ),
  (
    '33333333-0003-4000-8000-000000000003',
    '22222222-0001-4000-8000-000000000001',
    4,
    'CS403',
    'Computer Networks',
    'computer-networks',
    4,
    'OSI & TCP/IP layers, framing, MAC protocols, IP addressing, routing algorithms, congestion control, and DNS/HTTP.',
    '30 Marks Mid-Sem + 70 Marks End-Sem (25 Marks Practical)',
    '["Kurose & Ross — Computer Networking: A Top-Down Approach", "Andrew S. Tanenbaum — Computer Networks"]'::jsonb,
    264
  ),
  (
    '33333333-0004-4000-8000-000000000004',
    '22222222-0003-4000-8000-000000000003',
    3,
    'ME301',
    'Engineering Thermodynamics',
    'thermodynamics',
    4,
    'Laws of thermodynamics, entropy, availability, ideal gas mixtures, steam properties, and power cycles.',
    '30 Marks Mid-Sem + 70 Marks End-Sem',
    '["P. K. Nag — Engineering Thermodynamics", "Cengel & Boles — Thermodynamics: An Engineering Approach"]'::jsonb,
    185
  )
on conflict (id) do nothing;

-- Syllabus Versions (2024 Pattern & 2019 Pattern)
insert into public.syllabus_versions (id, subject_id, label, is_default, source_credit)
values
  ('44444444-0001-4000-8000-000000000001', '33333333-0001-4000-8000-000000000001', '2024 Pattern', true, 'Official Board of Studies — Computer Engineering'),
  ('44444444-0002-4000-8000-000000000002', '33333333-0001-4000-8000-000000000001', '2019 Pattern', false, 'Official Board of Studies — Computer Engineering'),
  ('44444444-0003-4000-8000-000000000003', '33333333-0002-4000-8000-000000000002', '2024 Pattern', true, 'Official Board of Studies — Computer Engineering'),
  ('44444444-0004-4000-8000-000000000004', '33333333-0002-4000-8000-000000000002', '2019 Pattern', false, 'Official Board of Studies — Computer Engineering'),
  ('44444444-0005-4000-8000-000000000005', '33333333-0003-4000-8000-000000000003', '2024 Pattern', true, 'Official Board of Studies — Computer Engineering'),
  ('44444444-0006-4000-8000-000000000006', '33333333-0004-4000-8000-000000000004', '2024 Pattern', true, 'Official Board of Studies — Mechanical Engineering')
on conflict (id) do nothing;

-- Units (Operating Systems 2024 + 2019, DBMS, CN, Thermodynamics)
insert into public.units (id, syllabus_version_id, unit_number, title, hours, description)
values
  ('55555555-0001-4000-8000-000000000001', '44444444-0001-4000-8000-000000000001', 1, 'OS Structure & Process Management', 8, 'Kernel architectures, system calls, process states, PCB, and context switching.'),
  ('55555555-0002-4000-8000-000000000002', '44444444-0001-4000-8000-000000000001', 2, 'CPU Scheduling & Threads', 8, 'Multithreading models, FCFS, SJF, Round Robin, Priority, and multi-level feedback queues.'),
  ('55555555-0003-4000-8000-000000000003', '44444444-0001-4000-8000-000000000001', 3, 'Process Synchronization & Deadlocks', 10, 'Critical section problem, semaphores, classic synchronization problems, and Banker''s algorithm.'),
  ('55555555-0004-4000-8000-000000000004', '44444444-0001-4000-8000-000000000001', 4, 'Memory & Virtual Memory Management', 10, 'Contiguous allocation, paging, segmentation, demand paging, page replacement, and thrashing.'),
  ('55555555-0005-4000-8000-000000000005', '44444444-0001-4000-8000-000000000001', 5, 'File Systems & Disk Scheduling', 8, 'Directory structures, allocation methods, free-space management, and disk arm scheduling.'),
  ('55555555-0006-4000-8000-000000000006', '44444444-0002-4000-8000-000000000002', 1, 'Introduction to Operating Systems (2019)', 7, 'Batch, time-sharing, real-time OS, and dual-mode operation.'),
  ('55555555-0007-4000-8000-000000000007', '44444444-0002-4000-8000-000000000002', 2, 'Process Scheduling & Interprocess Communication', 9, 'Shared memory, message passing, POSIX threads, and scheduling metrics.'),

  -- DBMS Units
  ('55555555-0008-4000-8000-000000000008', '44444444-0003-4000-8000-000000000003', 1, 'ER Modeling & Relational Algebra', 8, 'Entity-relationship diagrams, keys, relational algebra operations, and tuple calculus.'),
  ('55555555-0009-4000-8000-000000000009', '44444444-0003-4000-8000-000000000003', 2, 'SQL & Relational Database Design', 10, 'DDL, DML, nested queries, joins, views, triggers, and functional dependencies.'),
  ('55555555-0010-4000-8000-000000000010', '44444444-0003-4000-8000-000000000003', 3, 'Normalization & Indexing', 8, '1NF through BCNF, lossless decomposition, B+ trees, and static/dynamic hashing.'),
  ('55555555-0011-4000-8000-000000000011', '44444444-0003-4000-8000-000000000003', 4, 'Transactions & Concurrency Control', 10, 'ACID properties, serializability, two-phase locking, timestamps, and ARIES recovery.'),

  -- Computer Networks Units
  ('55555555-0012-4000-8000-000000000012', '44444444-0005-4000-8000-000000000005', 1, 'Physical & Data Link Layers', 9, 'OSI vs TCP/IP, framing, CRC error detection, CSMA/CD, CSMA/CA, and Ethernet.'),
  ('55555555-0013-4000-8000-000000000013', '44444444-0005-4000-8000-000000000005', 2, 'Network Layer & IP Routing', 10, 'IPv4 subnetting, CIDR, NAT, Distance Vector, Link State, OSPF, and BGP.'),
  ('55555555-0014-4000-8000-000000000014', '44444444-0005-4000-8000-000000000005', 3, 'Transport & Application Layers', 9, 'TCP three-way handshake, congestion control, UDP, HTTP/HTTPS, DNS, and SMTP.'),

  -- Thermodynamics Units
  ('55555555-0015-4000-8000-000000000015', '44444444-0006-4000-8000-000000000006', 1, 'First & Second Law of Thermodynamics', 10, 'Energy conservation, SFEE, Carnot cycle, Clausius inequality, and entropy generation.')
on conflict (id) do nothing;

-- Topics
insert into public.topics (id, unit_id, title, subtopics, sort_order)
values
  ('66666666-0001-4000-8000-000000000001', '55555555-0001-4000-8000-000000000001', 'Process States & PCB', array['5-state process model', 'Process Control Block fields', 'Context switch overhead'], 1),
  ('66666666-0002-4000-8000-000000000002', '55555555-0002-4000-8000-000000000002', 'CPU Scheduling Algorithms', array['FCFS & Convoy Effect', 'Preemptive SJF (SRTF)', 'Round Robin quantum selection', 'Priority & Aging'], 1),
  ('66666666-0003-4000-8000-000000000003', '55555555-0003-4000-8000-000000000003', 'Semaphores & Banker''s Algorithm', array['Peterson''s solution', 'Producer-Consumer & Dining Philosophers', 'Resource allocation graph', 'Safety algorithm'], 1),
  ('66666666-0004-4000-8000-000000000004', '55555555-0004-4000-8000-000000000004', 'Paging & Page Replacement', array['TLB & effective access time', 'FIFO & Belady''s anomaly', 'LRU & Optimal replacement', 'Working set model'], 1),
  ('66666666-0005-4000-8000-000000000005', '55555555-0005-4000-8000-000000000005', 'Disk Arm Scheduling', array['SSTF, SCAN, C-SCAN', 'Inode structure', 'Contiguous vs Linked allocation'], 1),
  ('66666666-0006-4000-8000-000000000006', '55555555-0008-4000-8000-000000000008', 'ER-to-Relational Mapping', array['Weak entity sets', 'Generalization & specialization', 'Relational algebra joins'], 1),
  ('66666666-0007-4000-8000-000000000007', '55555555-0010-4000-8000-000000000010', 'Normalization (BCNF & 3NF)', array['Canonical cover', 'Dependency preservation', 'Lossless join decomposition'], 1),
  ('66666666-0008-4000-8000-000000000008', '55555555-0011-4000-8000-000000000011', 'Conflict Serializability & 2PL', array['Precedence graph', 'Strict Two-Phase Locking', 'Deadlock prevention'], 1),
  ('66666666-0009-4000-8000-000000000009', '55555555-0013-4000-8000-000000000013', 'CIDR Subnetting & Dijkstra Routing', array['Variable length subnet masks', 'Link-state routing', 'Bellman-Ford count-to-infinity'], 1),
  ('66666666-0010-4000-8000-000000000010', '55555555-0014-4000-8000-000000000014', 'TCP Congestion Control', array['Slow start & AIMD', '3-way handshake', 'Sliding window flow control'], 1),
  ('66666666-0011-4000-8000-000000000011', '55555555-0015-4000-8000-000000000015', 'Entropy & Carnot Efficiency', array['Steady Flow Energy Equation', 'Entropy change in irreversible processes', 'Rankine cycle basics'], 1)
on conflict (id) do nothing;

-- Approved Papers
insert into public.papers (id, subject_id, title, year, exam_type, marks, file_url, file_size_bytes, source_credit, status, download_count)
values
  ('77777777-0001-4000-8000-000000000001', '33333333-0001-4000-8000-000000000001', 'Operating Systems — End-Sem May 2024', 2024, 'end-sem', 70, '/api/sample-pdf/os-2024-end-sem', 184320, 'University Exam Cell Archive', 'approved', 148),
  ('77777777-0002-4000-8000-000000000002', '33333333-0001-4000-8000-000000000001', 'Operating Systems — Mid-Sem March 2024', 2024, 'mid-sem', 30, '/api/sample-pdf/os-2024-mid-sem', 112640, 'Department Academic Repository', 'approved', 94),
  ('77777777-0003-4000-8000-000000000003', '33333333-0001-4000-8000-000000000001', 'Operating Systems — End-Sem May 2023', 2023, 'end-sem', 70, '/api/sample-pdf/os-2023-end-sem', 178400, 'University Exam Cell Archive', 'approved', 100),
  ('77777777-0004-4000-8000-000000000004', '33333333-0001-4000-8000-000000000001', 'Operating Systems — Re-Exam Nov 2022', 2022, 're-exam', 70, '/api/sample-pdf/os-2022-re-exam', 165000, 'University Exam Cell Archive', 'approved', 52),
  ('77777777-0005-4000-8000-000000000005', '33333333-0002-4000-8000-000000000002', 'DBMS — End-Sem May 2024', 2024, 'end-sem', 70, '/api/sample-pdf/dbms-2024-end-sem', 192000, 'University Exam Cell Archive', 'approved', 162),
  ('77777777-0006-4000-8000-000000000006', '33333333-0002-4000-8000-000000000002', 'DBMS — Mid-Sem March 2024', 2024, 'mid-sem', 30, '/api/sample-pdf/dbms-2024-mid-sem', 108000, 'Department Academic Repository', 'approved', 89),
  ('77777777-0007-4000-8000-000000000007', '33333333-0003-4000-8000-000000000003', 'Computer Networks — End-Sem May 2024', 2024, 'end-sem', 70, '/api/sample-pdf/cn-2024-end-sem', 188000, 'University Exam Cell Archive', 'approved', 131),
  ('77777777-0008-4000-8000-000000000008', '33333333-0004-4000-8000-000000000004', 'Engineering Thermodynamics — End-Sem Dec 2022', 2022, 'end-sem', 70, '/api/sample-pdf/thermo-2022-end-sem', 174000, 'University Exam Cell Archive', 'approved', 110)
on conflict (id) do nothing;

-- Paper-to-Unit Tags (powers "Most repeated topics")
insert into public.paper_unit_tags (paper_id, unit_id, topic_id, question_count)
values
  ('77777777-0001-4000-8000-000000000001', '55555555-0003-4000-8000-000000000003', '66666666-0003-4000-8000-000000000003', 3),
  ('77777777-0001-4000-8000-000000000001', '55555555-0004-4000-8000-000000000004', '66666666-0004-4000-8000-000000000004', 2),
  ('77777777-0002-4000-8000-000000000002', '55555555-0002-4000-8000-000000000002', '66666666-0002-4000-8000-000000000002', 2),
  ('77777777-0003-4000-8000-000000000003', '55555555-0003-4000-8000-000000000003', '66666666-0003-4000-8000-000000000003', 2),
  ('77777777-0003-4000-8000-000000000003', '55555555-0004-4000-8000-000000000004', '66666666-0004-4000-8000-000000000004', 3),
  ('77777777-0004-4000-8000-000000000004', '55555555-0003-4000-8000-000000000003', '66666666-0003-4000-8000-000000000003', 2),
  ('77777777-0005-4000-8000-000000000005', '55555555-0010-4000-8000-000000000010', '66666666-0007-4000-8000-000000000007', 3),
  ('77777777-0005-4000-8000-000000000005', '55555555-0011-4000-8000-000000000011', '66666666-0008-4000-8000-000000000008', 2),
  ('77777777-0007-4000-8000-000000000007', '55555555-0013-4000-8000-000000000013', '66666666-0009-4000-8000-000000000009', 3),
  ('77777777-0007-4000-8000-000000000007', '55555555-0014-4000-8000-000000000014', '66666666-0010-4000-8000-000000000010', 2),
  ('77777777-0008-4000-8000-000000000008', '55555555-0015-4000-8000-000000000015', '66666666-0011-4000-8000-000000000011', 3)
on conflict (paper_id, unit_id, topic_id) do nothing;

-- Practicals
insert into public.practicals (id, subject_id, experiment_number, title, aim, theory, procedure, sample_code, diagram_note, lab_manual_url, source_credit)
values
  (
    '88888888-0001-4000-8000-000000000001',
    '33333333-0001-4000-8000-000000000001',
    1,
    'CPU Scheduling Simulator (FCFS & Round Robin)',
    'Implement First-Come First-Served and Round Robin CPU scheduling algorithms and compute average waiting and turnaround times.',
    'CPU scheduling determines which ready process is assigned the CPU core. FCFS executes processes in arrival order (non-preemptive), while Round Robin assigns a fixed time quantum q in a circular queue for fair time-sharing.',
    E'1. Read number of processes n, arrival time AT[i], and burst time BT[i].\n2. Maintain a FIFO ready queue for Round Robin with quantum q.\n3. Track remaining burst time and completion time CT[i].\n4. Compute Turnaround Time TAT = CT - AT and Waiting Time WT = TAT - BT.',
    E'#include <stdio.h>\nint main() {\n  int n = 3, bt[] = {10, 5, 8}, wt[3] = {0};\n  for (int i = 1; i < n; i++) wt[i] = wt[i-1] + bt[i-1];\n  for (int i = 0; i < n; i++) printf("P%d WT=%d\\n", i+1, wt[i]);\n  return 0;\n}',
    'Gantt Chart: | P1 (0..10) | P2 (10..15) | P3 (15..23) |',
    '/api/sample-pdf/os-lab-manual-template',
    'Department of Computer Engineering Lab Manual'
  ),
  (
    '88888888-0002-4000-8000-000000000002',
    '33333333-0001-4000-8000-000000000001',
    2,
    'Banker''s Algorithm for Deadlock Avoidance',
    'Simulate Banker''s safety algorithm to determine whether a resource allocation state is safe.',
    'Deadlock avoidance checks dynamically whether granting a resource request leaves the system in a safe state where at least one safe execution sequence exists across all processes.',
    E'1. Input Allocation matrix, Max matrix, and Available vector.\n2. Compute Need[i][j] = Max[i][j] - Allocation[i][j].\n3. Repeatedly find an unfinished process whose Need <= Work.\n4. Mark finished and release its Allocation back to Work.',
    E'bool isSafe(int need[][3], int alloc[][3], int avail[3], int n) {\n  // Check if Need[i] <= Work for each unfinished process\n  return true;\n}',
    'State Transition: Available -> Work + Allocation[Pi] -> Safe Sequence <P1, P3, P0, P2>',
    '/api/sample-pdf/os-lab-manual-template',
    'Department of Computer Engineering Lab Manual'
  ),
  (
    '88888888-0003-4000-8000-000000000003',
    '33333333-0002-4000-8000-000000000002',
    1,
    'Normalized Schema & SQL Joins',
    'Design a 3NF college enrollment schema and write inner, left, and aggregate SQL queries.',
    'Normalization removes insertion, update, and deletion anomalies by ensuring non-key attributes depend only on candidate keys.',
    E'1. Create normalized tables: students, courses, enrollments.\n2. Enforce primary and foreign key constraints.\n3. Execute JOIN + GROUP BY queries for semester credit totals.',
    E'SELECT s.name, SUM(c.credits) AS total_credits\nFROM students s\nJOIN enrollments e ON e.student_id = s.id\nJOIN courses c ON c.id = e.course_id\nGROUP BY s.id, s.name;',
    'ER Diagram: [Student] 1 --- N [Enrollment] N --- 1 [Course]',
    '/api/sample-pdf/dbms-lab-manual-template',
    'Department of Computer Engineering Lab Manual'
  ),
  (
    '88888888-0004-4000-8000-000000000004',
    '33333333-0003-4000-8000-000000000003',
    1,
    'Socket Programming & Packet Analysis',
    'Implement a TCP client-server echo program and inspect the 3-way handshake headers.',
    'TCP provides reliable, ordered byte-stream delivery using SYN, SYN-ACK, and ACK segments during connection establishment.',
    E'1. Bind a TCP listening socket on port 8080.\n2. Accept client connection and echo received payload.\n3. Capture packets to verify sequence and acknowledgment numbers.',
    E'import socket\ns = socket.socket()\ns.bind(("127.0.0.1", 8080))\ns.listen(1)\nconn, _ = s.accept()\nconn.sendall(conn.recv(1024))',
    'TCP Handshake: Client --SYN--> Server --SYN,ACK--> Client --ACK--> Server',
    '/api/sample-pdf/cn-lab-manual-template',
    'Department of Computer Engineering Lab Manual'
  )
on conflict (id) do nothing;

-- Viva Questions
insert into public.viva_questions (practical_id, question, answer, sort_order)
values
  ('88888888-0001-4000-8000-000000000001', 'What is the convoy effect in FCFS?', 'Short CPU-burst processes wait behind one long CPU-burst process, lowering CPU and I/O device utilization.', 1),
  ('88888888-0001-4000-8000-000000000001', 'How does quantum size affect Round Robin?', 'Too large a quantum degrades Round Robin to FCFS; too small a quantum causes excessive context-switch overhead.', 2),
  ('88888888-0002-4000-8000-000000000002', 'What is the difference between deadlock prevention and avoidance?', 'Prevention invalidates one of the four Coffman conditions statically; avoidance checks resource requests dynamically for a safe state.', 1),
  ('88888888-0003-4000-8000-000000000003', 'When is a relation in BCNF?', 'Whenever a non-trivial functional dependency X -> Y holds, X must be a superkey of the relation.', 1),
  ('88888888-0004-4000-8000-000000000004', 'Why does TCP use a 3-way handshake instead of 2-way?', 'To synchronize sequence numbers in both directions and prevent delayed duplicate connection requests from opening stale sessions.', 1);
