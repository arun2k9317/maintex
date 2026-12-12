/**
 * Supabase client-connected database layer for Maintex.
 */

import { supabase } from './supabase';
import { randomUUID } from '@/utils/uuid';
import { File } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import communitiesDataRaw from '@/data/communities.json';
import servicesDataRaw from '@/data/services.json';
import usersDataRaw from '@/data/users.json';
import workLogsDataRaw from '@/data/workLogs.json';

const communitiesData = communitiesDataRaw as any[];
const servicesData = servicesDataRaw as any[];
const usersData = usersDataRaw as any[];
const workLogsData = workLogsDataRaw as any[];
import type {
  Property,
  RequestPriority,
  RequestStatus,
  RequestSummary,
  Service,
  ServiceRequest,
  TechnicianUser,
  User,
  WorkLog,
  AmcServiceUsage,
  PropertyAmcStats,
  AmcPlanTier,
  UserRole,
  AttendanceLog,
} from '@/types';
export interface NewRequestInput {
  serviceId: string;
  propertyId?: string;
  unitNumber?: string;
  address?: string;
  raisedById: string;
  raisedByRole: UserRole;
  priority: RequestPriority;
  description: string;
  scheduledFor?: string;
}

export const nowIso = () => new Date().toISOString();
export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).substring(2, 11)}`;
// ---------------------------------------------------------------------------
// UUID Helper mapping mock IDs (like 'c1', 'u-res1') to valid Postgres UUIDs
// ---------------------------------------------------------------------------

export const toUuid = (id?: string | null): string | null => {
  if (!id) return null;
  if (id.includes('-') && id.length === 36) return id;

  const map: Record<string, string> = {
    // Properties
    c1: 'c1111111-1111-1111-1111-111111111111',
    c2: 'c2222222-2222-2222-2222-222222222222',
    c3: 'c3333333-3333-3333-3333-333333333333',
    // Users
    'u-admin1': 'a1111111-1111-1111-1111-111111111111',
    'u-ct1':    'b1111111-1111-1111-1111-111111111111',
    'u-ct2':    'b2222222-2222-2222-2222-222222222222',
    'u-res1':   'd1111111-1111-1111-1111-111111111111',
    'u-res2':   'd2222222-2222-2222-2222-222222222222',
    'u-res3':   'd3333333-3333-3333-3333-333333333333',
    'u-res4':   'd4444444-4444-4444-4444-444444444444',
    'u-res5':   'd5555555-5555-5555-5555-555555555555',
    'u-tech1':  'e1111111-1111-1111-1111-111111111111',
    'u-tech2':  'e2222222-2222-2222-2222-222222222222',
    'u-tech3':  'e3333333-3333-3333-3333-333333333333',
    'u-tech4':  'e4444444-4444-4444-4444-444444444444',
    'u-pub1':   'f1111111-1111-1111-1111-111111111111',
  };

  if (map[id]) return map[id];

  // Deterministic fallback padding
  let clean = id.replace(/[^a-fA-F0-9]/g, '');
  if (clean.length < 32) {
    clean = clean.padEnd(32, 'a');
  }
  return `${clean.slice(0, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}-${clean.slice(16, 20)}-${clean.slice(20, 32)}`;
};

export const fromUuid = (uuid?: string | null): string => {
  if (!uuid) return '';
  const inverseMap: Record<string, string> = {
    'c1111111-1111-1111-1111-111111111111': 'c1',
    'c2222222-2222-2222-2222-222222222222': 'c2',
    'c3333333-3333-3333-3333-333333333333': 'c3',
    'a1111111-1111-1111-1111-111111111111': 'u-admin1',
    'b1111111-1111-1111-1111-111111111111': 'u-ct1',
    'b2222222-2222-2222-2222-222222222222': 'u-ct2',
    'd1111111-1111-1111-1111-111111111111': 'u-res1',
    'd2222222-2222-2222-2222-222222222222': 'u-res2',
    'd3333333-3333-3333-3333-333333333333': 'u-res3',
    'd4444444-4444-4444-4444-444444444444': 'u-res4',
    'd5555555-5555-5555-5555-555555555555': 'u-res5',
    'e1111111-1111-1111-1111-111111111111': 'u-tech1',
    'e2222222-2222-2222-2222-222222222222': 'u-tech2',
    'e3333333-3333-3333-3333-333333333333': 'u-tech3',
    'e4444444-4444-4444-4444-444444444444': 'u-tech4',
    'f1111111-1111-1111-1111-111111111111': 'u-pub1',
  };
  return inverseMap[uuid] || uuid;
};

// ---------------------------------------------------------------------------
// Dynamic cache stores to preserve synchronous UI lookups
// ---------------------------------------------------------------------------

let cachedUsers: User[] = [];
let cachedProperties: Property[] = [];
let cachedServices: Service[] = [];

export const findUser = (id?: string | null) =>
  id ? cachedUsers.find((u) => u.id === fromUuid(id)) : undefined;
export const findService = (id?: string | null) =>
  id ? cachedServices.find((s) => s.id === id) : undefined;
export const findProperty = (id?: string | null) =>
  id ? cachedProperties.find((p) => p.id === fromUuid(id)) : undefined;

// ---------------------------------------------------------------------------
// DB Seeding Routine (triggers transparently on first list call)
// ---------------------------------------------------------------------------

async function ensureSeeded() {
  // Seed Services
  if (cachedServices.length === 0) {
    const { data: dbServices } = await supabase.from('services').select('*');
    if (!dbServices || dbServices.length === 0) {
      const rows = servicesData.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        description: s.description,
        base_price: s.basePrice,
        estimated_duration_mins: s.estimatedDurationMins,
        active: s.active,
      }));
      await supabase.from('services').insert(rows);
      const { data: reloaded } = await supabase.from('services').select('*');
      cachedServices = (reloaded || []).map(mapService);
    } else {
      cachedServices = dbServices.map(mapService);
    }
  }

  // Seed Properties
  if (cachedProperties.length === 0) {
    const { data: dbProps } = await supabase.from('properties').select('*');
    if (!dbProps || dbProps.length === 0) {
      const rows = communitiesData.map((c: any) => ({
        id: toUuid(c.id),
        name: c.name,
        property_type: c.propertyType,
        amc_plan: c.amcPlan,
        address: c.address,
        city: c.city,
        total_units: c.totalUnits,
        amc_service_ids: c.amcServiceIds,
        amc_contract: c.amcContract,
      }));
      await supabase.from('properties').insert(rows);
      const { data: reloaded } = await supabase.from('properties').select('*');
      cachedProperties = (reloaded || []).map(mapProperty);
    } else {
      cachedProperties = dbProps.map(mapProperty);
    }
  }
}

// ---------------------------------------------------------------------------
// DB Mappers
// ---------------------------------------------------------------------------

const mapProfile = (row: any): User => {
  if (!row) return null as any;
  return {
    id: fromUuid(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    avatarUrl: row.avatar_url,
    propertyId: fromUuid(row.property_id),
    block: row.block,
    unitNumber: row.unit_number,
    ownership: row.ownership,
    address: row.address,
    staffType: row.staff_type,
    skills: row.skills || [],
    available: row.available,
  } as any;
};

const mapProperty = (row: any): Property => {
  if (!row) return null as any;
  return {
    id: fromUuid(row.id),
    name: row.name,
    propertyType: row.property_type,
    amcPlan: row.amc_plan,
    address: row.address || '',
    city: row.city,
    totalUnits: row.total_units,
    caretakerId: fromUuid(row.caretaker_id),
    amcServiceIds: row.amc_service_ids || [],
    amcContract: row.amc_contract,
    createdAt: row.created_at,
  };
};

const mapService = (row: any): Service => {
  if (!row) return null as any;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description || '',
    basePrice: Number(row.base_price) || 0,
    estimatedDurationMins: row.estimated_duration_mins || 30,
    active: row.active,
  };
};

// ---------------------------------------------------------------------------
// Local rating stores (fallback if DB columns are missing or pending migration)
// ---------------------------------------------------------------------------
const localRatingStore: Record<string, { rating: number; feedback?: string }> = {};
const localWorkLogRatingStore: Record<string, { rating: number; feedback?: string }> = {};

const mapRequest = (row: any): ServiceRequest => {
  if (!row) return null as any;
  const reqId = fromUuid(row.id) || row.id;
  const localRating = localRatingStore[reqId] || localRatingStore[row.id];
  return {
    id: reqId,
    ticketNo: row.ticket_no,
    serviceId: row.service_id,
    propertyId: fromUuid(row.property_id),
    unitNumber: row.unit_number,
    address: row.address,
    raisedById: fromUuid(row.raised_by_id),
    raisedByRole: row.raised_by_role,
    assignedTechnicianId: fromUuid(row.assigned_technician_id),
    status: row.status,
    priority: row.priority,
    description: row.description,
    scheduledFor: row.scheduled_for,
    customerRating: row.customer_rating ?? localRating?.rating ?? undefined,
    customerFeedback: row.customer_feedback ?? localRating?.feedback ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const mapWorkLog = (row: any): WorkLog => {
  if (!row) return null as any;
  const wlId = fromUuid(row.id) || row.id;
  const reqId = fromUuid(row.request_id) || row.request_id;
  const localRating = localWorkLogRatingStore[wlId] || localRatingStore[reqId] || localRatingStore[row.request_id];
  return {
    id: wlId,
    requestId: reqId,
    technicianId: fromUuid(row.technician_id),
    status: row.status,
    remarks: row.remarks,
    photoUris: row.photo_uris || [],
    signatureUri: row.signature_uri,
    rating: row.rating ?? localRating?.rating ?? undefined,
    ratingFeedback: row.rating_feedback ?? localRating?.feedback ?? undefined,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
};

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function authenticate(
  email: string,
  password: string,
): Promise<User | null> {
  await ensureSeeded();

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', email.trim().toLowerCase())
    .eq('password', password)
    .single();

  if (error || !profile) {
    return null;
  }

  const parsedUser = mapProfile(profile);
  if (!cachedUsers.some((u) => u.id === parsedUser.id)) {
    cachedUsers.push(parsedUser);
  }
  return parsedUser;
}

export async function getUserById(id: string): Promise<User | undefined> {
  const { data } = await supabase.from('profiles').select('*').eq('id', toUuid(id)).single();
  if (data) {
    const parsed = mapProfile(data);
    return parsed;
  }
  return undefined;
}

export async function updateUserProfile(
  id: string,
  patch: { avatarUrl?: string; name?: string; phone?: string; skills?: string[] },
): Promise<User | undefined> {
  const normId = toUuid(id) || id;
  const row: any = {};
  if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.phone !== undefined) row.phone = patch.phone;
  if (patch.skills !== undefined) row.skills = patch.skills;

  const { data, error } = await supabase
    .from('profiles')
    .update(row)
    .eq('id', normId)
    .select()
    .single();

  if (error) {
    console.warn('updateUserProfile error:', error.message);
  }

  const updated = data ? mapProfile(data) : undefined;
  if (updated) {
    cachedUsers = cachedUsers.map((u) => (u.id === id || u.id === normId ? updated : u));
  }
  return updated;
}

export async function uploadStaffAvatar(userId: string, fileUri: string): Promise<string> {
  const publicUrl = await uploadFileToStorage('maintex-media', fileUri);
  await updateUserProfile(userId, { avatarUrl: publicUrl });
  return publicUrl;
}

// ---------------------------------------------------------------------------
// Properties (CRUD)
// ---------------------------------------------------------------------------

export async function listProperties(): Promise<Property[]> {
  await ensureSeeded();
  const { data } = await supabase.from('properties').select('*');
  const rows = (data || []).map(mapProperty);
  cachedProperties = rows;
  return rows;
}

export async function createProperty(
  input: Omit<Property, 'id' | 'createdAt'>,
): Promise<Property> {
  const row = {
    name: input.name,
    property_type: input.propertyType,
    amc_plan: input.amcPlan || 'gold',
    address: input.address,
    city: input.city,
    total_units: input.totalUnits,
    caretaker_id: toUuid(input.caretakerId),
    amc_service_ids: input.amcServiceIds,
    amc_contract: input.amcContract,
  };

  const { data, error } = await supabase.from('properties').insert(row).select().single();
  if (error) throw error;
  const created = mapProperty(data);
  cachedProperties.push(created);
  return created;
}

export async function updateProperty(
  id: string,
  input: Partial<Omit<Property, 'id' | 'createdAt'>>,
): Promise<Property> {
  const row: Record<string, unknown> = {};
  if (input.name !== undefined) row.name = input.name;
  if (input.propertyType !== undefined) row.property_type = input.propertyType;
  if (input.amcPlan !== undefined) row.amc_plan = input.amcPlan;
  if (input.address !== undefined) row.address = input.address;
  if (input.city !== undefined) row.city = input.city;
  if (input.totalUnits !== undefined) row.total_units = input.totalUnits;
  if (input.caretakerId !== undefined) row.caretaker_id = toUuid(input.caretakerId);
  if (input.amcServiceIds !== undefined) row.amc_service_ids = input.amcServiceIds;
  if (input.amcContract !== undefined) row.amc_contract = input.amcContract;

  const { data, error } = await supabase
    .from('properties')
    .update(row)
    .eq('id', toUuid(id))
    .select()
    .single();
  if (error) throw error;
  const updated = mapProperty(data);
  cachedProperties = cachedProperties.map((p) => (p.id === updated.id ? updated : p));
  return updated;
}

export async function deleteProperty(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('properties')
    .delete()
    .eq('id', toUuid(id))
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Property was not found or could not be deleted.');
  }
  cachedProperties = cachedProperties.filter((p) => p.id !== id);
}

export async function assignCaretaker(
  propertyId: string,
  caretakerId: string | null,
): Promise<Property | undefined> {
  const { data, error } = await supabase
    .from('properties')
    .update({ caretaker_id: toUuid(caretakerId) })
    .eq('id', toUuid(propertyId))
    .select()
    .single();

  if (error) throw error;
  const updated = mapProperty(data);
  cachedProperties = cachedProperties.map((p) => (p.id === updated.id ? updated : p));
  return updated;
}

// ---------------------------------------------------------------------------
// Services (CRUD)
// ---------------------------------------------------------------------------

export async function listServices(): Promise<Service[]> {
  await ensureSeeded();
  const { data } = await supabase.from('services').select('*');
  const rows = (data || []).map(mapService);
  cachedServices = rows;
  return rows;
}

export async function createService(
  input: Omit<Service, 'id'>,
): Promise<Service> {
  const serviceId = `s-${Date.now()}`;
  const row = {
    id: serviceId,
    name: input.name,
    category: input.category,
    description: input.description,
    base_price: input.basePrice,
    estimated_duration_mins: input.estimatedDurationMins,
    active: input.active,
  };

  const { data, error } = await supabase.from('services').insert(row).select().single();
  if (error) throw error;
  const created = mapService(data);
  cachedServices.push(created);
  return created;
}

export async function updateService(
  id: string,
  patch: Partial<Omit<Service, 'id'>>,
): Promise<Service | undefined> {
  const row: any = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.category !== undefined) row.category = patch.category;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.basePrice !== undefined) row.base_price = patch.basePrice;
  if (patch.estimatedDurationMins !== undefined) row.estimated_duration_mins = patch.estimatedDurationMins;
  if (patch.active !== undefined) row.active = patch.active;

  const { data, error } = await supabase.from('services').update(row).eq('id', id).select().single();
  if (error) throw error;
  const updated = mapService(data);
  cachedServices = cachedServices.map((s) => (s.id === id ? updated : s));
  return updated;
}

export async function deleteService(id: string): Promise<boolean> {
  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) return false;
  cachedServices = cachedServices.filter((s) => s.id !== id);
  return true;
}

// ---------------------------------------------------------------------------
// Staff & Occupants (Hybrid DB & Mock seeding fallback)
// ---------------------------------------------------------------------------

export async function listStaff(): Promise<TechnicianUser[]> {
  await ensureSeeded();
  const { data } = await supabase.from('profiles').select('*').eq('role', 'technician');
  const dbStaff = (data || []).map(mapProfile);

  // Use live database staff when any exist; only fall back to demo JSON when DB is empty.
  let merged = [...dbStaff];
  if (dbStaff.length === 0) {
    const mockStaff = usersData.filter((u): u is TechnicianUser => u.role === 'technician');
    for (const ms of mockStaff) {
      merged.push({ ...ms, id: toUuid(ms.id) as string });
    }
  }

  cachedUsers = [...cachedUsers.filter((u) => u.role !== 'technician'), ...merged];
  return merged as TechnicianUser[];
}

export interface NewStaffInput {
  name: string;
  email: string;
  phone: string;
  password?: string;
  staffType: 'technician' | 'helper';
  skills: string[];
}

export async function createStaff(input: NewStaffInput): Promise<TechnicianUser> {
  const row = {
    id: randomUUID(),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    password: input.password?.trim() || 'maintex123',
    role: 'technician',
    staff_type: input.staffType,
    skills: input.skills,
    available: true,
  };

  const { data, error } = await supabase
    .from('profiles')
    .insert(row)
    .select()
    .single();

  if (error) throw error;

  const created = mapProfile(data) as TechnicianUser;
  cachedUsers = [...cachedUsers.filter((u) => u.id !== created.id), created];
  return created;
}

export interface UpdateStaffInput {
  name?: string;
  email?: string;
  phone?: string;
  staffType?: 'technician' | 'helper';
  skills?: string[];
}

export async function updateStaff(id: string, input: UpdateStaffInput): Promise<TechnicianUser> {
  const normId = toUuid(id) || id;
  const row: Record<string, unknown> = {};
  if (input.name !== undefined) row.name = input.name.trim();
  if (input.email !== undefined) row.email = input.email.trim().toLowerCase();
  if (input.phone !== undefined) row.phone = input.phone.trim();
  if (input.staffType !== undefined) row.staff_type = input.staffType;
  if (input.skills !== undefined) row.skills = input.skills;

  const { data, error } = await supabase
    .from('profiles')
    .update(row)
    .eq('id', normId)
    .select()
    .single();

  if (error) throw error;

  const updated = mapProfile(data) as TechnicianUser;
  cachedUsers = cachedUsers.map((u) => (u.id === id || u.id === normId ? updated : u));
  return updated;
}

export async function deleteStaff(id: string): Promise<void> {
  const normId = toUuid(id) || id;
  const { data, error } = await supabase.from('profiles').delete().eq('id', normId).select('id');
  if (error) {
    const msg = error.message || '';
    if (msg.includes('foreign key') || error.code === '23503') {
      throw new Error(
        'This worker is linked to jobs or attendance records and cannot be deleted yet. Mark them off-duty instead.',
      );
    }
    throw error;
  }
  if (!data || data.length === 0) {
    throw new Error('Worker was not found in the database (demo-only accounts cannot be removed).');
  }
  cachedUsers = cachedUsers.filter((u) => u.id !== id && u.id !== normId);
}

export async function listOccupants(propertyId?: string): Promise<User[]> {
  await ensureSeeded();
  let query = supabase.from('profiles').select('*').eq('role', 'resident');
  if (propertyId) {
    query = query.eq('property_id', toUuid(propertyId));
  }
  const { data } = await query;
  const dbOccupants = (data || []).map(mapProfile);

  const mockOccupants = usersData.filter((u) => u.role === 'resident');
  const merged = [...dbOccupants];
  for (const mo of mockOccupants) {
    if (propertyId && mo.propertyId !== propertyId) continue;
    if (!merged.some((o) => o.email.toLowerCase() === mo.email.toLowerCase())) {
      merged.push({ ...mo, id: toUuid(mo.id) as string, propertyId: toUuid(mo.propertyId) as string });
    }
  }

  cachedUsers = [...cachedUsers.filter((u) => u.role !== 'resident'), ...merged];
  return merged;
}

export async function updateStaffAvailability(
  userId: string,
  available: boolean,
  markedById?: string,
): Promise<boolean> {
  const normId = toUuid(userId) || userId;
  const status = available ? 'present' : 'off_duty';
  const todayDate = new Date().toISOString().split('T')[0];

  // 1. Update profiles table
  const { error: profileErr } = await supabase
    .from('profiles')
    .update({ available })
    .eq('id', normId);

  if (profileErr) {
    console.warn('Supabase updateStaffAvailability error:', profileErr.message);
  }

  // Update in-memory cache
  cachedUsers = cachedUsers.map((u) => (u.id === userId || u.id === normId ? ({ ...u, available } as any) : u));

  // 2. Insert attendance log
  try {
    await supabase.from('attendance_logs').insert([
      {
        user_id: normId,
        date: todayDate,
        status,
        marked_by_id: toUuid(markedById) || normId,
      },
    ]);
  } catch (err) {
    console.warn('Supabase attendance_logs insert fallback:', err);
  }

  return true;
}

export async function getStaffAttendanceLogs(userId: string): Promise<{
  logs: AttendanceLog[];
  totalDays: number;
  presentDays: number;
  offDays: number;
  attendanceRate: number;
}> {
  const normId = toUuid(userId) || userId;
  const { data } = await supabase
    .from('attendance_logs')
    .select('*')
    .eq('user_id', normId)
    .order('date', { ascending: false });

  const logs: AttendanceLog[] = (data || []).map((row: any) => ({
    id: fromUuid(row.id) || row.id,
    userId: fromUuid(row.user_id) || row.user_id,
    date: row.date || row.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
    status: row.status,
    markedById: fromUuid(row.marked_by_id) || row.marked_by_id,
    createdAt: row.created_at || nowIso(),
  }));

  const presentDays = logs.filter((l) => l.status === 'present').length;
  const totalDays = logs.length;
  const offDays = totalDays - presentDays;
  const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  return { logs, totalDays, presentDays, offDays, attendanceRate };
}


// ---------------------------------------------------------------------------
// Service requests
// ---------------------------------------------------------------------------

export interface RequestFilter {
  propertyId?: string;
  raisedById?: string;
  assignedTechnicianId?: string;
  status?: RequestStatus;
}

export async function listRequests(
  filter: RequestFilter = {},
): Promise<ServiceRequest[]> {
  await ensureSeeded();
  let query = supabase.from('service_requests').select('*');
  if (filter.propertyId) query = query.eq('property_id', toUuid(filter.propertyId));
  if (filter.raisedById) query = query.eq('raised_by_id', toUuid(filter.raisedById));
  if (filter.assignedTechnicianId) query = query.eq('assigned_technician_id', toUuid(filter.assignedTechnicianId));
  if (filter.status) query = query.eq('status', filter.status);

  const { data } = await query.order('created_at', { ascending: false });
  return (data || []).map(mapRequest);
}

export async function getRequestById(
  id: string,
): Promise<ServiceRequest | undefined> {
  const { data } = await supabase.from('service_requests').select('*').eq('id', toUuid(id)).single();
  return data ? mapRequest(data) : undefined;
}

export async function createRequest(
  input: NewRequestInput,
): Promise<ServiceRequest> {
  const { count } = await supabase.from('service_requests').select('*', { count: 'exact', head: true });
  const seq = 1000 + (count || 0) + 1;
  const ticketNo = `MTX-${seq}`;

  const row = {
    ticket_no: ticketNo,
    service_id: input.serviceId,
    property_id: toUuid(input.propertyId),
    unit_number: input.unitNumber,
    address: input.address,
    raised_by_id: toUuid(input.raisedById),
    raised_by_role: input.raisedByRole,
    assigned_technician_id: null,
    status: 'pending',
    priority: input.priority,
    description: input.description,
    scheduled_for: input.scheduledFor,
  };

  const { data, error } = await supabase.from('service_requests').insert(row).select().single();
  if (error) throw error;
  return mapRequest(data);
}

export async function assignTechnician(
  requestId: string,
  technicianId: string,
): Promise<ServiceRequest | undefined> {
  const { data, error } = await supabase
    .from('service_requests')
    .update({
      assigned_technician_id: toUuid(technicianId),
      status: 'assigned',
      updated_at: nowIso(),
    })
    .eq('id', toUuid(requestId))
    .select()
    .single();

  if (error) throw error;
  return mapRequest(data);
}

export async function updateRequestStatus(
  requestId: string,
  status: RequestStatus,
): Promise<ServiceRequest | undefined> {
  const { data, error } = await supabase
    .from('service_requests')
    .update({ status, updated_at: nowIso() })
    .eq('id', toUuid(requestId))
    .select()
    .single();

  if (error) throw error;
  return mapRequest(data);
}

// ---------------------------------------------------------------------------
// Storage Upload Logic
// ---------------------------------------------------------------------------

/** Hermes-safe base64 → ArrayBuffer (no atob). */
function base64ToArrayBuffer(base64Data: string): ArrayBuffer {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }
  let bufferLength = base64Data.length * 0.75;
  const len = base64Data.length;
  if (base64Data[len - 1] === '=') {
    bufferLength--;
    if (base64Data[len - 2] === '=') {
      bufferLength--;
    }
  }
  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const encoded1 = lookup[base64Data.charCodeAt(i)];
    const encoded2 = lookup[base64Data.charCodeAt(i + 1)];
    const encoded3 = lookup[base64Data.charCodeAt(i + 2)];
    const encoded4 = lookup[base64Data.charCodeAt(i + 3)];

    const bytesval = (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;
    bytes[p++] = (bytesval >> 16) & 255;
    if (p < bufferLength) {
      bytes[p++] = (bytesval >> 8) & 255;
      if (p < bufferLength) {
        bytes[p++] = bytesval & 255;
      }
    }
  }
  return bytes.buffer;
}

async function localUriToArrayBuffer(fileUri: string): Promise<ArrayBuffer> {
  try {
    return await new File(fileUri).arrayBuffer();
  } catch (err: any) {
    throw new Error(err?.message ?? 'Could not read image from device storage.');
  }
}

export async function uploadFileToStorage(
  bucketName: string,
  fileUriOrBase64: string,
): Promise<string> {
  let filename: string;
  let body: ArrayBuffer;
  let contentType: string;

  if (fileUriOrBase64.startsWith('data:image')) {
    const base64Data = fileUriOrBase64.split(',')[1];
    body = base64ToArrayBuffer(base64Data);
    contentType = 'image/png';
    filename = `${uid('file')}.png`;
  } else {
    contentType = 'image/jpeg';
    filename = `${uid('file')}.jpg`;
    try {
      const result = await ImageManipulator.manipulateAsync(
        fileUriOrBase64,
        [{ resize: { width: 1200 } }],
        {
          format: ImageManipulator.SaveFormat.WEBP,
          compress: 0.85,
          base64: true,
        },
      );
      contentType = 'image/webp';
      filename = `${uid('file')}.webp`;
      if (result.base64) {
        body = base64ToArrayBuffer(result.base64);
      } else {
        body = await localUriToArrayBuffer(result.uri);
      }
    } catch (err) {
      console.warn('Failed to compress image to WebP, uploading original:', err);
      body = await localUriToArrayBuffer(fileUriOrBase64);
    }
  }

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filename, body, { contentType, cacheControl: '3600', upsert: false });

  if (error) {
    console.error('Storage upload error:', error);
    throw error;
  }

  const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(filename);
  return urlData.publicUrl;
}

// ---------------------------------------------------------------------------
// Work logs
// ---------------------------------------------------------------------------

export async function listWorkLogs(requestId: string): Promise<WorkLog[]> {
  const { data } = await supabase
    .from('work_logs')
    .select('*')
    .eq('request_id', toUuid(requestId))
    .order('created_at', { ascending: true });
  return (data || []).map(mapWorkLog);
}

export interface NewWorkLogInput {
  requestId: string;
  technicianId: string;
  status: RequestStatus;
  remarks: string;
  photoUris?: string[];
  signatureUri?: string;
  /** Customer star rating (1–5), optional during signing. */
  rating?: number;
  /** Optional text feedback from the customer. */
  ratingFeedback?: string;
}

export async function addWorkLog(input: NewWorkLogInput): Promise<WorkLog> {
  // Upload assets to Supabase Storage if present
  const uploadedPhotos: string[] = [];
  if (input.photoUris && input.photoUris.length > 0) {
    for (const localUri of input.photoUris) {
      if (localUri.startsWith('http')) {
        uploadedPhotos.push(localUri);
      } else {
        const publicUrl = await uploadFileToStorage('maintex-media', localUri);
        uploadedPhotos.push(publicUrl);
      }
    }
  }

  let uploadedSignature = input.signatureUri;
  if (input.signatureUri && !input.signatureUri.startsWith('http')) {
    uploadedSignature = await uploadFileToStorage('maintex-media', input.signatureUri);
  }

  const row: Record<string, any> = {
    request_id: toUuid(input.requestId),
    technician_id: toUuid(input.technicianId),
    status: input.status,
    remarks: input.remarks,
    photo_uris: uploadedPhotos,
    signature_uri: uploadedSignature,
  };

  // Cache rating locally
  if (input.rating && input.rating >= 1 && input.rating <= 5) {
    const normReqId = fromUuid(input.requestId) || input.requestId;
    localRatingStore[normReqId] = { rating: input.rating, feedback: input.ratingFeedback };
    localRatingStore[input.requestId] = { rating: input.rating, feedback: input.ratingFeedback };
    row.rating = input.rating;
    row.rating_feedback = input.ratingFeedback || null;
  }

  let data: any = null;
  let insertErr: any = null;

  try {
    const res = await supabase.from('work_logs').insert(row).select().single();
    data = res.data;
    insertErr = res.error;
  } catch (e: any) {
    insertErr = e;
  }

  // If column doesn't exist in Supabase DB schema cache, insert without rating columns
  if (insertErr && (row.rating !== undefined || row.rating_feedback !== undefined)) {
    delete row.rating;
    delete row.rating_feedback;
    const fallbackRes = await supabase.from('work_logs').insert(row).select().single();
    if (fallbackRes.error) throw fallbackRes.error;
    data = fallbackRes.data;
  } else if (insertErr) {
    throw insertErr;
  }

  if (data && input.rating) {
    const wlId = fromUuid(data.id) || data.id;
    localWorkLogRatingStore[wlId] = { rating: input.rating, feedback: input.ratingFeedback };
  }

  // Update request status and persist rating on the request itself
  if (input.rating && input.rating >= 1 && input.rating <= 5) {
    try {
      const { error: reqErr } = await supabase
        .from('service_requests')
        .update({
          status: input.status,
          updated_at: nowIso(),
          customer_rating: input.rating,
          customer_feedback: input.ratingFeedback || null,
        })
        .eq('id', toUuid(input.requestId));

      if (reqErr) {
        console.warn('Supabase customer_rating update error:', reqErr.message);
        await updateRequestStatus(input.requestId, input.status);
      }
    } catch (e: any) {
      await updateRequestStatus(input.requestId, input.status);
    }
  } else {
    await updateRequestStatus(input.requestId, input.status);
  }

  return mapWorkLog(data);
}

/**
 * Submit a customer rating for a completed service request.
 * Used when the resident rates from their profile after the job is done.
 */
export async function submitCustomerRating(
  requestId: string,
  rating: number,
  feedback?: string,
): Promise<ServiceRequest | undefined> {
  if (rating < 1 || rating > 5) throw new Error('Rating must be between 1 and 5');

  // Save to local rating fallback store immediately
  const normId = fromUuid(requestId) || requestId;
  localRatingStore[normId] = { rating, feedback };
  localRatingStore[requestId] = { rating, feedback };

  try {
    const { data, error } = await supabase
      .from('service_requests')
      .update({
        customer_rating: rating,
        customer_feedback: feedback || null,
        updated_at: nowIso(),
      })
      .eq('id', toUuid(requestId))
      .select()
      .single();

    if (error) {
      console.warn('Supabase customer rating update error (falling back to local cache):', error.message);
      // Try updating just updated_at in case schema columns are missing in DB
      const { data: fallbackData } = await supabase
        .from('service_requests')
        .update({ updated_at: nowIso() })
        .eq('id', toUuid(requestId))
        .select()
        .single();

      if (fallbackData) {
        return mapRequest(fallbackData);
      }
    } else if (data) {
      return mapRequest(data);
    }
  } catch (e: any) {
    console.warn('submitCustomerRating network/db error:', e.message);
  }

  return getRequestById(requestId);
}

// ---------------------------------------------------------------------------
// Reports / aggregations
// ---------------------------------------------------------------------------

export async function getRequestSummary(
  filter: RequestFilter = {},
): Promise<RequestSummary> {
  const rows = await listRequests(filter);
  return {
    total: rows.length,
    pending: rows.filter((r) => r.status === 'pending').length,
    assigned: rows.filter((r) => r.status === 'assigned').length,
    inProgress: rows.filter((r) => r.status === 'in_progress').length,
    completed: rows.filter((r) => r.status === 'completed').length,
    cancelled: rows.filter((r) => r.status === 'cancelled').length,
  };
}

// ---------------------------------------------------------------------------
// AMC (Annual Maintenance Contract) Quota Management
// ---------------------------------------------------------------------------

export async function getAmcUsageForUnit(
  propertyId: string,
  unitNumber: string,
): Promise<AmcServiceUsage[]> {
  const property = findProperty(propertyId);
  const amc = property?.amcContract;

  if (!amc) {
    return [];
  }

  const completedRequests = await listRequests({
    propertyId,
    status: 'completed',
  });

  const unitCompleted = completedRequests.filter((r) => r.unitNumber === unitNumber);
  const getCount = (filterFn: (r: ServiceRequest) => boolean) =>
    unitCompleted.filter(filterFn).length;

  return [
    {
      categoryLabel: 'Plumbing Checks',
      categoryKey: 'plumbingChecksPerFlat',
      allowed: amc.plumbingChecksPerFlat,
      completed: getCount((r) => findService(r.serviceId)?.category === 'Plumbing'),
      pending: 0,
      icon: 'water-outline',
    },
    {
      categoryLabel: 'Electrical Checks',
      categoryKey: 'electricalChecksPerFlat',
      allowed: amc.electricalChecksPerFlat,
      completed: getCount((r) => findService(r.serviceId)?.category === 'Electrical'),
      pending: 0,
      icon: 'flash-outline',
    },
    {
      categoryLabel: 'HVAC Checks',
      categoryKey: 'hvacChecksPerFlat',
      allowed: amc.hvacChecksPerFlat,
      completed: getCount((r) => findService(r.serviceId)?.category === 'AC'),
      pending: 0,
      icon: 'snow-outline',
    },
    {
      categoryLabel: 'Deep Cleaning',
      categoryKey: 'deepCleaningsPerFlat',
      allowed: amc.deepCleaningsPerFlat,
      completed: getCount((r) => findService(r.serviceId)?.category === 'Cleaning'),
      pending: 0,
      icon: 'brush-outline',
    },
    {
      categoryLabel: 'Pest Control',
      categoryKey: 'pestControlsPerFlat',
      allowed: amc.pestControlsPerFlat,
      completed: getCount((r) => findService(r.serviceId)?.category === 'Pest Control'),
      pending: 0,
      icon: 'bug-outline',
    },
    {
      categoryLabel: 'Emergency Calls',
      categoryKey: 'emergencyCallsPerFlat',
      allowed: amc.emergencyCallsPerFlat,
      completed: getCount((r) => r.priority === 'high'),
      pending: 0,
      icon: 'alert-circle-outline',
    },
  ].map((item) => ({
    ...item,
    pending: Math.max(0, item.allowed - item.completed),
  }));
}

export async function getAmcUsageForProperty(
  propertyId: string,
): Promise<PropertyAmcStats> {
  const property = findProperty(propertyId);
  const amc = property?.amcContract;
  const totalUnits = property?.totalUnits ?? 0;

  if (!amc) {
    return { flatUsageSummary: [], commonUsage: [] };
  }

  const completedRequests = await listRequests({
    propertyId,
    status: 'completed',
  });

  const unitRequests = completedRequests.filter((r) => !!r.unitNumber);
  const commonRequests = completedRequests.filter((r) => !r.unitNumber);

  const getUnitCount = (filterFn: (r: ServiceRequest) => boolean) =>
    unitRequests.filter(filterFn).length;

  const getCommonCount = (filterFn: (r: ServiceRequest) => boolean) =>
    commonRequests.filter(filterFn).length;

  const flatUsageSummary = [
    {
      categoryLabel: 'Plumbing Checks',
      categoryKey: 'plumbingChecksPerFlat',
      allowed: amc.plumbingChecksPerFlat * totalUnits,
      completed: getUnitCount((r) => findService(r.serviceId)?.category === 'Plumbing'),
      pending: 0,
      icon: 'water-outline',
    },
    {
      categoryLabel: 'Electrical Checks',
      categoryKey: 'electricalChecksPerFlat',
      allowed: amc.electricalChecksPerFlat * totalUnits,
      completed: getUnitCount((r) => findService(r.serviceId)?.category === 'Electrical'),
      pending: 0,
      icon: 'flash-outline',
    },
    {
      categoryLabel: 'HVAC Checks',
      categoryKey: 'hvacChecksPerFlat',
      allowed: amc.hvacChecksPerFlat * totalUnits,
      completed: getUnitCount((r) => findService(r.serviceId)?.category === 'AC'),
      pending: 0,
      icon: 'snow-outline',
    },
    {
      categoryLabel: 'Deep Cleaning',
      categoryKey: 'deepCleaningsPerFlat',
      allowed: amc.deepCleaningsPerFlat * totalUnits,
      completed: getUnitCount((r) => findService(r.serviceId)?.category === 'Cleaning'),
      pending: 0,
      icon: 'brush-outline',
    },
    {
      categoryLabel: 'Pest Control',
      categoryKey: 'pestControlsPerFlat',
      allowed: amc.pestControlsPerFlat * totalUnits,
      completed: getUnitCount((r) => findService(r.serviceId)?.category === 'Pest Control'),
      pending: 0,
      icon: 'bug-outline',
    },
    {
      categoryLabel: 'Emergency Calls',
      categoryKey: 'emergencyCallsPerFlat',
      allowed: amc.emergencyCallsPerFlat * totalUnits,
      completed: getUnitCount((r) => r.priority === 'high'),
      pending: 0,
      icon: 'alert-circle-outline',
    },
  ].map((item) => ({
    ...item,
    pending: Math.max(0, item.allowed - item.completed),
  }));

  const commonUsage = [
    {
      categoryLabel: 'Common Deep Cleaning',
      categoryKey: 'commonDeepCleanings',
      allowed: amc.commonDeepCleanings,
      completed: getCommonCount((r) => findService(r.serviceId)?.category === 'Cleaning'),
      pending: 0,
      icon: 'business-outline',
    },
    {
      categoryLabel: 'Common Pest Control',
      categoryKey: 'commonPestControls',
      allowed: amc.commonPestControls,
      completed: getCommonCount((r) => findService(r.serviceId)?.category === 'Pest Control'),
      pending: 0,
      icon: 'leaf-outline',
    },
  ].map((item) => ({
    ...item,
    pending: Math.max(0, item.allowed - item.completed),
  }));

  return { flatUsageSummary, commonUsage };
}
