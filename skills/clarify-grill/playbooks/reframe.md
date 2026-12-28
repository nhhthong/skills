# Reframe Playbook

Use this playbook when the problem statement itself is murky, overloaded, or borrows the wrong mental model—before you start grilling the details of a solution.

## 1. Ambiguity triage

Surface the 2–4 distinct problems the user's prompt could actually be describing. For each candidate framing, state:

- **Framing:** what problem is being solved under this reading.
- **Discriminating sign:** one concrete observation, metric, or user behavior that is true under this framing and false under the others.

Ask the user which framing (or combination) matches reality before diving into solution choices.

## 2. High-leverage terms (8–12)

Identify 8–12 established concepts, patterns, or mechanisms from literature or industry that sharpen the problem space. For each term:

- **Term** with a verified live link (official spec, paper, RFC, or canonical reference—never a fabricated or unverified URL; if no web/search tool is available, name the canonical source without inventing a URL).
- **One-line definition** anchored to this specific problem.
- **Why it matters here:** what design trap it prevents or what seam it reveals.

## 3. Cross-field analogies (with break points)

Offer 2–3 analogies from adjacent engineering domains (databases, compilers, distributed systems, operating systems, financial ledgers, etc.) that illuminate the structure of the problem.

For every analogy, explicitly state:
- **Where it holds:** the structural invariant shared by both systems.
- **Where the analogy breaks:** the exact point where copying the borrowed pattern would hurt this system.

## Exit

Hand the chosen framing and sharpened vocabulary back to `clarify-grill` (and `clarify-domain` for terms that belong in `GLOSSARY.md`), then run the design-tree interview on the settled framing.
