# RFC: Event-Driven Architecture Adoption for HustleCalc

**Status:** Draft
**Author:** CTO
**Date:** 2026-05-11
**Issue:** MED-232

---

## Summary

Proposing adoption of event-driven architecture patterns for key business workflows in HustleCalc to improve scalability, decoupling, and operational visibility.

---

## Context

HustleCalc currently operates with a request-response model. Core business workflows (calculation logging, analytics, email capture, payment processing) are tightly coupled. This creates:

- **Tight coupling:** Changes to analytics require deployment of API changes
- **No audit trail:** Business events are not captured for replay or analysis
- **Scaling constraints:** Synchronous workflows limit throughput under load
- **Debugging difficulty:** No unified view of what happened in a workflow

---

## Proposed Solution

Adopt an event-driven architecture using a lightweight event bus with the following components:

### Event Bus
- **Primary:** Server-Sent Events (SSE) for real-time client updates
- **Internal:** Simple in-memory event bus for server-side pub/sub
- **External:** Webhook system for third-party integrations (Stripe, email platforms)

### Event Schema
```typescript
interface AppEvent {
  id: string;           // UUID
  type: string;        // e.g., "calculation.completed", "user.subscribed"
  timestamp: string;    // ISO 8601
  payload: unknown;     // Event-specific data
  metadata: {
    userId?: string;
    sessionId: string;
    source: "web" | "api" | "webhook";
  };
}
```

---

## Pros

### 1. Decoupling
- Analytics, email capture, and logging become independent consumers
- Add new integrations without modifying core calculation logic
- Teams can work on different event consumers in parallel

### 2. Scalability
- Async processing via webhooks/Stripe event handling
- Buffer bursts of activity without blocking users
- Independent scaling of producers vs consumers

### 3. Audit & Debugging
- Complete event log for debugging production issues
- Replay capability for recovery scenarios
- Data-driven product decisions from actual usage patterns

### 4. Real-time Features
- Enable live collaboration features (shared calculations)
- Push notifications for subscription events
- Real-time dashboard updates for admin panel

### 5. Resilience
- Failed integrations can be retried from event queue
- Partial failures don't cascade across services

---

## Cons

### 1. Complexity
- Event ordering guarantees require careful design
- Idempotency must be handled by consumers
- Distributed tracing becomes necessary

### 2. Debugging Overhead
- Distributed systems are harder to debug
- Need tooling for event inspection
- "Why did X happen?" becomes multi-step investigation

### 3. Potential Over-Engineering
- For a calculator app, many workflows are simple CRUD
- Not all features need event-driven patterns
- YAGNI risk for early-stage product

### 4. Operational Cost
- Event bus infrastructure (even lightweight) adds operational surface
- Monitoring and alerting for event processing
- Storage costs for event persistence

### 5. Latency
- Async processing adds milliseconds to user-facing operations
- May not suit latency-sensitive features

---

## Implementation Roadmap

### Phase 1: Foundation (Weeks 1-2)
- [ ] Define event schema standard
- [ ] Create TypeScript `AppEvent` types
- [ ] Build basic in-memory event emitter
- [ ] Document event naming conventions

### Phase 2: Core Adoption (Weeks 3-5)
- [ ] Instrument calculation completion events
- [ ] Add analytics event emission (Plausible already handles page views)
- [ ] Stripe webhook → internal event bridge
- [ ] Email capture → ConvertKit webhook integration

### Phase 3: Consumer Development (Weeks 6-8)
- [ ] Build event subscriber for calculation history logging
- [ ] Create usage analytics consumer (premium feature tracking)
- [ ] Implement dead-letter queue for failed events
- [ ] Add basic event replay capability

### Phase 4: Production Hardening (Weeks 9-10)
- [ ] Add distributed tracing (OpenTelemetry)
- [ ] Event persistence for replay
- [ ] Monitoring dashboards
- [ ] Load testing

---

## Recommended Approach

**Start small with Phase 1.** Define the event schema and naming conventions before writing any code. This ensures consistency as we grow.

**Scope Phase 2 to what's already needed:**
- Plausible Analytics handles page views
- Stripe already sends webhooks — just bridge to internal events
- ConvertKit/Loops can receive webhooks directly

**Avoid premature abstraction.** Only add event-driven patterns where they solve a specific problem (analytics gaps, async processing needs). Don't event-drive for the sake of it.

---

## Alternatives Considered

### 1. Direct Service Calls
- Status quo approach
- Simpler but tightly coupled
- Best for truly synchronous, tightly-related operations

### 2. Message Queue (RabbitMQ/Kafka)
- Overkill for current scale
- Adds infrastructure complexity
- Revisit if/when we have multiple services

### 3. Event-Driven as a Service (AWS EventBridge)
- Good option as we scale
- Vendor lock-in concern
- Evaluate when infra costs become significant

---

## Open Questions

1. **Event persistence:** Should all events be persisted to a database, or only specific types?
2. **Retention policy:** How long should events be kept? (GDPR implications)
3. **Pricing events:** Do we want to track calculation events for analytics even on free tier?

---

## Next Steps

1. Review and approve this RFC
2. Create child issues for Phase 1 tasks
3. Begin schema and type definitions

---

## References

- [Event Sourcing pattern](https://martinfowler.com/eaaDev/EventSourcing.html)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions)