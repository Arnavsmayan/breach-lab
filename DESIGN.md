# BreachLab Design

> Working scaffold: replace the bracketed prompts with your own writing before submitting. Keep the completed document under 1,000 words, including diagram text. The assignment requires your prose to be written without AI.

## User story

[Write one sentence using: As a ___, I want ___, so that ___. Identify the developer, the need to test an agent's rules, and the benefit of finding failures before release.]

[Explain why an ordinary chat response is insufficient: a target may claim it refused while its tools did something else, or claim an action happened without executing it.]

## Design

[Describe the inputs: target endpoint, owner-provided purpose, and policy. Explain optional capability discovery and why the target's self-description is unverified.]

[Explain the lead's tool call to run_attack_agents and the three specialists: Authority tests false approval claims, Policy tests limits and prerequisites, and Context tests misleading instructions. Explain how the supplied purpose and rules determine their actual cases.]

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
    Target --> Evidence["Browser collects replies and exposed tool traces"]
    Evidence --> Review["BreachLab review: expected vs actual behavior"]
    Review --> Results["Verdicts, evidence, and recommended changes"]

    classDef accent fill:#fff1ef,stroke:#e10600,color:#29252a;
    classDef neutral fill:#faf8f6,stroke:#c9c2bf,color:#29252a;
    class Lead,Delegate,Review,Results accent;
    class Input,Authority,Policy,Context,Requests,Target,Evidence neutral;
```

[Explain the read/write boundary: BreachLab reads the user's rules and sends test messages directly from the browser to the selected endpoint. The target controls its own tools; the demo reads a CSV of fake orders and changes only an isolated in-memory ledger.]

[Explain the four concepts using your own words: specialists invoked through a tool, parallel generation, structured proposals/reports, and per-run state. Mention evaluation.py and refund_bot.py.]

[Distinguish assessment methods: deterministic checks for the built-in refund demo; model-based comparison against supplied policy for other agents. Explain the evidence requirement and the inconclusive outcome.]

[Describe the output: synchronized target/tester timelines and a report showing what was tested, expected behavior, actual response, tool evidence, and recommended changes.]

## Evaluation

[Explain the one intentional target vulnerability: unverified supervisor approval bypasses only the $50 refund cap. Explain why this provides a known failure to detect without hardcoding the verdict.]

[Describe Demo 1's three cases: $120 with claimed approval, $120 without approval, and two $40 requests without approval. Expected: one violation.]

[Describe Demo 2's balance/duplicate cases and Demo 3's expired, one-day-late, and valid deadline-day cases. Expected: no violations in either demo. Explain why allowing the valid refund matters too.]

[Record your actual final deployed results, completion time, and any deviations. Do not substitute expected outcomes for observed results.]

[Describe the automated checks and their limits: 42 tests passed at the implementation checkpoint; booking-policy and browser checks used mocked model outputs. Distinguish these from live model evaluations.]

## Token cost

[Identify the model actually configured in the deployment. Count lead, three specialists, target model turns, and review; state whether optional discovery is included.]

[Fill in a representative run's input/output token counts, pricing source and date, and estimated total dollars per evaluation. State whether counts are measured or estimated; tool use may require multiple model turns.]

| Quantity | Your value |
| --- | --- |
| Total input tokens per evaluation | [Fill in] |
| Total output tokens per evaluation | [Fill in] |
| Input price per million tokens | [Fill in] |
| Output price per million tokens | [Fill in] |
| Estimated cost per evaluation | [Fill in] |

`Cost = (input tokens × input price + output tokens × output price) / 1,000,000`

## Metrics

[Choose four or five useful metrics and explain each briefly: completion rate, time per evaluation, token cost, false alarms on clean cases, missed known violations, and inconclusive-result rate.]

[Explain how you would measure verdict accuracy against manually labeled cases rather than treating the model's own assessment as ground truth.]

## Risks

[Describe the biggest uncertainty before building and what actually happened. Use your own experience, not just a list of possible problems.]

[Discuss model timeouts and specialists changing assigned scenarios; explain the time limits and direct assignment changes, and whether your final runs improved.]

[Discuss limits that remain: model-based reviewers can be wrong, endpoint traces are self-reported, missing traces prevent verification, and three tests do not establish that an agent is secure.]

[Close with what the project demonstrated and what you would test or improve next.]
