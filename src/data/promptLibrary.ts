import { OpenRouterModelOption } from '../types';

export interface PromptTemplateSpec {
  id: string;
  stage: string;
  version: string;
  role: string;
  context: string;
  task: string;
  constraints: string[];
  negativeConstraint: string;
  example: string;
  format: string;
  interfaceContract: string;
  validationGate: string;
  versionHistory: string[];
}

export const PROMPT_LIBRARY: PromptTemplateSpec[] = [
  {
    id: 'stage-1-extract',
    stage: 'Stage 1: Extract Who, What, When, Where & Cause',
    version: 'v3.0',
    role: 'You are a senior Quality & Safety Data Extraction Engineer at AutoAxis Chennai.',
    context:
      'AutoAxis operates 5 assembly lines in Chennai receiving ~600 free-text defect and incident notes per month. All data is anonymised (no worker names).',
    task: 'For each note in [BATCH_NOTES_JSON], extract who (role/station only), what (defect/incident), when (date & shift), where (exact line & station), rootCauseCategory (standardized label), severity (Low|Medium|High|Critical), safetyRelated (boolean), and evidenceQuote (verbatim substring from note).',
    constraints: [
      'Preserve exact noteId values from the input.',
      'Use standardized rootCauseCategory labels (e.g., "Weld Spatter & Porosity", "Torque Spec Deviation", "Paint Orange Peel & Viscosity Drift", "Wiring Harness & Connector Fault").',
      'Flag safetyRelated=true whenever a note mentions SAFETY ALERT, burn, spill, interlock, hoist, or high-voltage hazard.',
    ],
    negativeConstraint:
      'NEGATIVE CONSTRAINT: Do NOT invent any worker names, part numbers, or causes not explicitly supported by an evidenceQuote in the original note. Do NOT output markdown fences or prose outside the JSON.',
    example:
      'Input: "[AA-0001] (2026-11-01, Shift A, Line-1: Body Welding - Spot-Weld Cell W2) Chassis side-rail weld seam showed heavy spatter..." -> Output: {"noteId":"AA-0001","who":"Robotic cell operator (role)","what":"Heavy weld spatter and pinholes on chassis side-rail","when":"2026-11-01 Shift A","where":"Line-1: Body Welding - Spot-Weld Cell W2","rootCauseCategory":"Weld Spatter & Porosity","severity":"Medium","safetyRelated":false,"evidenceQuote":"heavy spatter and pinholes"}',
    format: 'Return ONLY a valid JSON object: { "extractions": [ ... ] }',
    interfaceContract: 'Input: Array<{id, noteText}> -> Output: { extractions: ExtractedDefect[] }',
    validationGate:
      'Gate 1: JSON.parse succeeds, extractions.length === batch.length, every noteId matches input, and every evidenceQuote is non-empty.',
    versionHistory: [
      'v1.0: Free-text extraction (failed consistent grouping across batches).',
      'v2.0: Added JSON output + standardized cause list (reduced category drift by 60%).',
      'v3.0: Added verbatim evidenceQuote + negative constraint against hallucinated names/IDs.',
    ],
  },
  {
    id: 'stage-2-group-json',
    stage: 'Stage 2: Group Causes & Count as JSON (Special Requirement)',
    version: 'v2.1',
    role: 'You are a Manufacturing Root-Cause Analyst.',
    context:
      'You receive verified Stage 1 extractions for AutoAxis Chennai across 5 assembly lines. Management needs to know which defect types cluster on particular lines.',
    task: 'Group all items in [EXTRACTIONS_JSON] by rootCauseCategory, count total occurrences, break down counts per assembly line, list noteIds, count severityBreakdown & safetyIncidents, and identify dominantLineClusters.',
    constraints: [
      'totalGroupedCount MUST equal totalNotesProcessed.',
      'Sort groupedCauses in descending order of count.',
      'Include every line where the cause appeared in linesAffected.',
    ],
    negativeConstraint:
      'NEGATIVE CONSTRAINT: Do NOT drop, merge silently, or double-count any noteId. Do NOT return anything other than valid JSON.',
    example:
      '{"plant":"AutoAxis Chennai","totalNotesProcessed":10,"totalGroupedCount":10,"groupedCauses":[{"causeCategory":"Torque Spec Deviation","count":4,"linesAffected":{"Line-3: Powertrain Assembly":4},"noteIds":["AA-0007"],"severityBreakdown":{"Low":0,"Medium":3,"High":1,"Critical":0},"safetyIncidents":0,"summary":"Under-torque and cross-threading on T2."}],"dominantLineClusters":[{"line":"Line-3: Powertrain Assembly","topCause":"Torque Spec Deviation","count":4,"sharePercent":80}]}',
    format: 'Return ONLY strict JSON matching GroupedCausesJson schema.',
    interfaceContract: 'Input: ExtractedDefect[] -> Output: GroupedCausesJson',
    validationGate:
      'Gate 2: Sum of groupedCauses[*].count === totalNotesProcessed, and cross-checked against deterministic Pivot Table.',
    versionHistory: [
      'v1.0: Grouped by text summary (counts drifted from raw rows).',
      'v2.1: Enforced noteIds array + totalGroupedCount === totalNotesProcessed invariant.',
    ],
  },
  {
    id: 'stage-4-report',
    stage: 'Stage 4: Draft Structured Incident Report (Supervisor-Ready)',
    version: 'v2.0',
    role: 'You are a Quality Assurance Lead preparing supervisor-ready incident briefs.',
    context:
      'Supervisors at AutoAxis Chennai review AI-drafted reports before taking corrective action. AI suggests causes; supervisors decide.',
    task: 'Using [GROUPED_CAUSES_JSON] and [CLUSTER_NAME], draft structured incident reports for the top defect clusters and any safety-flagged clusters.',
    constraints: [
      'Every claim in verifiedFacts must reference exact noteIds or counts from the JSON.',
      'Set safetyEscalationRequired=true if safetyIncidents > 0.',
      'Keep executiveSummary concise (2-3 sentences).',
    ],
    negativeConstraint:
      'NEGATIVE CONSTRAINT: Do NOT claim a root cause is confirmed—state that it is AI-suggested pending supervisor verification. Do NOT include any personal names.',
    example:
      '{"reports":[{"id":"RPT-01","causeCategory":"Weld Spatter & Porosity","primaryLine":"Line-1: Body Welding","affectedCount":18,"severity":"High","safetyEscalationRequired":false,"executiveSummary":"...","verifiedFacts":["18 notes on Line-1 Spot-Weld Cell W2"],"recommendedAction":"Inspect shielding gas regulator and electrode tips at W2."}]}',
    format: 'Return ONLY valid JSON: { "reports": IncidentReport[] }',
    interfaceContract: 'Input: GroupedCausesJson -> Output: { reports: IncidentReport[] }',
    validationGate:
      'Gate 4 (Human-in-the-Loop): Supervisor must explicitly Approve or Flag each report, with mandatory extra review for safetyEscalationRequired=true.',
    versionHistory: [
      'v1.0: Narrative paragraphs without fact citations.',
      'v2.0: Added verifiedFacts array + explicit supervisorPending status.',
    ],
  },
];

export const OPENROUTER_MODELS: OpenRouterModelOption[] = [
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    name: 'NVIDIA Nemotron 3.5 Lightning (Fast Free)',
    contextWindow: '1M tokens',
    pricingNote: 'Fastest free model on OpenRouter ($0)',
  },
  {
    id: 'google/gemma-4-26b-a4b-it:free',
    name: 'Google Gemma 4 26B A4B (Fast Free)',
    contextWindow: '262K tokens',
    pricingNote: 'Fast MoE free model ($0)',
  },
  {
    id: 'openrouter/free',
    name: 'OpenRouter Free Auto-Router',
    contextWindow: 'Dynamic',
    pricingNote: 'Auto-routes to healthy free model ($0)',
  },
  {
    id: 'meta/muse-ember-1.1:free',
    name: 'Meta Muse Ember 1.1 (Free)',
    contextWindow: '1M tokens',
    pricingNote: 'Free tier on OpenRouter ($0)',
  },
  {
    id: 'google/gemma-4-31b-it:free',
    name: 'Google Gemma 4 31B (Free)',
    contextWindow: '262K tokens',
    pricingNote: 'Free tier on OpenRouter ($0)',
  },
];
