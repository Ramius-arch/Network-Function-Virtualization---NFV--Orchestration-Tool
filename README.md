# Atomic — NFV Orchestration Platform

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Author](https://img.shields.io/badge/author-Ramius__arch-3B82F6)](https://github.com/Ramius-arch)

> Programmable control plane and live topology console for virtualized network functions (VNFs) and SDN forwarding fabrics.

---

## Overview

**Atomic** unifies virtual network function lifecycle management, interactive service-chain topology mapping, dual-axis telemetry stress testing, SDN flow rules, and legacy CLI bridging into a single web console backed by an Express + TypeScript REST gateway.

### Key Capabilities

- **Interactive Network Topology:** XYFlow-powered graph view with custom domain-coded VNF nodes, drag-to-connect link wiring, live node inspection, fault injection, and node termination across both Sandbox and Live modes.
- **Dual-Axis Telemetry & Stress Simulation:** Chart.js live streams with normalized utilization (`%` left axis) and consistent throughput (`Mbps` right axis), workload injection multipliers, and DDoS / HA failover drills.
- **VNF Provisioning & Compute Leases:** Reserve and scale vCPU/RAM quotas, deploy containerized VNFs via the pluggable VIM layer (`mock` or `docker` Unix socket), and pause/resume or terminate running instances.
- **Plane Operations:** Push validated JSON policies to the Control Plane, install/flush CIDR-validated SDN rules on the Data Plane, and execute allowlisted diagnostic commands or SSRF-protected REST probes on the Legacy Bridge.
- **Dual Runtime Modes:**
  - **Browser Sandbox Mode:** Runs completely client-side with unified synchronized state persisted in `localStorage` for zero-setup evaluation.
  - **Live Control Plane Mode:** Connects to the Node.js / Express REST API with JWT authentication, sliding-window rate limiting, Helmet headers, and Docker VIM integration.

---

## Architecture

```mermaid
graph TD
    A[React + TypeScript Console] -->|Sandbox Mode| B[Unified Client State Store]
    A -->|Live Mode REST + JWT| C[Express API Gateway]
    C --> D[Helmet + Rate Limiter + CORS]
    C --> E{VIM Factory}
    E -->|VIM_PROVIDER=mock| F[Mock VIM Provider]
    E -->|VIM_PROVIDER=docker| G[Docker Socket VIM Provider]
    C --> H[Parameterized iptables & SSRF-Safe Legacy Bridge]
```

### Tech Stack

| Layer | Technologies | Security & Engineering Controls |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Vite | Route-level code splitting, JWT expiry checks, WCAG AA contrast & working display scaling |
| **Visualization** | `@xyflow/react`, `chart.js` + `react-chartjs-2`, `lucide-react` | Viewport-clamped tooltips, normalized dual-axis Mbps/utilization math |
| **Backend** | Node.js 22, Express 5, TypeScript, Winston | Helmet headers, sliding-window rate limiting, strict container/image validation, `execFile` & SSRF host policy |
| **Testing** | Vitest + Testing Library (Frontend), Jest + Supertest (Backend) | Enforced alongside ESLint + Prettier in GitHub Actions CI |

---

## Getting Started

### Prerequisites

- Node.js 20+ (22 recommended)
- npm

### Installation

```bash
git clone https://github.com/Ramius-arch/Network-Function-Virtualization---NFV--Orchestration-Tool.git
cd Network-Function-Virtualization---NFV--Orchestration-Tool
npm run install-all
```

### Environment Configuration

Copy `Backend/.env.example` to `Backend/.env`:

```env
PORT=3000
NODE_ENV=development
MOCK_DATA=true
VIM_PROVIDER=mock
JWT_SECRET=replace_with_a_strong_random_secret_min_32_chars
CORS_ORIGIN=http://localhost:5173
```

### Running Locally

Start the backend and frontend in separate terminals (cross-platform):

```bash
# Terminal 1 — Backend API (http://localhost:3000)
npm run start-backend

# Terminal 2 — Frontend Console (http://localhost:5173)
npm run start-frontend
```

### Verification Commands

```bash
npm run lint-all
npm run test-all
npm run build-all
```

---

## Notes on Persistence

The current backend stores users, functions, allocations, and metrics in memory when `MOCK_DATA=true` (and provides a `pg` connection scaffold in `Backend/src/config/db.ts` for future PostgreSQL repository wiring).

---

## License

Licensed under the [MIT License](LICENSE).
