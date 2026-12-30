import test from 'node:test';
import assert from 'node:assert/strict';
import { runSessionLab } from '../src/lab.ts';

test('{{ID}}: regression test fails on broken starter and passes once invariant is enforced', async () => {
  const result = await runSessionLab({
    requestId: 'req-{{SLUG}}-001',
    items: [1, 2, 3],
  });

  assert.equal(result.processed, 3);
  assert.equal(
    result.invariantHeld,
    true,
    'TODO: Implement the invariant fix in src/lab.ts so this deterministic regression test passes',
  );
});
