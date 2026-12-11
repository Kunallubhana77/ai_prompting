export type AssemblyLine =
  | 'Line-1: Body Welding'
  | 'Line-2: Paint Shop'
  | 'Line-3: Powertrain Assembly'
  | 'Line-4: Electrical & Wiring'
  | 'Line-5: Final Trim & QC';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface DefectNote {
  id: string;
  date: string;
  shift: 'Shift A (06:00-14:00)' | 'Shift B (14:00-22:00)' | 'Shift C (22:00-06:00)';
  line: AssemblyLine;
  station: string;
  noteText: string;
  /** Ground-truth synthetic tag used for deterministic pivot-table cross-check */
  syntheticTag: string;
  safetyFlag: boolean;
}

export interface ExtractedDefect {
  noteId: string;
  who: string;
  what: string;
  when: string;
  where: string;
  rootCauseCategory: string;
  severity: SeverityLevel;
  safetyRelated: boolean;
  evidenceQuote: string;
}

export interface GroupedCauseItem {
  causeCategory: string;
  count: number;
  linesAffected: Record<string, number>;
  noteIds: string[];
  severityBreakdown: Record<SeverityLevel, number>;
  safetyIncidents: number;
  summary: string;
}

export interface GroupedCausesJson {
  plant: 'AutoAxis Chennai';
  totalNotesProcessed: number;
  totalGroupedCount: number;
  groupedCauses: GroupedCauseItem[];
  dominantLineClusters: Array<{
    line: string;
    topCause: string;
    count: number;
    sharePercent: number;
  }>;
}

export interface IncidentReport {
  id: string;
  causeCategory: string;
  primaryLine: string;
  affectedCount: number;
  severity: SeverityLevel;
  safetyEscalationRequired: boolean;
  executiveSummary: string;
  verifiedFacts: string[];
  recommendedAction: string;
  supervisorStatus: 'Pending Review' | 'Approved' | 'Flagged for Correction';
  supervisorNotes?: string;
}

export type ValidationScore = 'Correct' | 'Partly correct' | 'Wrong' | 'Unverifiable';

export interface ValidationCase {
  noteId: string;
  originalNote: string;
  extractedCause: string;
  extractedLine: string;
  score: ValidationScore;
  hallucinationNote: string;
  fixApplied: string;
}

export interface ReliabilityRun {
  runNumber: number;
  validJson: boolean;
  totalCountMatched: boolean;
  causesDetected: number;
  topCause: string;
  latencyMs: number;
  error?: string;
}

export interface ToolComparisonResult {
  modelId: string;
  label: string;
  validJsonRate: string;
  accuracyScore: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  rawOutput: string;
  error?: string;
}

export interface OpenRouterModelOption {
  id: string;
  name: string;
  contextWindow: string;
  pricingNote: string;
}
