import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  Layers,
  Lock,
  Moon,
  Network,
  RefreshCw,
  Server,
  Shield,
  Sun,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../context/AccessibilityContext';
import type { SentinelPosture } from '../components/HumanoidSentinel';
import rackMacroImg from '../assets/atomic_rack_macro.jpg';

const HumanoidSentinel = lazy(() => import('../components/HumanoidSentinel'));

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

interface HeroNodeSpec {
  id: string;
  slot: string;
  label: string;
  role: string;
  subnet: string;
  vcpu: string;
  ram: string;
  throughputNominal: string;
  throughputFailover: string;
  loadNominal: number;
  loadFailover: number;
  note: string;
}

const CHAIN_NODES: HeroNodeSpec[] = [
  {
    id: 'edge',
    slot: 'INGRESS / 01',
    label: 'Edge Gateway',
    role: 'BGP Edge Router',
    subnet: '198.51.100.1/24',
    vcpu: '4 vCPU',
    ram: '16 GB',
    throughputNominal: '2.40 Gbps',
    throughputFailover: '2.40 Gbps',
    loadNominal: 54,
    loadFailover: 56,
    note: 'External BGP peering and L3/L4 ingress packet scrubbing prior to policy inspection.',
  },
  {
    id: 'fw-a',
    slot: 'PRIMARY / 02A',
    label: 'Core Firewall-A',
    role: 'Active Stateful ACL',
    subnet: '10.24.10.10/24',
    vcpu: '4 vCPU',
    ram: '16 GB',
    throughputNominal: '1.24 Gbps',
    throughputFailover: '0.00 Gbps',
    loadNominal: 62,
    loadFailover: 0,
    note: 'Primary stateful inspection node enforcing east-west and ingress ACL policies.',
  },
  {
    id: 'fw-b',
    slot: 'STANDBY / 02B',
    label: 'Core Firewall-B',
    role: 'HA Warm Standby',
    subnet: '10.24.10.11/24',
    vcpu: '4 vCPU',
    ram: '16 GB',
    throughputNominal: '0.04 Gbps',
    throughputFailover: '1.24 Gbps',
    loadNominal: 8,
    loadFailover: 64,
    note: 'Synchronized warm standby instance promoted automatically on heartbeat loss.',
  },
  {
    id: 'lb',
    slot: 'EGRESS / 03',
    label: 'L7 Load Balancer',
    role: 'Service Mesh Proxy',
    subnet: '10.24.20.4/24',
    vcpu: '4 vCPU',
    ram: '8 GB',
    throughputNominal: '1.86 Gbps',
    throughputFailover: '1.86 Gbps',
    loadNominal: 48,
    loadFailover: 51,
    note: 'Application-layer proxy balancing inspected flows across downstream tenant VNFs.',
  },
];

interface PlaneSpec {
  id: string;
  index: string;
  icon: typeof Layers;
  title: string;
  summary: string;
  method: string;
  endpoint: string;
  runtimeLabel: string;
  lines: { key: string; value: string; accent?: boolean }[];
}

const PLANES: PlaneSpec[] = [
  {
    id: 'virtualization',
    index: '01',
    icon: Layers,
    title: 'Virtualization & Leases',
    summary: 'Reserve deterministic vCPU and RAM quotas and launch VNF containers via Docker socket or sandbox.',
    method: 'POST',
    endpoint: '/api/virtualization/deploy',
    runtimeLabel: 'VIM ADAPTER / CONTAINER LEASE',
    lines: [
      { key: 'vnf_id', value: '"core-fw-02b"' },
      { key: 'driver', value: '"docker-vim | browser-sandbox"', accent: true },
      { key: 'compute_lease', value: '{ vcpu: 4, memory_gb: 16 }' },
      { key: 'health_probe', value: '"http://10.24.10.11:8080/ready"' },
      { key: 'state', value: '"RUNNING (184ms boot)"', accent: true },
    ],
  },
  {
    id: 'control',
    index: '02',
    icon: GitBranch,
    title: 'Control Plane Policies',
    summary: 'Commit schema-validated JSON ACL rules and query live function snapshots across active clusters.',
    method: 'POST',
    endpoint: '/api/control-plane/configure',
    runtimeLabel: 'CONTROL PLANE / POLICY COMMIT',
    lines: [
      { key: 'target_vnf', value: '"core-firewall-a"' },
      { key: 'policy_rev', value: '"rev-2026.04.19-sha9c4f"', accent: true },
      { key: 'ingress_acl', value: '["ALLOW 10.24.0.0/16:443", "DENY ANY"]' },
      { key: 'ha_sync', value: '"replicated -> core-firewall-b"' },
      { key: 'commit_status', value: '"200 OK · APPLIED"', accent: true },
    ],
  },
  {
    id: 'data',
    index: '03',
    icon: Network,
    title: 'Data Plane Flow-Bridge',
    summary: 'Install and flush strict CIDR-validated forwarding rules through parameterized kernel execution.',
    method: 'POST',
    endpoint: '/api/data-plane/routes',
    runtimeLabel: 'DATA PLANE / IPTABLES BRIDGE',
    lines: [
      { key: 'table', value: '"FORWARD / ovs-br0"' },
      { key: 'cidr_match', value: '"10.24.10.0/24 -> 10.24.20.4/32"', accent: true },
      { key: 'exec_mode', value: '"execFile (zero shell interpolation)"' },
      { key: 'action', value: '"ACCEPT · DSCP EF"' },
      { key: 'throughput', value: '"1,860 Mbps · 0.00% drop"', accent: true },
    ],
  },
  {
    id: 'legacy',
    index: '04',
    icon: Terminal,
    title: 'Legacy CLI Adapter',
    summary: 'Run allowlisted read-only switch diagnostics and probe REST adapters behind SSRF egress guards.',
    method: 'POST',
    endpoint: '/api/legacy/cli',
    runtimeLabel: 'LEGACY BRIDGE / ALLOWLISTED CLI',
    lines: [
      { key: 'command', value: '"show interfaces status"' },
      { key: 'policy_gate', value: '"READ_ONLY_ALLOWLIST_MATCH"', accent: true },
      { key: 'ssrf_guard', value: '"BLOCKED RFC1918 + 169.254.169.254"' },
      { key: 'ports_up', value: '"Gi0/1, Gi0/2, Te1/0/1 (10G full)"' },
      { key: 'adapter_rtt', value: '"4.2 ms · VERIFIED"', accent: true },
    ],
  },
];

const PIPELINE_STEPS = ['Request', 'Rate Limit', 'Helmet CSP', 'JWT Exp', 'Handler'];

const LandingPage: React.FC = () => {
  const { token, loginAsGuest } = useAuth();
  const { theme, setTheme } = useAccessibility();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement>(null);

  const [selectedId, setSelectedId] = useState<string>('fw-a');
  const [failoverActive, setFailoverActive] = useState<boolean>(false);
  const [sentinelPosture, setSentinelPosture] = useState<SentinelPosture>('nominal');
  const [activePlaneId, setActivePlaneId] = useState<string>('virtualization');

  // Cursor-as-torch illumination: updates CSS light coordinates directly on ref (native OS cursor preserved)
  useEffect(() => {
    const section = heroSectionRef.current;
    if (!section || reduceMotion) return;

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) return;
      section.style.setProperty('--lx', `${e.clientX - rect.left}px`);
      section.style.setProperty('--ly', `${e.clientY - rect.top}px`);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [reduceMotion]);

  const selectedNode = CHAIN_NODES.find((n) => n.id === selectedId) ?? CHAIN_NODES[0];
  const activePlane = PLANES.find((p) => p.id === activePlaneId) ?? PLANES[0];

  const handleLaunchSandbox = () => {
    if (!token) {
      loginAsGuest();
    }
    navigate('/dashboard');
  };

  const handleSignIn = () => {
    navigate(token ? '/dashboard' : '/login');
  };

  const handleToggleFailover = () => {
    setFailoverActive((prev) => {
      const next = !prev;
      setSelectedId(next ? 'fw-b' : 'fw-a');
      return next;
    });
  };

  const handleToggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col relative">
      {/* Subtle fixed monochromatic film-grain grounding the matte carbon / studio canvas */}
      <div aria-hidden="true" className="landing-grain" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-[var(--text-primary)] focus:text-[var(--bg-canvas)] focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      {/* Floating Machined Island Header */}
      <div className="sticky top-0 z-40 pt-4 px-4 sm:px-6 pointer-events-none">
        <header className="island-nav pointer-events-auto max-w-[1160px] mx-auto rounded-full px-3 sm:px-4 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 pl-1"
          >
            <span className="w-7 h-7 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--brand-accent)]">
              <Network className="w-3.5 h-3.5" strokeWidth={1.75} />
            </span>
            <span className="font-semibold tracking-tight text-sm text-[var(--text-primary)]">Atomic</span>
            <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)] border-l border-[var(--border-subtle)] pl-2.5">
              NFV
            </span>
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 text-sm text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => scrollToSection('preview')}
              className="px-3.5 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70 transition-colors cursor-pointer"
            >
              Failover
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('architecture')}
              className="px-3.5 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70 transition-colors cursor-pointer"
            >
              Planes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('security')}
              className="px-3.5 py-1.5 rounded-full hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70 transition-colors cursor-pointer"
            >
              Security
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="btn-press w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />
              ) : (
                <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={handleSignIn}
              className="btn-press px-4 py-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs sm:text-sm font-medium text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              {token ? 'Open console' : 'Sign in'}
            </button>
          </div>
        </header>
      </div>

      <main id="main-content" className="flex-grow">
        {/* Section 1: Asymmetric Split Hero (Editorial Left + Preserved 3D Humanoid Torch Stage Right) */}
        <section
          ref={heroSectionRef}
          data-posture={sentinelPosture}
          className="hero-flashlight-stage relative border-b border-[var(--border-subtle)] overflow-hidden -mt-[72px] pt-[72px]"
        >
          {/* Architectural coordinate grid illuminated dynamically inside the cursor torch cone */}
          <div aria-hidden="true" className="hero-revealed-grid absolute inset-0 pointer-events-none z-0" />
          {/* Volumetric studio torch wash following cursor */}
          <div aria-hidden="true" className="hero-flashlight-wash absolute inset-0 pointer-events-none z-0" />

          <div className="relative z-10 max-w-[1240px] mx-auto px-5 sm:px-6 pt-12 pb-16 lg:py-0 lg:min-h-[calc(100dvh-72px)] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(16px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="lg:col-span-5 space-y-7 text-left"
            >
              <div className="inline-flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                <span className="w-1.5 h-1.5 bg-[var(--brand-accent)]" />
                <span>NFV Orchestration Engine · V2.4</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.04em] leading-[1.03] text-[var(--text-primary)]">
                Programmable control
                <span className="block text-[var(--text-secondary)] mt-1">for virtualized networks.</span>
              </h1>

              <p className="text-[15px] sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-[42ch]">
                Provision virtual firewalls, load balancers, and SDN forwarding tables from one deterministic console.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchSandbox}
                  className="cta-pill group pl-5 pr-1.5 py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-95 text-sm font-medium inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
                >
                  <span>Launch Sandbox</span>
                  <span className="cta-pill-icon w-8 h-8 rounded-full bg-[var(--bg-canvas)]/12 flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('preview')}
                  className="py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-b border-transparent hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Inspect live chain
                </button>
              </div>

              {/* Quiet Hardware Capability Spec Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[var(--border-subtle)] max-w-[440px]">
                <div>
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums block">
                    04
                  </span>
                  <span className="text-xs text-[var(--text-muted)] mt-0.5 block">Control planes</span>
                </div>
                <div className="border-l border-[var(--border-subtle)] pl-4">
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)] block">Dual VIM</span>
                  <span className="text-xs text-[var(--text-muted)] mt-0.5 block">Sandbox + Docker</span>
                </div>
                <div className="border-l border-[var(--border-subtle)] pl-4">
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums block">
                    184 ms
                  </span>
                  <span className="text-xs text-[var(--text-muted)] mt-0.5 block">HA failover time</span>
                </div>
              </div>
            </motion.div>

            {/* Preserved Bespoke 3D Articulated Humanoid Sentinel (Isolated WebGL Leaf) */}
            <div className="lg:col-span-7 flex items-center justify-center">
              <Suspense
                fallback={
                  <div className="w-full max-w-[540px] h-[430px] sm:h-[520px] flex items-center justify-center">
                    <div className="w-8 h-8 border-2 border-[var(--border-strong)] border-t-[var(--text-primary)] rounded-full animate-spin" />
                  </div>
                }
              >
                <HumanoidSentinel
                  onPostureChange={(p) => {
                    setSentinelPosture(p);
                    if (p === 'failover') {
                      setFailoverActive(true);
                      setSelectedId('fw-b');
                    } else if (p === 'nominal') {
                      setFailoverActive(false);
                      setSelectedId('fw-a');
                    }
                  }}
                />
              </Suspense>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Wired HA Failover Hardware Stage */}
        <section id="preview" className="scroll-mt-24 border-b border-[var(--border-subtle)] py-24 lg:py-32">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-6 space-y-10 text-left">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="flex flex-col md:flex-row md:items-end justify-between gap-6"
            >
              <div className="space-y-3 max-w-xl">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  01 / Live Service Chain
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text-primary)]">
                  Simulate HA failover before opening the console.
                </h2>
                <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                  Select any virtual network function to inspect compute leases, or inject a primary firewall fault to
                  watch live traffic reroute through standby.
                </p>
              </div>
              <div className="font-mono text-xs text-[var(--text-muted)] flex items-center gap-3">
                <Activity className="w-4 h-4 text-[var(--brand-accent)]" strokeWidth={1.75} />
                <span>Synced with sentinel HA posture</span>
              </div>
            </motion.div>

            {/* Double-Bezel Machined Topology Chassis */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(22px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="bezel-outer"
            >
              <div className="bezel-inner overflow-hidden">
                {/* Instrument Top Chrome Bar */}
                <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 font-mono text-xs">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        failoverActive ? 'bg-[var(--status-warn)]' : 'bg-[var(--status-ok)]'
                      }`}
                    />
                    <span className="text-[var(--text-primary)] font-medium">CHAIN // EDGE-INGRESS-01</span>
                    <span className="hidden sm:inline text-[var(--text-muted)]">
                      {failoverActive ? 'FAILOVER ACTIVE' : 'ACTIVE-STANDBY'}
                    </span>
                  </div>

                  <div className="hidden lg:flex items-center gap-6 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    <span>
                      Ingress <strong className="text-[var(--text-primary)] font-medium">2.40 Gbps</strong>
                    </span>
                    <span>
                      Latency{' '}
                      <strong className="text-[var(--text-primary)] font-medium">
                        {failoverActive ? '2.1 ms' : '1.8 ms'}
                      </strong>
                    </span>
                    <span>
                      Loss <strong className="text-[var(--status-ok)] font-medium">0.00%</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFailover}
                    className={`btn-press px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-2 border cursor-pointer shrink-0 ${
                      failoverActive
                        ? 'bg-[var(--status-warn)]/12 border-[var(--status-warn)]/45 text-[var(--status-warn)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--brand-accent)]'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>{failoverActive ? 'Restore Firewall-A' : 'Simulate Failover'}</span>
                  </button>
                </div>

                {/* Wired Topology Stage with Animated SVG Packet Flow */}
                <div className="relative p-6 sm:p-10 ops-grid-bg">
                  {/* Desktop Precision SVG Fiber Links Connecting Nodes */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 1000 320"
                    preserveAspectRatio="none"
                    className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-0"
                  >
                    {/* Base conduit fiber hairlines */}
                    <path
                      d="M 275 160 C 335 160, 335 90, 390 90"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M 610 90 C 665 90, 665 160, 725 160"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M 275 160 C 335 160, 335 230, 390 230"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                      strokeDasharray={failoverActive ? undefined : '4 5'}
                    />
                    <path
                      d="M 610 230 C 665 230, 665 160, 725 160"
                      fill="none"
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                      strokeDasharray={failoverActive ? undefined : '4 5'}
                    />

                    {/* Primary FW-A Active or Faulted Flow Overlay */}
                    {!failoverActive ? (
                      <>
                        <path
                          d="M 275 160 C 335 160, 335 90, 390 90"
                          fill="none"
                          stroke="var(--brand-accent)"
                          strokeWidth="2"
                          className="nfv-packet-flow"
                        />
                        <path
                          d="M 610 90 C 665 90, 665 160, 725 160"
                          fill="none"
                          stroke="var(--brand-accent)"
                          strokeWidth="2"
                          className="nfv-packet-flow"
                        />
                        <path
                          d="M 275 160 C 335 160, 335 230, 390 230"
                          fill="none"
                          stroke="var(--text-muted)"
                          strokeOpacity="0.45"
                          strokeWidth="1.5"
                          className="nfv-packet-flow-slow"
                        />
                      </>
                    ) : (
                      <>
                        <path
                          d="M 275 160 C 335 160, 335 90, 390 90"
                          fill="none"
                          stroke="var(--status-danger)"
                          strokeOpacity="0.55"
                          strokeWidth="1.5"
                          strokeDasharray="4 6"
                        />
                        <path
                          d="M 610 90 C 665 90, 665 160, 725 160"
                          fill="none"
                          stroke="var(--status-danger)"
                          strokeOpacity="0.4"
                          strokeWidth="1.5"
                          strokeDasharray="4 6"
                        />
                        <path
                          d="M 275 160 C 335 160, 335 230, 390 230"
                          fill="none"
                          stroke="var(--status-ok)"
                          strokeWidth="2.2"
                          className="nfv-packet-flow"
                        />
                        <path
                          d="M 610 230 C 665 230, 665 160, 725 160"
                          fill="none"
                          stroke="var(--status-ok)"
                          strokeWidth="2.2"
                          className="nfv-packet-flow"
                        />
                      </>
                    )}
                  </svg>

                  {/* 3-Column VNF Hardware Cards */}
                  <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-12 items-center min-h-[248px]">
                    {/* Column 1: Edge Gateway */}
                    {(() => {
                      const node = CHAIN_NODES[0];
                      const active = selectedId === node.id;
                      return (
                        <button
                          type="button"
                          onClick={() => setSelectedId(node.id)}
                          className={`bezel-card-hover w-full text-left p-4 rounded-xl border cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-elevated)] border-[var(--brand-accent)]'
                              : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">{node.slot}</span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--status-ok)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)]" />
                              Active
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{node.label}</p>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                              {failoverActive ? node.throughputFailover : node.throughputNominal}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                              CPU {failoverActive ? node.loadFailover : node.loadNominal}%
                            </span>
                          </div>
                          <div className="mt-2 h-1 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--brand-accent)] transition-[width] duration-300"
                              style={{ width: `${failoverActive ? node.loadFailover : node.loadNominal}%` }}
                            />
                          </div>
                        </button>
                      );
                    })()}

                    {/* Column 2: Primary + Standby Firewall Pair */}
                    <div className="space-y-4">
                      {[CHAIN_NODES[1], CHAIN_NODES[2]].map((node) => {
                        const isPrimary = node.id === 'fw-a';
                        const active = selectedId === node.id;
                        const faulted = isPrimary && failoverActive;
                        const promoted = !isPrimary && failoverActive;
                        const standby = !isPrimary && !failoverActive;

                        const statusColor = faulted
                          ? 'text-[var(--status-danger)]'
                          : standby
                            ? 'text-[var(--text-muted)]'
                            : 'text-[var(--status-ok)]';
                        const dotColor = faulted
                          ? 'bg-[var(--status-danger)]'
                          : standby
                            ? 'bg-[var(--text-muted)]'
                            : 'bg-[var(--status-ok)]';
                        const statusLabel = faulted ? 'Fault' : promoted ? 'Promoted' : standby ? 'Standby' : 'Active';
                        const load = failoverActive ? node.loadFailover : node.loadNominal;

                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => setSelectedId(node.id)}
                            className={`bezel-card-hover w-full text-left p-4 rounded-xl border cursor-pointer ${
                              active
                                ? 'bg-[var(--bg-elevated)] border-[var(--brand-accent)]'
                                : faulted
                                  ? 'bg-[var(--bg-surface)]/95 border-[var(--status-danger)]/50'
                                  : promoted
                                    ? 'bg-[var(--bg-surface)]/95 border-[var(--status-ok)]/55'
                                    : standby
                                      ? 'bg-[var(--bg-surface)]/85 border-[var(--border-subtle)] border-dashed'
                                      : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[11px] font-mono text-[var(--text-muted)]">{node.slot}</span>
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium ${statusColor}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                {statusLabel}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">{node.label}</p>
                            <div className="flex items-center justify-between mt-3">
                              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                                {failoverActive ? node.throughputFailover : node.throughputNominal}
                              </span>
                              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                                CPU {load}%
                              </span>
                            </div>
                            <div className="mt-2 h-1 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                              <div
                                className={`h-full transition-[width] duration-300 ${
                                  faulted
                                    ? 'bg-[var(--status-danger)]'
                                    : promoted
                                      ? 'bg-[var(--status-ok)]'
                                      : 'bg-[var(--brand-accent)]'
                                }`}
                                style={{ width: `${load}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Column 3: L7 Load Balancer */}
                    {(() => {
                      const node = CHAIN_NODES[3];
                      const active = selectedId === node.id;
                      return (
                        <button
                          type="button"
                          onClick={() => setSelectedId(node.id)}
                          className={`bezel-card-hover w-full text-left p-4 rounded-xl border cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-elevated)] border-[var(--brand-accent)]'
                              : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">{node.slot}</span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--status-ok)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)]" />
                              Active
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{node.label}</p>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                              {failoverActive ? node.throughputFailover : node.throughputNominal}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                              CPU {failoverActive ? node.loadFailover : node.loadNominal}%
                            </span>
                          </div>
                          <div className="mt-2 h-1 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--brand-accent)] transition-[width] duration-300"
                              style={{ width: `${failoverActive ? node.loadFailover : node.loadNominal}%` }}
                            />
                          </div>
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* Selected Node Inspector Strip */}
                <div className="px-5 sm:px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedNode.id}
                      initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(4px)' }}
                      animate={{ opacity: 1, transform: 'translateY(0px)' }}
                      exit={reduceMotion ? undefined : { opacity: 0, transform: 'translateY(-4px)' }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">{selectedNode.label}</span>
                          <span className="text-xs font-mono text-[var(--text-muted)]">{selectedNode.role}</span>
                          <span className="text-xs font-mono text-[var(--brand-accent)]">{selectedNode.subnet}</span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{selectedNode.note}</p>
                      </div>

                      <div className="flex items-center gap-6 shrink-0 font-mono text-xs tabular-nums">
                        <div>
                          <span className="text-[var(--text-muted)] block">Compute</span>
                          <span className="text-[var(--text-primary)]">{selectedNode.vcpu}</span>
                        </div>
                        <div className="border-l border-[var(--border-subtle)] pl-5">
                          <span className="text-[var(--text-muted)] block">Memory</span>
                          <span className="text-[var(--text-primary)]">{selectedNode.ram}</span>
                        </div>
                        <div className="border-l border-[var(--border-subtle)] pl-5">
                          <span className="text-[var(--text-muted)] block">Throughput</span>
                          <span className="text-[var(--text-primary)]">
                            {failoverActive ? selectedNode.throughputFailover : selectedNode.throughputNominal}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Live Control-Plane Event Trace Footer */}
                <div className="px-5 sm:px-6 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[var(--text-secondary)] truncate">
                    <span className={failoverActive ? 'text-[var(--status-warn)]' : 'text-[var(--status-ok)]'}>
                      {failoverActive ? '[FAILOVER]' : '[NOMINAL]'}
                    </span>
                    <span className="truncate">
                      {failoverActive
                        ? 'vrrp-cutover: Core Firewall-A heartbeat lost, Core Firewall-B promoted (184ms)'
                        : 'vrrp-sync: Core Firewall-A active (priority 200), Core Firewall-B warm standby'}
                    </span>
                  </div>
                  <span className="text-[var(--text-muted)] shrink-0">zero packet drop</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Section 3: Interactive Four-Plane Architectural Workbench */}
        <section id="architecture" className="scroll-mt-24 border-b border-[var(--border-subtle)] py-24 lg:py-32">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-6 space-y-12 text-left">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="max-w-2xl space-y-3"
            >
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                02 / System Architecture
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text-primary)]">
                Four operational planes. One deterministic contract.
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                Select any operational layer to inspect its REST contract and runtime execution profile across browser
                sandbox and Docker Engine VIM modes.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              {/* Interactive Plane Selector Stack */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
                {PLANES.map((plane) => {
                  const Icon = plane.icon;
                  const active = activePlane.id === plane.id;
                  return (
                    <button
                      key={plane.id}
                      type="button"
                      onClick={() => setActivePlaneId(plane.id)}
                      className={`relative w-full text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                          : 'bg-transparent border-[var(--border-subtle)]/70 hover:bg-[var(--bg-surface)]/50 hover:border-[var(--border-subtle)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-plane-indicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute left-0 top-4 bottom-4 w-[2.5px] rounded-full bg-[var(--brand-accent)]"
                        />
                      )}
                      <div className="flex items-start gap-4">
                        <span
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            active
                              ? 'bg-[var(--bg-elevated)] border-[var(--brand-accent)]/50 text-[var(--brand-accent)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          <Icon className="w-4 h-4" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                              {plane.title}
                            </h3>
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">{plane.index}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                            {plane.summary}
                          </p>
                          <div className="pt-1 font-mono text-[11px] text-[var(--text-muted)] flex items-center gap-2">
                            <span className="text-[var(--brand-accent)]">{plane.method}</span>
                            <span className="truncate">{plane.endpoint}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Double-Bezel Hardware Visual + Live Contract Inspector */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(20px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="lg:col-span-7 bezel-outer flex flex-col"
              >
                <div className="bezel-inner overflow-hidden flex flex-col flex-1">
                  {/* Framed Anodized Switch Hardware Macro */}
                  <div className="relative h-[220px] sm:h-[250px] overflow-hidden bg-[#090A0C] border-b border-[var(--border-subtle)]">
                    <img
                      src={rackMacroImg}
                      alt="Enterprise anodized fiber-optic switch blade hardware"
                      className="w-full h-full object-cover object-center opacity-90"
                      loading="lazy"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/25 to-transparent"
                    />
                    <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-4 font-mono text-[11px]">
                      <span className="text-[#F2F4F8] tracking-wide">{activePlane.runtimeLabel}</span>
                      <span className="text-[#9EA6B8] hidden sm:inline">SANDBOX · DOCKER VIM</span>
                    </div>
                  </div>

                  {/* Live Dynamic Contract Payload Viewer */}
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between bg-[var(--bg-surface)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)] font-mono text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] font-medium">
                          {activePlane.method}
                        </span>
                        <span className="text-[var(--text-primary)]">{activePlane.endpoint}</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[var(--status-ok)]">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Schema verified
                      </span>
                    </div>

                    <div className="py-5 flex-1 flex items-center">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activePlane.id}
                          initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(6px)' }}
                          animate={{ opacity: 1, transform: 'translateY(0px)' }}
                          exit={reduceMotion ? undefined : { opacity: 0, transform: 'translateY(-6px)' }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 sm:p-5 font-mono text-xs sm:text-[13px] space-y-2.5 overflow-x-auto"
                        >
                          {activePlane.lines.map((row) => (
                            <div key={row.key} className="flex items-baseline gap-3 leading-relaxed">
                              <span className="text-[var(--text-muted)] shrink-0 w-32 sm:w-36">{row.key}</span>
                              <span
                                className={
                                  row.accent
                                    ? 'text-[var(--brand-accent)] font-medium break-all'
                                    : 'text-[var(--text-primary)] break-all'
                                }
                              >
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
                      <span>Switch between browser sandbox and Docker Engine inside the console.</span>
                      <button
                        type="button"
                        onClick={handleLaunchSandbox}
                        className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:text-[var(--brand-accent)] transition-colors cursor-pointer shrink-0"
                      >
                        <span>Try live</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Section 4: Asymmetric Double-Bezel Security & Engineering Bento */}
        <section id="security" className="scroll-mt-24 border-b border-[var(--border-subtle)] py-24 lg:py-32">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-6 space-y-12 text-left">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="max-w-2xl space-y-3"
            >
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                03 / Production Hardening
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text-primary)]">
                Engineered for auditability, not demo smoke.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Wide Lead Card: Zero-Trust REST Gateway + Visual Middleware Chain */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
                className="lg:col-span-7 bezel-outer"
              >
                <div className="bezel-inner bezel-card-hover p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                        <Shield className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">GATEWAY / AUTH</span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                      Zero-Trust REST Gateway
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[54ch]">
                      Every API route sits behind sliding-window rate limits, Helmet security headers, strict 100 KB
                      JSON body bounds, and JWT expiration verification.
                    </p>
                  </div>

                  {/* Miniature Middleware Pipeline Visual */}
                  <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      {PIPELINE_STEPS.map((step, idx) => (
                        <React.Fragment key={step}>
                          <span
                            className={`px-2.5 py-1 rounded-md border ${
                              idx === PIPELINE_STEPS.length - 1
                                ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)]/40 text-[var(--brand-accent)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {step}
                          </span>
                          {idx < PIPELINE_STEPS.length - 1 && (
                            <span className="text-[var(--text-muted)]" aria-hidden="true">
                              -&gt;
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Compact Card: Command & SSRF Containment */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.06, ease: EASE_OUT }}
                className="lg:col-span-5 bezel-outer"
              >
                <div className="bezel-inner bezel-card-hover p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)]">
                        <Lock className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">EGRESS / EXEC</span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                      Command &amp; SSRF Containment
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      Parameterized <code className="font-mono text-xs text-[var(--text-primary)]">execFile</code>{' '}
                      data-plane calls eliminate shell injection, while RFC1918 and link-local hosts are blocked on
                      legacy REST probes.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between font-mono text-xs">
                    <span className="text-[var(--text-muted)]">CLI Execution</span>
                    <span className="text-[var(--status-ok)]">Read-only allowlist</span>
                  </div>
                </div>
              </motion.div>

              {/* Compact Card: Dual-Mode Execution */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT }}
                className="lg:col-span-5 bezel-outer"
              >
                <div className="bezel-inner bezel-card-hover p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)]">
                        <Server className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">VIM / RUNTIME</span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                      Zero-Setup Sandbox &amp; Docker VIM
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      Evaluate full lifecycle workflows in the browser sandbox with zero local setup, or switch to a
                      live Docker Engine socket with validated image names.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between font-mono text-xs">
                    <span className="text-[var(--text-muted)]">Container Validation</span>
                    <span className="text-[var(--text-primary)]">Strict regex + URI safe</span>
                  </div>
                </div>
              </motion.div>

              {/* Wide Card: Unified Operational State */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.14, ease: EASE_OUT }}
                className="lg:col-span-7 bezel-outer"
              >
                <div className="bezel-inner bezel-card-hover p-6 sm:p-7 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                        <Cpu className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">STATE / TELEMETRY</span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                      Synchronized Multi-View Orchestration Store
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[56ch]">
                      Every deployment, scaling mutation, and failover event propagates instantly across Overview KPIs,
                      interactive ReactFlow Topology, dual-axis Mbps/utilization Monitoring, and Operations logs.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-subtle)] font-mono text-xs">
                    <div>
                      <span className="text-[var(--text-muted)] block">Topology</span>
                      <span className="text-[var(--text-primary)]">ReactFlow</span>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)] block">Telemetry</span>
                      <span className="text-[var(--text-primary)]">Dual-axis Mbps</span>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)] block">Provisioning</span>
                      <span className="text-[var(--text-primary)]">Live leases</span>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)] block">Appearance</span>
                      <span className="text-[var(--text-primary)]">Dark + Light</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Section 5: Editorial Closing Callout */}
        <section className="py-24 lg:py-28">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-6">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(18px)' }}
              whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="bezel-outer"
            >
              <div className="bezel-inner ops-grid-bg p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-left">
                <div className="space-y-3 max-w-xl">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    04 / Ready to Operate
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text-primary)]">
                    Open the live orchestration console in one click.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                    Launch instantly in browser sandbox mode with pre-provisioned VNFs, or sign in with gateway
                    credentials.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={handleLaunchSandbox}
                    className="cta-pill group pl-5 pr-1.5 py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-95 text-sm font-medium inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
                  >
                    <span>Launch Sandbox</span>
                    <span className="cta-pill-icon w-8 h-8 rounded-full bg-[var(--bg-canvas)]/12 flex items-center justify-center">
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignIn}
                    className="btn-press px-5 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-sm font-medium text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                  >
                    {token ? 'Open console' : 'Sign in'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Architectural Multi-Column Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[var(--text-secondary)]">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2.5">
              <Network className="w-4 h-4 text-[var(--brand-accent)]" strokeWidth={1.75} />
              <span className="font-semibold text-sm text-[var(--text-primary)]">Atomic NFV</span>
            </div>
            <p className="text-[var(--text-muted)]">MIT License, 2026 Ramius_arch</p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('preview')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Failover
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('architecture')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Planes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('security')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Security
            </button>
            <a
              href="https://github.com/Ramius-arch/Network-Function-Virtualization---NFV--Orchestration-Tool"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
            >
              <span>GitHub</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
