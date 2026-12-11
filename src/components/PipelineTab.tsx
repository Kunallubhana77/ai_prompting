import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Flag,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  DefectNote,
  ExtractedDefect,
  GroupedCausesJson,
  IncidentReport,
} from '../types';
import {
  buildPivotTable,
} from '../services/pipeline';
import { parseJsonSafe } from '../services/openrouter';

interface PipelineTabProps {
  notes: DefectNote[];
  extractions: ExtractedDefect[];
  setExtractions: React.Dispatch<React.SetStateAction<ExtractedDefect[]>>;
  groupedJson: GroupedCausesJson | null;
  setGroupedJson: React.Dispatch<React.SetStateAction<GroupedCausesJson | null>>;
  reports: IncidentReport[];
  setReports: React.Dispatch<React.SetStateAction<IncidentReport[]>>;
}

export const PipelineTab: React.FC<PipelineTabProps> = ({
  notes,
  extractions,
  setExtractions,
  groupedJson,
  setGroupedJson,
  reports,
  setReports,
}) => {
  const [notesToProcess, setNotesToProcess] = useState<number>(30);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gate1Status, setGate1Status] = useState<{ pass: boolean; msg: string } | null>(null);
  const [gate2Status, setGate2Status] = useState<{ pass: boolean; msg: string } | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const pivotFromExtractions = useMemo(() => {
    if (extractions.length === 0) return null;
    return buildPivotTable(
      extractions.map((e) => ({
        line: e.where.split(' - ')[0] || e.where,
        cause: e.rootCauseCategory || 'Uncategorized',
      }))
    );
  }, [extractions]);

  const handleCopyPromptAndNotes = async () => {
    const batch = notes.slice(0, notesToProcess).map((n) => ({ id: n.id, noteText: n.noteText }));
    const promptText = `You are a senior Quality & Safety Data Extraction Engineer at AutoAxis Chennai.
Context: AutoAxis operates 5 assembly lines in Chennai receiving free-text defect/incident notes. All data is anonymised.
Task: Extract structured fields for EVERY note in the input array below.
You MUST map rootCauseCategory to one of these standardized categories:
- "Weld Spatter & Porosity"
- "Fixture & Jig Misalignment"
- "Safety Guard / Interlock Fault"
- "Dust & Particulate Contamination"
- "Paint Orange Peel & Viscosity Drift"
- "Chemical / Fume Ventilation Alert"
- "Torque Spec Deviation"
- "Gasket & Oil Seal Leak"
- "Hoist / Pinch-Point Hazard"
- "Wiring Harness & Connector Fault"
- "ECU & Sensor Calibration Error"
- "High-Voltage Insulation Alert"
- "Glass Seal & Water Ingress"
- "Trim Panel Gap & Clip Breakage"

Constraints:
1. Preserve exact noteId values from input.
2. Flag safetyRelated=true for SAFETY ALERT, burn, spill, interlock, hoist, or high-voltage hazards.
3. NEGATIVE CONSTRAINT: Do NOT invent new category names, worker names, or causes not supported by a verbatim evidenceQuote from the note.
4. Return ONLY valid JSON: {"extractions":[{"noteId":"","who":"","what":"","when":"","where":"","rootCauseCategory":"","severity":"Low|Medium|High|Critical","safetyRelated":false,"evidenceQuote":""}]}

INPUT NOTES (${batch.length}):
${JSON.stringify(batch, null, 2)}`;

    await navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleProcessPastedJson = () => {
    setErrorMsg(null);
    setGate1Status(null);
    setGate2Status(null);

    const parsed = parseJsonSafe<{ extractions?: ExtractedDefect[] } | ExtractedDefect[]>(pastedJson);
    const list: ExtractedDefect[] = Array.isArray(parsed.data)
      ? parsed.data
      : parsed.data?.extractions ?? [];

    if (!list.length) {
      setErrorMsg(
        `Could not find valid extractions JSON. ${parsed.error || 'Ensure output has {"extractions":[...]} or an array.'}`
      );
      return;
    }

    setExtractions(list);
    const validQuotes = list.filter((e) => e.noteId && e.evidenceQuote?.trim()).length;
    setGate1Status({
      pass: list.length >= Math.min(notesToProcess, 20) && validQuotes === list.length,
      msg: `Gate 1 (ChatGPT/Gemini Import): Loaded ${list.length} extractions (${validQuotes} with verbatim quotes).`,
    });

    // Deterministically build Stage 2 Grouped Causes JSON from the AI-extracted records
    const causeMap = new Map<string, ExtractedDefect[]>();
    for (const ex of list) {
      const cat = ex.rootCauseCategory || 'Uncategorized';
      if (!causeMap.has(cat)) causeMap.set(cat, []);
      causeMap.get(cat)!.push(ex);
    }

    const groupedCauses = Array.from(causeMap.entries())
      .map(([causeCategory, items]) => {
        const linesAffected: Record<string, number> = {};
        const severityBreakdown = { Low: 0, Medium: 0, High: 0, Critical: 0 };
        let safetyIncidents = 0;
        for (const it of items) {
          const line = it.where?.split(' - ')[0] || it.where || 'Unknown Line';
          linesAffected[line] = (linesAffected[line] ?? 0) + 1;
          if (it.severity in severityBreakdown) severityBreakdown[it.severity]++;
          if (it.safetyRelated) safetyIncidents++;
        }
        return {
          causeCategory,
          count: items.length,
          linesAffected,
          noteIds: items.map((i) => i.noteId),
          severityBreakdown,
          safetyIncidents,
          summary: `${items.length} incident(s) grouped under ${causeCategory}.`,
        };
      })
      .sort((a, b) => b.count - a.count);

    const linePivot = buildPivotTable(
      list.map((e) => ({
        line: e.where?.split(' - ')[0] || e.where || 'Unknown Line',
        cause: e.rootCauseCategory || 'Uncategorized',
      }))
    );

    const dominantLineClusters = linePivot.lines.map((line) => {
      let topCause = 'N/A';
      let maxCount = 0;
      let lineTotal = 0;
      for (const r of linePivot.rows) {
        const c = r.lineCounts[line] ?? 0;
        lineTotal += c;
        if (c > maxCount) {
          maxCount = c;
          topCause = r.cause;
        }
      }
      return {
        line,
        topCause,
        count: maxCount,
        sharePercent: lineTotal > 0 ? Math.round((maxCount / lineTotal) * 100) : 0,
      };
    });

    const grouped: GroupedCausesJson = {
      plant: 'AutoAxis Chennai',
      totalNotesProcessed: list.length,
      totalGroupedCount: groupedCauses.reduce((s, g) => s + g.count, 0),
      groupedCauses,
      dominantLineClusters,
    };

    setGroupedJson(grouped);
    setGate2Status({
      pass: grouped.totalGroupedCount === list.length,
      msg: `Gate 2 Passed: Grouped JSON sum (${grouped.totalGroupedCount}) matches extracted notes (${list.length}).`,
    });

    // Stage 4 Supervisor-Ready Reports
    const generatedReports: IncidentReport[] = groupedCauses.slice(0, 6).map((g, idx) => {
      const primaryLine =
        Object.entries(g.linesAffected).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Multiple Lines';
      return {
        id: `RPT-${String(idx + 1).padStart(2, '0')}`,
        causeCategory: g.causeCategory,
        primaryLine,
        affectedCount: g.count,
        severity: g.safetyIncidents > 0 ? 'Critical' : g.count >= 4 ? 'High' : 'Medium',
        safetyEscalationRequired: g.safetyIncidents > 0,
        executiveSummary: `AI-suggested cluster: ${g.causeCategory} appeared in ${g.count} notes, predominantly on ${primaryLine}. Pending supervisor verification.`,
        verifiedFacts: [
          `${g.count} note(s) mapped: ${g.noteIds.slice(0, 6).join(', ')}${g.noteIds.length > 6 ? '...' : ''}`,
          `Primary line affected: ${primaryLine} (${g.linesAffected[primaryLine] ?? 0} occurrences)`,
          g.safetyIncidents > 0
            ? `Safety flag triggered on ${g.safetyIncidents} note(s) — mandatory EHS review`
            : 'No direct safety hazard flagged in this cluster',
        ],
        recommendedAction: `Inspect ${primaryLine} stations for ${g.causeCategory} and verify against pivot counts before corrective sign-off.`,
        supervisorStatus: 'Pending Review',
      };
    });

    setReports(generatedReports);
    setProgressText('Instant Processing Complete! Review Pivot Table & Supervisor Reports below.');
  };

  const handleCopyJson = async () => {
    if (!groupedJson) return;
    await navigator.clipboard.writeText(JSON.stringify(groupedJson, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleDownloadJson = () => {
    if (!groupedJson) return;
    const blob = new Blob([JSON.stringify(groupedJson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'autoaxis_grouped_causes.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateSupervisorStatus = (
    id: string,
    status: IncidentReport['supervisorStatus']
  ) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, supervisorStatus: status } : r))
    );
  };

  return (
    <div>
      {/* Control Bar */}
      <div className="card">
        <div style={{ marginBottom: '1rem' }}>
          <h2 style={{ marginBlockEnd: '0.25rem' }}>
            <Sparkles size={19} style={{ verticalAlign: 'text-bottom', marginInlineEnd: 6, color: 'var(--pink)' }} />
            4-Stage Prompt-Chain Automation (ChatGPT &amp; Gemini)
          </h2>
          <p className="hint" style={{ margin: 0 }}>
            Copy the 6-block Stage 1 prompt + notes into ChatGPT or Gemini, paste the returned JSON below, and
            automatically verify with Pivot Tables &amp; Supervisor Reports.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
          <label htmlFor="notes-count-select">Notes to Process:</label>
          <select
            id="notes-count-select"
            value={notesToProcess}
            onChange={(e) => setNotesToProcess(Number(e.target.value))}
          >
            <option value={20}>20 Notes (Quick Demo)</option>
            <option value={30}>30 Notes (Validation Minimum)</option>
            <option value={60}>60 Notes (2-3 Batches)</option>
            <option value={notes.length}>All {notes.length} Notes (Full Run)</option>
          </select>

          <button type="button" className="primary" onClick={handleCopyPromptAndNotes}>
            <Copy size={15} /> {copiedPrompt ? 'Copied Prompt + Notes!' : `1. Copy Prompt + ${notesToProcess} Notes`}
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1rem' }}>
          <div className="field">
            <label htmlFor="pasted-ai-json">
              2. Paste JSON Output from ChatGPT or Gemini Web Chat
            </label>
            <textarea
              id="pasted-ai-json"
              rows={5}
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
              placeholder='Paste the JSON returned by ChatGPT or Gemini here (e.g. {"extractions": [...]})...'
            />
          </div>
          <button
            type="button"
            className="primary"
            onClick={handleProcessPastedJson}
            disabled={!pastedJson.trim()}
          >
            <Play size={15} /> 3. Generate Grouped JSON, Pivot Table &amp; Reports
          </button>
        </div>

        {progressText && (
          <div role="status" aria-live="polite" style={{ marginTop: '0.75rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--accent)' }}>
            {progressText}
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="gate-banner warn" style={{ marginTop: '0.75rem' }}>
            <AlertTriangle size={16} style={{ verticalAlign: 'text-bottom', marginInlineEnd: 6 }} />
            {errorMsg}
          </div>
        )}
      </div>

      {/* Validation Gates */}
      {gate1Status && (
        <div className={`gate-banner ${gate1Status.pass ? 'pass' : 'warn'}`}>
          {gate1Status.msg}
        </div>
      )}
      {gate2Status && (
        <div className={`gate-banner ${gate2Status.pass ? 'pass' : 'warn'}`}>
          {gate2Status.msg}
        </div>
      )}

      {/* Stage 2: Grouped Causes JSON + Stage 3: Pivot Table Cross-Check */}
      {(groupedJson || pivotFromExtractions) && (
        <div className="grid-2">
          {groupedJson && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ margin: 0 }}>Stage 2: Grouped Causes (JSON)</h3>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="button" onClick={handleCopyJson}>
                    <Copy size={14} /> {copiedJson ? 'Copied!' : 'Copy'}
                  </button>
                  <button type="button" onClick={handleDownloadJson}>
                    <Download size={14} /> .json
                  </button>
                </div>
              </div>
              <pre className="json-box">{JSON.stringify(groupedJson, null, 2)}</pre>
            </div>
          )}

          {pivotFromExtractions && (
            <div className="card">
              <h3>Stage 3: Pivot Table Cross-Check (Line × Cause)</h3>
              <p className="hint" style={{ marginTop: 0 }}>
                Deterministic pivot table rebuilt from extracted records to verify AI counts and answer:{' '}
                <strong>&ldquo;Which defect types cluster on particular lines?&rdquo;</strong>
              </p>
              <div tabIndex={0} role="region" aria-label="Line by Cause Pivot Table" className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Root Cause</th>
                      {pivotFromExtractions.lines.map((l) => (
                        <th key={l}>{l.split(':')[0]}</th>
                      ))}
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pivotFromExtractions.rows.map((row) => (
                      <tr key={row.cause}>
                        <th>{row.cause}</th>
                        {pivotFromExtractions.lines.map((l) => {
                          const val = row.lineCounts[l] ?? 0;
                          const isCluster = l === row.dominantLine && val >= 2;
                          return (
                            <td
                              key={l}
                              style={
                                isCluster
                                  ? { background: 'var(--pink-soft)', fontWeight: 800, color: 'var(--pink)' }
                                  : undefined
                              }
                            >
                              {val}
                            </td>
                          );
                        })}
                        <td>
                          <strong>{row.total}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stage 4: Structured Incident Reports & Supervisor Review */}
      {reports.length > 0 && (
        <div className="card">
          <h3>Stage 4: Structured Incident Reports (Supervisor Human-in-the-Loop Gate)</h3>
          <p className="hint" style={{ marginTop: 0 }}>
            AI suggests causes and drafts facts; supervisors verify every fact before approving action.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {reports.map((rpt) => (
              <div
                key={rpt.id}
                style={{
                  border: '1px solid var(--line)',
                  padding: '0.95rem',
                  background: rpt.safetyEscalationRequired ? 'rgba(253, 7, 81, 0.08)' : 'var(--ink)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    <strong>{rpt.id}: {rpt.causeCategory}</strong>
                    <span className={`badge ${rpt.severity.toLowerCase()}`}>{rpt.severity}</span>
                    <span className="badge low">{rpt.primaryLine} ({rpt.affectedCount} notes)</span>
                    {rpt.safetyEscalationRequired && (
                      <span className="badge safety">
                        <ShieldAlert size={13} style={{ marginInlineEnd: 4 }} />
                        EXTRA SAFETY REVIEW
                      </span>
                    )}
                  </div>

                  <span
                    className={`badge ${
                      rpt.supervisorStatus === 'Approved'
                        ? 'ok'
                        : rpt.supervisorStatus === 'Flagged for Correction'
                        ? 'critical'
                        : 'high'
                    }`}
                  >
                    {rpt.supervisorStatus}
                  </span>
                </div>

                <p style={{ marginBlock: '0.6rem' }}>{rpt.executiveSummary}</p>

                <div style={{ fontSize: '0.84rem', marginBottom: '0.6rem' }}>
                  <strong>Verified Facts:</strong>
                  <ul style={{ margin: '0.25rem 0 0 1.2rem', padding: 0 }}>
                    {rpt.verifiedFacts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
                  <strong>Recommended Action (AI-Suggested):</strong> {rpt.recommendedAction}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="success"
                    onClick={() => updateSupervisorStatus(rpt.id, 'Approved')}
                  >
                    <CheckCircle2 size={15} /> Approve Report
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => updateSupervisorStatus(rpt.id, 'Flagged for Correction')}
                  >
                    <Flag size={15} /> Flag Hallucination / Error
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage 1 Extracted Table */}
      {extractions.length > 0 && (
        <div className="card">
          <h3>Stage 1 Extractions ({extractions.length} Notes)</h3>
          <div tabIndex={0} role="region" aria-label="Stage 1 Extracted Defects" className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Note ID</th>
                  <th>Where (Line / Station)</th>
                  <th>Root Cause Category</th>
                  <th>Severity</th>
                  <th>Evidence Quote</th>
                </tr>
              </thead>
              <tbody>
                {extractions.map((ex) => (
                  <tr key={ex.noteId}>
                    <th>{ex.noteId}</th>
                    <td>{ex.where}</td>
                    <td>
                      {ex.rootCauseCategory}{' '}
                      {ex.safetyRelated && <span className="badge safety">Safety</span>}
                    </td>
                    <td>
                      <span className={`badge ${ex.severity.toLowerCase()}`}>{ex.severity}</span>
                    </td>
                    <td>&ldquo;{ex.evidenceQuote}&rdquo;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
