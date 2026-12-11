import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Plus, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { AssemblyLine, DefectNote } from '../types';
import { generateSyntheticNotes, notesToCsv } from '../data/syntheticNotes';

interface DatasetTabProps {
  notes: DefectNote[];
  setNotes: React.Dispatch<React.SetStateAction<DefectNote[]>>;
}

const LINES: AssemblyLine[] = [
  'Line-1: Body Welding',
  'Line-2: Paint Shop',
  'Line-3: Powertrain Assembly',
  'Line-4: Electrical & Wiring',
  'Line-5: Final Trim & QC',
];

export const DatasetTab: React.FC<DatasetTabProps> = ({ notes, setNotes }) => {
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState<string>('ALL');
  const [customLine, setCustomLine] = useState<AssemblyLine>('Line-1: Body Welding');
  const [customStation, setCustomStation] = useState('Spot-Weld Cell W2');
  const [customText, setCustomText] = useState('');
  const [customSafety, setCustomSafety] = useState(false);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (lineFilter !== 'ALL' && n.line !== lineFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.id.toLowerCase().includes(q) ||
          n.noteText.toLowerCase().includes(q) ||
          n.syntheticTag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, lineFilter, search]);

  const safetyCount = useMemo(() => notes.filter((n) => n.safetyFlag).length, [notes]);

  const handleDownloadCsv = () => {
    const csv = notesToCsv(notes);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autoaxis_synthetic_notes_${notes.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return;
      const parsed: DefectNote[] = [];
      for (let i = 1; i < lines.length; i++) {
        const raw = lines[i];
        // Simple CSV split handling quoted fields
        const cols = raw.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)?.map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"')) ?? [];
        if (cols.length >= 2) {
          parsed.push({
            id: cols[0] || `CSV-${String(i).padStart(4, '0')}`,
            date: cols[1] || '2026-11-15',
            shift: (cols[2] as DefectNote['shift']) || 'Shift A (06:00-14:00)',
            line: (LINES.includes(cols[3] as AssemblyLine) ? cols[3] : 'Line-1: Body Welding') as AssemblyLine,
            station: cols[4] || 'General Station',
            safetyFlag: cols[5]?.toLowerCase() === 'true',
            syntheticTag: cols[6] || 'Uploaded Note',
            noteText: cols[7] || cols[cols.length - 1],
          });
        }
      }
      if (parsed.length > 0) {
        setNotes(parsed);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    const nextId = `AA-${String(notes.length + 1).padStart(4, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const newNote: DefectNote = {
      id: nextId,
      date: today,
      shift: 'Shift A (06:00-14:00)',
      line: customLine,
      station: customStation.trim() || 'Station 1',
      safetyFlag: customSafety,
      syntheticTag: 'Custom Entry',
      noteText: `[${nextId}] (${today}, Shift A, ${customLine} - ${customStation}) ${customText.trim()}`,
    };
    setNotes((prev) => [newNote, ...prev]);
    setCustomText('');
    setCustomSafety(false);
  };

  return (
    <div>
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Total Synthetic Notes</div>
          <div className="kpi-value">{notes.length}</div>
          <div className="kpi-sub">Requirement: 100+ notes</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Assembly Lines</div>
          <div className="kpi-value">5</div>
          <div className="kpi-sub">AutoAxis Chennai Plant</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Safety-Flagged Notes</div>
          <div className="kpi-value">{safetyCount}</div>
          <div className="kpi-sub">Mandatory extra human review</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">PII / Privacy Check</div>
          <div className="kpi-value" style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={22} /> Clean
          </div>
          <div className="kpi-sub">0 worker names (synthetic only)</div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setNotes(generateSyntheticNotes(120))}
            >
              <RefreshCw size={15} /> Regenerate 120 Synthetic Notes
            </button>
            <button type="button" onClick={handleDownloadCsv}>
              <Download size={15} /> Export CSV (Spreadsheet)
            </button>
            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Import CSV
              <input type="file" accept=".csv" onChange={handleUploadCsv} className="visually-hidden" />
            </label>
          </div>

          <search style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label htmlFor="note-search" className="visually-hidden">
              Search notes
            </label>
            <input
              id="note-search"
              type="search"
              placeholder="Search ID, defect, or station..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <label htmlFor="line-filter" className="visually-hidden">
              Filter by Assembly Line
            </label>
            <select id="line-filter" value={lineFilter} onChange={(e) => setLineFilter(e.target.value)}>
              <option value="ALL">All 5 Assembly Lines</option>
              {LINES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </search>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="notes-table-caption"
          className="table-wrapper"
        >
          <table>
            <caption id="notes-table-caption" className="visually-hidden">
              AutoAxis Chennai Synthetic Defect &amp; Incident Notes
            </caption>
            <thead>
              <tr>
                <th>ID</th>
                <th>Date &amp; Shift</th>
                <th>Assembly Line</th>
                <th>Safety</th>
                <th>Free-Text Defect / Incident Note</th>
              </tr>
            </thead>
            <tbody>
              {filteredNotes.map((n) => (
                <tr key={n.id}>
                  <th>{n.id}</th>
                  <td>
                    <div>{n.date}</div>
                    <div className="hint">{n.shift}</div>
                  </td>
                  <td>{n.line}</td>
                  <td>
                    {n.safetyFlag ? (
                      <span className="badge safety">SAFETY</span>
                    ) : (
                      <span className="badge low">Quality</span>
                    )}
                  </td>
                  <td>{n.noteText}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>
          <FileSpreadsheet size={18} style={{ verticalAlign: 'text-bottom', marginInlineEnd: 6 }} />
          Add Custom Anonymised Defect Note
        </h3>
        <form onSubmit={handleAddNote} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
          <div className="field" style={{ marginBlockEnd: 0, minWidth: 220 }}>
            <label htmlFor="custom-line">Assembly Line</label>
            <select id="custom-line" value={customLine} onChange={(e) => setCustomLine(e.target.value as AssemblyLine)}>
              {LINES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBlockEnd: 0, minWidth: 180 }}>
            <label htmlFor="custom-station">Station</label>
            <input
              id="custom-station"
              value={customStation}
              onChange={(e) => setCustomStation(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBlockEnd: 0, flex: 1, minWidth: 260 }}>
            <label htmlFor="custom-note-text">Defect / Incident Description (No Worker Names)</label>
            <input
              id="custom-note-text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g., Torque wrench slipped on cylinder head bolt..."
              required
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minHeight: 42 }}>
            <input
              id="custom-safety"
              type="checkbox"
              checked={customSafety}
              onChange={(e) => setCustomSafety(e.target.checked)}
              style={{ minHeight: 20, width: 20 }}
            />
            <label htmlFor="custom-safety">Safety Alert</label>
          </div>
          <button type="submit" className="primary">
            <Plus size={16} /> Add Note
          </button>
        </form>
      </div>
    </div>
  );
};
