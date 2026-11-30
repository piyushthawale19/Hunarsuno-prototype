/**
 * HunarSuno API Tests (Node.js built-in — no test framework dependency)
 * Run: node tests/api.test.js
 * Requires the server to be running on PORT (default 3000)
 */

const http = require('http');

const BASE = `http://localhost:${process.env.PORT || 3000}`;
let passed = 0;
let failed = 0;
let sessionId = null;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname,
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║   HunarSuno API Test Suite v2.0        ║');
  console.log('╚════════════════════════════════════════╝\n');

  // ---- Test 1: Health check ----
  console.log('▸ Test 1: Health endpoint');
  try {
    const r = await request('GET', '/api/health');
    assert(r.status === 200, 'Status 200');
    assert(r.body.status === 'ok', 'status: ok');
    assert(r.body.application === 'HunarSuno', 'application: HunarSuno');
    assert(typeof r.body.geminiConnected === 'boolean', 'geminiConnected is boolean');
    assert(['gemini', 'demo'].includes(r.body.apiMode), 'apiMode is gemini or demo');
    console.log(`    API Mode: ${r.body.apiMode} (Gemini: ${r.body.geminiConnected})`);
  } catch (e) {
    console.error('  ✗ FAIL: Could not reach server —', e.message);
    console.error('  Make sure the server is running: npm start\n');
    failed++;
  }

  // ---- Test 2: Scenarios endpoint ----
  console.log('\n▸ Test 2: Scenarios endpoint');
  try {
    const r = await request('GET', '/api/scenarios');
    assert(r.status === 200, 'Status 200');
    assert(Array.isArray(r.body), 'Returns array');
    assert(r.body.length >= 2, 'At least 2 scenarios');
    assert(r.body.some(s => s.id === 'motor'), 'motor scenario exists');
    assert(r.body.some(s => s.id === 'wiring'), 'wiring scenario exists');
    assert(r.body[0].title, 'Scenario has title');
    assert(Array.isArray(r.body[0].objectives), 'Scenario has objectives');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 3: Start session — valid ----
  console.log('\n▸ Test 3: Start session (valid)');
  try {
    const r = await request('POST', '/api/session/start', {
      studentName: 'Test Student',
      trade: 'electrician',
      language: 'en-IN',
      scenarioId: 'motor',
    });
    assert(r.status === 200, 'Status 200');
    assert(typeof r.body.sessionId === 'string', 'Returns sessionId');
    assert(r.body.sessionId.length > 5, 'sessionId has content');
    assert(r.body.scenario, 'Returns scenario info');
    assert(r.body.scenario.id === 'motor', 'Correct scenario returned');
    sessionId = r.body.sessionId;
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 4: Start session — invalid scenario ----
  console.log('\n▸ Test 4: Start session (invalid scenario)');
  try {
    const r = await request('POST', '/api/session/start', {
      studentName: 'Test',
      scenarioId: 'nonexistent_scenario',
    });
    assert(r.status === 400, 'Returns 400 for invalid scenario');
    assert(r.body.error, 'Returns error message');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 5: Session turn ----
  console.log('\n▸ Test 5: Session turn (answer)');
  if (sessionId) {
    try {
      const r = await request('POST', '/api/session/turn', {
        sessionId,
        answer: 'First I would stop the motor, switch off the power, and isolate the electrical supply using a lockout procedure to ensure safety.',
        language: 'en-IN',
      });
      assert(r.status === 200, 'Status 200');
      assert(typeof r.body.response === 'string', 'Returns response text');
      assert(r.body.response.length > 5, 'Response has content');
      assert(typeof r.body.finished === 'boolean', 'finished is boolean');
      assert(typeof r.body.questionsAsked === 'number', 'questionsAsked is number');
    } catch (e) {
      console.error('  ✗ FAIL:', e.message);
      failed++;
    }
  } else {
    console.log('  ⊘ SKIP: No sessionId available (Test 3 failed)');
  }

  // ---- Test 6: Empty answer rejection ----
  console.log('\n▸ Test 6: Empty answer rejection');
  try {
    const r2 = await request('POST', '/api/session/start', {
      studentName: 'Test2', trade: 'electrician', language: 'en-IN', scenarioId: 'wiring',
    });
    if (r2.body.sessionId) {
      const r = await request('POST', '/api/session/turn', {
        sessionId: r2.body.sessionId,
        answer: 'x', // too short
        language: 'en-IN',
      });
      assert(r.status === 400, 'Rejects answer that is too short');
    }
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 7: Session not found ----
  console.log('\n▸ Test 7: Session not found');
  try {
    const r = await request('POST', '/api/session/turn', {
      sessionId: 'nonexistent-session-id',
      answer: 'Some answer text here',
      language: 'en-IN',
    });
    assert(r.status === 404, 'Returns 404 for unknown session');
    assert(r.body.error, 'Returns error message');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 8: Offline Demo Mode (no Gemini key) ----
  console.log('\n▸ Test 8: Offline Demo Mode detection');
  try {
    const r = await request('GET', '/api/health');
    if (!r.body.geminiConnected) {
      assert(r.body.apiMode === 'demo', 'Demo mode reported when no key');
      console.log('    Confirmed: Running in Offline Demo Mode (no GEMINI_API_KEY)');
    } else {
      assert(r.body.apiMode === 'gemini', 'Gemini mode reported when key present');
      console.log('    Confirmed: Running with Gemini AI Connected');
    }
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 9: Full 5-turn session completion & assessment format ----
  console.log('\n▸ Test 9: Full 5-turn session & assessment format');
  try {
    const startRes = await request('POST', '/api/session/start', {
      studentName: 'Full Flow Student',
      trade: 'electrician',
      language: 'en-IN',
      scenarioId: 'motor',
    });
    const sid = startRes.body.sessionId;
    const sampleAnswers = [
      'I will stop the motor immediately and keep people clear.',
      'I will isolate the electrical supply using lockout tagout and verify zero voltage.',
      'Overload, worn bearings, or blocked ventilation fan can cause overheating.',
      'I will use a multimeter, clamp meter, and thermal thermometer.',
      'Because following the sequence prevents injury and equipment damage.',
    ];
    let lastRes = null;
    for (let i = 0; i < sampleAnswers.length; i++) {
      lastRes = await request('POST', '/api/session/turn', {
        sessionId: sid,
        answer: sampleAnswers[i],
        language: 'en-IN',
      });
      assert(lastRes.status === 200, `Turn ${i + 1} returned 200`);
    }
    assert(lastRes.body.finished === true, 'Session finished after 5 turns');
    assert(lastRes.body.assessment && typeof lastRes.body.assessment.score === 'number', 'Assessment has numeric score');
    assert(Array.isArray(lastRes.body.assessment.checks) && lastRes.body.assessment.checks.length === 5, 'Assessment has 5 skill checks');
    assert(lastRes.body.assessment.score === 100, 'All 5 criteria matched -> 100%');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 10: /api/session/evaluate endpoint ----
  console.log('\n▸ Test 10: /api/session/evaluate endpoint');
  try {
    const startRes = await request('POST', '/api/session/start', {
      studentName: 'Eval Student',
      trade: 'electrician',
      language: 'en-IN',
      scenarioId: 'wiring',
    });
    const sid = startRes.body.sessionId;
    await request('POST', '/api/session/turn', {
      sessionId: sid,
      answer: 'Stop using the socket, isolate the MCB breaker, and check with a voltage tester.',
      language: 'en-IN',
    });
    const evalRes = await request('POST', '/api/session/evaluate', { sessionId: sid });
    assert(evalRes.status === 200, 'Evaluate returned 200');
    assert(evalRes.body.assessment && typeof evalRes.body.assessment.score === 'number', 'Evaluate returned assessment score');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Test 11: API 404 ----
  console.log('\n▸ Test 11: Unknown API endpoint returns 404');
  try {
    const r = await request('GET', '/api/nonexistent');
    assert(r.status === 404, 'Unknown API returns 404');
    assert(r.body.error, 'Returns error field');
  } catch (e) {
    console.error('  ✗ FAIL:', e.message);
    failed++;
  }

  // ---- Results ----
  const total = passed + failed;
  console.log('\n╔════════════════════════════════════════╗');
  console.log(`║   Results: ${passed}/${total} passed                    ║`);
  console.log('╚════════════════════════════════════════╝\n');

  if (failed > 0) {
    console.error(`${failed} test(s) failed.\n`);
    process.exit(1);
  } else {
    console.log('All tests passed. ✓\n');
    process.exit(0);
  }
}

// Give server 500ms to be ready if just started
setTimeout(runTests, 500);

