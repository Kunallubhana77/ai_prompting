import {
  DefectNote,
  ExtractedDefect,
  GroupedCausesJson,
  IncidentReport,
  SeverityLevel,
} from '../types';
import { callOpenRouter, parseJsonSafe } from './openrouter';

export interface Stage1GateResult {
  extractions: ExtractedDefect[];
  passedGate: boolean;
  gateMessage: string;
  latencyMs: number;
  tokens: number;
}

export interface Stage2GateResult {
  groupedJson: GroupedCausesJson;
  passedGate: boolean;
  gateMessage: string;
  latencyMs: number;
  tokens: number;
}

export interface Stage4Result {
  reports: IncidentReport[];
  latencyMs: number;
  tokens: number;
}

/**
 * Stage 1: Extract structured fields (who, what, when, where, rootCauseCategory, severity, safetyRelated, evidenceQuote)
 */
export async function runStage1Extract(
  batch: DefectNote[],
  model: string,
  apiKey?: string
): Promise<Stage1GateResult> {
  const systemPrompt = `You are a senior Quality & Safety Data Extraction Engineer at AutoAxis Chennai.
Context: AutoAxis operates 5 assembly lines in Chennai receiving free-text defect/incident notes. All data is anonymised.
Task: Extract structured fields for EVERY note in the input array.
Use standardized rootCauseCategory names where applicable:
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
3. NEGATIVE CONSTRAINT: Do NOT invent worker names or causes not supported by a verbatim evidenceQuote from the note.
4. Return ONLY valid JSON: {"extractions":[{"noteId":"","who":"","what":"","when":"","where":"","rootCauseCategory":"","severity":"Low|Medium|High|Critical","safetyRelated":false,"evidenceQuote":""}]}`;

  const userPrompt = JSON.stringify(batch.map((n) => ({ id: n.id, noteText: n.noteText })));

  const res = await callOpenRouter({
    apiKey,
    model,
    temperature: 0.1,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  const parsed = parseJsonSafe<{ extractions?: ExtractedDefect[] }>(res.content);
  const extractions = parsed.data?.extractions ?? [];
  const inputIds = new Set(batch.map((b) => b.id));
  const matchedIds = extractions.filter((e) => inputIds.has(e.noteId) && e.evidenceQuote?.trim()).length;

  const passedGate = Boolean(parsed.data && extractions.length === batch.length && matchedIds === batch.length);
  const gateMessage = passedGate
    ? `Gate 1 Passed: ${extractions.length}/${batch.length} notes extracted with valid IDs & evidence quotes.`
    : `Gate 1 Warning: Extracted ${extractions.length}/${batch.length} notes (${matchedIds} verified). ${parsed.error || ''}`;

  return {
    extractions,
    passedGate,
    gateMessage,
    latencyMs: res.latencyMs,
    tokens: res.usage?.total_tokens ?? 0,
  };
}

/**
 * Stage 2: Group extracted defects by cause and return grouped causes as JSON (Special Requirement)
 */
export async function runStage2GroupJson(
  extractions: ExtractedDefect[],
  model: string,
  apiKey?: string
): Promise<Stage2GateResult> {
  const systemPrompt = `You are a Manufacturing Root-Cause Analyst at AutoAxis Chennai.
Task: Group the provided Stage 1 extractions by rootCauseCategory, count occurrences, break down by assembly line, and identify dominantLineClusters.
Constraints:
1. totalGroupedCount MUST equal totalNotesProcessed (${extractions.length}).
2. Sort groupedCauses descending by count.
3. NEGATIVE CONSTRAINT: Do NOT drop, invent, or double-count any noteId. Return ONLY valid JSON.
Schema:
{
  "plant": "AutoAxis Chennai",
  "totalNotesProcessed": number,
  "totalGroupedCount": number,
  "groupedCauses": [
    {
      "causeCategory": string,
      "count": number,
      "linesAffected": { "<line>": number },
      "noteIds": string[],
      "severityBreakdown": { "Low": number, "Medium": number, "High": number, "Critical": number },
      "safetyIncidents": number,
      "summary": string
    }
  ],
  "dominantLineClusters": [
    { "line": string, "topCause": string, "count": number, "sharePercent": number }
  ]
}`;

  const compactExtractions = extractions.map((e) => ({
    noteId: e.noteId,
    line: e.where.split(' - ')[0] || e.where,
    rootCauseCategory: e.rootCauseCategory,
    severity: e.severity,
    safetyRelated: e.safetyRelated,
  }));

  const res = await callOpenRouter({
    apiKey,
    model,
    temperature: 0.05,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: JSON.stringify(compactExtractions) },
    ],
  });

  const parsed = parseJsonSafe<GroupedCausesJson>(res.content);
  const fallback: GroupedCausesJson = parsed.data ?? {
    plant: 'AutoAxis Chennai',
    totalNotesProcessed: extractions.length,
    totalGroupedCount: 0,
    groupedCauses: [],
    dominantLineClusters: [],
  };

  const sumCounts = fallback.groupedCauses.reduce((acc, g) => acc + (Number(g.count) || 0), 0);
  const passedGate = Boolean(parsed.data && sumCounts === extractions.length);
  const gateMessage = passedGate
    ? `Gate 2 Passed: Grouped JSON sum (${sumCounts}) matches extracted notes (${extractions.length}).`
    : `Gate 2 Warning: Grouped sum (${sumCounts}) vs extracted (${extractions.length}). ${parsed.error || ''}`;

  return {
    groupedJson: fallback,
    passedGate,
    gateMessage,
    latencyMs: res.latencyMs,
    tokens: res.usage?.total_tokens ?? 0,
  };
}

/**
 * Stage 4: Draft structured incident reports for top clusters & safety incidents
 */
export async function runStage4Reports(
  groupedJson: GroupedCausesJson,
  model: string,
  apiKey?: string
): Promise<Stage4Result> {
  const systemPrompt = `You are a Quality Assurance Lead at AutoAxis Chennai preparing supervisor-ready incident reports.
Task: Draft structured incident reports for the top 5 defect clusters and any cause with safetyIncidents > 0.
Constraints:
1. Cite exact noteIds and counts from the input JSON in verifiedFacts.
2. Set safetyEscalationRequired=true whenever safetyIncidents > 0.
3. NEGATIVE CONSTRAINT: State clearly that causes are AI-suggested pending supervisor verification. Never include personal names.
Return ONLY valid JSON:
{
  "reports": [
    {
      "id": "RPT-01",
      "causeCategory": string,
      "primaryLine": string,
      "affectedCount": number,
      "severity": "Low|Medium|High|Critical",
      "safetyEscalationRequired": boolean,
      "executiveSummary": string,
      "verifiedFacts": string[],
      "recommendedAction": string
    }
  ]
}`;

  const res = await callOpenRouter({
    apiKey,
    model,
    temperature: 0.15,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: JSON.stringify(groupedJson) },
    ],
  });

  const parsed = parseJsonSafe<{
    reports?: Array<Omit<IncidentReport, 'supervisorStatus' | 'supervisorNotes'>>;
  }>(res.content);

  const reports: IncidentReport[] = (parsed.data?.reports ?? []).map((r, idx) => ({
    ...r,
    id: r.id || `RPT-${String(idx + 1).padStart(2, '0')}`,
    severity: (['Low', 'Medium', 'High', 'Critical'].includes(r.severity) ? r.severity : 'Medium') as SeverityLevel,
    supervisorStatus: 'Pending Review',
  }));

  return {
    reports,
    latencyMs: res.latencyMs,
    tokens: res.usage?.total_tokens ?? 0,
  };
}

export interface PivotRow {
  cause: string;
  lineCounts: Record<string, number>;
  total: number;
  dominantLine: string;
}

/**
 * Stage 3: Deterministic Pivot Table builder to cross-check AI counts and answer
 * "Which defect types cluster on particular lines?"
 */
export function buildPivotTable(
  items: Array<{ line: string; cause: string }>
): { lines: string[]; rows: PivotRow[]; grandTotal: number } {
  const lineSet = new Set<string>();
  const matrix = new Map<string, Map<string, number>>();

  for (const item of items) {
    lineSet.add(item.line);
    if (!matrix.has(item.cause)) {
      matrix.set(item.cause, new Map());
    }
    const row = matrix.get(item.cause)!;
    row.set(item.line, (row.get(item.line) ?? 0) + 1);
  }

  const lines = Array.from(lineSet).sort();
  const rows: PivotRow[] = Array.from(matrix.entries())
    .map(([cause, lineMap]) => {
      const lineCounts: Record<string, number> = {};
      let total = 0;
      let dominantLine = '';
      let maxCount = -1;
      for (const l of lines) {
        const c = lineMap.get(l) ?? 0;
        lineCounts[l] = c;
        total += c;
        if (c > maxCount) {
          maxCount = c;
          dominantLine = l;
        }
      }
      return { cause, lineCounts, total, dominantLine };
    })
    .sort((a, b) => b.total - a.total);

  return { lines, rows, grandTotal: items.length };
}
