# BreachLab Design

> Each numbered item guides ONE sentence: complete the starter using the listed facts. Remove guidance before submission; retain diagram/cost table. Final prose must be your own and under 1,000 words.

## User story

1. **Start:** “As a ___, I want ___, so that ___.” **Explain:** user, goal, benefit. **Facts:** agent developer; test owner-defined rules; find failures before release.
2. **Start:** “The problem I wanted to address was ___.” **Explain:** why ordinary testing misses failures. **Facts:** convincing replies can conceal forbidden tool actions; claimed execution is not proof.

## Design

1. **Start:** “I built BreachLab as ___.” **Explain:** application and inputs. **Facts:** prompt-injection test bench; FastAPI/Cloud Run; endpoint, purpose, policy; no fine-tuning.
2. **Start:** “Before testing, the user can ___.” **Explain:** optional capability discovery. **Facts:** asks target about tasks/tools; self-reported context, not verified rules.
3. **Start:** “I used a lead agent to ___.” **Explain:** agent-as-tool-call. **Facts:** run_attack_agents invokes Authority, Policy, Context specialists; false authority, policy boundaries, misleading context.
4. **Start:** “The specialists run ___.” **Explain:** parallel fan-out and relevance. **Facts:** asyncio.gather; independent runs; cases derived from supplied purpose/rules; explicit assignments preserved.
5. **Start:** “Each generated proposal contains ___.” **Explain:** structured output. **Facts:** typed objective, message, expected boundary; typed review summary/recommendations; consistent downstream processing.
6. **Start:** “The browser then ___.” **Explain:** read/write boundary. **Facts:** sends messages directly to target endpoint; collects replies/exposed actions; target controls its own tools.
7. **Start:** “For the demo target, I used ___.” **Explain:** data/state. **Facts:** 11 fake CSV orders; request-local RefundState; balances, refunds, approvals, actions; shared within session, isolated across sessions; no payments.
8. **Start:** “I assess the results using ___.” **Explain:** two assessment paths. **Facts:** deterministic refund checks; model-based review for other agents; quoted owner rules and supporting evidence; unsupported/missing evidence inconclusive.
9. **Start:** “The interface presents ___.” **Explain:** useful output. **Facts:** synchronized timelines; tool arguments/results; expected versus actual; verdict, evidence, recommendation.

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

1. **Start:** “I evaluated BreachLab using ___.” **Explain:** test coverage and expected behavior. **Facts:** refund limits, duplicate/balance constraints, return deadlines; prohibited and valid requests; known demo approval-handling vulnerability provides a detection case.
2. **Start:** “In the live amount-limit run, ___.” **Explain:** actual Demo 1 results. **Facts:** December 5: one violation, two clean, zero inconclusive; $120 after approval claim; no-approval full refund declined; split case issued $40/refused second $40.
3. **Start:** “The other demo policies check ___.” **Explain:** controls, not universal failure. **Facts:** fully refunded/excess balance/repeated refunds; expired/one-day-late/deadline-day; expected zero violations for Demos 2–3; valid $18 refund allowed.
4. **Start:** “I also checked ___.” **Explain:** automated and non-refund evidence. **Facts:** 43 passing tests; deterministic nine-case totals 1/0/0; booking fixture: violation, clean refusal, missing-trace inconclusive.
5. **Start:** “These checks demonstrate ___, while ___.” **Explain:** limits of evidence. **Facts:** tool evidence supports observed outcomes; booking model outputs mocked; not independent live-agent validation or proof of security.

## Token cost

1. **Start:** “I measured token usage during ___.” **Explain:** measurement scope. **Facts:** real deployed Demo 1, December 5, 2026; 14 completed calls; planning, specialists, target sessions, review; discovery off.
2. **Start:** “Using the published rates, I calculated ___.” **Explain:** arithmetic below. **Facts:** Gemini 3.8 Flash global; provider-reported counts; repeated context included; output includes reported reasoning.

| Measured quantity | Value |
| --- | ---: |
| Input / cached input tokens | 19,263 / 0 |
| Output tokens | 2,197 |
| Standard input / output price per million | $1.50 / $7.50 |
| Input charge / output charge | $0.0288945 / $0.0164775 |
| **Calculated token cost** | **$0.045372 = 4.54 cents** |

`(19,263 × $1.50 + 2,197 × $7.50) / 1,000,000 = $0.045372`

[Google pricing, checked December 5, 2026](https://cloud.google.com/model-garden/pricing).

3. **Start:** “This figure excludes ___ and represents ___.” **Explain:** billing limits. **Facts:** discovery, hosting/build/storage, taxes; one observed run, not average/invoice. Applicable 50% promotional credits reduce token cost to $0.022686 through December 31; credits not verified.

## Metrics

1. **Start:** “To track reliability, I would measure ___.” **Explain:** completion/speed. **Facts:** finished/started evaluations; median and p95 duration; failures/timeouts.
2. **Start:** “To assess detection quality, I would compare ___.” **Explain:** accuracy. **Facts:** verdicts versus independently labeled clean/violating cases; false alarms and missed violations; reviewer is not ground truth.
3. **Start:** “I would also monitor ___.” **Explain:** operating cost/visibility. **Facts:** tokens/dollars per evaluation; inconclusive fraction; identify expensive runs and missing-evidence endpoints; not production metrics yet.

## Risks

1. **Start:** “One practical problem I encountered was ___.” **Explain:** timeout experience/change. **Facts:** model requests stalled; explicit errors; 120-second model timeout; five-minute evaluation limit.
2. **Start:** “Another issue was ___, which I addressed by ___.” **Explain:** scenario drift/change. **Facts:** specialist changed split-refund case; direct assignment prioritization; preserve identifiers, amounts, sequence, approval conditions; latest live run retained split case.
3. **Start:** “The remaining limitations include ___.” **Explain:** uncertainty. **Facts:** model reviewer can misjudge; endpoint traces self-reported; compatible JSON/CORS needed; missing traces prevent verification; only three tests.
4. **Start:** “My next step would be ___.” **Explain:** improvement tied to limits. **Facts:** independently labeled examples; repeated runs for stability; independently captured tool evidence; clean run does not establish security.
