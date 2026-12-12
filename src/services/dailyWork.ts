import { supabase } from './supabase';

export type DailyWorkStatus = 'completed' | 'ongoing';

export const DAILY_WORK_TYPES = [
  'Plumbing',
  'Electrical',
  'AC',
  'Deep Cleaning',
  'Preventive Maintenance',
  'Pest Control',
  'Painting / Civil',
  'Mobile Car Wash',
  'Other',
] as const;

export interface DailyWorkUpdate {
  id: string;
  workDate: string; // YYYY-MM-DD
  workType: string;
  clientId?: string | null;
  clientName: string;
  clientPhone?: string;
  location: string;
  attendedStaff: string;
  amountPaidToWorker: number;
  amountForCompany: number;
  workRemarks?: string;
  workStatus: DailyWorkStatus;
  nextScheduledDay?: string | null; // YYYY-MM-DD, only for ongoing work
  createdAt: string;
}

export interface DailyWorkInput {
  workDate: string;
  workType: string;
  clientId?: string | null;
  clientName: string;
  clientPhone?: string;
  location: string;
  attendedStaff: string;
  amountPaidToWorker: number;
  amountForCompany: number;
  workRemarks?: string;
  workStatus: DailyWorkStatus;
  nextScheduledDay?: string | null;
}

const TABLE = 'daily_work_updates';

const mapRow = (r: any): DailyWorkUpdate => ({
  id: r.id,
  workDate: r.work_date,
  workType: r.work_type,
  clientId: r.client_id ?? null,
  clientName: r.client_name,
  clientPhone: r.client_phone ?? undefined,
  location: r.location,
  attendedStaff: r.attended_staff,
  amountPaidToWorker: Number(r.amount_paid_to_worker ?? 0),
  amountForCompany: Number(r.amount_for_company ?? 0),
  workRemarks: r.work_remarks ?? undefined,
  workStatus: r.work_status,
  nextScheduledDay: r.next_scheduled_day ?? null,
  createdAt: r.created_at,
});

const toRow = (input: DailyWorkInput) => ({
  work_date: input.workDate,
  work_type: input.workType,
  client_id: input.clientId || null,
  client_name: input.clientName.trim(),
  client_phone: input.clientPhone?.trim() || null,
  location: input.location.trim(),
  attended_staff: input.attendedStaff.trim(),
  amount_paid_to_worker: input.amountPaidToWorker,
  amount_for_company: input.amountForCompany,
  work_remarks: input.workRemarks?.trim() || null,
  work_status: input.workStatus,
  next_scheduled_day:
    input.workStatus === 'ongoing' ? input.nextScheduledDay || null : null,
});

export async function listDailyWorkUpdates(): Promise<DailyWorkUpdate[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRow);
}

export async function createDailyWorkUpdate(input: DailyWorkInput): Promise<DailyWorkUpdate> {
  const { data, error } = await supabase.from(TABLE).insert(toRow(input)).select().single();
  if (error) throw error;
  return mapRow(data);
}

export async function markDailyWorkCompleted(id: string): Promise<void> {
  const { error } = await supabase
    .from(TABLE)
    .update({
      work_status: 'completed',
      next_scheduled_day: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteDailyWorkUpdate(id: string): Promise<void> {
  const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Record was not found or could not be deleted.');
  }
}
