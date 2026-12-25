// Phase-wise, self-paced roadmap blueprint (NO fixed Day 1 / Day 2 deadlines).
// Generates tailored roadmaps from 3 user inputs:
//   - targetTime:   "1_month" | "3_months" | "6_months"
//   - currentLevel: "beginner" | "intermediate" | "revision"
//   - targetGoal:   "service" | "product" | "top_tech"

const TARGET_TIME_META = {
  "1_month": { id: "1_month", label: "1 Month Crash", subtitle: "High-yield essentials & rapid prep" },
  "3_months": { id: "3_months", label: "3 Months Balanced", subtitle: "Solid depth + steady practice" },
  "6_months": { id: "6_months", label: "6 Months In-Depth", subtitle: "Full mastery & deep dives" },
};

const CURRENT_LEVEL_META = {
  beginner: { id: "beginner", label: "Beginner", subtitle: "Build concepts from the ground up" },
  intermediate: { id: "intermediate", label: "Intermediate", subtitle: "Focus on patterns & core depth" },
  revision: { id: "revision", label: "Revision", subtitle: "Sharp refresher & heavy mocks" },
};

const TARGET_GOAL_META = {
  service: { id: "service", label: "Service-Based", subtitle: "CS basics, SQL & core coding" },
  product: { id: "product", label: "Product-Based", subtitle: "DSA patterns, CS & system design" },
  top_tech: { id: "top_tech", label: "Top Tech", subtitle: "Deep DSA, scale & top-tier mocks" },
};

const PHASE_DEFINITIONS = [
  {
    phaseId: "phase_foundations",
    phaseNumber: 1,
    title: "Core Foundations",
    subtitle: "Build rock-solid CS basics, complexity analysis, and database fundamentals at your own pace.",
    accent: "#00ffc8",
    topics: [
      {
        id: "found_complexity",
        title: "Programming & Time/Space Complexity",
        description: "Master Big-O analysis, recursion trees, and writing clean, bug-free loops before diving into patterns.",
        priority: "essential",
        keyFocus: ["Big-O & Amortized Analysis", "Recursion Basics", "Hash Maps & Sets"],
        includeWhen: ({ currentLevel, targetTime }) =>
          currentLevel === "beginner" || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "Time & Space Complexity — Full Guide", channel: "Striver", url: "https://www.youtube.com/watch?v=FPu9Uld7W-E" },
          ],
          articles: [
            { title: "Big-O Cheat Sheet", source: "BigO", url: "https://www.bigocheatsheet.com/" },
          ],
          internalPractice: [
            { label: "Practice DSA Foundations", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "found_dbms_acid",
        title: "DBMS Fundamentals, Keys & ACID",
        description: "Understand relational modeling, normalization (1NF–3NF/BCNF), keys, and transaction guarantees.",
        priority: "essential",
        keyFocus: ["ACID Properties", "Normalization", "Primary & Foreign Keys"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "DBMS Full Course for Interviews", channel: "Gate Smashers", url: "https://www.youtube.com/watch?v=kBdlM6hNDAE" },
          ],
          articles: [
            { title: "DBMS Interview Guide", source: "GFG", url: "https://www.geeksforgeeks.org/commonly-asked-dbms-interview-questions/" },
          ],
          internalPractice: [
            { label: "Practice DBMS — ACID & Normalization", url: "/practice?topic=DBMS", topic: "DBMS" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "found_os_core",
        title: "OS Core: Processes, Threads & Scheduling",
        description: "Learn how operating systems run programs, switch context between threads, and schedule CPU work.",
        priority: "essential",
        keyFocus: ["Process vs Thread", "CPU Scheduling", "Context Switching"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Operating Systems Full Course", channel: "Gate Smashers", url: "https://www.youtube.com/watch?v=bkSWJJZNgf8" },
          ],
          articles: [
            { title: "OS Interview Questions", source: "GFG", url: "https://www.geeksforgeeks.org/operating-systems-interview-questions/" },
          ],
          internalPractice: [
            { label: "Practice OS — Processes & Scheduling", url: "/practice?topic=OS", topic: "OS" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "found_sql_queries",
        title: "SQL Joins, Aggregations & Querying",
        description: "Write fluent SQL using JOINs, GROUP BY, HAVING, subqueries, and deduplication patterns.",
        priority: "recommended",
        keyFocus: ["INNER / LEFT Joins", "GROUP BY & HAVING", "UNION vs UNION ALL"],
        includeWhen: ({ targetTime, targetGoal }) =>
          targetTime !== "1_month" || targetGoal === "service",
        resources: {
          youtube: [
            { title: "SQL Full Course for Beginners", channel: "freeCodeCamp", url: "https://www.youtube.com/watch?v=HXV3zeQKqGY" },
          ],
          articles: [
            { title: "SQL 50 Study Plan", source: "LeetCode", url: "https://leetcode.com/studyplan/top-sql-50/" },
          ],
          internalPractice: [
            { label: "Practice DBMS — SQL & MVCC", url: "/practice?topic=DBMS", topic: "DBMS" },
          ],
          internalMocks: [],
        },
      },
    ],
  },
  {
    phaseId: "phase_dsa_patterns",
    phaseNumber: 2,
    title: "DSA Patterns",
    subtitle: "Learn reusable problem-solving patterns and verify your solutions inside PrepWise's code runner.",
    accent: "#a78bfa",
    topics: [
      {
        id: "dsa_arrays_hashing",
        title: "Arrays, Hashing & Prefix Sums",
        description: "Solve lookup, frequency, and subarray problems (including Two Sum and Kadane's Algorithm).",
        priority: "essential",
        keyFocus: ["HashMap Complement Lookup", "Kadane's Algorithm", "Prefix Sums"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Arrays & Hashing Full Concept", channel: "Striver", url: "https://www.youtube.com/watch?v=37E9ckMDdTk" },
          ],
          articles: [
            { title: "Striver A2Z Arrays Section", source: "TakeUForward", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/" },
            { title: "Two Sum", source: "LeetCode", url: "https://leetcode.com/problems/two-sum/" },
          ],
          internalPractice: [
            { label: "Practice DSA — Arrays & Hashing (with Code Runner)", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "dsa_two_pointers",
        title: "Two Pointers, Strings & Sliding Window",
        description: "Replace nested loops with linear pointer scans for palindromes, windows, and buy/sell profit.",
        priority: "essential",
        keyFocus: ["Opposite-End Pointers", "String Normalization", "Sliding Window"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Two Pointers & Sliding Window", channel: "NeetCode", url: "https://www.youtube.com/watch?v=GcW4mgmgSbw" },
          ],
          articles: [
            { title: "Valid Palindrome", source: "LeetCode", url: "https://leetcode.com/problems/valid-palindrome/" },
            { title: "Best Time to Buy & Sell Stock", source: "LeetCode", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/" },
          ],
          internalPractice: [
            { label: "Practice DSA — Two Pointers & Strings", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "dsa_stacks_bits",
        title: "Stacks, Queues & Bit Manipulation",
        description: "Master bracket matching, monotonic stacks, XOR invariants, and O(1) space tricks.",
        priority: "essential",
        keyFocus: ["Valid Parentheses", "Monotonic Stack", "XOR / Single Number"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Stack & Queue Complete Guide", channel: "Striver", url: "https://www.youtube.com/watch?v=GYptUgnIM_I" },
          ],
          articles: [
            { title: "Valid Parentheses", source: "LeetCode", url: "https://leetcode.com/problems/valid-parentheses/" },
          ],
          internalPractice: [
            { label: "Practice DSA — Stacks, DP & Bits", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "dsa_trees_bs",
        title: "Trees, BSTs & Binary Search",
        description: "Cover tree traversals, recursion patterns, LCA, and binary search on sorted/answer spaces.",
        priority: "recommended",
        keyFocus: ["DFS / BFS Traversals", "BST Properties", "Binary Search Patterns"],
        includeWhen: ({ targetTime, targetGoal }) =>
          targetGoal !== "service" || targetTime !== "1_month",
        resources: {
          youtube: [
            { title: "Binary Trees Full Series", channel: "Striver", url: "https://www.youtube.com/watch?v=_ANrF3FJm7I" },
          ],
          articles: [
            { title: "Tree Data Structure Guide", source: "GFG", url: "https://www.geeksforgeeks.org/binary-tree-data-structure/" },
          ],
          internalPractice: [
            { label: "Practice All DSA Questions", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "dsa_graphs_dp",
        title: "Graphs & Dynamic Programming",
        description: "Build intuition for BFS/DFS, shortest paths, topological sort, memoization, and tabulation.",
        priority: "deep_dive",
        keyFocus: ["Shortest Paths", "Topo Sort & Cycles", "Memoization vs Tabulation"],
        includeWhen: ({ targetGoal, targetTime }) =>
          targetGoal === "top_tech" || (targetGoal === "product" && targetTime !== "1_month") || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "Dynamic Programming Patterns", channel: "NeetCode", url: "https://www.youtube.com/watch?v=oBt53YbR9Kk" },
            { title: "Graph Algorithms Course", channel: "Striver", url: "https://www.youtube.com/watch?v=YTtpfjkEwe8" },
          ],
          articles: [
            { title: "Climbing Stairs", source: "LeetCode", url: "https://leetcode.com/problems/climbing-stairs/" },
            { title: "Course Schedule", source: "LeetCode", url: "https://leetcode.com/problems/course-schedule/" },
          ],
          internalPractice: [
            { label: "Practice DSA — DP & Graphs", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [],
        },
      },
    ],
  },
  {
    phaseId: "phase_system_design",
    phaseNumber: 3,
    title: "Dev & System Design",
    subtitle: "Connect database internals, OS concurrency, and distributed architecture for real-world interviews.",
    accent: "#60a5fa",
    topics: [
      {
        id: "sys_indexing_locking",
        title: "Database Indexing, Locking & MVCC",
        description: "Understand clustered vs. non-clustered indexes, B+ trees, 2PL, isolation levels, and MVCC.",
        priority: "essential",
        keyFocus: ["Clustered vs Non-Clustered", "Two-Phase Locking", "MVCC Snapshots"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Database Transactions & Indexing", channel: "Hussain Nasser", url: "https://www.youtube.com/watch?v=AcqtAEzuoj0" },
          ],
          articles: [
            { title: "ACID & Transactions Guide", source: "GFG", url: "https://www.geeksforgeeks.org/transaction-in-dbms/" },
          ],
          internalPractice: [
            { label: "Practice DBMS — Indexing & Locking", url: "/practice?topic=DBMS", topic: "DBMS" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "sys_os_concurrency",
        title: "Concurrency, Deadlocks & Memory",
        description: "Master mutex vs. semaphore, Coffman conditions, paging, thrashing, and TLB acceleration.",
        priority: "essential",
        keyFocus: ["Mutex vs Semaphore", "Deadlock Prevention", "Paging & TLB"],
        includeWhen: ({ targetTime, targetGoal }) =>
          targetTime !== "1_month" || targetGoal !== "service",
        resources: {
          youtube: [
            { title: "Deadlocks & Memory in OS", channel: "Gate Smashers", url: "https://www.youtube.com/watch?v=onkWXaXAgbY" },
          ],
          articles: [
            { title: "Virtual Memory Guide", source: "GFG", url: "https://www.geeksforgeeks.org/virtual-memory-in-os/" },
          ],
          internalPractice: [
            { label: "Practice OS — Deadlocks & Memory", url: "/practice?topic=OS", topic: "OS" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "sys_cap_scaling",
        title: "CAP Theorem, Scaling & API Design",
        description: "Reason clearly about horizontal vs. vertical scaling, CP vs. AP trade-offs, and REST design.",
        priority: "essential",
        keyFocus: ["CAP Theorem", "Horizontal Scaling", "Load Balancing & APIs"],
        includeWhen: ({ targetGoal, targetTime }) =>
          targetGoal !== "service" || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "System Design Fundamentals", channel: "Gaurav Sen", url: "https://www.youtube.com/watch?v=xpDnVSmNFX0" },
          ],
          articles: [
            { title: "System Design Primer", source: "GitHub", url: "https://github.com/donnemartin/system-design-primer" },
          ],
          internalPractice: [
            { label: "Practice System Design — CAP & Scaling", url: "/practice?topic=System%20Design", topic: "System Design" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "sys_caching_sharding",
        title: "Consistent Hashing, Sharding & Caching",
        description: "Learn virtual nodes, shard key selection, cache stampede mitigation, and write strategies.",
        priority: "deep_dive",
        keyFocus: ["Consistent Hashing", "Database Sharding", "Cache Stampede"],
        includeWhen: ({ targetGoal, targetTime }) =>
          targetGoal === "top_tech" || (targetGoal === "product" && targetTime !== "1_month") || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "System Design Introduction", channel: "ByteByteGo", url: "https://www.youtube.com/watch?v=FSR1s2b-l_I" },
          ],
          articles: [
            { title: "System Design Tutorial", source: "GFG", url: "https://www.geeksforgeeks.org/system-design-tutorial/" },
          ],
          internalPractice: [
            { label: "Practice System Design — Hashing & Sharding", url: "/practice?topic=System%20Design", topic: "System Design" },
          ],
          internalMocks: [],
        },
      },
      {
        id: "sys_queues_cdns",
        title: "Message Queues, CDNs & Reliability",
        description: "Explore async decoupling with Kafka/RabbitMQ, edge caching, retries, and backpressure.",
        priority: "deep_dive",
        keyFocus: ["Kafka / Queues", "Write-Through vs Write-Back", "CDNs & Edge Cache"],
        includeWhen: ({ targetGoal, targetTime }) =>
          targetGoal === "top_tech" || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "REST & Event-Driven Design", channel: "Fireship", url: "https://www.youtube.com/watch?v=-MTSQjw5DrM" },
          ],
          articles: [
            { title: "API Design Patterns", source: "GFG", url: "https://www.geeksforgeeks.org/api-design-patterns/" },
          ],
          internalPractice: [
            { label: "Practice System Design — Queues & CDNs", url: "/practice?topic=System%20Design", topic: "System Design" },
          ],
          internalMocks: [],
        },
      },
    ],
  },
  {
    phaseId: "phase_company_prep",
    phaseNumber: 4,
    title: "Company Prep & Mocks",
    subtitle: "Validate readiness with PrepWise's weekly company-wise mock tests and review every weak spot.",
    accent: "#ffd700",
    topics: [
      {
        id: "mock_baseline",
        title: "Solo Practice Mock — Core Benchmark",
        description: "Take an unlocked weekly mock test under timed conditions to spot topic gaps before interview loops.",
        priority: "essential",
        keyFocus: ["Time Management", "Error Analysis", "Solo Benchmark"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "Mock Interview Tips", channel: "Clément Mihailescu", url: "https://www.youtube.com/watch?v=1qw5ITr3k9E" },
          ],
          articles: [
            { title: "Interview Preparation Guide", source: "InterviewBit", url: "https://www.interviewbit.com/" },
          ],
          internalPractice: [
            { label: "Revisit Unsolved Practice Questions", url: "/practice", topic: "all" },
          ],
          internalMocks: [
            { label: "Open Weekly Mock Tests Hub", url: "/mocktest", note: "Week 1 (Google) & Week 2 (Amazon) open for solo practice" },
          ],
        },
      },
      {
        id: "mock_product_track",
        title: "Product & Core CS Company Mocks",
        description: "Practice Microsoft, Amazon, and upcoming weekly product-company sets to sharpen breadth and speed.",
        priority: "recommended",
        keyFocus: ["Amazon Set (Week 2)", "Microsoft Set (Week 3)", "Review Explanations"],
        includeWhen: ({ targetGoal }) => targetGoal !== "service",
        resources: {
          youtube: [
            { title: "Top DSA Interview Patterns", channel: "NeetCode", url: "https://www.youtube.com/watch?v=SVvr3ZjtjI8" },
          ],
          articles: [
            { title: "NeetCode Practice Roadmap", source: "NeetCode", url: "https://neetcode.io/practice" },
          ],
          internalPractice: [
            { label: "Practice Weak Topics in Arena", url: "/practice", topic: "all" },
          ],
          internalMocks: [
            { label: "Take Amazon & Microsoft Mock Tests", url: "/mocktest", note: "Complete Week 2 & Week 3 sets" },
          ],
        },
      },
      {
        id: "mock_top_tech_track",
        title: "Top Tech Deep-Dive Mock Track",
        description: "Push depth with Google's solo benchmark and upcoming Meta, Apple, Netflix & Stripe weekly tests.",
        priority: "deep_dive",
        keyFocus: ["Google Set (Week 1)", "Upcoming Weekly Locks", "Accuracy > 80% Goal"],
        includeWhen: ({ targetGoal, targetTime }) =>
          targetGoal === "top_tech" || targetTime === "6_months",
        resources: {
          youtube: [
            { title: "Google Interview Preparation", channel: "TechLead", url: "https://www.youtube.com/watch?v=eOmNq_BWMQ4" },
          ],
          articles: [
            { title: "Pramp Mock Interviews", source: "Pramp", url: "https://www.pramp.com/" },
          ],
          internalPractice: [
            { label: "Finish Remaining Coding Problems", url: "/practice?topic=DSA", topic: "DSA" },
          ],
          internalMocks: [
            { label: "Go to Top-Tech Mock Schedule", url: "/mocktest", note: "New company mock unlocks every Monday" },
          ],
        },
      },
      {
        id: "mock_revision_checklist",
        title: "Final Revision & Interview Communication",
        description: "Review your mistakes, practice explaining trade-offs clearly, and stay active on your Consistency Tracker.",
        priority: "essential",
        keyFocus: ["Review Wrong Submissions", "Explain Trade-offs", "Keep Consistency Active"],
        includeWhen: () => true,
        resources: {
          youtube: [
            { title: "DSA Complete Revision", channel: "Striver", url: "https://www.youtube.com/watch?v=rZ41y93P2Qo" },
          ],
          articles: [
            { title: "Striver A2Z Sheet", source: "TakeUForward", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/" },
          ],
          internalPractice: [
            { label: "Check Practice Accuracy", url: "/practice", topic: "all" },
          ],
          internalMocks: [
            { label: "Review Personal Mock History", url: "/mocktest", note: "Track solo progress over time" },
          ],
        },
      },
    ],
  },
];

const buildPhasesForProfile = ({ targetTime = "3_months", currentLevel = "intermediate", targetGoal = "product" }) => {
  const safeTime = TARGET_TIME_META[targetTime] ? targetTime : "3_months";
  const safeLevel = CURRENT_LEVEL_META[currentLevel] ? currentLevel : "intermediate";
  const safeGoal = TARGET_GOAL_META[targetGoal] ? targetGoal : "product";

  const ctx = { targetTime: safeTime, currentLevel: safeLevel, targetGoal: safeGoal };

  const phases = PHASE_DEFINITIONS.map((phase) => {
    const selectedTopics = phase.topics
      .filter((t) => !t.includeWhen || t.includeWhen(ctx))
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        priority: t.priority,
        paceTag:
          safeTime === "1_month"
            ? "Fast-track"
            : safeLevel === "revision"
            ? "Quick Refresher"
            : t.priority === "deep_dive"
            ? "Deep Dive"
            : "Self-paced",
        keyFocus: t.keyFocus,
        status: "not_started",
        resources: t.resources,
      }));

    return {
      phaseId: phase.phaseId,
      phaseNumber: phase.phaseNumber,
      title: phase.title,
      subtitle: phase.subtitle,
      accent: phase.accent,
      topics: selectedTopics,
    };
  }).filter((p) => p.topics.length > 0);

  return {
    targetTime: safeTime,
    currentLevel: safeLevel,
    targetGoal: safeGoal,
    phases,
  };
};

module.exports = {
  TARGET_TIME_META,
  CURRENT_LEVEL_META,
  TARGET_GOAL_META,
  buildPhasesForProfile,
};

