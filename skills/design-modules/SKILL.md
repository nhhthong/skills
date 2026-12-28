---
name: design-modules
description: "Shared vocabulary for deep modules and clean seams. Use when shaping a module's interface, choosing where a seam goes, or making code testable."
---

# Design Modules

Design **deep modules**: a lot of behaviour behind a small interface, placed at a clean seam, testable through that interface. The aim is leverage for callers, locality for maintainers, and testability for everyone.

## Glossary

Use these terms exactly — do not substitute "component," "service," "API," or "boundary."

- **Module**: anything with an interface and an implementation (function, class, package, or tier-spanning slice). *Avoid*: unit, component, service.
- **Interface**: everything a caller must know to use the module correctly — type signature, invariants, ordering constraints, error modes, configuration, and performance. *Avoid*: API, signature.
- **Implementation**: what sits inside a module. Reach for **adapter** when the seam is the topic, **implementation** otherwise.
- **Depth**: leverage at the interface — behaviour exercised per unit of interface learned. **Deep** = small interface + substantial behaviour; **shallow** = interface nearly as complex as implementation.
- **Seam** *(Michael Feathers)*: a place where behaviour can be altered without editing in that place; where a module's interface lives. *Avoid*: boundary.
- **Adapter**: a concrete thing satisfying an interface at a seam (describes *role*, not substance).
- **Leverage**: what callers get from depth — one implementation pays back across N call sites and M tests.
- **Locality**: what maintainers get from depth — change, bugs, knowledge, and verification concentrate in one place.

## Deep vs shallow

```
Deep (aim here)                  Shallow (avoid)
┌───────────────────┐            ┌───────────────────────────────┐
│  Small Interface  │            │        Large Interface        │
├───────────────────┤            ├───────────────────────────────┤
│                   │            │     Thin Implementation       │
│  Deep             │            └───────────────────────────────┘
│  Implementation   │
└───────────────────┘
```

When designing an interface, ask: can I reduce the number of methods, simplify the parameters, or hide more complexity inside?

## Principles

- **Depth is a property of the interface, not the implementation.** A deep module may be composed of internal seams private to its implementation; do not expose them through the external interface.
- **The deletion test.** Imagine deleting the module. If complexity vanishes, it was a pass-through; if complexity reappears across N callers, it earns its keep.
- **The interface is the test surface.** Callers and tests cross the same seam. Testing *past* the interface means the module is the wrong shape.
- **One adapter = hypothetical seam; two adapters = real seam.** Do not add a seam unless something actually varies across it.

## Relationships & rejected framings

- A **Module** has one **Interface** living at a **Seam**; an **Adapter** satisfies it; **Depth** produces **Leverage** and **Locality**.
- **Reject** depth-as-LOC-ratio (rewards padding), "interface" as just the TS keyword (too narrow), and "boundary" (overloaded with DDD bounded contexts).

## Going deeper

- **Deepening & testability**: [references/deepening.md](references/deepening.md) — dependency categories, seam discipline, testable interface rules, and replace-don't-layer testing.
- **Alternative interfaces**: [references/design-it-twice.md](references/design-it-twice.md) — parallel (or sequential) design-it-twice exploration, rubric judging, and grafting.
- **Design screening**: [references/red-flags.md](references/red-flags.md) — red flags to screen existing code and proposed designs against before recommending them.
