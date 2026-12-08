// src/components/FeatureShowcase.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Users,
  CalendarDays,
  BedDouble,
  Stethoscope,
  Microscope,
  Pill,
  Boxes,
  FileSearch,
  FileCheck2,
  Wallet,
  Network,
  BarChart3,
  Headset,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  CheckCircle2,
} from "lucide-react";
import FeatureBackdrop from "./FeaturesSection";
import "./FeatureShowcase.css";

const DURATION = 5500; // ms per slide

/**
 * Slide data. The order matches the Phaser effects (fx0..fx12) in FeatureScene.js.
 *
 * - Descriptions for the first six modules are copied from your existing Home.jsx.
 * - Descriptions marked TODO are placeholders: replace them with your real copy.
 * - `bullets` (string[]) and `plans` (string[], e.g. ["SPARK","VOLT","THUNDER"]) are optional.
 *   They render only when provided, so paste your existing values here.
 */
export const showcaseModules = [
  {
    title: "Patient management",
    description: "A complete patient journey, from first registration to every visit, record and follow-up.",
    icon: Users,
    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "OPD & appointments",
    description: "Coordinate appointments, doctor schedules and consultation queues in one place.",
    icon: CalendarDays,
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "IPD & admissions",
    description: "Manage admissions, bed availability, patient transfers and discharge workflows.",
    icon: BedDouble,
    image: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "Clinical & nursing",
    description: "Connect doctors, nurses and care teams around a shared clinical workflow.", // TODO: replace
    icon: Stethoscope,
    bullets: [],
    plans: [],
  },
  {
    title: "Laboratory",
    description: "Follow investigations from test orders and sample collection through to verified reports.",
    icon: Microscope,
    image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "Pharmacy",
    description: "Connect prescriptions, medicine dispensing and stock visibility across the pharmacy.",
    icon: Pill,
    image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "AI inventory",
    description: "Forecast stock needs and keep supplies aligned with demand.", // TODO: replace
    icon: Boxes,
    bullets: [],
    plans: [],
  },
  {
    title: "Insurance & tariff mapping",
    description: "Map hospital services to insurer tariffs so billing starts from matched, consistent data.", // TODO: replace
    icon: FileSearch,
    bullets: [],
    plans: [],
  },
  {
    title: "Claims management",
    description: "Prepare, verify and track insurance claims through to settlement.", // TODO: replace
    icon: FileCheck2,
    bullets: [],
    plans: [],
  },
  {
    title: "Billing & finance",
    description: "Bring patient billing, invoices, payments and financial activity into a clear workflow.",
    icon: Wallet,
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1100&q=85",
    bullets: [],
    plans: [],
  },
  {
    title: "HR & administration",
    description: "Organise staff, roles and administrative operations across the hospital.", // TODO: replace
    icon: Network,
    bullets: [],
    plans: [],
  },
  {
    title: "Reports & analytics",
    description: "Turn operational and clinical activity into clear, shareable reports.", // TODO: replace
    icon: BarChart3,
    bullets: [],
    plans: [],
  },
  {
    title: "24/7 customer support",
    description: "Reach the Stackenzo team whenever your hospital needs help.", // TODO: replace
    icon: Headset,
    bullets: [],
    plans: [],
  },
];

const pad = (n) => String(n).padStart(2, "0");

export default function FeatureShowcase({ modules = showcaseModules, banner = null }) {
  const count = modules.length;
  const [slide, setSlide] = useState({ i: 0, dir: 1 });
  const [userPaused, setUserPaused] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [hover, setHover] = useState(false);
  const [inView, setInView] = useState(true);

  const rootRef = useRef(null);
  const frameRef = useRef(null);
  const barRef = useRef(null);
  const elapsed = useRef(0);

  const running = !userPaused && !hover && inView;

  const go = useCallback(
    (target, dir) => {
      elapsed.current = 0;
      setSlide((s) => {
        const raw = typeof target === "function" ? target(s.i) : target;
        const i = ((raw % count) + count) % count;
        return { i, dir: dir ?? (raw >= s.i ? 1 : -1) };
      });
    },
    [count]
  );

  // Auto-advance + progress bar. The bar is updated via the DOM (no React re-render per frame).
  useEffect(() => {
    if (!running) return undefined;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      elapsed.current += now - last;
      last = now;
      const p = Math.min(elapsed.current / DURATION, 1);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (p >= 1) go((i) => i + 1, 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, go]);

  useEffect(() => {
    if (barRef.current) barRef.current.style.transform = "scaleX(0)";
  }, [slide.i]);

  // Pause the timer when the showcase is off-screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Image parallax (CSS variables, no re-render).
  const onMove = (e) => {
    const el = frameRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", `${((e.clientX - r.left) / r.width - 0.5) * -16}px`);
    el.style.setProperty("--py", `${((e.clientY - r.top) / r.height - 0.5) * -12}px`);
  };
  const onLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0px");
    el.style.setProperty("--py", "0px");
  };

  const m = modules[slide.i];
  const Icon = m.icon;
  const dirClass = slide.dir > 0 ? "from-right" : "from-left";

  return (
    <section
      id="modules"
      className="fs"
      ref={rootRef}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-roledescription="carousel"
      aria-label="Stackenzo HMS modules"
    >
      <FeatureBackdrop rootRef={rootRef} focusRef={frameRef} index={slide.i} />

      <div className="hms-container fs-inner">
        <div className="fs-head">
          <div className="section-label">
            <span />
            Module showcase
          </div>
          <h2>Explore every module</h2>
        </div>

        <div className="fs-stage">
          <div className="fs-copy" aria-live="polite">
            <div className="fs-counter">
              <span key={slide.i} className="fs-num">
                {pad(slide.i + 1)}
              </span>
              <span className="fs-total">/ {pad(count)}</span>
            </div>

            <div key={slide.i} className={`fs-slide ${dirClass}`}>
              <span className="fs-icon">
                <Icon size={20} />
              </span>
              <h3>{m.title}</h3>
              <p>{m.description}</p>

              {m.bullets && m.bullets.length > 0 && (
                <ul className="fs-bullets">
                  {m.bullets.map((b) => (
                    <li key={b}>
                      <CheckCircle2 size={15} />
                      {b}
                    </li>
                  ))}
                </ul>
              )}

              {m.plans && m.plans.length > 0 && (
                <div className="fs-plans">
                  <span>Available in</span>
                  {m.plans.map((p) => (
                    <b key={p}>{p}</b>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="fs-frame" ref={frameRef} onMouseMove={onMove} onMouseLeave={onLeave}>
            <div key={slide.i} className={`fs-media ${dirClass}`}>
              <div className="fs-parallax">
                {m.image ? (
                  <img className="fs-img" src={m.image} alt={m.title} />
                ) : (
                  <div className="fs-fallback">
                    <Icon size={72} strokeWidth={1} />
                  </div>
                )}
              </div>
              <span className="fs-scan" />
            </div>
            <i className="fs-corner tl" />
            <i className="fs-corner tr" />
            <i className="fs-corner bl" />
            <i className="fs-corner br" />
          </div>
        </div>

        <div className="fs-controls">
          <div className="fs-buttons">
            <button type="button" className="fs-btn" onClick={() => go((i) => i - 1, -1)} aria-label="Previous module">
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="fs-btn"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? "Resume slideshow" : "Pause slideshow"}
            >
              {userPaused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button type="button" className="fs-btn" onClick={() => go((i) => i + 1, 1)} aria-label="Next module">
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="fs-progress" aria-hidden="true">
            <i ref={barRef} />
          </div>

          <div className="fs-dots" role="tablist" aria-label="Choose a module">
            {modules.map((mod, k) => (
              <button
                key={mod.title}
                type="button"
                role="tab"
                aria-selected={k === slide.i}
                aria-label={mod.title}
                title={mod.title}
                className={`fs-dot${k === slide.i ? " active" : ""}`}
                onClick={() => go(k)}
              />
            ))}
          </div>
        </div>

        {banner}
      </div>
    </section>
  );
}