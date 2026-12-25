// 18 unique weekly company-wise mock tests (8 distinct questions each = 144 unique questions).
// Every test unlocks weekly on Monday at 09:00 UTC starting 2026-12-07.
// Past unlocked tests stay accessible for solo practice. No rankings or leaderboards.

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SCHEDULE_START_UTC = Date.parse("2026-12-07T09:00:00.000Z"); // Monday, Dec 7, 2026

const unlockIsoForWeek = (weekNumber) =>
  new Date(SCHEDULE_START_UTC + (weekNumber - 1) * WEEK_MS).toISOString();

const makeTest = (meta, questions) => ({
  track: "SWE",
  ...meta,
  unlockAt: unlockIsoForWeek(meta.week),
  totalQuestions: questions.length,
  questions: questions.map((q, idx) => ({
    id: `${meta.id}_q${idx + 1}`,
    ...q,
  })),
});

const mockTestSchedule = [
  // ── WEEK 1: GOOGLE (Past / Solo Practice) ──────────────
  makeTest(
    {
      id: "wk01_google",
      week: 1,
      company: "Google",
      accent: "#00ffc8",
      title: "Google — Algorithmic Depth & Systems",
      duration: 25 * 60,
      description: "Covers asymptotic bounds, graph traversal, distributed consensus, and memory hierarchy.",
      tips: ["Watch for worst-case vs. amortized complexity.", "Check graph properties before picking Dijkstra vs. BFS."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of finding strongly connected components using Tarjan's algorithm?", options: ["O(V²)", "O(V + E)", "O(E log V)", "O(V * E)"], answer: 1, explanation: "Tarjan's algorithm performs a single DFS pass, visiting each vertex and edge once: O(V + E)." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "Which data structure supports range sum queries and point updates both in O(log n)?", options: ["Sorted array", "Fenwick Tree (BIT)", "Singly linked list", "Hash map"], answer: 1, explanation: "A Fenwick Tree (Binary Indexed Tree) performs both prefix sum and point update in O(log n)." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the worst-case height of an AVL tree with n nodes?", options: ["O(n)", "O(√n)", "O(log n)", "O(log log n)"], answer: 2, explanation: "AVL trees stay strictly height-balanced, bounding height to approximately 1.44 log₂(n)." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "Why does KMP string matching avoid backtracking the text pointer?", options: ["It hashes the whole text", "It precomputes the LPS (longest proper prefix-suffix) array", "It sorts characters first", "It uses recursion"], answer: 1, explanation: "The LPS array shifts the pattern index to the longest matching prefix without re-reading text characters." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "Which consensus algorithm is designed specifically for understandability in replicated state machines?", options: ["MapReduce", "Raft", "CRC32", "Boyer-Moore"], answer: 1, explanation: "Raft separates leader election, log replication, and safety to be easier to reason about than Paxos." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "In a distributed system, what is a Bloom filter used for?", options: ["Exact sorting of records", "Probabilistic membership tests with possible false positives", "Password encryption", "Primary key generation"], answer: 1, explanation: "Bloom filters quickly rule out absent keys with zero false negatives and small false-positive probability." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "Which CPU scheduling algorithm minimizes average waiting time when burst times are known?", options: ["Round Robin", "FIFO", "Shortest Job First (SJF)", "Random"], answer: 2, explanation: "Executing the shortest job first provably minimizes average waiting time for a fixed set of jobs." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What is the purpose of copy-on-write (CoW) during fork()?", options: ["Compress stack frames", "Share read-only pages until either process writes, avoiding eager copies", "Disable virtual memory", "Force synchronous disk flush"], answer: 1, explanation: "CoW makes fork() fast by deferring physical page duplication until a write actually occurs." },
    ]
  ),

  // ── WEEK 2: AMAZON (Past / Solo Practice) ──────────────
  makeTest(
    {
      id: "wk02_amazon",
      week: 2,
      company: "Amazon",
      accent: "#ffd700",
      title: "Amazon — Scalability, Storage & Core DSA",
      duration: 25 * 60,
      description: "Focused on practical DSA patterns, relational indexing, Dynamo-style storage, and caching.",
      tips: ["Consider edge cases like duplicates and empty inputs.", "Think about read vs. write amplification in storage engines."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the average time complexity of Quickselect to find the k-th smallest element?", options: ["O(n²)", "O(n log n)", "O(n)", "O(log n)"], answer: 2, explanation: "Quickselect recurses into only one partition on each step, giving expected O(n) time." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which traversal of a Binary Search Tree outputs keys in sorted ascending order?", options: ["Preorder", "Inorder", "Postorder", "Level-order"], answer: 1, explanation: "Inorder traversal (left, root, right) visits BST nodes in strictly non-decreasing order." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What data structure efficiently solves Disjoint Set (Union-Find) queries in nearly O(1) amortized time?", options: ["Trie with BFS", "Union by rank + path compression", "Circular queue", "Adjacency matrix"], answer: 1, explanation: "Combining union by rank/size with path compression achieves O(α(n)) amortized time." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does a foreign key constraint guarantee?", options: ["Fastest full-table scans", "Referential integrity between child and parent tables", "Automatic encryption", "Zero duplicate values in the child column"], answer: 1, explanation: "A foreign key ensures child rows reference an existing parent key (or NULL if allowed)." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "What is a covering index in SQL databases?", options: ["An index on every column of all tables", "An index containing all columns needed by a query so the base table isn't accessed", "An index that encrypts data pages", "A temporary hash table"], answer: 1, explanation: "A covering index enables index-only scans, avoiding extra heap/table lookups." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Which SQL clause filters aggregated groups after GROUP BY?", options: ["WHERE", "HAVING", "DISTINCT", "LIMIT"], answer: 1, explanation: "WHERE filters individual rows before grouping; HAVING filters groups after aggregation." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "In Dynamo-style quorum reads/writes with N replicas, what condition ensures strong overlap?", options: ["R + W < N", "R + W > N", "R * W = N", "R = W = 0"], answer: 1, explanation: "When R + W > N, the read quorum and write quorum are guaranteed to share at least one node." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the main benefit of an API Gateway in microservices?", options: ["Replaces all databases", "Centralizes routing, auth, rate limiting, and TLS termination", "Eliminates network hops", "Compiles frontend assets"], answer: 1, explanation: "An API Gateway acts as a single entry point for cross-cutting concerns." },
    ]
  ),

  // ── WEEK 3: MICROSOFT (Current Available Week) ─────────
  makeTest(
    {
      id: "wk03_microsoft",
      week: 3,
      company: "Microsoft",
      accent: "#60a5fa",
      title: "Microsoft — Core CS, OS & Clean Problem Solving",
      duration: 25 * 60,
      description: "Balanced assessment spanning trees, dynamic programming, concurrency, and SQL internals.",
      tips: ["Read concurrency questions carefully for ownership semantics.", "Verify space complexity alongside time complexity."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which traversal order is used to free/delete all nodes of a tree safely in post-order fashion?", options: ["Root before children", "Children before root (Postorder)", "Level by level", "Random order"], answer: 1, explanation: "Postorder processes left and right subtrees before deleting the parent node." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the space complexity of bottom-up Fibonacci computed with two variables?", options: ["O(n)", "O(log n)", "O(1)", "O(n²)"], answer: 2, explanation: "Tracking only the previous two values computes F(n) using O(1) space." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "Topological sorting is only possible on which class of graphs?", options: ["Undirected cyclic graphs", "Directed Acyclic Graphs (DAGs)", "Complete graphs", "Weighted trees with self-loops"], answer: 1, explanation: "Any directed cycle makes a linear dependency ordering impossible." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What is priority inversion in real-time operating systems?", options: ["Low-priority task deletes kernel memory", "A high-priority task waits on a lock held by a low-priority task preempted by a medium-priority task", "All threads share one stack", "CPU clock frequency drops"], answer: 1, explanation: "Priority inheritance is commonly used to prevent unbounded priority inversion." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What happens during a hardware page fault for a valid swapped-out page?", options: ["The process always crashes", "OS loads the page from disk into a RAM frame, updates the page table, and restarts the instruction", "CPU skips the instruction", "The entire disk is formatted"], answer: 1, explanation: "Major page faults are handled transparently by loading the missing page from backing store." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "Which IPC mechanism is typically the fastest on the same host?", options: ["REST over loopback", "Shared Memory", "SMTP email queue", "DNS TXT records"], answer: 1, explanation: "Shared memory avoids copying payloads through kernel buffers after initial mapping." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Which isolation level prevents dirty reads but still allows non-repeatable reads?", options: ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"], answer: 1, explanation: "Read Committed guarantees only committed data is read, though re-reads may see new commits." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "What does the write-ahead log (WAL) rule mandate?", options: ["Flush data pages before writing log records", "Flush log records describing a change to stable storage before writing the dirty data page", "Never cache log entries", "Disable indexes during reads"], answer: 1, explanation: "WAL ensures durability and crash recovery via redo/undo replay." },
    ]
  ),

  // ── WEEK 4: META (Upcoming — Locked) ───────────────────
  makeTest(
    {
      id: "wk04_meta",
      week: 4,
      company: "Meta",
      accent: "#38bdf8",
      title: "Meta — Graphs, Feeds & High-Throughput Systems",
      duration: 25 * 60,
      description: "Covers social graph traversal, fan-out strategies, LRU eviction, and distributed caching.",
      tips: ["Compare push vs. pull fan-out for celebrity accounts.", "Check graph BFS properties for unweighted shortest paths."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which algorithm finds the shortest path in an unweighted graph?", options: ["DFS", "BFS", "Prim's algorithm", "Selection Sort"], answer: 1, explanation: "BFS explores vertices layer by layer in order of distance from the source." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of finding all bridges in a graph?", options: ["O(V + E)", "O(V² log V)", "O(E²)", "O(V³)"], answer: 0, explanation: "Tarjan's discovery/low-link DFS finds all bridges in linear O(V + E) time." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which data structure underlies an O(1) get/put LRU cache?", options: ["Queue + Stack", "HashMap + Doubly Linked List", "Min-Heap only", "Binary Search Tree"], answer: 1, explanation: "HashMap locates nodes in O(1); Doubly Linked List moves/evicts nodes in O(1)." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "In a Trie storing strings of max length L, what is prefix lookup time?", options: ["O(N * L)", "O(L)", "O(log N)", "O(1)"], answer: 1, explanation: "Prefix lookup walks at most L characters regardless of dictionary size N." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "In a news feed, what is the main drawback of pure fan-out-on-write (push)?", options: ["Slow reads for regular users", "Massive write amplification for users with millions of followers", "No caching possible", "Cannot sort by timestamp"], answer: 1, explanation: "Celebrity posts require hybrid fan-out-on-read to avoid millions of feed writes." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Why do caches often pair Memcached/Redis with consistent hashing?", options: ["To prevent SQL injection", "To minimize cache misses when cache servers scale up or down", "To compress TLS keys", "To replace CDNs"], answer: 1, explanation: "Adding or removing a shard only invalidates roughly 1/N of cached keys." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "What is the 'thundering herd' problem on cache expiration?", options: ["Too many indexes on one table", "Many concurrent requests miss the same expired hot key and hit the DB simultaneously", "Clock skew across regions", "DNS TTL set too high"], answer: 1, explanation: "Use single-flight locking, jittered TTLs, or background refreshes to prevent it." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Which NoSQL family best fits wide, sparse time-series or inbox rows queried by partition + sort key?", options: ["Wide-column store", "CSV flat files", "Single-node SQLite", "In-memory stack"], answer: 0, explanation: "Wide-column stores like Cassandra partition horizontally and sort efficiently within each partition." },
    ]
  ),

  // ── WEEK 5: APPLE ──────────────────────────────────────
  makeTest(
    {
      id: "wk05_apple",
      week: 5,
      company: "Apple",
      accent: "#e2e8f0",
      title: "Apple — Memory, Concurrency & Performance",
      duration: 25 * 60,
      description: "Hardware-aware CS fundamentals: caches, virtual memory, bit manipulation, and reliability.",
      tips: ["Think about cache locality and memory fragmentation."],
    },
    [
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is internal fragmentation in fixed-size paging?", options: ["Unused holes between segments", "Wasted space inside the last allocated page frame of a process", "Disk bad sectors", "Swap file corruption"], answer: 1, explanation: "A process rarely fills an exact multiple of the page size, leaving slack in its final page." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What causes false sharing in multi-core programs?", options: ["Two threads read-only sharing a global", "Two threads modifying independent variables located on the same CPU cache line", "Using too many mutexes", "Stack overflow"], answer: 1, explanation: "Cache coherence protocols ping-pong the entire cache line between cores on writes." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is a spinlock best suited for?", options: ["Long disk I/O waits", "Very short critical sections on multi-core systems", "Single-core user apps", "Sleeping for several seconds"], answer: 1, explanation: "Spinlocks avoid context-switch overhead when lock hold time is shorter than a switch." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What does the bit trick `n & (n - 1)` do for a positive integer n?", options: ["Sets the lowest 0 bit", "Clears the lowest set 1 bit", "Multiplies n by 2", "Reverses all bits"], answer: 1, explanation: "Subtracting 1 flips the rightmost 1 and trailing 0s; ANDing clears that rightmost 1." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Why are contiguous arrays often faster to iterate than linked lists in practice?", options: ["Arrays have smaller Big-O complexity", "Spatial cache locality and CPU prefetching", "Linked lists use 128-bit pointers", "Arrays skip bounds checking"], answer: 1, explanation: "Adjacent elements sit on the same cache line, avoiding pointer-chasing cache misses." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the space complexity of iterative in-place array reversal?", options: ["O(n)", "O(log n)", "O(1)", "O(n²)"], answer: 2, explanation: "Two pointers swapping from opposite ends require only constant extra memory." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Why is idempotency crucial for retrying HTTP requests over flaky mobile networks?", options: ["Makes payloads smaller", "Ensures repeating a request produces the same state without duplicate side effects", "Avoids TLS", "Bypasses DNS"], answer: 1, explanation: "Idempotency keys prevent double-charging or duplicate object creation on retries." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "What is exponential backoff with jitter used for?", options: ["Sorting logs", "Spreading out client retries to avoid synchronized retry storms", "Encrypting cookies", "Sharding users"], answer: 1, explanation: "Random jitter prevents all failed clients from hammering a recovering service at the exact same second." },
    ]
  ),

  // ── WEEK 6: NETFLIX ────────────────────────────────────
  makeTest(
    {
      id: "wk06_netflix",
      week: 6,
      company: "Netflix",
      accent: "#ff6b6b",
      title: "Netflix — Resilience, Streaming & Microservices",
      duration: 25 * 60,
      description: "Tests circuit breakers, CDN architecture, backpressure, and high-availability patterns.",
      tips: ["Focus on graceful degradation under partial failure."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What does the Circuit Breaker pattern prevent?", options: ["SQL injection", "Cascading failures by failing fast when a downstream dependency is unhealthy", "High CDN hit ratios", "Memory leaks in browsers"], answer: 1, explanation: "An open circuit stops piling requests onto a struggling service while it recovers." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "Why does adaptive bitrate streaming (HLS/DASH) split video into short chunks?", options: ["To disable caching", "To switch quality dynamically as bandwidth changes and cache segments at CDNs", "To avoid audio codecs", "To increase buffering delay"], answer: 1, explanation: "Small independently addressable segments make CDN caching and bandwidth adaptation seamless." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the purpose of bulkhead isolation in microservices?", options: ["Combining all thread pools into one", "Partitioning resources (threads/connections) so one failing feature cannot exhaust the entire service", "Using only HTTP/1.0", "Removing timeouts"], answer: 1, explanation: "Like ship compartments, bulkheads contain failure blast radius." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "What is the difference between L4 and L7 load balancing?", options: ["L4 inspects HTTP headers; L7 only routes TCP ports", "L4 routes at transport layer (IP/port); L7 routes at application layer (URL path, headers, cookies)", "They are identical", "L7 cannot terminate TLS"], answer: 1, explanation: "L7 enables path-based routing and smart health checks at slightly higher CPU cost." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which data structure tracks a sliding window maximum in O(n) total time?", options: ["Min-heap", "Monotonic deque", "Singly linked list", "Binary tree"], answer: 1, explanation: "A decreasing deque keeps the current window max at the front in amortized O(1) per element." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the time complexity of binary search on a sorted array of size n?", options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"], answer: 1, explanation: "Each comparison halves the remaining search interval." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What does zero-copy sendfile() avoid when serving static video files?", options: ["TCP checksums", "Unnecessary data copies between kernel space and user space buffers", "File permissions", "Disk reads on cold cache"], answer: 1, explanation: "sendfile transfers bytes directly from page cache to socket buffer inside the kernel." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Why are read replicas used in read-heavy streaming metadata services?", options: ["To increase write throughput on the primary", "To horizontally scale SELECT traffic across copies", "To replace backups entirely", "To eliminate network latency globally"], answer: 1, explanation: "Replicas absorb read load while writes flow through the primary." },
    ]
  ),

  // ── WEEK 7: UBER ───────────────────────────────────────
  makeTest(
    {
      id: "wk07_uber",
      week: 7,
      company: "Uber",
      accent: "#34d399",
      title: "Uber — Geospatial Indexing & Real-Time Matching",
      duration: 25 * 60,
      description: "Covers shortest paths, geospatial grids, real-time messaging, and location updates.",
      tips: ["Think about high-frequency writes and bounded-radius lookups."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "Why are Geohash / H3 / Quadtree indexes used for nearby-driver lookup?", options: ["They compress images", "They map 2D coordinates into compact spatial cells for fast proximity queries", "They replace GPS satellites", "They ensure ACID bank transfers"], answer: 1, explanation: "Spatial indexes avoid scanning all active drivers globally on every ride request." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Which protocol best supports low-latency bidirectional driver location updates?", options: ["WebSockets", "Batch FTP", "SMTP", "POP3"], answer: 0, explanation: "WebSockets maintain a persistent full-duplex connection with minimal framing overhead." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is Dijkstra's time complexity using a binary min-heap on V vertices and E edges?", options: ["O(V³)", "O((V + E) log V)", "O(V + E)", "O(E²)"], answer: 1, explanation: "Each edge relaxation may push to the heap in O(log V)." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What heuristic property makes A* search guaranteed to find the shortest path?", options: ["Random heuristic", "Admissible heuristic (never overestimates true remaining distance)", "Negative edge weights", "Depth limit of 2"], answer: 1, explanation: "Admissibility ensures A* never skips an optimal path." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which interval technique merges overlapping bookings efficiently?", options: ["Sort by start time and merge greedily in O(n log n)", "Nested triple loop", "DFS on bookings", "Hash every minute of the year"], answer: 0, explanation: "Sorting aligns overlapping intervals consecutively for a single linear merge pass." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "What is a hot partition in a sharded ride-location store?", options: ["A shard with SSD temperature sensors", "One geographic cell receiving disproportionate traffic (e.g., an airport or stadium)", "An encrypted table", "A read-only backup"], answer: 1, explanation: "Fine-grained cells or sub-sharding mitigate hotspot traffic spikes." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "Why do event-loop servers (like epoll/kqueue) handle many idle sockets better than thread-per-connection?", options: ["They use 100% CPU while idle", "They multiplex I/O readiness without allocating a full stack and context-switching per socket", "They bypass TCP", "They disable RAM"], answer: 1, explanation: "Kernel readiness notification scales to tens/hundreds of thousands of concurrent connections." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Why might driver heartbeats use an in-memory store with short TTLs?", options: ["Permanent audit compliance", "Stale/offline drivers expire automatically with ultra-low write latency", "Long-term tax reporting", "Schema migrations"], answer: 1, explanation: "Ephemeral location state benefits from fast RAM updates and automatic expiry." },
    ]
  ),

  // ── WEEK 8: STRIPE ─────────────────────────────────────
  makeTest(
    {
      id: "wk08_stripe",
      week: 8,
      company: "Stripe",
      accent: "#a78bfa",
      title: "Stripe — Payments, Ledgers & Distributed Reliability",
      duration: 25 * 60,
      description: "Heavy emphasis on correctness, ACID isolation, idempotency, rate limiting, and API design.",
      tips: ["Financial systems favor CP correctness and immutable audit trails."],
    },
    [
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "Why are double-entry payment ledgers modeled as append-only tables?", options: ["To delete errors easily", "To preserve a tamper-evident immutable audit trail where corrections are offsetting entries", "To avoid indexes", "To skip transactions"], answer: 1, explanation: "Append-only ledgers guarantee full reconcilability and audit history." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "What is optimistic concurrency control (OCC)?", options: ["Locking the entire database on every read", "Reading without locks and validating a version/timestamp column at commit time", "Disabling isolation", "Ignoring failed writes"], answer: 1, explanation: "OCC excels under low contention by retrying only on conflicting version numbers." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does a UNIQUE constraint on an idempotency key enforce?", options: ["Faster joins", "Database-level prevention of duplicate payment records under concurrent retries", "Encrypted storage", "Auto-increment IDs"], answer: 1, explanation: "Even if two identical requests race, only one insert can succeed." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "How does the Token Bucket rate limiter handle bursts?", options: ["Drops all bursts strictly", "Allows bursts up to bucket capacity while enforcing a steady average refill rate", "Requires sorting all timestamps in SQL", "Blocks only GET requests"], answer: 1, explanation: "Token Bucket permits legitimate short bursts without starving steady traffic." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the transactional outbox pattern?", options: ["Sending webhooks before DB commit", "Writing domain changes and an outbox event row in the same DB transaction, then publishing asynchronously", "Using browser localStorage for payments", "Skipping retries"], answer: 1, explanation: "The outbox pattern guarantees atomic state update + eventual event publication." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "Why should webhook receivers verify an HMAC signature header?", options: ["To compress JSON", "To authenticate the sender and ensure payload integrity against tampering/spoofing", "To enable CORS", "To cache responses"], answer: 1, explanation: "Verifying HMAC with a shared secret confirms the webhook truly came from the provider." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the time complexity of checking duplicate keys using a HashSet on n items?", options: ["O(n²)", "O(n) average", "O(n log n) minimum", "O(1) total"], answer: 1, explanation: "Each insert/lookup takes O(1) expected time, totaling O(n)." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Why should monetary amounts be stored as integer minor units (e.g., cents) instead of IEEE-754 floats?", options: ["Floats are illegal in SQL", "Binary floating-point cannot represent many base-10 decimals (like 0.1) accurately", "Integers cannot be negative", "Floats sort backwards"], answer: 1, explanation: "Rounding errors in floats break financial reconciliation." },
    ]
  ),

  // ── WEEK 9: ADOBE ──────────────────────────────────────
  makeTest(
    {
      id: "wk09_adobe",
      week: 9,
      company: "Adobe",
      accent: "#f43f5e",
      title: "Adobe — Strings, Undo/Redo Stacks & File Systems",
      duration: 25 * 60,
      description: "Covers command history, string algorithms, OS file systems, and cloud asset storage.",
      tips: ["Think about two-stack patterns and immutable snapshots."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "easy", question: "Which data structure pair naturally implements Undo and Redo actions?", options: ["Two heaps", "Two stacks", "One queue", "One hash set"], answer: 1, explanation: "Popping from Undo pushes onto Redo, and vice versa." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of computing the Edit Distance (Levenshtein) of strings length m and n with DP?", options: ["O(m + n)", "O(m * n)", "O(2^(m+n))", "O(log(mn))"], answer: 1, explanation: "Filling an (m+1) x (n+1) DP table takes O(mn) time." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which algorithm finds the Longest Common Subsequence (LCS)?", options: ["Greedy character matching", "Dynamic Programming", "Binary search", "Union-Find"], answer: 1, explanation: "LCS exhibits optimal substructure and overlapping subproblems solved by DP." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "In Unix-like file systems, what does an inode store?", options: ["The filename string directly", "Metadata (permissions, size, timestamps) and pointers to data blocks", "User passwords", "Browser cookies"], answer: 1, explanation: "Directory entries map filenames to inode numbers; inodes store metadata and block pointers." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is the difference between a hard link and a symbolic (soft) link?", options: ["No difference", "Hard link points directly to the same inode; symlink stores a target path and can break if moved", "Symlinks share reference counts", "Hard links work across different mounted filesystems"], answer: 1, explanation: "A file's blocks remain until its hard-link count and open descriptors reach zero." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Where should large user-uploaded media files (PDFs, PSDs, videos) be stored?", options: ["As BLOBs inside primary OLTP SQL rows", "In object storage (e.g., S3) with metadata/URLs in the database", "Inside JWT tokens", "In Redis keys"], answer: 1, explanation: "Object storage scales cost-effectively and integrates cleanly with CDNs." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is a pre-signed upload URL used for?", options: ["Letting clients upload directly to object storage securely without routing bytes through app servers", "Disabling HTTPS", "Compressing SQL indexes", "Deleting buckets"], answer: 0, explanation: "Short-lived signed URLs offload heavy upload bandwidth from backend APIs." },
      { topic: "DBMS", type: "MCQ", difficulty: "easy", question: "Which SQL command removes all rows quickly without logging individual row deletions in most engines?", options: ["TRUNCATE", "SELECT", "ALTER", "GRANT"], answer: 0, explanation: "TRUNCATE deallocates table data pages rather than deleting row-by-row." },
    ]
  ),

  // ── WEEK 10: FLIPKART ──────────────────────────────────
  makeTest(
    {
      id: "wk10_flipkart",
      week: 10,
      company: "Flipkart",
      accent: "#facc15",
      title: "Flipkart — Flash Sales, Inventory & Search",
      duration: 25 * 60,
      description: "E-commerce scale: concurrency under flash sales, inverted indexes, and greedy/DP DSA.",
      tips: ["Think carefully about overselling race conditions."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "How do you prevent overselling the last item during a flash sale?", options: ["Check stock in frontend JavaScript", "Use atomic conditional decrement (e.g., UPDATE ... WHERE stock > 0) or Lua script in Redis", "Use eventual consistency without checks", "Disable retries"], answer: 1, explanation: "Atomic check-and-decrement prevents race conditions between concurrent buyers." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Which core index powers full-text product search in Elasticsearch?", options: ["Linked list", "Inverted index mapping tokens to posting lists of document IDs", "Circular buffer", "Stack"], answer: 1, explanation: "Inverted indexes look up which documents contain a search term rapidly." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of 0/1 Knapsack DP with n items and capacity W?", options: ["O(n + W)", "O(n * W)", "O(n log W)", "O(2^n)"], answer: 1, explanation: "The classic pseudo-polynomial DP fills an n x W state table." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "For Fractional Knapsack, which greedy criterion yields the optimal answer?", options: ["Smallest weight", "Highest value-to-weight ratio", "Highest value only", "Alphabetical order"], answer: 1, explanation: "Taking fractions by highest density maximizes total value." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which sorting algorithm is stable and guarantees O(n log n) worst-case time?", options: ["Quicksort", "Merge Sort", "Selection Sort", "Heapsort"], answer: 1, explanation: "Merge Sort is both stable and strictly O(n log n) in best, average, and worst cases." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is denormalization used for in read-heavy catalog systems?", options: ["Enforcing 5NF", "Strategically duplicating data to avoid expensive multi-table joins on hot reads", "Eliminating backups", "Removing primary keys"], answer: 1, explanation: "Denormalization trades write complexity/storage for faster read paths." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does a composite index on (category, price) accelerate best?", options: ["Queries filtering on price alone", "Queries filtering on category alone or (category AND price)", "Full-text regex on descriptions", "Deleting unrelated tables"], answer: 1, explanation: "B-Tree composite indexes follow the leftmost prefix rule." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is starvation in CPU scheduling?", options: ["CPU clock reaches 0 MHz", "A low-priority process waits indefinitely because higher-priority tasks keep arriving", "Disk runs out of space", "Cache is full"], answer: 1, explanation: "Aging gradually raises the priority of waiting tasks to prevent starvation." },
    ]
  ),

  // ── WEEK 11: GOLDMAN SACHS ─────────────────────────────
  makeTest(
    {
      id: "wk11_goldman",
      week: 11,
      company: "Goldman Sachs",
      accent: "#60a5fa",
      title: "Goldman Sachs — Low Latency, Math & Data Structures",
      duration: 25 * 60,
      description: "Algorithmic efficiency, prefix sums, order-book heaps, and database ACID guarantees.",
      tips: ["Watch for integer overflow and precision edge cases."],
    },
    [
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "How do you maintain a running median over a continuous stream of numbers?", options: ["Re-sort on every insert in O(n²)", "Use a max-heap for the lower half and a min-heap for the upper half", "Use a single queue", "Use a hash set"], answer: 1, explanation: "Two balanced heaps yield O(log n) inserts and O(1) median queries." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What preprocessing allows answering static subarray sum queries in O(1)?", options: ["Prefix sum array", "Suffix trie", "BFS tree", "Bubble sort"], answer: 0, explanation: "sum(l..r) = prefix[r+1] - prefix[l] in constant time." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of finding the greatest common divisor using Euclid's algorithm?", options: ["O(n)", "O(log(min(a, b)))", "O(a * b)", "O(√a)"], answer: 1, explanation: "Each modulo step reduces the problem size geometrically." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "What is a dirty read?", options: ["Reading stale cached CSS", "Reading uncommitted data written by another transaction that may later roll back", "Running SELECT without WHERE", "Dropping a view"], answer: 1, explanation: "Dirty reads violate isolation and are prevented at Read Committed or higher." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is the difference between DELETE and DROP TABLE?", options: ["No difference", "DELETE removes rows (table schema remains); DROP removes both data and table definition", "DROP only removes indexes", "DELETE removes the database server"], answer: 1, explanation: "DELETE is DML; DROP is DDL." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "Why do low-latency trading engines pin threads to specific CPU cores (CPU affinity)?", options: ["To force more page faults", "To preserve L1/L2 cache warmth and eliminate cross-core migration jitter", "To reduce disk size", "To slow context switching"], answer: 1, explanation: "Core pinning keeps hot data in local core caches and reduces latency variance." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the primary difference between TCP and UDP?", options: ["UDP guarantees ordered delivery", "TCP provides reliable, ordered byte streams; UDP is connectionless with lower overhead and no delivery guarantee", "TCP cannot carry HTTP", "UDP encrypts payloads automatically"], answer: 1, explanation: "TCP handles retransmissions/flow control; UDP favors minimal latency." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is a write-behind (write-back) risk compared to write-through caching?", options: ["Higher read latency", "Dirty cached writes may be lost if the cache node crashes before flushing to the DB", "Cannot cache strings", "No memory usage"], answer: 1, explanation: "Write-back trades durability risk for higher write throughput." },
    ]
  ),

  // ── WEEK 12: ATLASSIAN ─────────────────────────────────
  makeTest(
    {
      id: "wk12_atlassian",
      week: 12,
      company: "Atlassian",
      accent: "#38bdf8",
      title: "Atlassian — Collaboration, Rate Limiting & OOP",
      duration: 25 * 60,
      description: "Focused on sliding windows, event-driven architecture, permissions, and clean data structures.",
      tips: ["Consider multi-tenant isolation and rate-limiting accuracy."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Which rate-limiting algorithm eliminates boundary bursts of Fixed Window Counter?", options: ["Random drop", "Sliding Window Log / Sliding Window Counter", "FIFO print queue", "DNS round-robin"], answer: 1, explanation: "Sliding windows smooth request counting across window edges." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is RBAC (Role-Based Access Control)?", options: ["Granting permissions to roles and assigning users to roles", "Giving every user admin rights", "Encrypting images with RSA", "Replicating backups"], answer: 0, explanation: "RBAC simplifies managing permissions across teams and organizations." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "In multi-tenant SaaS, what does 'noisy neighbor' refer to?", options: ["Two microservices with similar names", "One heavy tenant saturating shared compute/DB resources and degrading others", "A slow DNS resolver", "Client-side CSS bugs"], answer: 1, explanation: "Per-tenant rate limits, quotas, and isolation prevent noisy neighbors." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which algorithm checks whether a linked list contains a cycle in O(1) space?", options: ["HashSet of visited nodes", "Floyd's Tortoise and Hare (slow/fast pointers)", "Merge sort", "BFS with queue"], answer: 1, explanation: "If a cycle exists, the fast pointer laps the slow pointer inside the loop." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the time complexity of inserting into a balanced Binary Search Tree (e.g., Red-Black Tree)?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 1, explanation: "Balanced height keeps search, insert, and delete logarithmic." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Which join returns all rows from the left table and matched rows from the right table (NULL when unmatched)?", options: ["INNER JOIN", "LEFT OUTER JOIN", "CROSS JOIN", "SELF JOIN only"], answer: 1, explanation: "LEFT JOIN preserves every left-side row." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is the main advantage of parameterized queries (prepared statements)?", options: ["Disable indexes", "Prevent SQL injection by separating SQL syntax from user data", "Avoid primary keys", "Skip commits"], answer: 1, explanation: "Bound parameters are never parsed as executable SQL commands." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is a race condition?", options: ["Fast CPU benchmark", "Program correctness depends on unpredictable timing/interleaving of concurrent threads accessing shared state", "Single-threaded recursion", "Disk defragmentation"], answer: 1, explanation: "Proper synchronization (mutexes, atomics) eliminates data races." },
    ]
  ),

  // ── WEEK 13: AIRBNB ────────────────────────────────────
  makeTest(
    {
      id: "wk13_airbnb",
      week: 13,
      company: "Airbnb",
      accent: "#fb7185",
      title: "Airbnb — Search Ranking, Bookings & Consistency",
      duration: 25 * 60,
      description: "Double-booking prevention, date-range intervals, caching, and distributed transactions.",
      tips: ["Think about overlapping interval constraints at the database layer."],
    },
    [
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "How can PostgreSQL prevent overlapping date-range bookings directly in the DB?", options: ["Frontend if-else only", "Exclusion constraint (EXCLUDE USING gist) on room_id and daterange", "Removing NOT NULL", "Storing dates as plain text"], answer: 1, explanation: "GiST exclusion constraints enforce non-overlapping intervals atomically." },
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "What is the Two-Phase Commit (2PC) protocol's main limitation?", options: ["Cannot commit on one node", "Coordinator failure can block participating nodes holding locks indefinitely", "Requires zero network messages", "Only works on UDP"], answer: 1, explanation: "2PC is a blocking protocol vulnerable to coordinator crashes." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Why use Saga pattern over 2PC across independent microservices?", options: ["Sagas require shared global locks", "Sagas break a distributed workflow into local transactions with compensating actions on failure", "Sagas eliminate network latency", "Sagas avoid all error handling"], answer: 1, explanation: "Sagas favor availability and loose coupling via compensating rollbacks." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "To find the minimum number of meeting rooms needed for overlapping intervals, which helper is standard?", options: ["Stack", "Min-heap of end times (or sweep line of +1/-1 events)", "HashMap only", "Trie"], answer: 1, explanation: "Tracking earliest ending room frees rooms greedily in O(n log n)." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of finding the minimum spanning tree using Kruskal's algorithm?", options: ["O(E log E)", "O(V³)", "O(V + E)", "O(2^V)"], answer: 0, explanation: "Sorting edges dominates Kruskal's runtime alongside near-constant Union-Find." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which graph problem models converting currency A → B via intermediate exchange rates?", options: ["Topological sort", "Shortest/max-product path on weighted directed graph", "Binary search", "Counting sort"], answer: 1, explanation: "Graph traversal with edge weights finds conversion paths and detects arbitrage." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is virtual memory?", options: ["Fake RAM that slows everything down", "An abstraction giving each process its own private contiguous address space mapped to physical RAM/disk", "A GPU shader cache", "A SQL buffer"], answer: 1, explanation: "Virtual memory isolates processes and allows memory overcommitment via paging." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is a zombie process in Unix?", options: ["A process using 100% GPU", "A terminated process whose entry remains in the process table until its parent reads its exit status via wait()", "A background cron daemon", "An encrypted binary"], answer: 1, explanation: "Zombies hold no memory but keep a PID slot until reaped." },
    ]
  ),

  // ── WEEK 14: SALESFORCE ────────────────────────────────
  makeTest(
    {
      id: "wk14_salesforce",
      week: 14,
      company: "Salesforce",
      accent: "#38bdf8",
      title: "Salesforce — Multi-Tenancy, SQL & Enterprise Scale",
      duration: 25 * 60,
      description: "Covers relational schema design, query planners, indexes, and multi-tenant architecture.",
      tips: ["Compare logical isolation vs. physical isolation for tenants."],
    },
    [
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does SQL `EXPLAIN` show?", options: ["User passwords", "The query optimizer's execution plan (scans, joins, index usage, estimated cost)", "Server electricity usage", "Frontend CSS rules"], answer: 1, explanation: "EXPLAIN reveals full table scans, missing indexes, and join strategies." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "Which join algorithm works best when both large inputs are unsorted and no useful index exists?", options: ["Hash Join", "Nested Loop Join", "Cartesian Product", "Single-row lookup"], answer: 0, explanation: "Hash Join builds a hash table on the smaller input and probes with the larger in O(M+N)." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is the purpose of Third Normal Form (3NF)?", options: ["Eliminate all joins", "Reduce update/insert/delete anomalies by removing transitive dependencies", "Allow multi-valued columns", "Disable foreign keys"], answer: 1, explanation: "Every non-key attribute depends on the key, the whole key, and nothing but the key." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the difference between siloed (DB-per-tenant) and pooled (shared schema with tenant_id) multi-tenancy?", options: ["No difference", "Siloed offers stronger isolation at higher cost; pooled maximizes resource efficiency but requires strict tenant scoping", "Pooled never uses indexes", "Siloed cannot scale past 2 users"], answer: 1, explanation: "Most SaaS apps combine pooled infra for small tenants and isolated DBs for large enterprise tiers." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is Change Data Capture (CDC)?", options: ["Logging button clicks in React", "Streaming committed database changes (e.g., from binlog/WAL) to downstream consumers in real time", "Running cron SELECT * every hour", "Caching images"], answer: 1, explanation: "CDC keeps search indexes, caches, and analytics warehouses synced with low overhead." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which data structure best implements an autocomplete prefix dictionary?", options: ["Trie (Prefix Tree)", "Doubly linked list", "Stack", "Adjacency matrix"], answer: 0, explanation: "Tries share common prefixes and traverse directly to matching subtrees." },
      { topic: "DSA", type: "MCQ", difficulty: "easy", question: "What is the worst-case time complexity of searching in an unsorted array of n items?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 2, explanation: "Without ordering or hashing, you may have to inspect every element." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "Why are system calls slower than ordinary function calls?", options: ["They use 8-bit math", "They trigger a mode switch between user space and kernel space plus permission checks", "They require rebooting", "They allocate 1GB RAM"], answer: 1, explanation: "Context/privilege transitions add overhead compared to direct user-space calls." },
    ]
  ),

  // ── WEEK 15: ORACLE ────────────────────────────────────
  makeTest(
    {
      id: "wk15_oracle",
      week: 15,
      company: "Oracle",
      accent: "#f87171",
      title: "Oracle — Database Internals, Trees & Storage Engines",
      duration: 25 * 60,
      description: "Deep dive into B+ trees, LSM trees, redo/undo logs, and OS storage I/O.",
      tips: ["Compare B+ Trees (read-heavy) vs. LSM Trees (write-heavy)."],
    },
    [
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "Why do relational databases favor B+ Trees over plain B-Trees for indexes?", options: ["B+ Trees store no keys", "B+ Trees keep all data pointers in linked leaf nodes, improving fan-out and range scan speed", "B+ Trees only support strings", "Plain B-Trees cannot be balanced"], answer: 1, explanation: "Higher branching factor cuts tree height, and linked leaves make ORDER BY / BETWEEN scans fast." },
      { topic: "DBMS", type: "MCQ", difficulty: "hard", question: "Why do LSM-Tree storage engines (e.g., RocksDB) excel at heavy write workloads?", options: ["They perform random in-place disk seeks for every write", "They buffer writes in memory (MemTable) and flush sequentially as immutable SSTables", "They skip persistence", "They delete old keys immediately"], answer: 1, explanation: "Sequential append writes avoid expensive random disk I/O." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is a materialized view?", options: ["A view that runs only in JavaScript", "A view whose query result is physically stored on disk and refreshed", "A temporary password table", "A synonym for foreign key"], answer: 1, explanation: "Materialized views accelerate expensive analytical aggregations at the cost of refresh freshness." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is database checkpointing?", options: ["Deleting all backups", "Flushing dirty pages and recording a recovery marker so crash replay starts from a recent point", "Renaming columns", "Dropping indexes"], answer: 1, explanation: "Checkpoints bound crash-recovery redo time." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "What is the time complexity of finding the Lowest Common Ancestor (LCA) of two nodes in a binary tree (single query)?", options: ["O(1)", "O(n)", "O(n²)", "O(2^n)"], answer: 1, explanation: "A single recursive DFS visits each node at most once." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "Which tree property makes Heap extraction of the minimum O(log n)?", options: ["BST left < root < right", "Complete binary tree with parent <= children; sift-down traverses height log n", "All nodes on one branch", "Leaf pointers"], answer: 1, explanation: "Replacing the root with the last leaf and sifting down takes O(log n)." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What is the role of the DMA (Direct Memory Access) controller?", options: ["Translates SQL", "Allows I/O devices to transfer blocks directly to/from RAM without tying up the CPU for every byte", "Encrypts RAM", "Schedules threads"], answer: 1, explanation: "DMA frees CPU cycles during disk and network transfers." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is a primary difference between synchronous and asynchronous DB replication?", options: ["No difference", "Synchronous waits for replica ACK before commit (stronger durability, higher latency); async replies immediately (lower latency, lag risk)", "Async never copies data", "Sync drops writes"], answer: 1, explanation: "Failover under async replication can lose recent unshipped commits." },
    ]
  ),

  // ── WEEK 16: NVIDIA ────────────────────────────────────
  makeTest(
    {
      id: "wk16_nvidia",
      week: 16,
      company: "Nvidia",
      accent: "#4ade80",
      title: "Nvidia — Parallel Systems, Memory & Algorithms",
      duration: 25 * 60,
      description: "Covers concurrency primitives, cache architecture, bit manipulation, and graph DP.",
      tips: ["Think about parallelism, memory bandwidth, and contention."],
    },
    [
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What does Amdahl's Law describe?", options: ["Maximum network MTU", "Upper bound on parallel speedup limited by the sequential fraction of a program", "Disk seek latency", "Hash table collisions"], answer: 1, explanation: "Even with infinite processors, speedup cannot exceed 1 / (serial fraction)." },
      { topic: "OS", type: "MCQ", difficulty: "hard", question: "What is the difference between concurrency and parallelism?", options: ["They are identical", "Concurrency structures multiple tasks making progress (even interleaved on 1 core); parallelism executes tasks simultaneously on multiple cores", "Parallelism works only on 1 core", "Concurrency disables threads"], answer: 1, explanation: "Parallelism is simultaneous execution; concurrency is composition/interleaving." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is an atomic Compare-And-Swap (CAS) instruction used for?", options: ["Formatting SSDs", "Building lock-free thread-safe updates without blocking mutexes", "Allocating files", "Sorting arrays"], answer: 1, explanation: "CAS atomically updates a word only if it still equals an expected value." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "How do you detect if a positive integer n is a power of two in O(1)?", options: ["n % 2 == 0", "n > 0 && (n & (n - 1)) == 0", "n & 1 == 1", "Loop n times"], answer: 1, explanation: "Powers of two contain exactly one set bit in binary." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "Which dynamic programming optimization converts O(n²) matrix/range DP or recurrence into faster evaluations when applicable?", options: ["Prefix sums / space rolling arrays", "Random guessing", "Bubble sort", "Deleting base cases"], answer: 0, explanation: "Rolling arrays reduce space; prefix sums eliminate inner linear sum loops." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the time complexity of parallel prefix sum (scan) work across n elements?", options: ["O(n) total work, O(log n) span/depth", "O(n²) depth", "O(1) total work", "O(n!)"], answer: 0, explanation: "Blelloch scan achieves optimal O(n) work with logarithmic parallel depth." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "Why are batching and ring buffers used in high-throughput inference pipelines?", options: ["To slow requests down randomly", "To maximize hardware utilization and amortize per-request scheduling/transfer overhead", "To skip validation", "To disable GPUs"], answer: 1, explanation: "Batching feeds parallel compute units efficiently." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "Why do columnar databases (e.g., ClickHouse/Parquet) speed up analytics?", options: ["They read every unused column", "Queries scan only referenced columns and achieve much higher compression ratios", "They disable compression", "They require row locks"], answer: 1, explanation: "Columnar layout minimizes I/O and enables SIMD vectorized scans." },
    ]
  ),

  // ── WEEK 17: LINKEDIN ──────────────────────────────────
  makeTest(
    {
      id: "wk17_linkedin",
      week: 17,
      company: "LinkedIn",
      accent: "#38bdf8",
      title: "LinkedIn — Streaming Events, Graphs & Connections",
      duration: 25 * 60,
      description: "Focused on Kafka-style logs, bidirectional BFS, connection graphs, and service discovery.",
      tips: ["Consider partition keys for preserving event order in Kafka."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "hard", question: "In Apache Kafka, how is message ordering guaranteed?", options: ["Globally across all topics automatically", "Strictly within a single partition", "Never guaranteed", "Only on single-byte messages"], answer: 1, explanation: "Ordering holds per partition; choosing the right partition key keeps related events ordered." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is a Kafka consumer group used for?", options: ["Duplicating every message to every worker", "Scaling consumption horizontally where each partition is read by at most one consumer in the group", "Encrypting topics", "Replacing ZooKeeper/KRaft"], answer: 1, explanation: "Consumer groups divide partitions among instances for parallel processing." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is backpressure in streaming systems?", options: ["Dropping the network cable", "Signaling/throttling upstream producers when downstream consumers cannot keep up", "Increasing packet TTL", "Compressing PNGs"], answer: 1, explanation: "Backpressure protects memory from unbounded queue growth." },
      { topic: "DSA", type: "MCQ", difficulty: "hard", question: "Why is Bidirectional BFS dramatically faster than standard BFS for 'degree of connection' in huge graphs?", options: ["It uses O(1) memory", "Two frontiers expand to depth d/2 each, exploring ~O(b^(d/2)) instead of O(b^d)", "It skips checking visited nodes", "It ignores edges"], answer: 1, explanation: "Meeting in the middle exponentially shrinks the branching explosion." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What data structure finds the top K most frequent skills/hashtags in O(n log K)?", options: ["Min-heap of size K", "Stack of size n", "Linked list", "Adjacency matrix"], answer: 0, explanation: "Popping the smallest count whenever heap size exceeds K retains the top K items." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is a read-through cache?", options: ["Client writes to DB only", "On a cache miss, the cache itself fetches the value from the DB, stores it, and returns it", "Cache ignores misses", "DB reads directly from browser"], answer: 1, explanation: "Read-through simplifies application read paths by encapsulating miss loading." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does a self-join query allow in SQL?", options: ["Joining a table with itself (e.g., employee and manager rows in the same table)", "Joining without keys", "Dropping views", "Creating triggers"], answer: 0, explanation: "Self-joins alias the same table twice to model hierarchical relationships." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What is the purpose of a thread pool?", options: ["Spawning a new OS thread for every tiny task", "Reusing a bounded set of worker threads to avoid creation overhead and resource exhaustion", "Disabling concurrency", "Replacing RAM"], answer: 1, explanation: "Thread pools bound memory usage and amortize thread lifecycle cost." },
    ]
  ),

  // ── WEEK 18: SHOPIFY ───────────────────────────────────
  makeTest(
    {
      id: "wk18_shopify",
      week: 18,
      company: "Shopify",
      accent: "#34d399",
      title: "Shopify — Commerce Scale, Reliability & Web Systems",
      duration: 25 * 60,
      description: "Covers zero-downtime migrations, caching headers, webhook reliability, and practical DSA.",
      tips: ["Think about expand-and-contract deployments with live traffic."],
    },
    [
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is the expand-and-contract pattern for zero-downtime DB schema migrations?", options: ["Drop the old column immediately before deploy", "Add new column, dual-write & backfill, switch reads, then remove the old column in later deploys", "Shut down the site for 24 hours", "Disable backups"], answer: 1, explanation: "Expand-and-contract keeps both old and new application versions compatible during rollouts." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What HTTP status code signals a client has hit a rate limit?", options: ["200 OK", "301 Moved Permanently", "404 Not Found", "429 Too Many Requests"], answer: 3, explanation: "429 is often paired with a Retry-After header." },
      { topic: "System Design", type: "MCQ", difficulty: "medium", question: "What is a dead-letter queue (DLQ)?", options: ["A queue that drops messages silently", "A separate queue holding messages that repeatedly failed processing for inspection/reprocessing", "An email spam folder only", "A DNS cache"], answer: 1, explanation: "DLQs prevent poison-pill messages from stalling main consumers forever." },
      { topic: "DSA", type: "MCQ", difficulty: "easy", question: "Which data structure preserves FIFO (First-In, First-Out) order for checkout jobs?", options: ["Stack", "Queue", "Max-heap", "Hash set"], answer: 1, explanation: "Queues dequeue elements in the exact order they arrived." },
      { topic: "DSA", type: "MCQ", difficulty: "medium", question: "What is the time complexity of finding the longest substring without repeating characters using a sliding window?", options: ["O(n²)", "O(n)", "O(n log n)", "O(2^n)"], answer: 1, explanation: "Each pointer advances across the string at most once." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What is keyset (cursor) pagination preferred over large OFFSET pagination?", options: ["OFFSET skips sorting", "OFFSET scans and discards all preceding rows, whereas keyset jumps straight via an indexed WHERE condition", "Keyset requires full table locks", "OFFSET is always O(1)"], answer: 1, explanation: "Keyset pagination stays fast even on deep pages." },
      { topic: "DBMS", type: "MCQ", difficulty: "medium", question: "What does a soft delete typically use?", options: ["DROP TABLE", "A nullable `deleted_at` timestamp or boolean flag instead of physically removing the row", "Clearing disk sectors", "Truncating logs"], answer: 1, explanation: "Soft deletes enable easy recovery and retain historical references." },
      { topic: "OS", type: "MCQ", difficulty: "medium", question: "What does `SIGTERM` signal compared to `SIGKILL`?", options: ["Both immediately destroy the process with no cleanup", "SIGTERM requests graceful shutdown (catchable); SIGKILL terminates immediately (uncatchable)", "SIGKILL can be ignored", "SIGTERM reboots the kernel"], answer: 1, explanation: "Graceful shutdown handlers catch SIGTERM to finish in-flight requests cleanly." },
    ]
  ),
];

const { dataAnalystMockSchedule } = require("./dataAnalystMockSchedule");
const { enrichMockTest } = require("./mockTestEnricher");

const enrichedSweSchedule = mockTestSchedule.map((t, idx) => enrichMockTest(t, idx));
const enrichedDaSchedule = dataAnalystMockSchedule.map((t, idx) => enrichMockTest(t, idx));

const allMockTests = [...enrichedSweSchedule, ...enrichedDaSchedule];
const mockTestById = new Map(allMockTests.map((t) => [t.id, t]));

const getMockScheduleForTrack = (trackId) =>
  trackId === "Data Analyst" ? enrichedDaSchedule : enrichedSweSchedule;

module.exports = {
  mockTestSchedule: enrichedSweSchedule,
  dataAnalystMockSchedule: enrichedDaSchedule,
  allMockTests,
  mockTestById,
  getMockScheduleForTrack,
};

