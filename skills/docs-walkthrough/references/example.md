# Example walkthrough note

An illustration of structure, tone, and length, not a real ticket. Every name below would come from the code, reviews, and ticket in a real walkthrough. For an epic, use `# <epic-slug>: <title>` and list the covered ticket IDs on the line after `Recorded at:`.

````markdown
# EC-7: Place an order without overselling stock

Recorded at: `a1b2c3d` (2026-12-28)

## Summary
Customers place orders for in-stock items; stock never drops below zero, even under heavy concurrent demand.

## Spec
- R2.1: Place an order for an item in stock.
- R2.3: Stock is never negative.

## Expected outcome
- Met: An order for an in-stock item is accepted and stock decreases by the ordered quantity.
- Met: Concurrent orders for the last unit result in one success and `409 Out of stock` for the rest.
- Met: A confirmation email is sent after the order is stored.

## Case study
1,000 customers order the last unit of one item at the same moment. A plain read-then-write lets many requests read `stock = 1` and all decrement it, so stock ends at -999. The reservation runs as one atomic Redis Lua script that checks and decrements in a single step, so only one request can take the last unit.

## Install
- Redis 7: atomic stock reservation.

## Implementation

### `POST /orders/{id}`
Reserves stock in Redis, stores the order in PostgreSQL, then queues the confirmation email. Lives in `internal/order/handler.go`.

```mermaid
sequenceDiagram
    participant C as Client
    participant API as POST /orders/{id}
    participant R as Redis
    participant DB as PostgreSQL
    participant Q as mail queue
    C->>API: place order
    API->>R: reserve stock (Lua: check and decrement)
    alt stock available
        R-->>API: reserved
        API->>DB: insert order
        API->>Q: enqueue confirmation
        API-->>C: 201 Created
    else out of stock
        R-->>API: rejected
        API-->>C: 409 Out of stock
    end
```

### Mail queue
A worker reads `order.confirmed` jobs and sends the email; a failed send is retried three times, then moved to the dead-letter queue. Lives in `internal/mail/worker.go`.

```mermaid
flowchart LR
    Q["order.confirmed queue"] --> W[mail worker]
    W --> S{sent?}
    S -- yes --> A[ack job]
    S -- no --> R{"retries < 3?"}
    R -- yes --> Q
    R -- no --> D[dead-letter queue]
```

## Decisions and lessons
- D-4: Reserve stock in Redis, not with a database row lock, to keep the hot path off PostgreSQL.
- F-2: A reservation must be released when the database insert fails, or stock leaks; the handler now releases it in the error path.
````
