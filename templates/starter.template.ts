/**
 * {{ID}} · {{TOPIC}}
 * Active Starter (Reproduces Target Symptom on Safe Synthetic Data)
 *
 * Read CHALLENGE.md first and record your hypothesis in DECISION_LOG.md
 * before inspecting README.md or reference/lab.ts.
 */

export interface LabInput {
  requestId: string;
  items: number[];
}

export interface LabResult {
  requestId: string;
  processed: number;
  invariantHeld: boolean;
}

export async function runSessionLab(input: LabInput): Promise<LabResult> {
  // TODO: Replace this starter implementation so it enforces the session invariant
  // and passes all tests in tests/lab.spec.ts.
  return {
    requestId: input.requestId,
    processed: input.items.length,
    invariantHeld: false,
  };
}
