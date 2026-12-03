import {
  LearnItem,
  RoadmapMilestone,
  StudentState,
  TrackId,
} from '../types/careeros';

/**
 * Generates a tailored set of Roadmap milestones and gap-mapped Learn items
 * for the chosen engineering track, automatically marking already-mastered skills (>=75%) complete.
 */
export function generateTrackBlueprint(
  trackId: TrackId,
  existingSkills: StudentState['skills']
): {
  milestones: RoadmapMilestone[];
  learnQueue: LearnItem[];
} {
  const skillMap = new Map(
    existingSkills.map((s) => [s.name.toLowerCase(), s.level])
  );
  const hasMastered = (skill: string) =>
    (skillMap.get(skill.toLowerCase()) ?? 0) >= 75;

  switch (trackId) {
    case 'applied-ai':
      return {
        milestones: [
          {
            id: `bp-${trackId}-m1`,
            title: 'Lock AI Systems Engineer as North Star track',
            horizon: 'Current Sprint',
            status: 'done',
            hours: 1,
            connectedModule: 'discover',
            unlocks: 'AI & Data Systems Roadmap',
            whyMatters:
              'Focuses your projects on measurable retrieval and model evaluation rather than wrapper demos.',
            trackId,
          },
          {
            id: `bp-${trackId}-m2`,
            title: 'Master SQL window functions & vector similarity indexing',
            horizon: 'Current Sprint',
            status: hasMastered('SQL') ? 'done' : 'in_progress',
            hours: 4,
            connectedModule: 'learn',
            unlocks: 'Hybrid Retrieval Pipeline Build',
            whyMatters:
              'Production AI systems spend 70% of engineering effort on clean data retrieval and filtering.',
            trackId,
          },
          {
            id: `bp-${trackId}-m3`,
            title: 'Ship a Hybrid BM25 + Vector Retrieval Evaluation Harness',
            horizon: 'Next 30 Days',
            status: 'todo',
            hours: 10,
            connectedModule: 'build',
            unlocks: 'Verified Applied AI Proof-of-Work',
            whyMatters:
              'Showing Recall@5 benchmarks proves engineering rigor over prompt-only prototypes.',
            trackId,
          },
          {
            id: `bp-${trackId}-m4`,
            title: 'Benchmark PyTorch batch inference & quantization trade-offs',
            horizon: 'Semester Goal',
            status: 'todo',
            hours: 9,
            connectedModule: 'learn',
            unlocks: 'ML Engineering Internship Readiness',
            whyMatters:
              'Demonstrates memory and latency awareness expected in applied ML interviews.',
            trackId,
          },
        ],
        learnQueue: [
          {
            id: `bp-${trackId}-l1`,
            title: 'Python AST, Asyncio & Typed Data Pipelines',
            skillTag: 'Python',
            format: 'Guided Build',
            durationHours: 3.5,
            completed: hasMastered('Python'),
            trackId,
            provider: 'Real Python Systems',
            roadmapGap: 'Foundation for high-throughput data ingestion scripts',
            unlockedProjectTitle:
              'Build a Python AST Dead-Code & Complexity Linter CLI',
            whyMatters:
              'Clean typed Python prevents silent schema drift in ML pipelines.',
          },
          {
            id: `bp-${trackId}-l2`,
            title: 'Relational Schemas, CTEs & Analytical SQL',
            skillTag: 'SQL',
            format: 'Interactive Lab',
            durationHours: 4,
            completed: hasMastered('SQL'),
            trackId,
            provider: 'SQLBolt + Postgres',
            roadmapGap: 'Closes SQL data modeling gap in Milestone 2',
            unlockedProjectTitle:
              'Build an Append-Only Double-Entry Ledger Engine in SQL',
            whyMatters:
              'Required for feature stores, evaluation datasets, and data engineering screens.',
          },
          {
            id: `bp-${trackId}-l3`,
            title: 'HNSW Indexing, Hybrid Search & Reranking Metrics',
            skillTag: 'Vector Search',
            format: 'Docs & Spec',
            durationHours: 4.5,
            completed: hasMastered('Vector Search'),
            trackId,
            provider: 'Retrieval Engineering Guide',
            roadmapGap: 'Unlocks Milestone 3 retrieval evaluation build',
            unlockedProjectTitle:
              'Build a Hybrid BM25 + Vector Retrieval Evaluation Harness',
            whyMatters:
              'Teaches how to measure retrieval precision rather than guessing.',
          },
          {
            id: `bp-${trackId}-l4`,
            title: 'PyTorch Autograd, Profiling & INT8 Quantization',
            skillTag: 'PyTorch',
            format: 'Interactive Lab',
            durationHours: 5,
            completed: hasMastered('PyTorch'),
            trackId,
            provider: 'PyTorch Internals Lab',
            roadmapGap: 'Closes ML Systems gap in Milestone 4',
            unlockedProjectTitle:
              'Build a Mini-Batch Inference Profiler & Quantization Benchmark',
            whyMatters:
              'Directly tested in ML Systems and Applied AI internship loops.',
          },
        ],
      };

    case 'cloud-infra':
      return {
        milestones: [
          {
            id: `bp-${trackId}-m1`,
            title: 'Lock Cloud Architect & Systems as North Star track',
            horizon: 'Current Sprint',
            status: 'done',
            hours: 1,
            connectedModule: 'discover',
            unlocks: 'Infrastructure & Backend Roadmap',
            whyMatters:
              'Shifts focus from UI frameworks to concurrency, containers, and reliability.',
            trackId,
          },
          {
            id: `bp-${trackId}-m2`,
            title: 'Master PostgreSQL indexing, MVCC & connection pooling',
            horizon: 'Current Sprint',
            status: hasMastered('PostgreSQL') ? 'done' : 'in_progress',
            hours: 4.5,
            connectedModule: 'learn',
            unlocks: 'Database Reliability Proof-of-Work',
            whyMatters:
              'Backend bottlenecks almost always originate in lock contention or unindexed queries.',
            trackId,
          },
          {
            id: `bp-${trackId}-m3`,
            title:
              'Ship a Concurrent HTTP Load Generator or Container Orchestrator',
            horizon: 'Next 30 Days',
            status: 'todo',
            hours: 8,
            connectedModule: 'build',
            unlocks: 'Verified Systems Benchmark in Identity',
            whyMatters:
              'Quantified ops/sec and p99 metrics distinguish infrastructure interns immediately.',
            trackId,
          },
          {
            id: `bp-${trackId}-m4`,
            title: 'Design a sharded consistent-hash cache with failover',
            horizon: 'Semester Goal',
            status: 'todo',
            hours: 10,
            connectedModule: 'jobs',
            unlocks: 'Cloud & SRE Summer Internship Readiness',
            whyMatters:
              'Mirrors the core capacity and failure-mode questions asked by Cloudflare and Stripe.',
            trackId,
          },
        ],
        learnQueue: [
          {
            id: `bp-${trackId}-l1`,
            title: 'Go Concurrency: Goroutines, Channels & Context Cancellation',
            skillTag: 'Go',
            format: 'Guided Build',
            durationHours: 4,
            completed: hasMastered('Go'),
            trackId,
            provider: 'Effective Go Lab',
            roadmapGap: 'Primary systems language for Milestone 3',
            unlockedProjectTitle:
              'Build a Concurrent HTTP Load Generator with HDR Histograms',
            whyMatters:
              'Go is the standard language across cloud-native tooling and infrastructure teams.',
          },
          {
            id: `bp-${trackId}-l2`,
            title: 'PostgreSQL Indexing, EXPLAIN ANALYZE & Pooling',
            skillTag: 'PostgreSQL',
            format: 'Interactive Lab',
            durationHours: 4.5,
            completed: hasMastered('PostgreSQL'),
            trackId,
            provider: 'Postgres Mastery',
            roadmapGap: 'Closes database bottleneck gap in Milestone 2',
            unlockedProjectTitle:
              'Build a Postgres Slow-Query & B-Tree Index Advisor',
            whyMatters:
              'Eliminates N+1 and lock-contention bugs in production backends.',
          },
          {
            id: `bp-${trackId}-l3`,
            title: 'Docker Multi-Stage Builds, Namespaces & Compose',
            skillTag: 'Docker',
            format: 'Guided Build',
            durationHours: 3.5,
            completed: hasMastered('Docker'),
            trackId,
            provider: 'Cloud Native Labs',
            roadmapGap: 'Required for reproducible infrastructure deployments',
            unlockedProjectTitle:
              'Build a Zero-Downtime Local Preview Container Orchestrator',
            whyMatters: 'Proves you ship deterministic services across dev and prod.',
          },
          {
            id: `bp-${trackId}-l4`,
            title: 'Consistent Hashing, Replication & SLO Error Budgets',
            skillTag: 'System Design',
            format: 'Docs & Spec',
            durationHours: 4,
            completed: hasMastered('System Design'),
            trackId,
            provider: 'Distributed Systems Notes',
            roadmapGap: 'Prepares you for Milestone 4 architecture build',
            unlockedProjectTitle:
              'Build a Sharded Consistent-Hash In-Memory Cache Server',
            whyMatters:
              'Core system design vocabulary tested in backend intern interviews.',
          },
        ],
      };

    case 'embedded-robotics':
      return {
        milestones: [
          {
            id: `bp-${trackId}-m1`,
            title: 'Lock Embedded & Robotics Systems as North Star track',
            horizon: 'Current Sprint',
            status: 'done',
            hours: 1,
            connectedModule: 'discover',
            unlocks: 'Firmware & Edge Systems Roadmap',
            whyMatters:
              'Concentrates effort on deterministic C++, Linux tooling, and real-time constraints.',
            trackId,
          },
          {
            id: `bp-${trackId}-m2`,
            title: 'Master modern C++ memory ownership & atomic concurrency',
            horizon: 'Current Sprint',
            status: hasMastered('C++') ? 'done' : 'in_progress',
            hours: 5,
            connectedModule: 'learn',
            unlocks: 'Lock-Free Telemetry Buffer Build',
            whyMatters:
              'Embedded interviews test pointer lifetime, zero-allocation paths, and cache alignment.',
            trackId,
          },
          {
            id: `bp-${trackId}-m3`,
            title: 'Ship a Lock-Free Ring Buffer or Linux Syscall Monitor',
            horizon: 'Next 30 Days',
            status: 'todo',
            hours: 9,
            connectedModule: 'build',
            unlocks: 'Verified Low-Level Proof-of-Work',
            whyMatters:
              'Benchmarked throughput and zero-heap guarantees prove real systems mastery.',
            trackId,
          },
          {
            id: `bp-${trackId}-m4`,
            title: 'Profile Linux real-time scheduling & serial hardware I/O',
            horizon: 'Semester Goal',
            status: 'todo',
            hours: 8,
            connectedModule: 'opportunities',
            unlocks: 'Firmware & Robotics Internships',
            whyMatters:
              'Bridges classroom OS theory with physical hardware constraints.',
            trackId,
          },
        ],
        learnQueue: [
          {
            id: `bp-${trackId}-l1`,
            title: 'Modern C++20 RAII, Atomics & Cache-Line Alignment',
            skillTag: 'C++',
            format: 'Interactive Lab',
            durationHours: 5,
            completed: hasMastered('C++'),
            trackId,
            provider: 'Systems C++ Workshop',
            roadmapGap: 'Core prerequisite for Milestone 2 & 3',
            unlockedProjectTitle:
              'Build a Lock-Free SPSC Ring Buffer for Sensor Telemetry',
            whyMatters:
              'Deterministic memory management is non-negotiable in firmware and robotics.',
          },
          {
            id: `bp-${trackId}-l2`,
            title: 'Linux /proc, Signals & Kernel Tracepoints',
            skillTag: 'Linux',
            format: 'Docs & Spec',
            durationHours: 4,
            completed: hasMastered('Linux'),
            trackId,
            provider: 'Linux Systems Manual',
            roadmapGap: 'Unlocks low-overhead edge profiling',
            unlockedProjectTitle:
              'Build a Process Syscall & TCP Retransmit Monitor',
            whyMatters:
              'Essential for debugging embedded Linux targets and robotics compute nodes.',
          },
          {
            id: `bp-${trackId}-l3`,
            title: 'Git Submodules, Cross-Compilation & CLI Tooling',
            skillTag: 'Git & CLI',
            format: 'Guided Build',
            durationHours: 2.5,
            completed: hasMastered('Git & CLI'),
            trackId,
            provider: 'Missing Semester Lab',
            roadmapGap: 'Streamlines firmware build/flash workflows',
            unlockedProjectTitle:
              'Build a CLI Log Analyzer & Latency Percentile Tool',
            whyMatters:
              'Speeds up telemetry log inspection during hardware test runs.',
          },
        ],
      };

    case 'fullstack-product':
    default:
      return {
        milestones: [
          {
            id: `bp-${trackId}-m1`,
            title: 'Lock Product Builder (Full-Stack) as North Star track',
            horizon: 'Current Sprint',
            status: 'done',
            hours: 1,
            connectedModule: 'discover',
            unlocks: 'Targeted Product Engineering Roadmap',
            whyMatters:
              'Aligns your builds around end-to-end shipped products rather than isolated tutorials.',
            trackId,
          },
          {
            id: `bp-${trackId}-m2`,
            title: 'Master PostgreSQL indexing, joins & EXPLAIN ANALYZE',
            horizon: 'Current Sprint',
            status: hasMastered('PostgreSQL') ? 'done' : 'in_progress',
            hours: 4.5,
            connectedModule: 'learn',
            unlocks: 'Backend Data Layer & Internship Match Boost',
            whyMatters:
              'Closes the single most common database gap on product engineering internship screens.',
            trackId,
          },
          {
            id: `bp-${trackId}-m3`,
            title: 'Ship a CLI Log Analyzer or Postgres Index Advisor to Build',
            horizon: 'Next 30 Days',
            status: 'todo',
            hours: 8,
            connectedModule: 'build',
            unlocks: 'Verified Proof-of-Work Synced to Identity',
            whyMatters:
              'Real engineering utilities with latency metrics convert far better than generic clone apps.',
            trackId,
          },
          {
            id: `bp-${trackId}-m4`,
            title: 'Deploy a rate-limited webhook relay with Docker Compose',
            horizon: 'Semester Goal',
            status: 'todo',
            hours: 8,
            connectedModule: 'jobs',
            unlocks: 'Full-Stack Summer Internship Readiness',
            whyMatters:
              'Demonstrates full ownership from React UI down to resilient API delivery.',
            trackId,
          },
        ],
        learnQueue: [
          {
            id: `bp-${trackId}-l1`,
            title: 'TypeScript Generics, Narrowing & Strict Contracts',
            skillTag: 'TypeScript',
            format: 'Guided Build',
            durationHours: 3,
            completed: hasMastered('TypeScript'),
            trackId,
            provider: 'Total TypeScript Core',
            roadmapGap: 'Core type-safety layer for Milestone 3',
            unlockedProjectTitle:
              'Build a Type-Safe Offline-First Sync Queue Engine',
            whyMatters:
              'Prevents runtime state bugs across complex multi-pane interfaces.',
          },
          {
            id: `bp-${trackId}-l2`,
            title: 'React Concurrent UI & Keyboard-First State',
            skillTag: 'React',
            format: 'Interactive Lab',
            durationHours: 4,
            completed: hasMastered('React'),
            trackId,
            provider: 'React Architecture Patterns',
            roadmapGap: 'Frontend craft benchmark for product teams',
            unlockedProjectTitle:
              'Build a Keyboard-First Command Palette & Virtualized Grid',
            whyMatters:
              'Proves you can build responsive, high-density tools without jank.',
          },
          {
            id: `bp-${trackId}-l3`,
            title: 'PostgreSQL Indexing, Joins & Query Plans',
            skillTag: 'PostgreSQL',
            format: 'Interactive Lab',
            durationHours: 4.5,
            completed: hasMastered('PostgreSQL'),
            trackId,
            provider: 'Postgres Mastery',
            roadmapGap: 'Directly closes Milestone 2 database gap',
            unlockedProjectTitle:
              'Build a Postgres Slow-Query & B-Tree Index Advisor',
            whyMatters:
              'Separates full-stack engineers from frontend-only applicants.',
          },
          {
            id: `bp-${trackId}-l4`,
            title: 'REST Error Semantics, Rate Limiting & Idempotency',
            skillTag: 'REST APIs',
            format: 'Docs & Spec',
            durationHours: 3,
            completed: hasMastered('REST APIs'),
            trackId,
            provider: 'API Engineering Guide',
            roadmapGap: 'Unlocks Milestone 4 webhook relay build',
            unlockedProjectTitle:
              'Build a Rate-Limited Webhook Relay with Idempotency Keys',
            whyMatters:
              'Shows you design resilient APIs under retries and burst traffic.',
          },
        ],
      };
  }
}
