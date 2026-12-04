# PQC Triage test record

Run 4 Dec 2026 (node test.js against fixtures.js).

```
PASS nginx classic
PASS already hybrid
PASS ssh keys
PASS legacy only
PASS prestandard
PASS clean
PASS old openssl
PASS score rises with lifetime+hardware (90>31)
PASS cbom structure
csv rows: 3
9 passed, 0 failed
```

CBOM output validated against the official CycloneDX 1.6 JSON schema (bom-1.6.schema.json from github.com/CycloneDX/specification): 0 errors on cbom-sample.json.

Limits: text-pattern matching only. It cannot see keys inside binaries or hardware. Heuristic score is ours, not a standard. 9 checks is a small test set; no customer results exist yet.
