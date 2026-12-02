// Splits the practice name for PDF headers: the person's name large, the profession on a line beneath it
// ("Mpho Lefophane" / "OCCUPATIONAL THERAPY"), as in the app's wordmark. Names without a known profession stay on one line.

const PROFESSIONS = ['Occupational Therapy', 'Occupational Therapists', 'Occupational Therapist'];

export function splitPracticeName(full: string): { name: string; sub: string | null } {
  const trimmed = full.trim().replace(/\s+/g, ' ');
  for (const p of PROFESSIONS) {
    if (trimmed.length > p.length && trimmed.toLowerCase().endsWith(` ${p.toLowerCase()}`)) {
      return { name: trimmed.slice(0, -p.length).trim(), sub: trimmed.slice(-p.length) };
    }
  }
  return { name: trimmed, sub: null };
}
