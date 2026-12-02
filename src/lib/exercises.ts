// Home programmes: the library's skill areas, how a dose is written, and a starter list.
import type { BodyArea, Exercise, ProgrammeItem } from './types';

export const BODY_AREAS: { value: BodyArea; label: string }[] = [
  { value: 'fine_motor', label: 'Fine motor' },
  { value: 'handwriting', label: 'Handwriting' },
  { value: 'visual_motor', label: 'Visual perception' },
  { value: 'sensory', label: 'Sensory' },
  { value: 'gross_motor', label: 'Gross motor' },
  { value: 'hand_upper_limb', label: 'Hand & arm' },
  { value: 'daily_living', label: 'Daily living' },
  { value: 'cognition', label: 'Cognition' },
  { value: 'wellbeing', label: 'Coping & wellbeing' },
  { value: 'general', label: 'General' },
];

export const bodyAreaLabel = (v: BodyArea): string => BODY_AREAS.find((a) => a.value === v)?.label ?? v;

export const FREQUENCIES = ['Once a day', 'Twice a day', '3 times a day', 'Every second day', '3 times a week'];

/** "3 sets × 12 reps · hold 5 s · Twice a day" (only the parts that are set). */
export function doseText(i: Pick<ProgrammeItem, 'sets' | 'reps' | 'hold_seconds' | 'frequency'>): string {
  const parts: string[] = [];
  if (i.sets && i.reps) parts.push(`${i.sets} ${i.sets === 1 ? 'set' : 'sets'} × ${i.reps} ${i.reps === 1 ? 'rep' : 'reps'}`);
  else if (i.sets) parts.push(`${i.sets} ${i.sets === 1 ? 'set' : 'sets'}`);
  else if (i.reps) parts.push(`${i.reps} ${i.reps === 1 ? 'rep' : 'reps'}`);
  if (i.hold_seconds) parts.push(`hold ${i.hold_seconds} s`);
  if (i.frequency) parts.push(i.frequency);
  return parts.join(' · ');
}

/** A programme item from a library exercise, with its usual dose. */
export function itemFromExercise(e: Exercise): ProgrammeItem {
  return {
    exercise_id: e.id, name: e.name, instructions: e.instructions, image_path: e.image_path,
    sets: e.default_sets, reps: e.default_reps, hold_seconds: e.default_hold_seconds, frequency: e.default_frequency, notes: null,
  };
}

/** Library search: every word must appear in the name, area or instructions. */
export function matchesExercise(e: Pick<Exercise, 'name' | 'body_area' | 'instructions'>, query: string): boolean {
  const hay = `${e.name} ${bodyAreaLabel(e.body_area)} ${e.instructions}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

/** File name for the PDF: "Exercises-Thabo-Molefe-2026-11-30.pdf" */
export function programmeFileName(firstName: string, lastName: string, dateIso: string): string {
  const clean = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `Exercises-${[clean(firstName), clean(lastName)].filter(Boolean).join('-')}-${dateIso}.pdf`;
}

export function programmeShareText(firstName: string, practiceName: string): string {
  return `Hi ${firstName}, here is your home programme. Do the activities as shown, and let us know if anything is too hard or causes pain. ${practiceName}`;
}

type Starter = Pick<Exercise, 'name' | 'body_area' | 'instructions' | 'default_sets' | 'default_reps' | 'default_hold_seconds' | 'default_frequency'>;
const s = (name: string, body_area: BodyArea, instructions: string, sets: number | null, reps: number | null, hold: number | null, freq = 'Once a day'): Starter =>
  ({ name, body_area, instructions, default_sets: sets, default_reps: reps, default_hold_seconds: hold, default_frequency: freq });

/** Common home-programme activities to start the library with. Mpho reviews, rewords or retires them. */
export const STARTER_EXERCISES: Starter[] = [
  s('Threading beads', 'fine_motor', 'Thread large beads onto a shoelace or pipe cleaner. Hold the lace in one hand and the bead between thumb and pointer finger. Go smaller as it gets easier.', null, null, null),
  s('Tong transfer', 'fine_motor', 'Use kitchen tongs or tweezers to move pom-poms, cotton balls or beans from one bowl to another. Keep the tongs in a pencil-like grip.', null, 20, null),
  s('Clothes pegs on a card', 'fine_motor', 'Squeeze clothes pegs open with thumb and pointer finger and clip them around the edge of a piece of cardboard. Then take them off again.', 2, 10, null),
  s('Tearing and scrunching paper', 'fine_motor', 'Tear scrap paper into small pieces with the fingertips, then scrunch each piece into a tight ball using one hand only. Use the balls for a picture.', null, null, null),
  s('Pre-writing shapes on a wall', 'handwriting', 'Tape paper to a wall or use a chalkboard at eye level. Draw lines, circles, crosses and squares, starting at the top. Big movements first, then smaller.', null, null, null),
  s('Letters in sand or shaving foam', 'handwriting', 'Spread sand, salt or shaving foam on a tray. Write the letters practised this week with the pointer finger, saying how each one starts.', null, 10, null),
  s('Copying a sentence', 'handwriting', 'Copy a short sentence from a card next to the page. Sit with feet flat, the page slanted, and the helper hand holding the paper. Check spaces between words.', null, 1, null),
  s('Mazes and dot-to-dots', 'visual_motor', 'Work through a maze or dot-to-dot with a pencil, trying to stay inside the lines. Go slowly; accuracy matters more than speed.', null, null, null),
  s('Spot the difference', 'visual_motor', 'Look for the differences between two pictures. Point to each one and say what is different.', null, null, null),
  s('Wall push-ups', 'sensory', 'Stand an arm’s length from a wall, hands flat on it. Bend the elbows to bring the chest towards the wall, then push away. Good before homework or bedtime.', 2, 10, null),
  s('Animal walks', 'sensory', 'Move across the room as a bear (hands and feet), crab (tummy up) or frog (jumps). Heavy work like this helps the body feel calm and organised.', 3, null, null),
  s('Deep-pressure squeezes', 'sensory', 'With permission, give firm, slow squeezes to the shoulders, arms and hands, or roll a large ball firmly over the back. Stop if your child dislikes it.', null, 5, null),
  s('Catch and throw', 'gross_motor', 'Throw and catch a medium ball or bean bag with a partner, starting close together. Move further apart as catching improves. Try one-handed later.', 2, 10, null),
  s('Lazy-eight drawing', 'gross_motor', 'Draw a large sideways figure eight on a whiteboard or in the air, crossing the middle of the body. Keep the head still and follow the hand with the eyes.', 2, 10, null),
  s('Single-leg stand', 'gross_motor', 'Stand near a counter or wall and lift one foot. Keep your balance, touching the support only if needed. Swap legs.', 2, 3, 15),
  s('Tendon gliding', 'hand_upper_limb', 'Start with fingers straight. Move slowly through: hook fist, full fist, table-top, straight fist. Hold each position, then return to straight.', 2, 10, 3, 'Three times a day'),
  s('Putty squeeze', 'hand_upper_limb', 'Squeeze therapy putty in the palm with all fingers, then roll it into a sausage and pinch along it with thumb and each finger.', 2, 10, null),
  s('Wrist flexor stretch', 'hand_upper_limb', 'Arm straight in front, palm up. With the other hand gently bend the wrist back until you feel a stretch in the forearm.', 1, 3, 30),
  s('Finger opposition', 'hand_upper_limb', 'Touch the tip of the thumb to the tip of each finger in turn, making an “O” each time. Then go back the other way.', 2, 10, null),
  s('Buttons and zips', 'daily_living', 'Practise doing up and undoing buttons, zips and press studs on a jacket on the lap first, then while wearing it. Start with large buttons.', null, 5, null),
  s('Pacing the day', 'daily_living', 'Plan the day the evening before: mark heavy and light tasks, spread heavy ones out, and plan rest breaks before you feel tired. Sit for tasks where you can.', null, null, null),
  s('Daily planner routine', 'cognition', 'Each morning, write the day’s appointments and three tasks in a diary or phone. Tick them off as they are done, and check the plan at lunchtime.', null, null, null),
  s('Visual schedule', 'cognition', 'Use picture cards for the routine (wake up, wash, dress, breakfast, school). Point to each card before the task and turn it over when it is done.', null, null, null),
  s('Box breathing', 'wellbeing', 'Breathe in for 4 counts, hold for 4, breathe out for 4, hold for 4. Repeat for a few minutes, or whenever you feel tense or anxious.', null, 5, null, 'Twice a day'),
  s('Progressive muscle relaxation', 'wellbeing', 'Lie or sit comfortably. Tense one muscle group for 5 seconds, then let it go and notice the difference. Move from the feet up to the face.', 1, null, null),
  s('Grounding: 5-4-3-2-1', 'wellbeing', 'When feeling overwhelmed, name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste.', null, 1, null),
  s('Walking', 'general', 'Walk at a comfortable pace on a flat surface. Build up the time gradually.', null, null, null),
];
