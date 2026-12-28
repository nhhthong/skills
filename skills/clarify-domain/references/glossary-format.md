# GLOSSARY.md Format

## Structure

```md
# {Context Name}

{One or two sentence description of what this context is and why it exists.}

## Language

**Order**:
{A one or two sentence description of the term}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment sent to a customer after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places orders.
_Avoid_: Client, buyer, account
```

## Rules

- **Be opinionated.** When multiple words exist for the same concept, pick the best one and list the others under `_Avoid_`.
- **Keep definitions tight.** One or two sentences max. Define what it IS, not what it does.
- **Only include terms specific to this project's context.** General programming concepts (timeouts, error types, utility patterns) don't belong. Before adding a term, ask: would a new reader misread this code without it?
- **Devoid of implementation details.** Do not treat `GLOSSARY.md` as a spec, scratch pad, or decision log.
- **Group terms under subheadings** when natural clusters emerge; otherwise a flat list is fine.

## Single vs. multi-context repos

**Single context (most repos):** one `GLOSSARY.md` at the repo root, plus `docs/adr/` for ADRs.

**Multiple contexts:** a `GLOSSARY-MAP.md` at the repo root lists each context, where its `GLOSSARY.md` and `docs/adr/` live, and how contexts relate:

```md
# Glossary Map

## Contexts

- [Ordering](./src/ordering/GLOSSARY.md): receives and tracks customer orders
- [Billing](./src/billing/GLOSSARY.md): generates invoices and processes payments
- [Fulfillment](./src/fulfillment/GLOSSARY.md): manages warehouse picking and shipping

## Relationships

- **Ordering → Fulfillment**: Ordering emits `OrderPlaced` events; Fulfillment consumes them to start picking
- **Fulfillment → Billing**: Fulfillment emits `ShipmentDispatched` events; Billing consumes them to generate invoices
- **Ordering ↔ Billing**: Shared types for `CustomerId` and `Money`
```

Infer which structure applies:

- If `GLOSSARY-MAP.md` exists, read it to locate each context's `GLOSSARY.md` and `docs/adr/` (system-wide decisions stay in root `docs/adr/`).
- If only a root `GLOSSARY.md` exists, single context.
- If neither exists, create root `GLOSSARY.md` lazily when the first term is resolved.

When multiple contexts exist, infer which one the current topic relates to; if unclear, ask.
