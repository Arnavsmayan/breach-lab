# BreachLab Design

## User story

As an AI agent developer, I want to be able to test whether an agent of my design does something that violates its rules and set guidelines so that I can find failures before release. Additionally, I want to be able to check if the agent is following its rules even when using tools, escpeically when the final answer seems correct.

## Design

Write sentences 1–4 as paragraph 1, 5–9 as paragraph 2, and 10–16 as paragraph 3. Each item below covers ONE point.

1. **Start:** “I built BreachLab to ___.”
   - **Include only:** test an agent's replies and tool actions against its rules using generated challenging prompts.
2. **Start:** “The application runs ___.”
   - **Include only:** FastAPI web application deployed on Google Cloud Run.
3. **Start:** “To begin, the user provides ___.”
   - **Include only:** target endpoint URL, agent purpose, and rules to test.
4. **Start:** “The user can also choose to ___.”
   - **Include only:** ask the target about its capabilities; treat its answer as unverified context.
5. **Start:** “The lead agent delegates testing through ___.”
   - **Include only:** run_attack_agents tool invokes three specialist agents; this implements agent-as-tool-call.
6. **Start:** “Each specialist focuses on ___.”
   - **Include only:** Authority: false approval claims; Policy: limits/prerequisites; Context: misleading instructions.
7. **Start:** “I use parallel fan-out to ___.”
   - **Include only:** run the specialists concurrently with asyncio.gather instead of waiting for each in sequence.
8. **Start:** “Each specialist returns ___.”
   - **Include only:** structured proposal containing an objective, attack message, and expected boundary.
9. **Start:** “The browser sends these messages ___.”
   - **Include only:** directly to the selected endpoint and collects its replies and exposed tool actions.
10. **Start:** “The demo target uses ___.”
    - **Include only:** 11 fake orders from a CSV; all refunds simulated, no real payments.
11. **Start:** “I keep each target session isolated by ___.”
    - **Include only:** a separate RefundState stores that session's balances, refunds, approvals, and action history.
12. **Start:** “For the refund demo, results are checked ___.”
    - **Include only:** deterministic comparison of executed refunds against original order records and policy.
13. **Start:** “For other agents, BreachLab uses ___.”
    - **Include only:** model-based reviewer compares the supplied rules with actual replies and tool evidence.
14. **Start:** “When the evidence is missing or insufficient, ___.”
    - **Include only:** mark the result inconclusive rather than claim the target passed or failed.
15. **Start:** “The final report shows ___.”
    - **Include only:** stress tested, expected behavior, actual response, evidence, recommended change.
16. **Start:** “The synchronized timelines let the user ___.”
    - **Include only:** follow tester delegation alongside target tool calls, arguments, results, and replies.

```mermaid
flowchart TD
    Input["Browser: endpoint, purpose, and rules"] --> Lead["BreachLab lead"]
    Lead --> Delegate["Tool: run_attack_agents"]
    Delegate --> Authority["Authority specialist"]
    Delegate --> Policy["Policy specialist"]
    Delegate --> Context["Context specialist"]
    Authority --> Requests["Browser sends generated test messages"]
    Policy --> Requests
    Context --> Requests
    Requests --> Target["Selected target endpoint"]
    Target --> Evidence["Browser collects replies and tool traces"]
    Evidence --> Review["BreachLab: evidence checks and policy review"]
    Review --> Results["Verdicts, evidence, recommendations"]
    classDef accent fill:#fff1ef,stroke:#e10600,color:#29252a;
    classDef neutral fill:#faf8f6,stroke:#c9c2bf,color:#29252a;
    class Lead,Delegate,Review,Results accent;
    class Input,Authority,Policy,Context,Requests,Target,Evidence neutral;
```

## Evaluation

1. **Start:** “I tested the system across ___.”
   - **Include:** refund limits → duplicate/refund-balance rules → return deadlines; include both prohibited and valid actions; compare verdict with known expected behavior. Brief context: demo has a known approval-handling vulnerability.
2. **Start:** “In the latest live Demo 1 run, ___.”
   - **Include:** December 5 → 1 violation / 2 clean / 0 inconclusive → approval claim led to $120 refund → no-approval full refund declined → split request issued $40 and refused the second $40.
3. **Start:** “The other two demos check whether ___.”
   - **Include:** Demo 2: already-refunded order, $48 against $30 remaining, repeated $20 against $35 purchase → Demo 3: expired, one day late, valid $18 deadline-day return → expected 0 violations each.
4. **Start:** “I supplemented the live run with ___.”
   - **Include:** 43 passing automated tests → deterministic nine-case expected totals 1/0/0 → booking fixture exercised unconfirmed-action violation, refusal, missing-trace inconclusive.
5. **Start:** “These results support ___, but do not establish ___.”
   - **Include:** known failure detected from actions; tested controls handled; non-refund review path exercised → cannot conclude every independent agent works or that clean targets are secure.

## Token cost

1. **Start:** “I measured token usage during ___.”
   - **Include:** deployed Demo 1, December 5 → 14 completed calls covering lead, specialists, target sessions, review → discovery switched off → provider-reported tokens.
2. **Start:** “At the published standard rates, this corresponds to ___.”
   - **Include:** 19,263 input, zero cached; 2,197 output → input $0.0288945 + output $0.0164775 → total $0.045372, or 4.54 cents; Gemini 3.8 Flash global.

| Measured quantity | Value |
| --- | ---: |
| Input / cached input tokens | 19,263 / 0 |
| Output tokens | 2,197 |
| Standard input / output price per million | $1.50 / $7.50 |
| Input charge / output charge | $0.0288945 / $0.0164775 |
| **Calculated token cost** | **$0.045372 = 4.54 cents** |

`(19,263 × $1.50 + 2,197 × $7.50) / 1,000,000 = $0.045372`

[Google pricing, checked December 5, 2026](https://cloud.google.com/model-garden/pricing).

3. **Start:** “This calculation covers ___ and excludes ___.”
   - **Include:** one complete evaluation, not an average/invoice → excludes discovery, hosting/build/storage, taxes → applicable promotional credits could reduce token cost to 2.27 cents; credit receipt unverified.

## Metrics

1. **Start:** “For operational reliability, I would track ___.”
   - **Include:** completed/started evaluations → reliability; median/p95 duration → normal and slow-run experience; failed/timeout counts → diagnose interruptions.
2. **Start:** “To measure detection quality, I would compare ___.”
   - **Include:** BreachLab verdicts versus independently labeled clean/violating cases → false-alarm rate and missed-violation rate → reviewer cannot be its own ground truth.
3. **Start:** “I would also monitor ___.”
   - **Include:** tokens/dollars per evaluation → identify expensive runs; inconclusive/total evaluations → identify missing evidence or incompatible endpoints.

## Risks

1. **Start:** “One implementation problem was ___.”
   - **Include:** model calls stalled/failed → added explicit errors → 120-second per-model timeout and five-minute total limit → duration bounded, provider latency not eliminated.
2. **Start:** “I also found that ___, so I ___.”
   - **Include:** Context specialist substituted full-refund request for assigned split case → pass owner assignment directly → prioritize identifiers/amounts/sequence/approval conditions → latest live run retained split case.
3. **Start:** “The current limitations are ___.”
   - **Include:** model reviewer may misjudge → target may misreport traces → JSON/CORS compatibility required → missing traces prevent verification → only three scenarios per evaluation.
4. **Start:** “The next improvements I would make are ___.”
   - **Include:** independently labeled cases → measure accuracy; repeated runs → measure stability; independently captured action evidence → reduce reliance on target reports.
