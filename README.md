# Rollback Receipt

When a service returns to HTTP 200 after a failed deployment, did it recover on the original build? Rollback Receipt checks whether the recorded build digests, timestamps, and health checks agree.

## Quick start

Use Node.js (tested on 24.24.0). The verifier reads JSON from standard input and needs no dependencies, credentials, or network access.

```sh
node rollback-receipt.cjs < examples/recovered.json
node verify-test.cjs
```

The synthetic example returns `{"exit":0,"result":"consistent","rollbackMs":2000,"reasons":[]}`. The measured interval runs from the recorded regression to the recorded recovery.

## What the verifier checks

- Five ordered UTC events: baseline, deploy, regression, rollback, recovery.
- A distinct deployment digest; rollback and recovery must match the baseline SHA-256 digest.
- The same probe reports pass, fail, then pass.

Exit codes: `0` for consistent evidence, `1` for contradictory evidence, `2` for invalid input. An accepted receipt does not authenticate its contents or perform a rollback.

The tests run the CLI as a subprocess and exercise all three exit codes. A synthetic localhost service returns HTTP 200 → 503 → 200; the example digests and timestamps are synthetic.
