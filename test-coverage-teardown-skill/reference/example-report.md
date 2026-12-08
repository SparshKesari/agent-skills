# Example report

This is the output of `scripts/kane-teardown-report.mjs` for a read-only exploration of demoblaze.com, a public demo store, on 6 December 2026. Every row is what Kane Exploration recorded. Show your own run's output the same way, unchanged.

---

## Test Coverage Teardown: www.demoblaze.com

https://www.demoblaze.com · 2026-12-06 · explored read-only by Kane Exploration

Everything below is what Kane Exploration recorded, in its own words. Nothing was added or judged by the agent.

### Summary

| Screens mapped | Flows mapped | Flows verified | Flows broken | Findings | High | Medium | Credits used |
|---|---|---|---|---|---|---|---|
| 4 | 6 | 4 | 0 | 18 | 4 | 8 | 75 |

### Findings

| Severity | Type | Finding | Where | Times seen |
|---|---|---|---|---|
| High | Accessibility | Images must have alternative text | 4 pages, such as /index.html | 4 |
| Medium | Flow break | activating "Contact" leaves the screen unchanged twice | / | 2 |
| Medium | Console | The page threw ReferenceError: showcart is not defined | /cart.html | 2 |
| Medium | Accessibility | Elements must meet minimum color contrast ratio thresholds | 3 pages, such as /cart.html | 3 |
| Medium | Accessibility | Links must have discernible text | 3 pages, such as /index.html | 3 |

Lower-level notes, not listed: 3 coverage.

### Flows Kane mapped

| Flow | Status | Findings on it |
|---|---|---|
| Browse products by category | Unverified | 2 |
| Place an order | Unverified | 1 |
| Sony xperia z5 | Verified | 3 |
| Contact | Verified | 1 |
| Cart | Verified | 3 |
| Review and buy a product | Verified | 4 |

### Screens Kane mapped

| Screen | Address | Findings on it |
|---|---|---|
| STORE | / | 8 |
| STORE | /prod.html?idp_ | 3 |
| STORE | /index.html | 7 |
| STORE, Products | /cart.html | 4 |

### What read-only mode held back

Kane ran read-only, so it stopped 3 requests that would have written to the site, such as POST /viewcart, POST /view, POST /bycat. Screens that load their content through such requests were captured without that content.

Not explored:
- "Laptops" was not explored: it sends a write the read-only run stops
- "Phones" was not explored: it sends a write the read-only run stops
- "Monitors" was not explored: it sends a write the read-only run stops

### See the evidence in Test Manager

Each finding has a clip, screenshots, and its console and network records. The full map of screens and flows is there too.

- Map, findings and evidence: https://test-manager.lambdatest.com/projects/01M95W2B2A8329CVY0QA6T9R2V (open the Exploration tab)
- Exploration job on HyperExecute: https://hyperexecute.lambdatest.com/hyperexecute/task?jobId=<job id>
- On this machine: `kane-cli explore view --exploration-id 01a24bc1-39ef-7a7a-a02a-aba6879e90ab`

### About the tools

- [Kane Exploration](https://www.testmuai.com/kane-exploration/), part of KaneAI, walked the app in the cloud in read-only mode and recorded everything above.
- [Kane CLI](https://www.testmuai.com/kane-cli/) started the exploration and read its results. Source and docs: https://github.com/LambdaTest/kane-cli

