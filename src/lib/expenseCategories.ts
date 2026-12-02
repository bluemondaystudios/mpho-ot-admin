import type { IconName } from '../ui/Icon';

export type ExpenseCategory =
  | 'medical_supplies' | 'medication_stock' | 'rent' | 'utilities' | 'salaries' | 'locum_fees'
  | 'professional_fees' | 'insurance' | 'equipment' | 'software_it' | 'phone_internet'
  | 'cleaning_laundry' | 'waste_disposal' | 'repairs_maintenance' | 'travel' | 'bank_charges'
  | 'marketing' | 'office_supplies' | 'other';

/** In the order shown on the Log expense grid: most common first. Matches the database enum. */
export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string; icon: IconName }[] = [
  { value: 'travel', label: 'Travel (home & school visits)', icon: 'fuel' },
  { value: 'medical_supplies', label: 'Therapy materials', icon: 'shield' },
  { value: 'medication_stock', label: 'Test forms & assessment kits', icon: 'pill' },
  { value: 'equipment', label: 'Equipment (splints, mats, tools)', icon: 'wrench' },
  { value: 'rent', label: 'Rent', icon: 'building' },
  { value: 'professional_fees', label: 'HPCSA, OTASA & indemnity', icon: 'idCard' },
  { value: 'phone_internet', label: 'Phone & internet', icon: 'phone' },
  { value: 'software_it', label: 'Software & IT', icon: 'laptop' },
  { value: 'utilities', label: 'Electricity & water', icon: 'bolt' },
  { value: 'salaries', label: 'Salaries', icon: 'person' },
  { value: 'locum_fees', label: 'Locum fees', icon: 'users' },
  { value: 'insurance', label: 'Insurance', icon: 'shield' },
  { value: 'cleaning_laundry', label: 'Cleaning & laundry', icon: 'droplet' },
  { value: 'waste_disposal', label: 'Waste disposal', icon: 'trash' },
  { value: 'repairs_maintenance', label: 'Repairs', icon: 'wrench' },
  { value: 'bank_charges', label: 'Bank charges', icon: 'bank' },
  { value: 'marketing', label: 'Marketing', icon: 'megaphone' },
  { value: 'office_supplies', label: 'Office supplies', icon: 'briefcase' },
  { value: 'other', label: 'Other', icon: 'dots' },
];

const BY_VALUE = new Map(EXPENSE_CATEGORIES.map((c) => [c.value, c]));

export function categoryLabel(c: ExpenseCategory): string {
  return BY_VALUE.get(c)?.label ?? c;
}

export function categoryIcon(c: ExpenseCategory): IconName {
  return BY_VALUE.get(c)?.icon ?? 'dots';
}
