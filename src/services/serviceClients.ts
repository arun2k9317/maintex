import { supabase } from './supabase';
import { randomUUID } from '@/utils/uuid';

export const SERVICE_CLIENT_TYPES = [
  { value: 'individual', label: 'Individual / Home' },
  { value: 'flat', label: 'Flat / Apartment unit' },
  { value: 'apartment_society', label: 'Apartment / Society' },
  { value: 'villa', label: 'Villa' },
  { value: 'corporate_office', label: 'Corporate office' },
  { value: 'hospital', label: 'Hospital / Clinic' },
  { value: 'hotel', label: 'Hotel / Hospitality' },
  { value: 'retail', label: 'Retail / Mall' },
  { value: 'industrial', label: 'Industrial / Warehouse' },
  { value: 'other', label: 'Other' },
] as const;

export type ServiceClientType = (typeof SERVICE_CLIENT_TYPES)[number]['value'];

export interface ServiceClient {
  id: string;
  clientType: ServiceClientType;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  location: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ServiceClientInput {
  clientType: ServiceClientType;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  location: string;
  notes?: string;
}

const TABLE = 'service_clients';

const mapRow = (r: any): ServiceClient => ({
  id: r.id,
  clientType: r.client_type,
  name: r.name,
  contactPerson: r.contact_person ?? undefined,
  phone: r.phone ?? undefined,
  email: r.email ?? undefined,
  location: r.location,
  notes: r.notes ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toRow = (input: ServiceClientInput) => ({
  client_type: input.clientType,
  name: input.name.trim(),
  contact_person: input.contactPerson?.trim() || null,
  phone: input.phone?.trim() || null,
  email: input.email?.trim() || null,
  location: input.location.trim(),
  notes: input.notes?.trim() || null,
  updated_at: new Date().toISOString(),
});

export function clientTypeLabel(type: ServiceClientType): string {
  return SERVICE_CLIENT_TYPES.find((t) => t.value === type)?.label ?? type;
}

export async function listServiceClients(): Promise<ServiceClient[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRow);
}

export async function createServiceClient(input: ServiceClientInput): Promise<ServiceClient> {
  const row = { id: randomUUID(), ...toRow(input), created_at: new Date().toISOString() };
  const { data, error } = await supabase.from(TABLE).insert(row).select().single();
  if (error) throw error;
  return mapRow(data);
}

export async function updateServiceClient(
  id: string,
  input: Partial<ServiceClientInput>,
): Promise<ServiceClient> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.clientType !== undefined) patch.client_type = input.clientType;
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.contactPerson !== undefined) patch.contact_person = input.contactPerson?.trim() || null;
  if (input.phone !== undefined) patch.phone = input.phone?.trim() || null;
  if (input.email !== undefined) patch.email = input.email?.trim() || null;
  if (input.location !== undefined) patch.location = input.location.trim();
  if (input.notes !== undefined) patch.notes = input.notes?.trim() || null;

  const { data, error } = await supabase.from(TABLE).update(patch).eq('id', id).select().single();
  if (error) throw error;
  return mapRow(data);
}

export async function deleteServiceClient(id: string): Promise<void> {
  const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Client was not found or could not be deleted.');
  }
}

/** Display string for pickers and lists */
export function formatClientSummary(c: ServiceClient): string {
  const type = clientTypeLabel(c.clientType);
  return `${c.name} · ${type}`;
}