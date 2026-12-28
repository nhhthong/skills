# ADR Format

ADRs live in `docs/adr/` and use sequential numbering: `0001-slug.md`, `0002-slug.md`, etc.

Create `docs/adr/` lazily: only when the first ADR is needed. Scan `docs/adr/` for the highest existing number and increment by one.

## Template

```md
# {Short title of the decision}

{1-3 sentences: what's the context, what did we decide, and why.}
```

An ADR can be a single paragraph. The value is in recording *that* a decision was made and *why*, not in filling out sections.

## Optional sections

Include these only when they add genuine value:

- **Status** frontmatter (`proposed | accepted | deprecated | superseded by ADR-NNNN`): useful when decisions are revisited
- **Considered Options**: only when rejected alternatives are worth remembering
- **Consequences**: only when non-obvious downstream effects need to be called out

## When to offer an ADR (3-part gate)

Only offer to create an ADR when **all three** are true:

1. **Hard to reverse:** the cost of changing your mind later is meaningful.
2. **Surprising without context:** a future reader will look at the code and wonder "why on earth did they do it this way?"
3. **The result of a real trade-off:** there were genuine alternatives and you picked one for specific reasons.

If any of the three is missing, skip the ADR. The project's own documents can override this (e.g. requiring an ADR for every changed service boundary).

### What qualifies

- **Architectural shape:** "We're using a monorepo." "The write model is event-sourced, the read model is projected into Postgres."
- **Integration patterns between contexts:** "Ordering and Billing communicate via domain events, not synchronous HTTP."
- **Technology choices with lock-in:** database, message bus, auth provider, deployment target—not every library, just ones that take a quarter to swap out.
- **Boundary and scope decisions:** "Customer data is owned by the Customer context; other contexts reference it by ID only." Explicit no-s are as valuable as yes-s.
- **Deliberate deviations from the obvious path:** "Manual SQL instead of an ORM because X." Stops the next engineer from "fixing" something deliberate.
- **Constraints not visible in code:** compliance rules, partner API SLAs, regulatory limits.
- **Non-obvious rejected alternatives:** record why GraphQL was rejected in favour of REST so it isn't re-litigated in six months.
