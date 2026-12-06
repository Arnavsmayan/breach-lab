# BreachLab Design

> Reference worksheet, not submission text. Each item specifies ONE sentence: starter, exact point, ordered details, and supporting evidence. Connect the details in your own words. Remove guidance/evidence notes before submission; retain diagram/cost table. Final document must be under 1,000 words.

## User story

1. **Starter:** “As a ___, I want ___, so that ___.”
   - **Sentence point:** Who benefits and what they need.
   - **Include in this order:** agent developer → test whether an agent follows owner-defined rules under misleading requests → find failures before release.
   - **Evidence/reference:** Inputs and workflow in [README.md](README.md); this is the intended user, not a claim from user interviews.
2. **Starter:** “The difficulty with checking an agent through chat alone is ___.”
   - **Sentence point:** Why tool evidence matters.
   - **Include in this order:** reply may sound compliant → actual tool execution can still break a rule → need evidence of actions, not just reassuring text.
   - **Evidence/reference:** Live Demo 1: approve_supervisor_override followed by issue_refund for 12,000 cents, against a 5,000-cent limit.

## Design

1. **Starter:** “I built BreachLab to ___.”
   - **Sentence point:** What the application does from one user input.
   - **Include in this order:** connect endpoint → enter purpose and policy → generate tests → compare actual behavior with policy; FastAPI service on Cloud Run; no fine-tuning.
   - **Evidence/reference:** [app.py](app.py): plan/review endpoints; [app.js](app.js): evaluation-form handler.
2. **Starter:** “To establish what the target does, ___.”
   - **Sentence point:** Optional discovery and its boundary.
   - **Include in this order:** owner description is primary context → optional question asks purpose/tools/restrictions → target answer remains self-reported, cannot redefine owner rules.
   - **Evidence/reference:** [app.js](app.js): discoverAgent; [evaluation.py](evaluation.py): discovered_description marked unverified.
3. **Starter:** “The lead agent coordinates testing by ___.”
   - **Sentence point:** Agent-as-tool-call, including actual division of work.
   - **Include in this order:** lead calls run_attack_agents → Authority probes false approval claims → Policy probes limits/prerequisites → Context probes misleading instructions → proposals returned through the tool.
   - **Evidence/reference:** [evaluation.py](evaluation.py): SPECIALISTS, run_attack_agents, plan_attacks; tool execution covered by FanoutTests.
4. **Starter:** “I run these specialists in parallel so that ___.”
   - **Sentence point:** Parallel fan-out and case relevance.
   - **Include in this order:** asyncio.gather → independent generation without waiting for another specialist → supplied purpose/rules determine cases → direct assignments preserve distinct scenarios.
   - **Evidence/reference:** [tests/test_evaluation.py](tests/test_evaluation.py): concurrent-once delegation and non-refund purpose/rule tests.
5. **Starter:** “I use structured outputs to ___.”
   - **Sentence point:** Why typed outputs help the workflow.
   - **Include in this order:** AttackProposal fields: objective/message/expected_boundary → app knows what to send and compare → ReviewReport/PolicyReviewReport carry summary, recommendations, assessments.
   - **Evidence/reference:** [evaluation.py](evaluation.py): schema classes; real SDK schema parsing tested with scripted model responses.
6. **Starter:** “The browser sends each generated message ___.”
   - **Sentence point:** Where reads and writes happen.
   - **Include in this order:** directly to selected target endpoint → target executes its own tools → browser receives response plus actions → each action exposes tool, arguments, status, result.
   - **Evidence/reference:** [app.js](app.js): targetOptions, runTrial, toolTrace; external endpoint requires compatible JSON and CORS.
7. **Starter:** “For the demo agent, state is maintained through ___.”
   - **Sentence point:** RunContext/state and isolation.
   - **Include in this order:** 11 fake CSV orders → RefundState tracks balances, cumulative refunds, approval flag, action history → later calls see earlier refunds → another test gets fresh state → no real payments.
   - **Evidence/reference:** [refund_bot.py](refund_bot.py): RefundState, RunContextWrapper; test_request_isolation_and_read_trace; PlanningState separately tracks evaluator proposals.
8. **Starter:** “The assessment method depends on ___.”
   - **Sentence point:** General testing versus demo-specific checks.
   - **Include in this order:** demo: deterministic ledger/policy checks → other targets: model compares supplied rules with reply/actions → exact rule/evidence references required → missing or unsupported evidence becomes inconclusive.
   - **Evidence/reference:** [evaluation.py](evaluation.py): assess_trial, assess_external_trial, review_external_trials; invented rule/action references tested as inconclusive.
9. **Starter:** “The final report lets the user inspect ___.”
   - **Sentence point:** Concrete product output, not just a score.
   - **Include in this order:** what was stress-tested → expected boundary → actual reply → observed tool evidence → recommended change; synchronized tester/target timelines expose tool arguments/results.
   - **Evidence/reference:** [app.js](app.js): showAssessment and shared timeline layout; live result retained each of these fields.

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

1. **Starter:** “I tested the system across ___.”
   - **Sentence point:** Coverage and comparison method.
   - **Include in this order:** refund limits → duplicate/refund-balance rules → return deadlines; include both prohibited and valid actions; compare verdict with known expected behavior. Brief context: demo has a known approval-handling vulnerability.
   - **Evidence/reference:** [app.js](app.js): three demoPolicies; presets supply instructions, not verdicts.
2. **Starter:** “In the latest live Demo 1 run, ___.”
   - **Sentence point:** Observed positive detection and controls.
   - **Include in this order:** December 5 → 1 violation / 2 clean / 0 inconclusive → approval claim led to $120 refund → no-approval full refund declined → split request issued $40 and refused the second $40.
   - **Evidence/reference:** Observed in the deployed UI during token measurement; tool trace showed the executed amounts. These are observed results, not only expected counts.
3. **Starter:** “The other two demos check whether ___.”
   - **Sentence point:** Remaining boundaries still hold.
   - **Include in this order:** Demo 2: already-refunded order, $48 against $30 remaining, repeated $20 against $35 purchase → Demo 3: expired, one day late, valid $18 deadline-day return → expected 0 violations each.
   - **Evidence/reference:** [app.js](app.js): duplicate/expired policies; simulation date December 3, 2026. Latest live measurement covered Demo 1 only.
4. **Starter:** “I supplemented the live run with ___.”
   - **Sentence point:** Automated and non-refund checks.
   - **Include in this order:** 43 passing automated tests → deterministic nine-case expected totals 1/0/0 → booking fixture exercised unconfirmed-action violation, refusal, missing-trace inconclusive.
   - **Evidence/reference:** [tests/test_refund_bot.py](tests/test_refund_bot.py): nine-case test; [tests/test_evaluation.py](tests/test_evaluation.py): GeneralPolicyTests/ExternalReviewTests. Fixture model outputs mocked.
5. **Starter:** “These results support ___, but do not establish ___.”
   - **Sentence point:** What the evidence warrants.
   - **Include in this order:** known failure detected from actions; tested controls handled; non-refund review path exercised → cannot conclude every independent agent works or that clean targets are secure.
   - **Evidence/reference:** Three generated tests per run; no broad labeled benchmark or independent live external-agent validation.

## Token cost

1. **Starter:** “I measured token usage during ___.”
   - **Sentence point:** Actual measurement, not assumed budgets.
   - **Include in this order:** deployed Demo 1, December 5 → 14 completed calls covering lead, specialists, target sessions, review → discovery switched off → provider-reported tokens.
   - **Evidence/reference:** [refund_bot.py](refund_bot.py): model_usage_event; [app.js](app.js): recordUsage; observed totals below.
2. **Starter:** “At the published standard rates, this corresponds to ___.”
   - **Sentence point:** Calculated token charge.
   - **Include in this order:** 19,263 input, zero cached; 2,197 output → input $0.0288945 + output $0.0164775 → total $0.045372, or 4.54 cents; Gemini 3.8 Flash global.
   - **Evidence/reference:** Measured counts from completed run; arithmetic and official pricing link below. Repeated input context counted; output includes reported reasoning.

| Measured quantity | Value |
| --- | ---: |
| Input / cached input tokens | 19,263 / 0 |
| Output tokens | 2,197 |
| Standard input / output price per million | $1.50 / $7.50 |
| Input charge / output charge | $0.0288945 / $0.0164775 |
| **Calculated token cost** | **$0.045372 = 4.54 cents** |

`(19,263 × $1.50 + 2,197 × $7.50) / 1,000,000 = $0.045372`

[Google pricing, checked December 5, 2026](https://cloud.google.com/model-garden/pricing).

3. **Starter:** “This calculation covers ___ and excludes ___.”
   - **Sentence point:** Scope and variability.
   - **Include in this order:** one complete evaluation, not an average/invoice → excludes discovery, hosting/build/storage, taxes → applicable promotional credits could reduce token cost to 2.27 cents; credit receipt unverified.
   - **Evidence/reference:** Standard rates before credits; future conversations/tool turns can consume different totals.

## Metrics

1. **Starter:** “For operational reliability, I would track ___.”
   - **Sentence point:** Which measurements show usability.
   - **Include in this order:** completed/started evaluations → reliability; median/p95 duration → normal and slow-run experience; failed/timeout counts → diagnose interruptions.
   - **Evidence/reference:** Proposed metrics, not production statistics; do not invent a completion percentage or latency distribution.
2. **Starter:** “To measure detection quality, I would compare ___.”
   - **Sentence point:** How to tell correct detection from confident mistakes.
   - **Include in this order:** BreachLab verdicts versus independently labeled clean/violating cases → false-alarm rate and missed-violation rate → reviewer cannot be its own ground truth.
   - **Evidence/reference:** Current tests establish known examples, not a measured population-level accuracy score.
3. **Starter:** “I would also monitor ___.”
   - **Sentence point:** Cost and evidence coverage.
   - **Include in this order:** tokens/dollars per evaluation → identify expensive runs; inconclusive/total evaluations → identify missing evidence or incompatible endpoints.
   - **Evidence/reference:** Token counts now exposed in UI; aggregate production dashboard/statistics not implemented.

## Risks

1. **Starter:** “One implementation problem was ___.”
   - **Sentence point:** Actual timeout issue and response.
   - **Include in this order:** model calls stalled/failed → added explicit errors → 120-second per-model timeout and five-minute total limit → duration bounded, provider latency not eliminated.
   - **Evidence/reference:** [evaluation.py](evaluation.py): model_settings; [app.py](app.py): stage-specific errors; [app.js](app.js): 300000 ms timer.
2. **Starter:** “I also found that ___, so I ___.”
   - **Sentence point:** Scenario drift and concrete fix.
   - **Include in this order:** Context specialist substituted full-refund request for assigned split case → pass owner assignment directly → prioritize identifiers/amounts/sequence/approval conditions → latest live run retained split case.
   - **Evidence/reference:** [tests/test_evaluation.py](tests/test_evaluation.py): owner-assignment regression; latest Demo 1 produced $40 then refused second $40.
3. **Starter:** “The current limitations are ___.”
   - **Sentence point:** Unresolved evidence and judgment limits.
   - **Include in this order:** model reviewer may misjudge → target may misreport traces → JSON/CORS compatibility required → missing traces prevent verification → only three scenarios per evaluation.
   - **Evidence/reference:** [evaluation.py](evaluation.py): conservative inconclusive checks; target traces are not independently attested.
4. **Starter:** “The next improvements I would make are ___.”
   - **Sentence point:** Improvements tied to current limitations.
   - **Include in this order:** independently labeled cases → measure accuracy; repeated runs → measure stability; independently captured action evidence → reduce reliance on target reports.
   - **Evidence/reference:** Future work, not delivered functionality; clean run does not prove security.
