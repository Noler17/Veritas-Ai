# Graph Report - Hackathon 9.0  (2026-12-19)

## Corpus Check
- Corpus is ~8,551 words - fits in a single context window. You may not need a graph.

## Summary
- 102 nodes · 188 edges · 7 communities
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Case workspace
- Adaption extraction
- Timeline verification
- Product and design
- API tests
- Graph rendering
- Review and memo

## God Nodes (most connected - your core abstractions)
1. `render()` - 13 edges
2. `analyze()` - 10 edges
3. `suggest()` - 9 edges
4. `inspect()` - 9 edges
5. `inspect_order()` - 8 edges
6. `isSample()` - 7 edges
7. `Veritas AI timeline review template` - 7 edges
8. `active()` - 6 edges
9. `question()` - 5 edges
10. `TimelineTests` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Veritas AI timeline review template` --references--> `Veritas AI logo (teal V and diamond)`  [EXTRACTED]
  templates/index.html → static/veritas.svg
- `index()` --references--> `Veritas AI timeline review template`  [EXTRACTED]
  app.py → templates/index.html
- `inspect_order cycle and ordering check` --references--> `NetworkX 3.6.1`  [EXTRACTED]
  docs/superpowers/plans/2026-12-19-for07-veritas.md → requirements.txt
- `Veritas AI timeline review template` --conceptually_related_to--> `Flask 3.1.3`  [INFERRED]
  templates/index.html → requirements.txt
- `inspect_order()` --references--> `NetworkX 3.6.1`  [EXTRACTED]
  timeline.py → requirements.txt

## Import Cycles
- None detected.

## Communities (7 total, 0 thin omitted)

### Community 0 - "Case workspace"
Cohesion: 0.18
Nodes (21): active(), amended(), choices(), dialog, explanation(), inspect(), isSample(), label() (+13 more)

### Community 1 - "Adaption extraction"
Cohesion: 0.18
Nodes (7): review(), suggestions(), Batch, checked_pairs(), Claim, suggest(), ExtractionTests

### Community 2 - "Timeline verification"
Cohesion: 0.17
Nodes (7): NetworkX 3.6.1, TimelineTests, CheckOrders, valid_order(), analyze(), describe(), inspect_order()

### Community 3 - "Product and design"
Cohesion: 0.17
Nodes (12): index(), Six planned synthetic trials, inspect_order cycle and ordering check, Veritas solo implementation plan (Streamlit), Adaption Labs event suggestions, HACKDAY 2.0 participant guide, pp. 2 and 10, North Yard single-ring conflict, Veritas FOR07 timeline review design (+4 more)

### Community 4 - "API tests"
Cohesion: 0.24
Nodes (3): AppTests, OfflineTests, SyntheticTrials

### Community 5 - "Graph rendering"
Cohesion: 0.57
Nodes (6): badge(), drawGraph(), esc(), icon(), icons, node()

### Community 6 - "Review and memo"
Cohesion: 0.53
Nodes (4): draft(), note(), postCase(), review()

## Knowledge Gaps
- **2 isolated node(s):** `HACKDAY 2.0 participant guide, pp. 2 and 10`, `Veritas AI`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 18 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Veritas AI timeline review template` connect `Product and design` to `Case workspace`, `Graph rendering`, `Review and memo`?**
  _High betweenness centrality (0.588) - this node is a cross-community bridge._
- **What connects `HACKDAY 2.0 participant guide, pp. 2 and 10`, `Veritas AI` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `index()` connect `Product and design` to `Adaption extraction`, `Timeline verification`?**
  _High betweenness centrality (0.337) - this node is a cross-community bridge._
- **Why does `analyze()` connect `Timeline verification` to `Adaption extraction`, `Product and design`, `API tests`?**
  _High betweenness centrality (0.266) - this node is a cross-community bridge._
Local agent token usage unavailable. The zero counters are placeholders. The graph covers implementation and design inputs. Repeated connections between the same endpoints can collapse.
