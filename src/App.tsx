import React, { useEffect, useState } from 'react';
import {
  DefectNote,
  ExtractedDefect,
  GroupedCausesJson,
  IncidentReport,
} from './types';
import { generateSyntheticNotes } from './data/syntheticNotes';
import { DatasetTab } from './components/DatasetTab';
import { PipelineTab } from './components/PipelineTab';
import { ValidationTab } from './components/ValidationTab';
import { CaseStudyDocsTab } from './components/CaseStudyDocsTab';

type TabId = 'dataset' | 'pipeline' | 'validation' | 'docs';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('pipeline');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const [notes, setNotes] = useState<DefectNote[]>(() => generateSyntheticNotes(120));
  const [extractions, setExtractions] = useState<ExtractedDefect[]>([]);
  const [groupedJson, setGroupedJson] = useState<GroupedCausesJson | null>(null);
  const [reports, setReports] = useState<IncidentReport[]>([]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrollPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateFromMenu = (tab: TabId) => {
    setActiveTab(tab);
    setMenuOpen(false);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Signature Motiva-style Header */}
      <header className="site-header" id="top">
        <a className="brand" href="#top" aria-label="AutoAxis — Home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">
            AUTOAXIS<span className="brand-dot">.</span>
          </span>
        </a>

        <div className="header-meta">
          <span>CHENNAI MANUFACTURING · CASE STUDY 133</span>
        </div>

        <div className="header-right">
          <button
            className="menu-trigger"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(true)}
          >
            <span>MENU</span>
            <span className="menu-lines" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      {/* Full-screen Pink Menu Overlay */}
      <aside className={`menu-overlay ${menuOpen ? 'is-open' : ''}`} id="site-menu" aria-hidden={!menuOpen}>
        <div className="menu-top">
          <span className="brand brand-inverse">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="brand-name">
              AUTOAXIS<span className="brand-dot">.</span>
            </span>
          </span>
          <button className="menu-close" type="button" onClick={() => setMenuOpen(false)}>
            CLOSE <span>×</span>
          </button>
        </div>

        <div className="menu-content">
          <nav className="menu-links" aria-label="Primary sections">
            <button type="button" onClick={() => navigateFromMenu('dataset')}>
              <span>01</span> Synthetic Data ({notes.length})
            </button>
            <button type="button" onClick={() => navigateFromMenu('pipeline')}>
              <span>02</span> Prompt-Chain Automation
            </button>
            <button type="button" onClick={() => navigateFromMenu('validation')}>
              <span>03</span> Validation &amp; Comparison
            </button>
            <button type="button" onClick={() => navigateFromMenu('docs')}>
              <span>04</span> Canvas, Workflow &amp; PDF
            </button>
          </nav>

          <div className="menu-contact">
            <p className="eyebrow">CASE PARAMETERS · VARIANT C</p>
            <p>
              AutoAxis Plant · Chennai, India
              <br />5 Assembly Lines · ~600 Defect Notes / Month
              <br />
              Tools: ChatGPT &amp; Gemini (Free Tier)
            </p>
          </div>
        </div>

        <div className="menu-bottom">
          <span>AI &amp; PROMPT ENGINEERING · CASE STUDY 133</span>
          <span>HUMAN-IN-THE-LOOP VERIFIED</span>
        </div>
      </aside>

      {/* Editorial Hero Strip with Full-Bleed Assembly Line Visual */}
      <section className="hero-band" aria-label="AutoAxis Root-Cause Summariser Overview">
        <div className="hero-image" aria-hidden="true" />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="hero-grid">
          <div>
            <p className="eyebrow">
              <span className="status-dot" aria-hidden="true" />
              AUTOAXIS CHENNAI · AI QUALITY INTELLIGENCE
            </p>
            <h1 className="display-title">
              Driven by
              <br />
              <span>precision.</span>
              <br />
              <em>Verified by AI.</em>
            </h1>
            <p className="hero-lead">
              Turning shop-floor incident notes into actionable root-cause intelligence. Built for AutoAxis Chennai to
              detect assembly line defect patterns early and empower supervisor decisions.
            </p>
            <button
              type="button"
              className="round-link"
              onClick={() => navigateFromMenu('pipeline')}
            >
              <span>EXPLORE AI WORKSPACE</span>
              <b aria-hidden="true">↘</b>
            </button>
          </div>

          <div className="hero-stat-box">
            <i className="corner-dot" aria-hidden="true" />
            <strong>
              600<span>/MO</span>
            </strong>
            <small>
              INCIDENT NOTES MONITORED · 5 ASSEMBLY LINES
              <br />
              CHENNAI QUALITY &amp; SAFETY OPERATIONS
            </small>
          </div>
        </div>

        <div className="hero-side" aria-hidden="true">
          <span>01 — 04</span>
          <span className="side-rule" />
          <span>AUTOAXIS CHENNAI</span>
        </div>

        <div className="hero-bottom">
          <span>600 DEFECT NOTES / MONTH · VARIANT C</span>
          <a href="#workspace" className="scroll-cue">
            <span>WORKSPACE</span>
            <i />
          </a>
          <span>13°04′ N&nbsp; 80°16′ E</span>
        </div>
      </section>

      {/* Main Interactive Workspace */}
      <main className="main-container" id="workspace">
        <div role="tablist" aria-label="AutoAxis Workflow Sections" className="tablist">
          <button
            type="button"
            role="tab"
            id="tab-dataset"
            aria-selected={activeTab === 'dataset'}
            onClick={() => setActiveTab('dataset')}
          >
            01 / Synthetic Data ({notes.length})
          </button>
          <button
            type="button"
            role="tab"
            id="tab-pipeline"
            aria-selected={activeTab === 'pipeline'}
            onClick={() => setActiveTab('pipeline')}
          >
            02 / Prompt-Chain Automation
          </button>
          <button
            type="button"
            role="tab"
            id="tab-validation"
            aria-selected={activeTab === 'validation'}
            onClick={() => setActiveTab('validation')}
          >
            03 / Validation &amp; Comparison
          </button>
          <button
            type="button"
            role="tab"
            id="tab-docs"
            aria-selected={activeTab === 'docs'}
            onClick={() => setActiveTab('docs')}
          >
            04 / Canvas, Workflow &amp; PDF
          </button>
        </div>

        <div role="tabpanel" aria-labelledby="tab-dataset" hidden={activeTab !== 'dataset'}>
          {activeTab === 'dataset' && <DatasetTab notes={notes} setNotes={setNotes} />}
        </div>

        <div role="tabpanel" aria-labelledby="tab-pipeline" hidden={activeTab !== 'pipeline'}>
          {activeTab === 'pipeline' && (
            <PipelineTab
              notes={notes}
              extractions={extractions}
              setExtractions={setExtractions}
              groupedJson={groupedJson}
              setGroupedJson={setGroupedJson}
              reports={reports}
              setReports={setReports}
            />
          )}
        </div>

        <div role="tabpanel" aria-labelledby="tab-validation" hidden={activeTab !== 'validation'}>
          {activeTab === 'validation' && (
            <ValidationTab notes={notes} extractions={extractions} />
          )}
        </div>

        <div role="tabpanel" aria-labelledby="tab-docs" hidden={activeTab !== 'docs'}>
          {activeTab === 'docs' && <CaseStudyDocsTab notes={notes} />}
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-bottom">
          <span className="brand">
            <span className="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="brand-name">
              AUTOAXIS<span className="brand-dot">.</span>
            </span>
          </span>
          <span>CASE STUDY 133 · CHENNAI QUALITY &amp; SAFETY · VARIANT C</span>
          <a href="#top" style={{ color: 'var(--pink)', textDecoration: 'none' }}>
            BACK TO TOP ↑
          </a>
        </div>
      </footer>

      <div className="scroll-progress" aria-hidden="true">
        <span style={{ height: `${scrollPct}%` }} />
      </div>
    </div>
  );
};

export default App;
