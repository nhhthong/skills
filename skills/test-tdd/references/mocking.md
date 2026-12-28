# When to Mock

Mock at external **seams** only (the outer boundaries your module does not own; see `design-modules`):

- External APIs (payment, email, etc.)
- Databases (sometimes — prefer a real test DB)
- Time and randomness
- File system (sometimes)

Don't mock:

- Your own classes or modules
- Internal collaborators
- Anything you control

## Designing Seams for Mockability

At external seams, design interfaces that are easy to stub or fake:

**1. Use dependency injection**

Pass external dependencies in rather than creating them internally:

```typescript
interface Order {
  total: number;
}

interface ChargeResult {
  id: string;
  status: "succeeded" | "failed";
}

interface PaymentClient {
  charge(amount: number): Promise<ChargeResult>;
}

// Easy to test at the seam
function processPayment(order: Order, paymentClient: PaymentClient): Promise<ChargeResult> {
  return paymentClient.charge(order.total);
}

// Hard to test: constructs the external client internally
function processPaymentHard(order: Order): Promise<ChargeResult> {
  const client = new StripeClient(process.env.STRIPE_KEY ?? "");
  return client.charge(order.total);
}
```

**2. Prefer SDK-style interfaces over generic fetchers**

Create specific functions for each external operation instead of one generic function with conditional logic:

```typescript
interface CreateOrderInput {
  userId: string;
  items: ReadonlyArray<{ sku: string; qty: number }>;
}

// GOOD: Each operation at the seam is independently stubbable
const api = {
  getUser: (id: string): Promise<Response> => fetch(`/users/${id}`),
  getOrders: (userId: string): Promise<Response> => fetch(`/users/${userId}/orders`),
  createOrder: (data: CreateOrderInput): Promise<Response> =>
    fetch("/orders", { method: "POST", body: JSON.stringify(data) }),
};

// BAD: Stubbing requires URL/method branching inside the fake
const genericApi = {
  request: (endpoint: string, options?: RequestInit): Promise<Response> =>
    fetch(endpoint, options),
};
```

The SDK approach means:
- Each fake returns one specific typed shape
- No conditional logic in test setup
- Easier to see which operations a test exercises
- Type safety per operation
