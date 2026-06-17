/**
 * ============================================================
 * ALGORITHMS MODULE — Online Voting System
 * ============================================================
 * Two core algorithms:
 *
 * 1. VOTE TALLY ALGORITHM (Hash Map Frequency Count)
 *    - Counts total votes per candidate
 *    - Time:  O(n)   — single pass through all votes
 *    - Space: O(k)   — k = number of unique candidates
 *
 * 2. FRAUD DETECTION ALGORITHM (Sliding Window + Hash Map)
 *    - Detects suspicious IP patterns in a time window
 *    - Time:  O(n log n) — sort + single scan
 *    - Space: O(n)       — stores all vote timestamps per IP
 * ============================================================
 */

const Vote = require('../models/Vote');

// ─────────────────────────────────────────────────────────────
// ALGORITHM 1: VOTE TALLY — Hash Map Frequency Count
// ─────────────────────────────────────────────────────────────
/**
 * Counts votes per candidate using a Hash Map.
 *
 * HOW IT WORKS:
 *   - Fetches all votes from DB (array of n items)
 *   - Iterates once through each vote (single pass = O(n))
 *   - Uses a JavaScript object as a Hash Map: { candidate: count }
 *   - Each lookup and insert in a Hash Map = O(1)
 *   - Sorts result by vote count descending = O(k log k)
 *     where k = number of unique candidates (k << n always)
 *
 * TIME COMPLEXITY:
 *   - Building the map : O(n)       ← dominant step
 *   - Sorting results  : O(k log k) ← k unique candidates
 *   - Overall          : O(n)       ← since k << n
 *
 * SPACE COMPLEXITY:
 *   - Hash Map stores k entries = O(k)
 *   - k ≤ n always, worst case O(n)
 *
 * @param {Array} votes - array of vote documents from MongoDB
 * @returns {Object} { results, totalVotes, executionTimeMs, steps }
 */
async function voteTallyAlgorithm(votes) {
  const startTime = process.hrtime.bigint();
  const steps = [];
  let operationCount = 0;

  steps.push(`START: Processing ${votes.length} votes`);

  // Step 1: Build Hash Map — O(n)
  const candidateMap = {};      // Hash Map: { candidate: { votes, category } }
  const categoryMap  = {};      // Hash Map: { category: count }

  for (let i = 0; i < votes.length; i++) {
    const vote = votes[i];
    operationCount++;

    // Hash Map insert/update — O(1) each
    if (!candidateMap[vote.candidate]) {
      candidateMap[vote.candidate] = {
        candidate: vote.candidate,
        category:  vote.category,
        count:     0,
        validCount:      0,
        suspiciousCount: 0,
      };
      steps.push(`  [i=${i}] New candidate discovered: "${vote.candidate}"`);
    }

    candidateMap[vote.candidate].count++;
    if (vote.status === 'valid')      candidateMap[vote.candidate].validCount++;
    if (vote.status === 'suspicious') candidateMap[vote.candidate].suspiciousCount++;

    // Category map
    if (!categoryMap[vote.category]) categoryMap[vote.category] = 0;
    categoryMap[vote.category]++;
  }

  steps.push(`HASH MAP BUILT: ${Object.keys(candidateMap).length} unique candidates found`);
  steps.push(`Total operations so far: ${operationCount} — O(n) where n=${votes.length}`);

  // Step 2: Convert map to array and sort — O(k log k)
  const results = Object.values(candidateMap).sort((a, b) => b.count - a.count);
  steps.push(`SORT: ${results.length} candidates sorted by vote count — O(k log k)`);

  // Step 3: Calculate percentages — O(k)
  const totalVotes = votes.length;
  results.forEach(r => {
    r.percentage = totalVotes > 0 ? ((r.count / totalVotes) * 100).toFixed(1) : 0;
  });

  const endTime = process.hrtime.bigint();
  const executionTimeMs = Number(endTime - startTime) / 1_000_000;

  steps.push(`DONE in ${executionTimeMs.toFixed(3)}ms`);

  return {
    results,
    totalVotes,
    categoryMap,
    executionTimeMs: executionTimeMs.toFixed(3),
    operationCount,
    complexity: {
      time:  'O(n)',
      space: 'O(k)',
      note:  'n = total votes, k = unique candidates (k ≤ n)'
    },
    steps
  };
}

// ─────────────────────────────────────────────────────────────
// ALGORITHM 2: FRAUD DETECTION — Sliding Window + Hash Map
// ─────────────────────────────────────────────────────────────
/**
 * Detects fraudulent voting patterns using a Sliding Window approach.
 *
 * HOW IT WORKS:
 *   Phase 1 — Sort votes by timestamp:  O(n log n)
 *   Phase 2 — Group by IP (Hash Map):   O(n)
 *   Phase 3 — Sliding Window per IP:    O(m) per IP, total O(n)
 *     - For each IP's votes (sorted by time):
 *       - Maintain a window of votes within TIME_WINDOW ms
 *       - If window size > THRESHOLD → flag as suspicious
 *       - Move left pointer forward when votes fall outside window
 *
 * TIME COMPLEXITY:
 *   - Sort          : O(n log n)
 *   - Group by IP   : O(n)
 *   - Sliding Window: O(n) total across all IPs
 *   - Overall       : O(n log n)   ← dominated by sort
 *
 * SPACE COMPLEXITY:
 *   - IP groups Hash Map : O(n)
 *   - Window pointers    : O(1) per IP
 *   - Overall            : O(n)
 *
 * @param {Array} votes - array of vote documents
 * @returns {Object} { suspiciousIPs, flaggedVotes, executionTimeMs, steps }
 */
async function fraudDetectionAlgorithm(votes) {
  const startTime    = process.hrtime.bigint();
  const TIME_WINDOW  = 10 * 60 * 1000; // 10 minutes in ms
  const THRESHOLD    = 3;              // max votes per IP per window
  const steps        = [];
  let operationCount = 0;

  steps.push(`START: Analyzing ${votes.length} votes for fraud`);
  steps.push(`Window Size: ${TIME_WINDOW / 60000} minutes | Threshold: ${THRESHOLD} votes/IP`);

  // Phase 1: Sort votes by date — O(n log n)
  const sorted = [...votes].sort((a, b) =>
    new Date(a.createdAt) - new Date(b.createdAt)
  );
  steps.push(`PHASE 1 — SORT: ${votes.length} votes sorted by timestamp — O(n log n)`);

  // Phase 2: Group by IP using Hash Map — O(n)
  const ipMap = {};
  for (let i = 0; i < sorted.length; i++) {
    const v  = sorted[i];
    const ip = v.ipAddress || 'unknown';
    operationCount++;
    if (!ipMap[ip]) {
      ipMap[ip] = [];
      steps.push(`  New IP discovered: ${ip}`);
    }
    ipMap[ip].push({
      time:       new Date(v.createdAt).getTime(),
      candidate:  v.candidate,
      voterEmail: v.voterEmail,
      status:     v.status,
      visitID:    v._id,
    });
  }
  const uniqueIPs = Object.keys(ipMap).length;
  steps.push(`PHASE 2 — GROUP: ${uniqueIPs} unique IPs found — O(n)`);

  // Phase 3: Sliding Window per IP — O(n) total
  const suspiciousIPs  = [];
  const flaggedVotes   = [];
  let totalWindowOps   = 0;

  for (const [ip, ipVotes] of Object.entries(ipMap)) {
    let left = 0;  // left pointer of sliding window
    let maxWindow = 0;

    for (let right = 0; right < ipVotes.length; right++) {
      totalWindowOps++;

      // Shrink window from left when votes fall outside time range
      while (ipVotes[right].time - ipVotes[left].time > TIME_WINDOW) {
        left++;
        totalWindowOps++;
      }

      const windowSize = right - left + 1;
      if (windowSize > maxWindow) maxWindow = windowSize;

      // Flag if window exceeds threshold
      if (windowSize > THRESHOLD) {
        if (!suspiciousIPs.includes(ip)) {
          suspiciousIPs.push(ip);
          steps.push(`  ⚠️  SUSPICIOUS IP: ${ip} — ${windowSize} votes in ${TIME_WINDOW / 60000} min window`);
        }
        flaggedVotes.push({
          ip,
          windowSize,
          voteInfo: ipVotes[right],
        });
      }
    }

    operationCount += ipVotes.length;
  }

  steps.push(`PHASE 3 — SLIDING WINDOW: ${totalWindowOps} window operations — O(n) total`);
  steps.push(`RESULT: ${suspiciousIPs.length} suspicious IPs | ${flaggedVotes.length} flagged events`);

  // Summary stats
  const ipStats = Object.entries(ipMap).map(([ip, v]) => ({
    ip,
    voteCount: v.length,
    suspicious: suspiciousIPs.includes(ip),
  })).sort((a, b) => b.voteCount - a.voteCount);

  const endTime = process.hrtime.bigint();
  const executionTimeMs = Number(endTime - startTime) / 1_000_000;

  steps.push(`DONE in ${executionTimeMs.toFixed(3)}ms — Total operations: ${operationCount}`);

  return {
    suspiciousIPs,
    flaggedVotes,
    ipStats,
    uniqueIPs,
    executionTimeMs: executionTimeMs.toFixed(3),
    operationCount,
    complexity: {
      time:  'O(n log n)',
      space: 'O(n)',
      note:  'n = total votes. Dominated by initial sort step.'
    },
    steps
  };
}

module.exports = { voteTallyAlgorithm, fraudDetectionAlgorithm };
