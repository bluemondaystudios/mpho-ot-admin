// ICD-10 codes for notes and (later) invoice lines.
// COMMON_CODES is a starter list of frequent occupational therapy codes (children, mental health, rehab, work), to speed up picking. It is NOT the full
// South African ICD-10 MIT: any correctly formed code can be typed, and the practice should check
// codes against the current MIT (medical aids reject codes that aren't specific enough).

export interface Icd10Code {
  code: string;
  label: string;
}

export const COMMON_CODES: Icd10Code[] = [
  // Children: development and learning
  { code: 'F82', label: 'Specific developmental disorder of motor function (DCD)' },
  { code: 'F83', label: 'Mixed specific developmental disorders' },
  { code: 'F84.0', label: 'Childhood autism' },
  { code: 'F84.5', label: 'Asperger syndrome' },
  { code: 'F84.9', label: 'Pervasive developmental disorder, unspecified' },
  { code: 'F88', label: 'Other disorders of psychological development (incl. sensory processing)' },
  { code: 'F90.0', label: 'Disturbance of activity and attention (ADHD)' },
  { code: 'F81.8', label: 'Other developmental disorders of scholastic skills (incl. writing)' },
  { code: 'F81.9', label: 'Developmental disorder of scholastic skills, unspecified' },
  { code: 'R62.0', label: 'Delayed milestone' },
  { code: 'R62.8', label: 'Other lack of expected normal physiological development' },
  { code: 'R27.8', label: 'Other and unspecified lack of coordination' },
  { code: 'P07.3', label: 'Other preterm infants (premature birth follow-up)' },
  { code: 'G80.9', label: 'Cerebral palsy, unspecified' },
  { code: 'G80.1', label: 'Spastic diplegic cerebral palsy' },
  { code: 'Q90.9', label: 'Down syndrome, unspecified' },
  { code: 'Z13.4', label: 'Special screening examination for developmental disorders in childhood' },
  // Mental health
  { code: 'F32.9', label: 'Depressive episode, unspecified' },
  { code: 'F33.9', label: 'Recurrent depressive disorder, unspecified' },
  { code: 'F41.1', label: 'Generalized anxiety disorder' },
  { code: 'F41.9', label: 'Anxiety disorder, unspecified' },
  { code: 'F31.9', label: 'Bipolar affective disorder, unspecified' },
  { code: 'F20.9', label: 'Schizophrenia, unspecified' },
  { code: 'F43.1', label: 'Post-traumatic stress disorder' },
  { code: 'F42.9', label: 'Obsessive-compulsive disorder, unspecified' },
  { code: 'F43.2', label: 'Adjustment disorders' },
  { code: 'Z73.0', label: 'Burn-out' },
  // Neurological and physical rehabilitation
  { code: 'I69.4', label: 'Sequelae of stroke, not specified as haemorrhage or infarction' },
  { code: 'I63.9', label: 'Cerebral infarction, unspecified (stroke)' },
  { code: 'G81.9', label: 'Hemiplegia, unspecified' },
  { code: 'S06.9', label: 'Intracranial injury, unspecified (traumatic brain injury)' },
  { code: 'T90.5', label: 'Sequelae of intracranial injury' },
  { code: 'G20', label: "Parkinson's disease" },
  { code: 'G35', label: 'Multiple sclerosis' },
  { code: 'F03', label: 'Unspecified dementia' },
  { code: 'R41.8', label: 'Other symptoms involving cognitive functions and awareness' },
  { code: 'R29.6', label: 'Tendency to fall' },
  { code: 'R26.8', label: 'Other and unspecified abnormalities of gait and mobility' },
  { code: 'Z99.3', label: 'Dependence on wheelchair' },
  // Hand and upper limb
  { code: 'G56.0', label: 'Carpal tunnel syndrome' },
  { code: 'M65.4', label: 'Radial styloid tenosynovitis (de Quervain)' },
  { code: 'M18.9', label: 'Arthrosis of first carpometacarpal joint, unspecified' },
  { code: 'M06.9', label: 'Rheumatoid arthritis, unspecified' },
  { code: 'S52.5', label: 'Fracture of lower end of radius' },
  { code: 'S62.6', label: 'Fracture of other finger' },
  { code: 'M79.7', label: 'Fibromyalgia' },
  { code: 'M54.5', label: 'Low back pain' },
  { code: 'Z96.6', label: 'Presence of orthopaedic joint implants (after joint replacement)' },
  // Work, insurance and medico-legal
  { code: 'Z56.6', label: 'Other physical and mental strain related to work' },
  { code: 'Z02.6', label: 'Examination for insurance purposes (e.g. functional capacity evaluation)' },
  { code: 'Z02.7', label: 'Issue of medical certificate' },
  // Encounter codes
  { code: 'Z50.7', label: 'Occupational therapy and vocational rehabilitation, not elsewhere classified' },
];

/** Upper-cases and tidies a typed code: "e11 9" or "e119" → "E11.9". Returns null if it isn't shaped like an ICD-10 code. */
export function normaliseCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[\s.]/g, '');
  const m = /^([A-Z]\d{2})(\d{1,2})?([+*])?$/.exec(raw);
  if (!m) return null;
  return m[1] + (m[2] ? '.' + m[2] : '') + (m[3] ?? '');
}

/** Codes from the common list matching what's typed (by code or words), best first. */
export function searchCodes(input: string, limit = 8): Icd10Code[] {
  const q = input.trim().toLowerCase();
  if (!q) return [];
  const asCode = normaliseCode(q)?.toLowerCase();
  const words = q.split(/\s+/);
  const scored = COMMON_CODES.map((c) => {
    const code = c.code.toLowerCase();
    const label = c.label.toLowerCase();
    let score = 0;
    if (asCode && code === asCode) score = 100;
    else if (code.startsWith(q.replace(/\s/g, ''))) score = 50;
    else if (words.every((w) => label.includes(w))) score = 10 + (label.startsWith(words[0]!) ? 5 : 0);
    return { c, score };
  }).filter((s) => s.score > 0);
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.c);
}

export function codeLabel(code: string): string | undefined {
  return COMMON_CODES.find((c) => c.code === code)?.label;
}
