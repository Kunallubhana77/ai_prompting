import { AssemblyLine, DefectNote } from '../types';

interface ClusterTemplate {
  line: AssemblyLine;
  station: string;
  causeTag: string;
  safetyFlag: boolean;
  templates: string[];
}

const CLUSTER_TEMPLATES: ClusterTemplate[] = [
  // Line 1: Body Welding — clusters heavily on Weld Spatter / Porosity & Jig Misalignment
  {
    line: 'Line-1: Body Welding',
    station: 'Spot-Weld Cell W2',
    causeTag: 'Weld Spatter & Porosity',
    safetyFlag: false,
    templates: [
      'Chassis side-rail weld seam showed heavy spatter and pinholes at Spot-Weld Cell W2; shielding gas pressure dropped below spec.',
      'Repeated weld porosity observed on A-pillar joints at Cell W2 during batch run; electrode tip wear suspected.',
      'Spot weld burn-through and excess spatter on floor pan flange at W2; operator role: robotic cell tender reported unstable arc.',
      'Porosity cavities found in 4 door-frame welds from Cell W2; gas nozzle clogged with slag.',
    ],
  },
  {
    line: 'Line-1: Body Welding',
    station: 'Fixture Jig W4',
    causeTag: 'Fixture & Jig Misalignment',
    safetyFlag: false,
    templates: [
      'Body-in-white roof panel shifted 2.5mm left after clamping at Fixture Jig W4; locating pin worn out.',
      'Clamp actuator on Jig W4 delayed closing, causing asymmetric weld gap on front fender mount.',
      'Alignment gauge failed on 3 sub-frames exiting Jig W4; pneumatic clamp pressure fluctuating.',
    ],
  },
  {
    line: 'Line-1: Body Welding',
    station: 'Robotic Arm W1',
    causeTag: 'Safety Guard / Interlock Fault',
    safetyFlag: true,
    templates: [
      'SAFETY ALERT: Light curtain sensor at Robotic Arm W1 tripped intermittently without obstruction; maintenance lock-out triggered.',
      'SAFETY ALERT: Hot weld slag escaped containment shield near walkway at W1; minor burn hazard reported, no injury.',
    ],
  },

  // Line 2: Paint Shop — clusters heavily on Paint Orange Peel / Dust Contamination
  {
    line: 'Line-2: Paint Shop',
    station: 'Primer Booth P1',
    causeTag: 'Dust & Particulate Contamination',
    safetyFlag: false,
    templates: [
      'Fine dust nibs embedded in clearcoat on bonnet panels from Primer Booth P1; intake HEPA filter differential pressure high.',
      'Lint and particulate specks visible on 6 sedan roofs after Booth P1 bake; airlock seal torn.',
      'Surface contamination pits on left quarter panels exiting Booth P1; booth humidity spiked to 74%.',
    ],
  },
  {
    line: 'Line-2: Paint Shop',
    station: 'Topcoat Spray P3',
    causeTag: 'Paint Orange Peel & Viscosity Drift',
    safetyFlag: false,
    templates: [
      'Severe orange peel texture on bumper fascias at Topcoat Spray P3; paint viscosity measured 4 seconds above target.',
      'Uneven metallic flake and sagging runs on rear doors at P3; atomizer bell RPM dropped.',
      'Gloss reading below 82 GU on metallic blue batch from P3 due to incorrect reducer ratio.',
    ],
  },
  {
    line: 'Line-2: Paint Shop',
    station: 'Solvent Flush P2',
    causeTag: 'Chemical / Fume Ventilation Alert',
    safetyFlag: true,
    templates: [
      'SAFETY ALERT: Solvent odor detected outside Solvent Flush P2 enclosure; exhaust damper stuck at 30% open.',
      'SAFETY ALERT: Minor solvent spill near mixing drum at P2; spill kit deployed and floor cordoned off.',
    ],
  },

  // Line 3: Powertrain Assembly — clusters heavily on Torque Spec Deviation & Oil Seal Leak
  {
    line: 'Line-3: Powertrain Assembly',
    station: 'Torque Station T2',
    causeTag: 'Torque Spec Deviation',
    safetyFlag: false,
    templates: [
      'DC nutrunner at Torque Station T2 logged under-torque (38 Nm vs 45 Nm spec) on cylinder head bolts.',
      'Cross-threaded exhaust manifold stud at T2; spindle clutch slipped during final rundown.',
      'Torque controller at T2 failed to sync with MES, leaving 5 flywheel bolts unverified.',
    ],
  },
  {
    line: 'Line-3: Powertrain Assembly',
    station: 'Crankcase Seal T4',
    causeTag: 'Gasket & Oil Seal Leak',
    safetyFlag: false,
    templates: [
      'Oil weep detected during pressure decay test at Crankcase Seal T4; rear main seal lip nicked during press-fit.',
      'Transmission housing gasket pinched at T4 causing 12 kPa pressure drop on leak tester.',
      'Coolant O-ring rolled out of groove on water pump mount at Station T4.',
    ],
  },
  {
    line: 'Line-3: Powertrain Assembly',
    station: 'Engine Hoist T1',
    causeTag: 'Hoist / Pinch-Point Hazard',
    safetyFlag: true,
    templates: [
      'SAFETY ALERT: Overhead engine hoist chain at T1 jerked 15cm during lowering; brake caliper inspected and tagged out.',
    ],
  },

  // Line 4: Electrical & Wiring — clusters heavily on Harness Connector & Sensor Fault
  {
    line: 'Line-4: Electrical & Wiring',
    station: 'Dashboard Harness E1',
    causeTag: 'Wiring Harness & Connector Fault',
    safetyFlag: false,
    templates: [
      'CAN-bus continuity test failed at Dashboard Harness E1; Pin 14 bent inside 24-pin bulkhead connector.',
      'Loose ground lug on ABS module harness at Station E1 caused intermittent ECU boot failure.',
      'Pinch-damaged wire insulation on door-sill harness routed through E1 clip.',
      'Wrong-color terminal inserted in airbag sensor pigtail at E1; caught by poka-yoke tester.',
    ],
  },
  {
    line: 'Line-4: Electrical & Wiring',
    station: 'EOL Sensor Bench E3',
    causeTag: 'ECU & Sensor Calibration Error',
    safetyFlag: false,
    templates: [
      'Steering angle sensor zero-point calibration timed out at EOL Bench E3; firmware v4.2 mismatch.',
      'Rear parking radar threw false obstacle fault at E3 due to bumper bracket angle.',
    ],
  },
  {
    line: 'Line-4: Electrical & Wiring',
    station: 'HV Battery Bay E5',
    causeTag: 'High-Voltage Insulation Alert',
    safetyFlag: true,
    templates: [
      'SAFETY ALERT: Insulation resistance tester at HV Bay E5 tripped at 80 MOhm (below 100 MOhm threshold); bay isolated.',
    ],
  },

  // Line 5: Final Trim & QC — clusters on Trim Gap / Fastener & Glass Seal
  {
    line: 'Line-5: Final Trim & QC',
    station: 'Windshield Glazing F2',
    causeTag: 'Glass Seal & Water Ingress',
    safetyFlag: false,
    templates: [
      'Water shower test at Final QC revealed droplet ingress at top-right windshield corner; urethane bead gap at F2.',
      'Rear quarter glass molding lifted 3mm after curing at Station F2.',
    ],
  },
  {
    line: 'Line-5: Final Trim & QC',
    station: 'Interior Trim F1',
    causeTag: 'Trim Panel Gap & Clip Breakage',
    safetyFlag: false,
    templates: [
      'Center console bezel misaligned by 4mm at Interior Trim F1; two retention clips snapped.',
      'B-pillar trim rattle heard on NVH bump track; foam isolator pad missing from F1 kit.',
      'Glovebox latch binds when closed; striker plate mounted off-center at F1.',
    ],
  },
];

const SHIFTS: DefectNote['shift'][] = [
  'Shift A (06:00-14:00)',
  'Shift B (14:00-22:00)',
  'Shift C (22:00-06:00)',
];

/**
 * Generates deterministic, anonymised synthetic defect notes for AutoAxis Chennai
 * across 5 assembly lines with clear line-level defect clusters.
 */
export function generateSyntheticNotes(count = 120): DefectNote[] {
  const notes: DefectNote[] = [];
  const startDate = new Date('2026-11-01T00:00:00Z');

  // Weighted distribution so each line has a dominant cluster
  const weightedPool: ClusterTemplate[] = [
    CLUSTER_TEMPLATES[0], CLUSTER_TEMPLATES[0], CLUSTER_TEMPLATES[0], // L1 Weld Spatter
    CLUSTER_TEMPLATES[1], CLUSTER_TEMPLATES[1], // L1 Jig
    CLUSTER_TEMPLATES[2], // L1 Safety
    CLUSTER_TEMPLATES[3], CLUSTER_TEMPLATES[3], // L2 Dust
    CLUSTER_TEMPLATES[4], CLUSTER_TEMPLATES[4], CLUSTER_TEMPLATES[4], // L2 Orange Peel
    CLUSTER_TEMPLATES[5], // L2 Safety
    CLUSTER_TEMPLATES[6], CLUSTER_TEMPLATES[6], CLUSTER_TEMPLATES[6], // L3 Torque
    CLUSTER_TEMPLATES[7], CLUSTER_TEMPLATES[7], // L3 Seal
    CLUSTER_TEMPLATES[8], // L3 Safety
    CLUSTER_TEMPLATES[9], CLUSTER_TEMPLATES[9], CLUSTER_TEMPLATES[9], // L4 Harness
    CLUSTER_TEMPLATES[10], // L4 Sensor
    CLUSTER_TEMPLATES[11], // L4 Safety
    CLUSTER_TEMPLATES[12], CLUSTER_TEMPLATES[12], // L5 Glass
    CLUSTER_TEMPLATES[13], CLUSTER_TEMPLATES[13], // L5 Trim
  ];

  for (let i = 0; i < count; i++) {
    const bucket = weightedPool[i % weightedPool.length];
    const template = bucket.templates[i % bucket.templates.length];
    const dayOffset = Math.floor((i / count) * 28);
    const noteDate = new Date(startDate.getTime() + dayOffset * 86400000);
    const dateStr = noteDate.toISOString().slice(0, 10);
    const shift = SHIFTS[i % SHIFTS.length];
    const id = `AA-${String(i + 1).padStart(4, '0')}`;

    notes.push({
      id,
      date: dateStr,
      shift,
      line: bucket.line,
      station: bucket.station,
      noteText: `[${id}] (${dateStr}, ${shift}, ${bucket.line} - ${bucket.station}) ${template}`,
      syntheticTag: bucket.causeTag,
      safetyFlag: bucket.safetyFlag,
    });
  }

  return notes;
}

export function notesToCsv(notes: DefectNote[]): string {
  const header = 'id,date,shift,line,station,safetyFlag,syntheticTag,noteText';
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = notes.map((n) =>
    [
      escape(n.id),
      escape(n.date),
      escape(n.shift),
      escape(n.line),
      escape(n.station),
      String(n.safetyFlag),
      escape(n.syntheticTag),
      escape(n.noteText),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
