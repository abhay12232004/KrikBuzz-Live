import WebSocket from 'ws';

function parseArgs(argv) {
  const args = {
    url: 'ws://localhost:4000/ws?matchId=demo',
    clients: 50,
    since: null,
    duration: 20
  };
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    const val = argv[i + 1];
    if (key === '--url' && val) args.url = val;
    if (key === '--clients' && val) args.clients = Number(val);
    if (key === '--since' && val !== undefined) args.since = Number(val);
    if (key === '--duration' && val) args.duration = Number(val);
  }
  return args;
}

function percentile(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx]);
}

async function run() {
  const opts = parseArgs(process.argv);
  const url = new URL(opts.url);
  if (opts.since !== null && !Number.isNaN(opts.since)) {
    url.searchParams.set('since', String(opts.since));
  }

  const sockets = [];
  const stats = [];
  const latencies = [];

  console.log(`Connecting ${opts.clients} clients to ${url.toString()} for ${opts.duration}s...`);

  for (let i = 0; i < opts.clients; i += 1) {
    const st = { id: i, seqs: [], seen: new Set(), dupes: 0, gaps: 0 };
    stats.push(st);
    const ws = new WebSocket(url.toString());
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(String(data));
        if (msg.type === 'ball' && typeof msg.seq === 'number') {
          if (st.seen.has(msg.seq)) {
            st.dupes += 1;
          } else {
            st.seen.add(msg.seq);
            st.seqs.push(msg.seq);
          }
          if (msg.ball?.createdAt) {
            const lat = Date.now() - new Date(msg.ball.createdAt).getTime();
            if (lat >= 0 && lat < 60_000) latencies.push(lat);
          }
        }
      } catch {
        // ignore
      }
    });
    sockets.push(ws);
  }

  await new Promise((resolve) => setTimeout(resolve, opts.duration * 1000));

  for (const ws of sockets) {
    try {
      ws.close();
    } catch {
      // ignore
    }
  }

  let totalGaps = 0;
  let totalDupes = 0;
  let minSeq = Infinity;
  let maxSeq = -1;

  for (const st of stats) {
    const sorted = [...st.seqs].sort((a, b) => a - b);
    if (sorted.length > 0) {
      minSeq = Math.min(minSeq, sorted[0]);
      maxSeq = Math.max(maxSeq, sorted[sorted.length - 1]);
    }
    for (let j = 1; j < sorted.length; j += 1) {
      if (sorted[j] !== sorted[j - 1] + 1) {
        st.gaps += 1;
      }
    }
    totalGaps += st.gaps;
    totalDupes += st.dupes;
  }

  console.log('--- WS Load Test Summary ---');
  console.log(`Clients: ${opts.clients}`);
  console.log(`Seq range: ${minSeq === Infinity ? 'none' : minSeq} .. ${maxSeq === -1 ? 'none' : maxSeq}`);
  console.log(`Total gaps: ${totalGaps}`);
  console.log(`Total duplicates: ${totalDupes}`);
  console.log(`Latency p50: ${percentile(latencies, 50)} ms, p95: ${percentile(latencies, 95)} ms, p99: ${percentile(latencies, 99)} ms`);

  if (totalGaps > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('wsLoadTest error:', err.message);
  process.exit(1);
});
