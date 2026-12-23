
import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  CalendarDays,
  ClipboardList,
  HeartPulse,
  Microscope,
  Pill,
  ShieldCheck,
  Stethoscope,
  BedDouble,
  Wallet,
  Users,
  Menu,
  X,
  CheckCircle2,
  Play,
} from "lucide-react";
import PhaserBackground from "./components/PhaserBackground";

import FeaturesSection from "./components/FeaturesSection";
import ThemeCustomizer from "./components/ThemeCustomizer";
const features = [
  {
    number: "01",
    title: "Patient management",
    description:
      "A complete patient journey, from first registration to every visit, record and follow-up.",
    icon: Users,
    image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1100&q=85",
  },
  {
    number: "02",
    title: "OPD & appointments",
    description:
      "Coordinate appointments, doctor schedules and consultation queues in one place.",
    icon: CalendarDays,
    image:
      "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=1100&q=85",
  },
  {
    number: "03",
    title: "IPD & ward operations",
    description:
      "Manage admissions, bed availability, patient transfers and discharge workflows.",
    icon: BedDouble,
    image:
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1100&q=85",
  },
  {
    number: "04",
    title: "Laboratory",
    description:
      "Follow investigations from test orders and sample collection through to verified reports.",
    icon: Microscope,
    image:
      "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1100&q=85",
  },
  {
    number: "05",
    title: "Pharmacy & inventory",
    description:
      "Connect prescriptions, medicine dispensing and stock visibility across the pharmacy.",
    icon: Pill,
    image:
      "https://images.unsplash.com/photo-1585435557343-3b092031a831?auto=format&fit=crop&w=1100&q=85",
  },
  {
    number: "06",
    title: "Billing & finance",
    description:
      "Bring patient billing, invoices, payments and financial activity into a clear workflow.",
    icon: Wallet,
    image:
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1100&q=85",
  },
];

const workflow = [
  ["01", "Register", "Create a unified patient record"],
  ["02", "Consult", "Connect doctors and clinical teams"],
  ["03", "Investigate", "Coordinate diagnostics and reports"],
  ["04", "Treat", "Manage care, pharmacy and procedures"],
  ["05", "Bill & discharge", "Close the journey with clarity"],
];

function BrandMark() {
  return (
    <a href="#home" className="brand" aria-label="Stackenzo HMS home">
      <span className="brand-symbol">
        <Activity size={22} strokeWidth={2.5} />
      </span>
      <span className="brand-wordmark">
        <strong>stackenzo</strong>
        <span>HOSPITAL MANAGEMENT</span>
      </span>
    </a>
  );
}

function DashboardPreview() {
  return (
    <div className="dashboard-shell">
      <div className="dashboard-topbar">
        <div className="dashboard-brand">
          <span className="mini-mark"><Activity size={13} /></span>
          <span>Stackenzo <b>HMS</b></span>
        </div>
        <div className="dashboard-top-actions">
          <span className="live-dot" />
          <span>Overview</span>
          <span className="avatar">AD</span>
        </div>
      </div>

      <div className="dashboard-body">
        <aside className="dashboard-sidebar">
          <div className="sidebar-active"><Activity size={14} /> Overview</div>
          <div><Users size={14} /> Patients</div>
          <div><CalendarDays size={14} /> Appointments</div>
          <div><Stethoscope size={14} /> Doctors</div>
          <div><BedDouble size={14} /> Admissions</div>
          <div><ClipboardList size={14} /> Reports</div>
        </aside>

        <div className="dashboard-content">
          <div className="dashboard-heading">
            <div>
              <span className="eyebrow">HOSPITAL OVERVIEW</span>
              <h3>Good morning, Admin</h3>
              <p>Here's what's happening today.</p>
            </div>
            <span className="date-chip">Today · Overview</span>
          </div>

          <div className="metric-grid">
            <div className="metric-card">
              <span>Registered patients</span>
              <strong>1,284</strong>
              <small className="metric-positive">Patient records</small>
            </div>
            <div className="metric-card">
              <span>Appointments</span>
              <strong>48</strong>
              <small>Scheduled today</small>
            </div>
            <div className="metric-card">
              <span>Bed occupancy</span>
              <strong>76%</strong>
              <small>Ward overview</small>
            </div>
          </div>

          <div className="dashboard-lower">
            <div className="chart-card">
              <div className="chart-title">
                <div><b>Patient activity</b><span>Visit overview</span></div>
                <span className="chart-period">This week</span>
              </div>
              <div className="chart">
                {[35, 54, 43, 72, 57, 86, 66, 92, 61, 76, 53, 83].map((h, i) => (
                  <span key={i} style={{ height: `${h}%` }} />
                ))}
              </div>
              <div className="chart-labels">
                <span>Mon</span><span>Tue</span><span>Wed</span>
                <span>Thu</span><span>Fri</span><span>Sat</span>
              </div>
            </div>

            <div className="activity-card">
              <b>Department snapshot</b>
              <div className="department-row">
                <span className="department-icon blue"><HeartPulse size={13} /></span>
                <span>Cardiology</span><strong>18</strong>
              </div>
              <div className="department-row">
                <span className="department-icon teal"><Stethoscope size={13} /></span>
                <span>General</span><strong>14</strong>
              </div>
              <div className="department-row">
                <span className="department-icon violet"><Microscope size={13} /></span>
                <span>Diagnostics</span><strong>09</strong>
              </div>
            </div>
          </div>
          <p className="preview-note">Illustrative interface preview · Sample data</p>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="section-label">
      <span />{children}
    </div>
  );
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <main className="hms-home" id="home">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');

        .hms-home {
          --navy: #102b43;
          --teal: #168b91;
          --teal-dark: #0f7078;
          --ink: #183247;
          --muted: #6b7d8c;
          color: var(--ink);
          background: #fff;
          font-family: 'DM Sans', sans-serif;
          overflow: hidden;
        }

        .hms-home * { box-sizing: border-box; }
        .hms-home a { color: inherit; text-decoration: none; }
        .hms-container {
          width: min(1180px, calc(100% - 48px));
          margin: 0 auto;
        }

        .hms-header {
          height: 82px;
          display: flex;
          align-items: center;
          border-bottom: 1px solid #e2ebee;
          background: rgba(255,255,255,.94);
          position: relative;
          z-index: 5;
        }

        .hms-nav {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 28px;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          flex-shrink: 0;
        }

        .brand-symbol {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          color: white;
          background: var(--teal);
          border-radius: 12px 12px 12px 4px;
        }

        .brand-wordmark {
          display: flex;
          flex-direction: column;
          line-height: 1;
          gap: 5px;
        }

        .brand-wordmark strong {
          font: 800 21px 'Manrope', sans-serif;
          letter-spacing: -1px;
          color: var(--navy);
        }

        .brand-wordmark span {
          font-size: 8px;
          letter-spacing: 1.65px;
          color: #81919b;
          font-weight: 700;
        }

        .nav-links {
          display: flex;
          align-items: center;
          gap: 31px;
          color: #526675;
          font-size: 13px;
          font-weight: 600;
        }

        .nav-links a:hover { color: var(--teal-dark); }

        .nav-cta, .button-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 13px 19px;
          background: var(--navy);
          color: white !important;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 700;
          transition: .2s ease;
        }

        .nav-cta:hover, .button-primary:hover {
          background: var(--teal-dark);
          transform: translateY(-1px);
        }

        .mobile-menu {
          display: none;
          padding: 8px;
          border: 0;
          background: none;
          color: var(--navy);
          border-radius: 8px;
          cursor: pointer;
        }

        .mobile-menu:focus-visible {
          outline: 3px solid var(--hms-primary-swatch, #168b91);
          outline-offset: 2px;
        }

        .mobile-nav-panel {
          position: absolute;
          z-index: 20;
          top: calc(100% + 8px);
          right: 0;
          left: 0;
          display: grid;
          gap: 4px;
          padding: 8px;
          border: 1px solid var(--hms-border, #dce5e8);
          border-radius: var(--hms-radius, 12px);
          color: var(--hms-text, #183247);
          background: var(--hms-surface, #fff);
          box-shadow: 0 14px 35px var(--hms-shadow, rgb(12 35 48 / 18%));
          animation: mobile-nav-in .16s ease-out both;
        }

        .mobile-nav-panel a {
          display: flex;
          min-height: 42px;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 12px;
          border-radius: 8px;
          color: var(--hms-text, #183247);
          font-size: 13px;
          font-weight: 650;
        }

        .mobile-nav-panel a:hover,
        .mobile-nav-panel a:focus-visible {
          color: var(--hms-primary, #14777b);
          background: var(--hms-raised, #f1f5f9);
          outline: none;
        }

        .mobile-nav-panel .mobile-nav-demo {
          justify-content: center;
          margin-top: 4px;
          color: var(--hms-on-primary, #fff);
          background: var(--hms-primary, #14777b);
        }

        .mobile-nav-panel .mobile-nav-demo:hover,
        .mobile-nav-panel .mobile-nav-demo:focus-visible {
          color: var(--hms-on-primary, #fff);
          background: var(--hms-primary-hover, #105f63);
        }

        @keyframes mobile-nav-in {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .hero {
          position: relative;
          padding: 84px 0 76px;
          background:
            radial-gradient(ellipse at 83% 20%, #e7f4f2 0, transparent 34%),
            linear-gradient(180deg, #fbfdfd 0%, #fff 100%);
        }

        .hero-grid {
          display: grid;
          grid-template-columns: .91fr 1.09fr;
          align-items: center;
          gap: 48px;
        }

        .hero-copy { position: relative; z-index: 2; }

        .eyebrow-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 11px;
          border: 1px solid #d7e9e7;
          border-radius: 30px;
          color: #277d80;
          background: #f5fbfa;
          font-size: 10px;
          letter-spacing: 1.05px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .eyebrow-pill span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #36a6a0;
          box-shadow: 0 0 0 4px #dff2ef;
        }

        .hero h1 {
          font: 800 clamp(42px,5.3vw,67px)/1.08 'Manrope', sans-serif;
          letter-spacing: -3.3px;
          color: var(--navy);
          margin: 23px 0 20px;
          max-width: 570px;
        }

        .hero h1 em { color: var(--teal); font-style: normal; }

        .hero-copy > p {
          color: #687d8b;
          font-size: 16px;
          line-height: 1.8;
          max-width: 490px;
          margin: 0 0 29px;
        }

        .hero-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 13px;
        }

        .button-primary { padding: 15px 20px; }

        .button-secondary {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 14px 17px;
          color: var(--navy);
          font-size: 13px;
          font-weight: 700;
        }

        .button-secondary span {
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          border: 1px solid #dce7e9;
          border-radius: 50%;
        }

        .hero-trust {
          display: flex;
          align-items: center;
          gap: 17px;
          margin-top: 34px;
          color: #7a8c97;
          font-size: 11px;
        }

        .trust-item { display: flex; align-items: center; gap: 6px; }
        .trust-item svg { color: var(--teal); }

        .hero-visual {
          min-width: 0;
          position: relative;
          padding: 20px 0 25px 12px;
        }

        .hero-photo {
          position: absolute;
          width: 45%;
          height: 210px;
          right: -28px;
          top: -26px;
          border-radius: 14px;
          object-fit: cover;
          box-shadow: 0 18px 45px #173b5520;
        }

        .dashboard-shell {
          position: relative;
          z-index: 1;
          background: #fff;
          border: 1px solid #e4ecef;
          border-radius: 13px;
          box-shadow: 0 24px 70px rgba(20,55,73,.15);
          overflow: hidden;
          transform: perspective(1400px) rotateY(-4deg) rotateX(1deg);
        }

        .dashboard-topbar {
          height: 47px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 16px;
          border-bottom: 1px solid #edf1f3;
        }

        .dashboard-brand, .dashboard-top-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 10px;
          color: #536978;
        }

        .dashboard-brand {
          font-size: 11px;
          font-weight: 600;
          color: var(--navy);
        }

        .dashboard-brand b { color: var(--teal); }

        .mini-mark {
          display: grid;
          place-items: center;
          width: 23px;
          height: 23px;
          background: #e8f5f3;
          color: var(--teal);
          border-radius: 7px;
        }

        .dashboard-top-actions { gap: 7px; font-size: 9px; }

        .live-dot {
          width: 6px;
          height: 6px;
          background: #37a88a;
          border-radius: 50%;
        }

        .avatar {
          display: grid;
          place-items: center;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #e7f0f3;
          color: #416174;
          font-weight: 700;
          margin-left: 8px;
        }

        .dashboard-body {
          display: grid;
          grid-template-columns: 125px 1fr;
          min-height: 330px;
        }

        .dashboard-sidebar {
          padding: 17px 9px;
          background: #fbfcfd;
          border-right: 1px solid #edf1f3;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .dashboard-sidebar div {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 8px;
          border-radius: 5px;
          color: #7a8c97;
          font-size: 9px;
          white-space: nowrap;
        }

        .dashboard-sidebar .sidebar-active {
          background: #eaf5f4;
          color: #187c80;
          font-weight: 700;
        }

        .dashboard-content { padding: 19px 18px 10px; min-width: 0; }

        .dashboard-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          align-items: flex-start;
          margin-bottom: 16px;
        }

        .dashboard-heading .eyebrow {
          font-size: 7px;
          letter-spacing: 1.2px;
          color: #8ba0a9;
          font-weight: 700;
        }

        .dashboard-heading h3 {
          font: 700 17px 'Manrope', sans-serif;
          margin: 5px 0 3px;
          color: #203c50;
          letter-spacing: -.5px;
        }

        .dashboard-heading p { margin: 0; color: #91a0a9; font-size: 9px; }

        .date-chip, .chart-period {
          border: 1px solid #e7edef;
          padding: 6px 8px;
          border-radius: 5px;
          color: #82939c;
          font-size: 8px;
          white-space: nowrap;
        }

        .metric-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 9px; }

        .metric-card {
          border: 1px solid #eaf0f2;
          border-radius: 7px;
          padding: 11px 10px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .metric-card span { color: #81929c; font-size: 8px; }
        .metric-card strong { color: #193b50; font: 800 21px 'Manrope', sans-serif; }
        .metric-card small { font-size: 7px; color: #91a0a8; }
        .metric-card .metric-positive { color: #2a9b7d; }

        .dashboard-lower {
          display: grid;
          grid-template-columns: 1.35fr 1fr;
          gap: 10px;
          margin-top: 11px;
        }

        .chart-card, .activity-card {
          border: 1px solid #eaf0f2;
          border-radius: 7px;
          padding: 11px;
          min-width: 0;
        }

        .chart-title {
          display: flex;
          justify-content: space-between;
          gap: 5px;
          align-items: flex-start;
        }

        .chart-title div { display: flex; flex-direction: column; gap: 3px; }
        .chart-title b, .activity-card > b { color: #314d60; font-size: 9px; }
        .chart-title span { color: #98a6ae; font-size: 7px; }

        .chart {
          height: 82px;
          display: flex;
          align-items: flex-end;
          gap: 7px;
          padding: 9px 2px 0;
          border-bottom: 1px solid #edf1f3;
          background: repeating-linear-gradient(to bottom,transparent 0,transparent 20px,#f0f4f5 21px);
        }

        .chart span {
          flex: 1;
          background: linear-gradient(180deg,#55b9b0,#168b91);
          border-radius: 3px 3px 0 0;
          opacity: .85;
        }

        .chart-labels {
          display: flex;
          justify-content: space-between;
          color: #9aa8b0;
          font-size: 7px;
          padding-top: 6px;
        }

        .activity-card { display: flex; flex-direction: column; gap: 12px; }

        .department-row {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #758894;
          font-size: 8px;
        }

        .department-row strong { margin-left: auto; color: #344f60; font-size: 9px; }

        .department-icon {
          display: grid;
          place-items: center;
          width: 22px;
          height: 22px;
          border-radius: 6px;
        }

        .department-icon.blue { background: #eaf2fb; color: #5386c3; }
        .department-icon.teal { background: #e8f6f3; color: #29998e; }
        .department-icon.violet { background: #f1edfb; color: #9278c5; }

        .preview-note { text-align: right; font-size: 7px; color: #a4b0b6; margin: 7px 1px 0; }

        .floating-note {
          position: absolute;
          z-index: 2;
          right: -22px;
          bottom: 2px;
          background: #fff;
          border: 1px solid #e7eff0;
          border-radius: 9px;
          padding: 12px 15px;
          box-shadow: 0 12px 30px #173b5515;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .floating-note-icon {
          display: grid;
          place-items: center;
          width: 31px;
          height: 31px;
          background: #e9f6f3;
          color: #238c83;
          border-radius: 8px;
        }

        .floating-note b { display: block; font-size: 11px; color: var(--navy); }
        .floating-note small { display: block; color: #8a9aa3; font-size: 8px; margin-top: 3px; }

        .section { padding: 92px 0; }
        .section-soft { background: #f6f9fa; }

        .section-heading { max-width: 650px; margin: 0 auto 44px; text-align: center; }

        .section-label {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: var(--teal-dark);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.35px;
          text-transform: uppercase;
        }

        .section-label span { width: 20px; height: 2px; background: #45aaa4; border-radius: 2px; }

        .section-heading h2, .split-copy h2 {
          font: 800 clamp(30px,4vw,43px)/1.16 'Manrope', sans-serif;
          letter-spacing: -1.8px;
          color: var(--navy);
          margin: 16px 0 13px;
        }

        .section-heading p, .split-copy > p {
          color: #72838e;
          line-height: 1.8;
          font-size: 14px;
          margin: 0;
        }

        .feature-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 20px; }

        .feature-card {
          background: white;
          border: 1px solid #e7edef;
          border-radius: 11px;
          overflow: hidden;
          transition: transform .25s, box-shadow .25s;
        }

        .feature-card:hover { transform: translateY(-5px); box-shadow: 0 18px 42px rgba(22,58,76,.09); }

        .feature-image-wrap { height: 190px; position: relative; overflow: hidden; background: #eaf1f2; }
        .feature-image-wrap img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
        .feature-card:hover .feature-image-wrap img { transform: scale(1.04); }

        .feature-number {
          position: absolute;
          top: 13px;
          left: 13px;
          background: rgba(255,255,255,.93);
          color: #35616e;
          border-radius: 5px;
          padding: 6px 8px;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .7px;
        }

        .feature-content { padding: 21px 21px 20px; }

        .feature-icon {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: #eaf5f4;
          color: var(--teal);
          margin-bottom: 15px;
        }

        .feature-content h3 {
          font: 700 17px 'Manrope', sans-serif;
          color: var(--navy);
          margin: 0 0 8px;
          letter-spacing: -.4px;
        }

        .feature-content p {
          color: #778894;
          font-size: 12px;
          line-height: 1.75;
          margin: 0 0 16px;
          min-height: 43px;
        }

        .feature-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: var(--teal-dark);
          font-size: 11px;
          font-weight: 700;
        }

        .platform-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 65px;
          align-items: center;
        }

        .platform-photo-wrap { position: relative; min-height: 470px; }

        .platform-photo {
          position: absolute;
          inset: 0 55px 40px 0;
          width: calc(100% - 55px);
          height: calc(100% - 40px);
          object-fit: cover;
          border-radius: 12px;
        }

        .platform-inset {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 48%;
          height: 205px;
          object-fit: cover;
          border: 8px solid white;
          border-radius: 12px;
          box-shadow: 0 15px 40px #193d4a22;
        }

        .platform-tag {
          position: absolute;
          left: 20px;
          bottom: 11px;
          background: white;
          border-radius: 8px;
          padding: 12px 15px;
          box-shadow: 0 8px 25px #193d4a18;
          font-size: 10px;
          color: #72838e;
        }

        .platform-tag strong {
          display: block;
          color: var(--navy);
          font: 700 15px 'Manrope', sans-serif;
          margin-bottom: 3px;
        }

        .split-copy .section-label { justify-content: flex-start; }
        .split-copy h2 { max-width: 510px; }
        .split-copy > p { max-width: 500px; margin-bottom: 23px; }

        .benefit-list {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px 18px;
          margin: 25px 0 30px;
        }

        .benefit {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          color: #536b79;
          font-size: 12px;
          line-height: 1.5;
        }

        .benefit svg { flex-shrink: 0; color: var(--teal); margin-top: 1px; }

        .workflow {
          display: grid;
          grid-template-columns: repeat(5,1fr);
          gap: 0;
          margin-top: 45px;
          position: relative;
        }

        .workflow:before {
          content: '';
          position: absolute;
          top: 19px;
          left: 8%;
          right: 8%;
          height: 1px;
          background: #cbdedc;
        }

        .workflow-step { position: relative; text-align: center; padding: 0 13px; }

        .workflow-num {
          position: relative;
          z-index: 1;
          margin: 0 auto 18px;
          width: 39px;
          height: 39px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #e7f3f1;
          border: 5px solid white;
          box-shadow: 0 0 0 1px #cce3df;
          color: #187c80;
          font-size: 10px;
          font-weight: 700;
        }

        .workflow-step h3 {
          font: 700 14px 'Manrope', sans-serif;
          color: var(--navy);
          margin: 0 0 7px;
        }

        .workflow-step p { color: #7b8c96; font-size: 11px; line-height: 1.6; margin: 0; }

        .security-band { background: var(--navy); padding: 55px 0; color: white; }

        .security-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 35px;
        }

        .security-copy { max-width: 670px; }
        .security-copy .section-label { justify-content: flex-start; color: #8bd0c9; }

        .security-copy h2 {
          font: 800 clamp(25px,3vw,34px)/1.2 'Manrope', sans-serif;
          letter-spacing: -1px;
          margin: 13px 0 10px;
        }

        .security-copy p {
          color: #bdcbd2;
          font-size: 13px;
          line-height: 1.75;
          margin: 0;
          max-width: 630px;
        }

        .security-icon {
          width: 84px;
          height: 84px;
          flex-shrink: 0;
          border: 1px solid #426073;
          background: #1a3c53;
          border-radius: 22px;
          display: grid;
          place-items: center;
          color: #83d0c6;
        }

        .cta-section { padding: 82px 0; }

        .cta-panel {
          position: relative;
          overflow: hidden;
          border-radius: 14px;
          padding: 54px 55px;
          background: linear-gradient(110deg,#eaf5f3,#f4f8fa);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 30px;
        }

        .cta-panel:after {
          content: '';
          position: absolute;
          width: 330px;
          height: 330px;
          border: 1px solid #d5e9e5;
          border-radius: 50%;
          right: 17%;
          top: -220px;
          box-shadow: 0 0 0 35px #e1efec,0 0 0 70px #e7f2f0;
        }

        .cta-copy { position: relative; z-index: 1; max-width: 600px; }

        .cta-copy h2 {
          font: 800 clamp(27px,3.4vw,39px)/1.15 'Manrope', sans-serif;
          letter-spacing: -1.5px;
          color: var(--navy);
          margin: 0 0 11px;
        }

        .cta-copy p { color: #6c808b; font-size: 13px; line-height: 1.7; margin: 0; }
        .cta-panel .button-primary { position: relative; z-index: 1; white-space: nowrap; }

        .hms-footer { border-top: 1px solid #e8eef0; padding: 29px 0; }

        .footer-inner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .footer-copy { color: #87969f; font-size: 10px; }
        .footer-links { display: flex; gap: 20px; color: #72838e; font-size: 10px; }

        @media(max-width:1000px) {
          .nav-links { gap: 17px; }
          .hero-grid { gap: 25px; grid-template-columns: .9fr 1.1fr; }
          .hero h1 { font-size: 53px; }
          .dashboard-body { grid-template-columns: 105px 1fr; }
          .dashboard-content { padding: 15px 12px 8px; }
          .platform-grid { gap: 35px; }
        }

        @media(max-width:760px) {
          .hms-container { width: min(100% - 36px,560px); }
          .hms-header { height: 70px; }
          .nav-links, .nav-cta { display: none; }
          .mobile-menu { display: block; }
          .hero { padding: 57px 0 55px; }
          .hero-grid { grid-template-columns: 1fr; gap: 42px; }
          .hero h1 { font-size: clamp(42px,11vw,59px); letter-spacing: -2.5px; }
          .hero-copy > p { font-size: 14px; }
          .hero-visual { padding: 8px 3px 22px; }
          .hero-photo { right: -5px; top: -24px; height: 130px; width: 38%; }
          .dashboard-shell { transform: none; }
          .dashboard-body { grid-template-columns: 90px 1fr; min-height: 300px; }
          .dashboard-sidebar { padding: 12px 5px; }
          .dashboard-sidebar div { font-size: 8px; padding: 8px 5px; gap: 5px; }
          .dashboard-content { padding: 13px 9px 7px; }
          .dashboard-heading h3 { font-size: 14px; }
          .metric-card { padding: 8px 6px; }
          .metric-card span { font-size: 7px; }
          .metric-card strong { font-size: 17px; }
          .dashboard-lower { grid-template-columns: 1.2fr 1fr; gap: 6px; }
          .chart-card, .activity-card { padding: 8px; }
          .floating-note { right: 0; bottom: -3px; }
          .section { padding: 67px 0; }
          .section-heading { margin-bottom: 30px; }
          .feature-grid { grid-template-columns: 1fr 1fr; gap: 13px; }
          .feature-image-wrap { height: 145px; }
          .feature-content { padding: 15px; }
          .feature-content h3 { font-size: 14px; }
          .feature-content p { font-size: 11px; min-height: 68px; }
          .platform-grid { grid-template-columns: 1fr; gap: 32px; }
          .platform-photo-wrap { min-height: 360px; }
          .platform-photo { right: 40px; width: calc(100% - 40px); }
          .platform-inset { height: 160px; }
          .workflow { grid-template-columns: 1fr; gap: 17px; margin-top: 30px; }
          .workflow:before { top: 15px; bottom: 15px; left: 19px; right: auto; width: 1px; height: auto; }
          .workflow-step { display: grid; grid-template-columns: 39px 1fr; text-align: left; column-gap: 13px; padding: 0; }
          .workflow-num { grid-row: span 2; margin: 0; }
          .workflow-step h3 { align-self: end; }
          .workflow-step p { align-self: start; }
          .security-inner { align-items: flex-start; }
          .security-icon { width: 60px; height: 60px; border-radius: 15px; }
          .cta-panel { padding: 35px 25px; align-items: flex-start; flex-direction: column; }
          .cta-panel:after { right: -90px; }
          .footer-inner { align-items: flex-start; flex-direction: column; }
        }

        @media(min-width:761px) {
          .mobile-nav-panel { display: none; }
        }

        @media(max-width:430px) {
          .feature-grid { grid-template-columns: 1fr; }
          .feature-image-wrap { height: 185px; }
          .feature-content p { min-height: 0; }
          .hero-trust { gap: 9px; flex-wrap: wrap; }
          .dashboard-sidebar { display: none; }
          .dashboard-body { grid-template-columns: 1fr; }
          .dashboard-lower { grid-template-columns: 1fr; }
          .activity-card { display: none; }
          .date-chip { display: none; }
          .benefit-list { grid-template-columns: 1fr; }
          .security-inner { flex-direction: column; }
          .footer-links { flex-wrap: wrap; }
        }
      `}</style>

      {/* HEADER */}
      <header className="hms-header">
        <div className="hms-container hms-nav">
          <BrandMark />

          <nav className="nav-links" aria-label="Main navigation">
            <a href="#platform">Platform</a>
            <a href="#features">Features</a>
            <a href="#workflow">How it works</a>
            <a href="#security">Security</a>
          </nav>

          <a className="nav-cta" href="#demo">
            Request a demo <ArrowUpRight size={15} />
          </a>

          <ThemeCustomizer />

          <button
            className="mobile-menu"
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="hms-mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
          {mobileMenuOpen && (
            <nav className="mobile-nav-panel" id="hms-mobile-navigation" aria-label="Mobile navigation">
              <a href="#platform" onClick={() => setMobileMenuOpen(false)}>Platform <ArrowRight size={15} /></a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features <ArrowRight size={15} /></a>
              <a href="#workflow" onClick={() => setMobileMenuOpen(false)}>How it works <ArrowRight size={15} /></a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)}>Security <ArrowRight size={15} /></a>
              <a className="mobile-nav-demo" href="#demo" onClick={() => setMobileMenuOpen(false)}>Request a demo <ArrowUpRight size={15} /></a>
            </nav>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="hero">
         <PhaserBackground />
        <div className="hms-container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow-pill">
              <span /> A connected hospital ecosystem
            </div>

            <h1>
              Better care starts with <em>better coordination.</em>
            </h1>

            <p>
              Meet Stackenzo HMS — a unified hospital management platform
              designed to bring people, processes and patient care together.
            </p>

            <div className="hero-actions">
              <a className="button-primary" href="#features">
                Explore the platform <ArrowRight size={16} />
              </a>

              <a className="button-secondary" href="#platform">
                <span><Play size={11} fill="currentColor" /></span>
                Discover the platform
              </a>
            </div>

            <div className="hero-trust">
              <span className="trust-item">
                <CheckCircle2 size={14} /> Connected workflows
              </span>
              <span className="trust-item">
                <CheckCircle2 size={14} /> Role-based access
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <img
              className="hero-photo"
              src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=900&q=85"
              alt="Healthcare professional in a modern clinical environment"
            />

            <DashboardPreview />

            <div className="floating-note">
              <span className="floating-note-icon">
                <ShieldCheck size={17} />
              </span>
              <span>
                <b>One connected platform</b>
                <small>Across hospital operations</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM OVERVIEW */}
      <section className="section" id="platform">
        <div className="hms-container">
          <div className="section-heading">
            <SectionLabel>One connected platform</SectionLabel>
            <h2>Every department. One shared view.</h2>
            <p>
              Hospital operations work best when information moves with the
              patient. Stackenzo HMS brings essential workflows into one
              connected environment.
            </p>
          </div>

          <div className="platform-grid">
            <div className="platform-photo-wrap">
              <img
                className="platform-photo"
                src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1100&q=85"
                alt="Modern hospital environment"
                loading="lazy"
              />

              <img
                className="platform-inset"
                src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=700&q=85"
                alt="Doctor reviewing clinical information"
                loading="lazy"
              />

              <div className="platform-tag">
                <strong>Connected care</strong>
                From front desk to follow-up
              </div>
            </div>

            <div className="split-copy">
              <SectionLabel>Designed around the patient</SectionLabel>

              <h2>Clarity for teams. Continuity for patients.</h2>

              <p>
                Give hospital teams a consistent way to manage daily work —
                while helping information stay connected across departments
                and stages of care.
              </p>

              <div className="benefit-list">
                <div className="benefit">
                  <CheckCircle2 size={16} /> Unified patient records
                </div>
                <div className="benefit">
                  <CheckCircle2 size={16} /> Connected department workflows
                </div>
                <div className="benefit">
                  <CheckCircle2 size={16} /> Role-based workspaces
                </div>
                <div className="benefit">
                  <CheckCircle2 size={16} /> Operational visibility
                </div>
              </div>

              <a className="button-primary" href="#workflow">
                See how it connects <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      {/* <section className="section section-soft" id="features">
        <div className="hms-container">
          <div className="section-heading">
            <SectionLabel>Explore the capabilities</SectionLabel>
            <h2>Everything your hospital needs to work as one.</h2>
            <p>
              Explore the core modules that support clinical teams and
              hospital operations through a connected digital platform.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article className="feature-card" key={feature.number}>
                  <div className="feature-image-wrap">
                    <img
                      src={feature.image}
                      alt={feature.title}
                      loading="lazy"
                    />
                    <span className="feature-number">
                      MODULE {feature.number}
                    </span>
                  </div>

                  <div className="feature-content">
                    <span className="feature-icon">
                      <Icon size={18} />
                    </span>

                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>

                    <a className="feature-link" href="#demo">
                      Discover module <ArrowRight size={14} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section> */}
      <FeaturesSection features={features} />
      

      {/* PATIENT WORKFLOW */}
      <section className="section" id="workflow">
        <div className="hms-container">
          <div className="section-heading">
            <SectionLabel>A connected patient journey</SectionLabel>
            <h2>Care is a journey. Keep every step connected.</h2>
            <p>
              Bring key stages of the patient journey together, helping teams
              coordinate work and access the information they need.
            </p>
          </div>

          <div className="workflow">
            {workflow.map(([number, title, description]) => (
              <div className="workflow-step" key={number}>
                <span className="workflow-num">{number}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY */}
      <section className="security-band" id="security">
        <div className="hms-container security-inner">
          <div className="security-copy">
            <SectionLabel>Built for hospital environments</SectionLabel>

            <h2>Your hospital operations. Your infrastructure.</h2>

            <p>
              Designed with deployment flexibility in mind, Stackenzo HMS can
              be configured for hospital-controlled infrastructure and
              operational requirements. Data residency and security depend
              on the deployment configuration.
            </p>
          </div>

          <div className="security-icon">
            <ShieldCheck size={42} strokeWidth={1.4} />
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="cta-section" id="demo">
        <div className="hms-container">
          <div className="cta-panel">
            <div className="cta-copy">
              <h2>See how a connected hospital can work.</h2>
              <p>
                Let's walk through Stackenzo HMS and explore how its modules
                can support your hospital.
              </p>
            </div>

            <a
              className="button-primary"
              href="mailto:info@stackenzo.com?subject=Stackenzo%20HMS%20Demo%20Request"
            >
              Request a product demo <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="hms-footer">
        <div className="hms-container footer-inner">
          <BrandMark />

          <span className="footer-copy">
            © {new Date().getFullYear()} Stackenzo HMS. All rights reserved.
          </span>

          <div className="footer-links">
            <a href="#platform">Platform</a>
            <a href="#features">Features</a>
            <a href="#security">Security</a>
            <a
              href="https://stackenzo.com"
              target="_blank"
              rel="noreferrer"
            >
              Stackenzo
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
