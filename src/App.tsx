import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Briefcase,
  Check,
  Cloud,
  Code2,
  Download,
  FileSearch,
  Github,
  KeyRound,
  LayoutGrid,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessagesSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  type LucideIcon,
  X,
} from 'lucide-react'
import ChatbotWidget from './components/ChatbotWidget'
import HoloStage, { canRenderHologram } from './components/holo/HoloStage'
import SEO from './components/SEO'
import { RESUME_FILENAME, RESUME_PATH, SITE_EMAIL } from './config/site'

type Icon = LucideIcon

const selectedSystems = [
  {
    number: '01',
    category: 'AI Chief of Staff',
    title: 'Kyara Chief of Staff',
    description:
      'A governed AI Chief of Staff for managers that explains team signals, prepares coaching and 1:1 actions, and turns approved decisions into reliable goal and task workflows.',
    outcomes: [
      '16 versioned specialist agents with evidence and tool allowlists',
      'Code-enforced tenant, role, team, privacy, and sensitive-HR safeguards',
      'Exact-draft approval, idempotent writes, reviewer fallback, and a 177-case safety evaluation',
    ],
    stack: ['Python', 'LangGraph', 'MCP', 'FastAPI', 'Redis', 'Promptfoo', 'Azure OpenAI'],
    featured: true,
  },
  {
    number: '02',
    category: 'Conversational intelligence',
    title: 'Kyara AI Platform',
    description:
      'A production AI assistant that connects policy knowledge, employee intelligence, and analytics through evaluated conversational routing—not just a chat box.',
    outcomes: [
      'RAG policy search and multi-turn FAQ orchestration',
      'Voice interaction, intent recognition, and feedback loops',
      'Production retries, observability, and evaluation coverage',
    ],
    stack: ['Python', 'FastAPI', 'LangChain', 'ChromaDB', 'React', 'Azure'],
  },
  {
    number: '03',
    category: 'Personal AI product',
    title: 'Tiknod — Safe SEO Delivery',
    description:
      'A local-first AI-assisted delivery platform that moves SEO and accessibility changes from evidence to client approval, deployment, public verification, reporting, and safe rollback across multiple web stacks.',
    outcomes: [
      'The AI drafts and checks; only authorised people can send, approve, publish, or roll back',
      'Version hashes, conflict checks, idempotency, read-back verification, receipts, and append-only audit history',
      'Tenant isolation and SSRF, DNS-rebinding, redirect, credential, and emergency stop controls',
    ],
    stack: ['Python', 'FastAPI', 'Ollama', 'PostgreSQL', 'WordPress', 'Next.js', 'React', 'Git'],
  },
  {
    number: '04',
    category: 'Enterprise data product',
    title: 'Survey Intelligence',
    description:
      'A connected insight layer for qualitative themes, scorecards, heatmaps, demographic comparison, action planning, and stakeholder-ready exports.',
    outcomes: ['LLM concurrency controls', 'Comparative sentiment views', 'Heatmap and PowerPoint delivery'],
    stack: ['Node.js', 'Fastify', 'Python', 'React', 'MySQL'],
  },
  {
    number: '05',
    category: 'Platform engineering',
    title: 'Enterprise Access & Operations',
    description:
      'Identity, cloud, messaging, administration, and compliance systems that let AI products work inside real enterprise boundaries.',
    outcomes: ['SSO and SAML across client tenants', 'Zero-downtime cloud migration', 'SOC 2, CyberCube, and VPAT readiness'],
    stack: ['Azure', 'Docker', 'SAML', 'Teams', 'CI/CD', 'Nginx'],
  },
  {
    number: '06',
    category: 'Production machine learning',
    title: 'Attrition Prediction',
    description:
      'An early-warning model that turns engineered employee signals into explainable retention risk, supported by disciplined data controls.',
    outcomes: ['122 engineered features', '83.48% model accuracy', '82% recall for at-risk employees'],
    stack: ['Python', 'CatBoost', 'Feature Engineering', 'MLOps'],
  },
]

const career = [
  {
    period: 'Mar 2026—Present',
    role: 'AI/ML Engineer',
    company: 'W.E. Matter',
    summary:
      'Building Kyara Chief of Staff, governed multi-agent workflows, production RAG, AI safeguards, evaluations, and enterprise integrations.',
  },
  {
    period: 'Apr 2023—Feb 2026',
    role: 'Tech Lead',
    company: 'W.E. Matter',
    summary:
      'Led enterprise SaaS, cloud infrastructure, client integrations, security, compliance, and engineering delivery across a multi-product platform.',
  },
  {
    period: 'Feb 2022—Mar 2023',
    role: 'Software Engineer — Full Stack & DevOps',
    company: 'BizPilot.in',
    summary:
      'Led the V2 platform rebuild, financial automation, deployment pipelines, and production infrastructure on AWS.',
  },
  {
    period: 'Sep 2021—Feb 2022',
    role: 'Software Engineer — Cloud Migration',
    company: 'Raykor Technologies',
    summary:
      'Migrated systems serving 50,000+ users from Azure to GCP with zero downtime and built secure Hapi.js APIs.',
  },
  {
    period: 'Aug 2019—Aug 2021',
    role: 'Software Engineer — Platform & ML',
    company: 'Nexsales Corporation',
    summary:
      'Built a Vue.js dialer platform, TensorFlow text-classification pipelines, and the underlying GCP infrastructure.',
  },
]

const skillGroups: { icon: Icon; title: string; description: string; items: string[] }[] = [
  {
    icon: Sparkles,
    title: 'AI systems',
    description: 'Retrieval, orchestration, evaluation, and applied machine learning.',
    items: ['RAG', 'LangGraph', 'MCP', 'LangChain', 'Promptfoo', 'ChromaDB', 'NLP', 'MLflow'],
  },
  {
    icon: Code2,
    title: 'Product engineering',
    description: 'End-to-end application delivery across APIs and interfaces.',
    items: ['Python', 'FastAPI', 'Node.js', 'TypeScript', 'Fastify', 'React', 'Vue.js', 'WebSockets'],
  },
  {
    icon: Cloud,
    title: 'Cloud & platform',
    description: 'Reliable delivery across the infrastructure underneath the product.',
    items: ['Azure', 'AWS', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Nginx', 'Linux'],
  },
  {
    icon: ShieldCheck,
    title: 'AI security & enterprise delivery',
    description: 'The safeguards, identity, security, and governance details real adoption depends on.',
    items: ['AI Safety', 'Human Approval', 'RBAC', 'Tenant Isolation', 'Audit Trails', 'SSRF Defence', 'SSO', 'SAML', 'SOC 2', 'VAPT'],
  },
]

const navItems = [
  { label: 'Systems', href: '#work' },
  { label: 'Experience', href: '#experience' },
  { label: 'Stack', href: '#stack' },
  { label: 'Contact', href: '#contact' },
]

const systemIcons: Record<string, Icon> = {
  'Kyara Chief of Staff': BrainCircuit,
  'Kyara AI Platform': MessagesSquare,
  'Tiknod — Safe SEO Delivery': FileSearch,
  'Survey Intelligence': BarChart3,
  'Enterprise Access & Operations': KeyRound,
  'Attrition Prediction': TrendingUp,
}

const proofPoints = [
  { value: 7, suffix: ' yrs', label: 'building production systems' },
  { value: 16, suffix: '', label: 'versioned specialist agents in Kyara' },
  { value: 177, suffix: '', label: 'safety evaluation cases' },
  { value: 50000, suffix: '+', label: 'users migrated with zero downtime' },
]

const marqueeItems = [
  'LangGraph', 'MCP', 'FastAPI', 'Azure OpenAI', 'RAG', 'Promptfoo', 'React', 'TypeScript',
  'Kubernetes', 'Docker', 'ChromaDB', 'Redis', 'PostgreSQL', 'SAML / SSO', 'SOC 2', 'CatBoost',
]

/** Scroll reveal, pointer-tracked card light, and the section currently in view. */
function usePageMotion() {
  const [active, setActive] = useState('')

  useEffect(() => {
    const root = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cleanups: (() => void)[] = []

    if (!reduced && 'IntersectionObserver' in window) {
      root.classList.add('reveal-ready')
      const reveal = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            entry.target.classList.add('is-in')
            reveal.unobserve(entry.target)
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      )
      document.querySelectorAll('[data-reveal]').forEach((element) => reveal.observe(element))
      cleanups.push(() => {
        reveal.disconnect()
        root.classList.remove('reveal-ready')
      })
    }

    if ('IntersectionObserver' in window) {
      const sections = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActive(`#${entry.target.id}`)
          }
        },
        { rootMargin: '-45% 0px -50% 0px' },
      )
      document.querySelectorAll('main section[id]').forEach((section) => sections.observe(section))
      cleanups.push(() => sections.disconnect())
    }

    const trackPointer = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('.spot')
      if (!card) return
      const box = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - box.left}px`)
      card.style.setProperty('--my', `${event.clientY - box.top}px`)
    }
    document.addEventListener('pointermove', trackPointer, { passive: true })
    cleanups.push(() => document.removeEventListener('pointermove', trackPointer))

    return () => cleanups.forEach((cleanup) => cleanup())
  }, [])

  return active
}

function Header({ active }: { active: string }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''} ${open ? 'site-header--open' : ''}`}>
      <div className="page-shell nav-shell">
        <a className="brand" href="#top" aria-label="Manish Ukirade — back to top">
          <span className="brand-mark" aria-hidden="true">MU</span>
          <span className="brand-copy"><strong>Manish Ukirade</strong><small>AI systems, guided by purpose.</small></span>
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href} aria-current={active === item.href ? 'true' : undefined}>{item.label}</a>
          ))}
        </nav>

        <div className="nav-actions">
          <a className="btn btn--ghost" href={RESUME_PATH} download={RESUME_FILENAME} aria-label="Download resume">
            <Download size={16} aria-hidden /><span>Resume</span>
          </a>
          <button
            className="menu-button"
            type="button"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mobile-nav" id="mobile-navigation" aria-label="Mobile navigation">
          {navItems.map((item) => <a key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}
          <a href={RESUME_PATH} download={RESUME_FILENAME} onClick={() => setOpen(false)}>Download resume</a>
        </nav>
      )}
    </header>
  )
}

function SectionIntro({ title, copy, wide = false }: { title: string; copy: string; wide?: boolean }) {
  return (
    <div className={`section-intro ${wide ? 'section-intro--wide' : ''}`} data-reveal>
      <h2>{title}</h2>
      <p>{copy}</p>
    </div>
  )
}

function CountUp({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(to)

  useEffect(() => {
    const node = ref.current
    if (!node || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    setValue(0)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const progress = Math.min((now - start) / 1600, 1)
          setValue(Math.round(to * (1 - Math.pow(2, -10 * progress)) * (progress === 1 ? 1 : 1.001)))
          if (progress < 1) frame = requestAnimationFrame(tick)
          else setValue(to)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      setValue(to)
    }
  }, [to])

  return <span ref={ref}>{Math.min(value, to).toLocaleString('en-IN')}{suffix}</span>
}

function ProofBand() {
  return (
    <section className="proof" aria-label="Career in numbers">
      <div className="page-shell">
        <dl className="proof__stats glass" data-reveal>
          {proofPoints.map((point) => (
            <div key={point.label}>
              <dt>{point.label}</dt>
              <dd><CountUp to={point.value} suffix={point.suffix} /></dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="marquee" aria-label="Technologies used across these systems">
        <ul className="marquee__track">
          {[...marqueeItems, ...marqueeItems].map((item, index) => (
            <li key={`${item}-${index}`} aria-hidden={index >= marqueeItems.length}><i aria-hidden="true" />{item}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Kyara as a hub coordinating its 16 specialist agents through two control gates. */
function AgentOrbit() {
  const ring = (count: number, radius: number, offset = 0) =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + offset
      return { x: 210 + Math.cos(angle) * radius, y: 180 + Math.sin(angle) * radius }
    })
  const inner = ring(6, 78)
  const outer = ring(10, 138, 0.3)

  return (
    <svg className="orbit" viewBox="0 0 420 360" role="img" aria-label="Diagram: Kyara coordinating 16 specialist agents behind privacy and approval gates">
      <defs>
        <linearGradient id="orbit-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a70ff" />
          <stop offset="0.5" stopColor="#38d9ff" />
          <stop offset="1" stopColor="#c6ff3d" />
        </linearGradient>
        <radialGradient id="orbit-core">
          <stop offset="0" stopColor="#38d9ff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#38d9ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="210" cy="180" r="170" fill="url(#orbit-core)" opacity="0.5" />
      <circle className="orbit__ring" cx="210" cy="180" r="78" />
      <circle className="orbit__ring orbit__ring--dashed" cx="210" cy="180" r="138" />
      <g className="orbit__spin">
        {inner.map((node, index) => <line key={`l${index}`} className="orbit__spoke" x1="210" y1="180" x2={node.x} y2={node.y} />)}
        {inner.map((node, index) => <circle key={`n${index}`} className="orbit__node" cx={node.x} cy={node.y} r="6" />)}
      </g>
      <g className="orbit__spin orbit__spin--reverse">
        {outer.map((node, index) => <circle key={`o${index}`} className="orbit__node orbit__node--outer" cx={node.x} cy={node.y} r="4.5" />)}
      </g>
      <rect x="170" y="140" width="80" height="80" rx="22" fill="#070910" stroke="url(#orbit-grad)" strokeWidth="2" />
      <text className="orbit__core-label" x="210" y="186" textAnchor="middle">Kyara</text>
      <g className="orbit__chip"><rect x="14" y="24" width="112" height="28" rx="8" /><text x="70" y="42" textAnchor="middle">privacy gate</text></g>
      <g className="orbit__chip"><rect x="286" y="308" width="124" height="28" rx="8" /><text x="348" y="326" textAnchor="middle">human approval</text></g>
    </svg>
  )
}

// The assistant needs its proxy: always on in dev (Vite proxies /api), in production only when the proxy URL is configured.
const CHAT_ENABLED = import.meta.env.DEV || Boolean(import.meta.env.VITE_CHAT_API_URL)

function App() {
  const active = usePageMotion()
  const [chatOpen, setChatOpen] = useState(false)
  const [hologram] = useState(canRenderHologram)

  return (
    <>
      <SEO />
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="scroll-progress" aria-hidden="true" />
      <Header active={active} />

      <main id="main">
        <section className="hero" id="top">
          <div className="hero-aurora" aria-hidden="true"><i /><i /></div>
          <div className={`page-shell hero-grid ${hologram ? 'hero-grid--holo' : 'hero-grid--solo'}`}>
            <div className="hero-copy">
              <h1 data-reveal>Engineering intelligent systems for the <em>next horizon.</em></h1>
              <p className="hero-lede" data-reveal style={{ '--d': 1 } as React.CSSProperties}>
                From raw signal to governed agentic decisions to enterprise scale—I build AI products that move beyond prototypes and operate in the real world.
              </p>
              <div className="hero-actions" data-reveal style={{ '--d': 2 } as React.CSSProperties}>
                <a className="btn btn--primary" href="#work">Explore selected systems <ArrowRight size={17} aria-hidden /></a>
                <a className="btn btn--ghost" href={RESUME_PATH} download={RESUME_FILENAME}><Download size={17} aria-hidden /> Download resume</a>
              </div>
              <div data-reveal style={{ '--d': 3 } as React.CSSProperties}>
                <div className="hero-meta" aria-label="Focus areas">
                  <span className="tag">AI systems</span>
                  <span className="tag">Full-stack</span>
                  <span className="tag">Cloud</span>
                </div>
                <p className="hero-proof"><strong>7 years</strong> evolving ideas across the intelligence layer, product surface, and platform underneath.</p>
                <p className="hero-dedication"><Star size={14} fill="currentColor" aria-hidden /><span>A quiet tribute to my daughter—my guiding star and brightest reason to keep building forward.</span></p>
              </div>
            </div>
            {hologram && <HoloStage />}
          </div>
        </section>

        <ProofBand />

        <section className="section" id="work">
          <div className="page-shell">
            <SectionIntro
              wide
              title="Systems with a reason to exist."
              copy="The best engineering combines product usefulness, technical depth, and the operational detail required to survive real enterprise environments."
            />

            <div className="systems-grid">
              {selectedSystems.map((project, index) => {
                const ProjectIcon = systemIcons[project.title] ?? Sparkles
                const tags = <div className="tag-row">{project.stack.map((item) => <span className="tag" key={item}>{item}</span>)}</div>
                const outcomes = (
                  <ul className="system-card__outcomes">
                    {project.outcomes.map((outcome) => <li key={outcome}><Check size={16} aria-hidden />{outcome}</li>)}
                  </ul>
                )

                if (project.featured) {
                  return (
                    <article className="system-card system-card--featured glass spot" key={project.title} data-reveal>
                      <span className="hud-corners" aria-hidden="true" />
                      <div className="featured__copy">
                        <p className="system-card__category mono"><span className="system-card__icon"><ProjectIcon size={18} aria-hidden /></span>{project.category}</p>
                        <h3>{project.title}</h3>
                        <p className="system-card__desc">{project.description}</p>
                        {tags}
                      </div>
                      <AgentOrbit />
                      {outcomes}
                    </article>
                  )
                }

                return (
                  <article
                    className="system-card glass spot"
                    key={project.title}
                    data-reveal
                    style={{ '--d': (index - 1) % 3 } as React.CSSProperties}
                  >
                    <span className="hud-corners" aria-hidden="true" />
                    <p className="system-card__category mono"><span className="system-card__icon"><ProjectIcon size={18} aria-hidden /></span>{project.category}</p>
                    <h3>{project.title}</h3>
                    <p className="system-card__desc">{project.description}</p>
                    {outcomes}
                    {tags}
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section className="section" id="experience">
          <div className="page-shell split">
            <div className="split__aside">
              <SectionIntro
                title="Technology evolves. So does the engineer."
                copy="Seven years of increasing scope across product engineering, ML, cloud migration, DevOps, enterprise delivery, and AI leadership."
              />
              <div className="scope-note glass" data-reveal>
                <Briefcase size={20} aria-hidden />
                <p><strong>Current scope</strong>Architecture, product delivery, infrastructure, security, compliance, and client integrations.</p>
              </div>
            </div>

            <ol className="timeline">
              {career.map((role) => (
                <li className="timeline-item glass spot" key={`${role.company}-${role.period}`} data-reveal>
                  <span className="timeline-item__node" aria-hidden="true" />
                  <p className="timeline-item__period mono">{role.period}</p>
                  <h3>{role.role}</h3>
                  <p className="timeline-item__company">{role.company}</p>
                  <p className="timeline-item__summary">{role.summary}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="stack">
          <div className="page-shell">
            <SectionIntro
              wide
              title="A stack built across layers—not silos."
              copy="I work across the intelligence layer, product experience, platform, and enterprise controls—because production problems rarely stay inside one box."
            />
            <div className="layers glass" data-reveal>
              {skillGroups.map((group) => (
                <article className="layer" key={group.title}>
                  <div>
                    <div className="layer__title"><span className="layer__icon"><group.icon size={20} aria-hidden /></span><h3>{group.title}</h3></div>
                    <p className="layer__desc">{group.description}</p>
                  </div>
                  <div className="tag-row">{group.items.map((item) => <span className="tag" key={item}>{item}</span>)}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="contact">
          <div className="page-shell">
            <div className="contact-panel glass glow-border" data-reveal>
              <div>
                <h2>Ready to move an intelligent product into production?</h2>
                <p className="contact-panel__copy">Let’s talk about AI platforms, full-stack product delivery, cloud modernisation, or enterprise engineering leadership.</p>
                <p className="contact-panel__starline mono"><Star size={13} fill="currentColor" aria-hidden /> Built for the future. Guided by purpose.</p>
              </div>
              <div className="contact-actions">
                <div className="contact-actions__buttons">
                  <a className="btn btn--primary" href={`mailto:${SITE_EMAIL}`}><Mail size={17} aria-hidden /> Email Manish</a>
                  <a className="btn btn--ghost" href={RESUME_PATH} download={RESUME_FILENAME}><Download size={17} aria-hidden /> Resume</a>
                </div>
                <div className="social-links" aria-label="Professional profiles">
                  <a href="https://www.linkedin.com/in/manish-ukirade-13b866124/" target="_blank" rel="noreferrer"><Linkedin size={18} aria-hidden /><span>LinkedIn</span><ArrowUpRight size={15} aria-hidden /></a>
                  <a href="https://github.com/manishukirade" target="_blank" rel="noreferrer"><Github size={18} aria-hidden /><span>GitHub</span><ArrowUpRight size={15} aria-hidden /></a>
                  <a href="tel:+918691983106"><Phone size={18} aria-hidden /><span>+91 86919 83106</span><ArrowUpRight size={15} aria-hidden /></a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p className="footer-wordmark" aria-hidden="true">Manish Ukirade</p>
        <div className="page-shell footer-inner">
          <div><strong>Manish Ukirade</strong><span>Senior AI & Full-Stack Engineer</span></div>
          <p className="footer-star"><Star size={13} fill="currentColor" aria-hidden /> Guiding star</p>
          <p><MapPin size={14} aria-hidden /> Thane, India</p>
          <a href="#top">Back to top <ArrowUpRight size={14} aria-hidden /></a>
        </div>
      </footer>

      {!chatOpen && (
        <nav className="dock" aria-label="Quick actions">
          {CHAT_ENABLED && (
            <button className="dock__ask" type="button" onClick={() => setChatOpen(true)}>
              <span className="dock__spark" aria-hidden="true"><Sparkles size={16} /></span>Ask AI
            </button>
          )}
          <a href="#work" aria-label="Systems"><LayoutGrid size={16} aria-hidden /><span>Systems</span></a>
          <a href="#experience" aria-label="Experience"><Briefcase size={16} aria-hidden /><span>Experience</span></a>
          <a href={RESUME_PATH} download={RESUME_FILENAME} aria-label="Download resume"><Download size={16} aria-hidden /><span>Resume</span></a>
        </nav>
      )}

      {CHAT_ENABLED && <ChatbotWidget hideLauncher isOpen={chatOpen} onToggle={() => setChatOpen((value) => !value)} />}
    </>
  )
}

export default App
