/**
 * Simulated backend for Maintex.
 *
 * Everything here operates on in-memory copies of the JSON fixtures so the UI
 * behaves like it is talking to a real API (async, mutable). When the real
 * PostgreSQL backend lands, only this file needs to be swapped for `fetch`
 * calls — the screens already consume Promises.
 */

import communitiesData from '@/data/communities.json';
import serviceRequestsData from '@/data/serviceRequests.json';
import servicesData from '@/data/services.json';
import usersData from '@/data/users.json';
import workLogsData from '@/data/workLogs.json';
import type {
  Community,
  RequestPriority,
  RequestStatus,
  RequestSummary,
  Service,
  ServiceRequest,
  TechnicianUser,
  User,
  WorkLog,
  AmcServiceUsage,
  CommunityAmcStats,
} from '@/types';

// Mutable in-memory stores seeded from the fixtures (deep cloned so edits made
// at runtime don't mutate the imported JSON modules).
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const users: User[] = clone(usersData as User[]);
const communities: Community[] = clone(communitiesData as Community[]);
const services: Service[] = clone(servicesData as Service[]);
const requests: ServiceRequest[] = clone(serviceRequestsData as ServiceRequest[]);
const workLogs: WorkLog[] = clone(workLogsData as WorkLog[]);

/** Fake network latency so loading states are exercised. */
const LATENCY = 250;
const delay = <T,>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), LATENCY));

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function authenticate(
  email: string,
  password: string,
): Promise<User | null> {
  const match = users.find(
    (u) =>
      u.email.toLowerCase() === email.trim().toLowerCase() &&
      u.password === password,
  );
  return delay(match ? clone(match) : null);
}

export async function getUserById(id: string): Promise<User | undefined> {
  return delay(clone(users.find((u) => u.id === id)));
}

// ---------------------------------------------------------------------------
// Lookups (synchronous helpers used to enrich list rows)
// ---------------------------------------------------------------------------

export const findUser = (id?: string | null) =>
  id ? users.find((u) => u.id === id) : undefined;
export const findService = (id?: string | null) =>
  id ? services.find((s) => s.id === id) : undefined;
export const findCommunity = (id?: string | null) =>
  id ? communities.find((c) => c.id === id) : undefined;

// ---------------------------------------------------------------------------
// Communities
// ---------------------------------------------------------------------------

export async function listCommunities(): Promise<Community[]> {
  return delay(clone(communities));
}

export async function createCommunity(
  input: Omit<Community, 'id' | 'createdAt'>,
): Promise<Community> {
  const community: Community = { ...input, id: uid('c'), createdAt: nowIso() };
  communities.push(community);
  return delay(clone(community));
}

export async function assignCaretaker(
  communityId: string,
  caretakerId: string | null,
): Promise<Community | undefined> {
  const community = communities.find((c) => c.id === communityId);
  if (community) community.caretakerId = caretakerId;
  return delay(clone(community));
}

// ---------------------------------------------------------------------------
// Services (CRUD)
// ---------------------------------------------------------------------------

export async function listServices(): Promise<Service[]> {
  return delay(clone(services));
}

export async function createService(
  input: Omit<Service, 'id'>,
): Promise<Service> {
  const service: Service = { ...input, id: uid('s') };
  services.push(service);
  return delay(clone(service));
}

export async function updateService(
  id: string,
  patch: Partial<Omit<Service, 'id'>>,
): Promise<Service | undefined> {
  const service = services.find((s) => s.id === id);
  if (service) Object.assign(service, patch);
  return delay(clone(service));
}

export async function deleteService(id: string): Promise<boolean> {
  const index = services.findIndex((s) => s.id === id);
  if (index >= 0) services.splice(index, 1);
  return delay(index >= 0);
}

// ---------------------------------------------------------------------------
// Staff & residents
// ---------------------------------------------------------------------------

export async function listStaff(): Promise<TechnicianUser[]> {
  return delay(
    clone(users.filter((u): u is TechnicianUser => u.role === 'technician')),
  );
}

export async function listResidents(communityId?: string): Promise<User[]> {
  return delay(
    clone(
      users.filter(
        (u) =>
          u.role === 'resident' &&
          (!communityId || u.communityId === communityId),
      ),
    ),
  );
}

// ---------------------------------------------------------------------------
// Service requests
// ---------------------------------------------------------------------------

export interface RequestFilter {
  communityId?: string;
  raisedById?: string;
  assignedTechnicianId?: string;
  status?: RequestStatus;
}

export async function listRequests(
  filter: RequestFilter = {},
): Promise<ServiceRequest[]> {
  const result = requests
    .filter((r) => !filter.communityId || r.communityId === filter.communityId)
    .filter((r) => !filter.raisedById || r.raisedById === filter.raisedById)
    .filter(
      (r) =>
        !filter.assignedTechnicianId ||
        r.assignedTechnicianId === filter.assignedTechnicianId,
    )
    .filter((r) => !filter.status || r.status === filter.status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return delay(clone(result));
}

export async function getRequestById(
  id: string,
): Promise<ServiceRequest | undefined> {
  return delay(clone(requests.find((r) => r.id === id)));
}

export interface NewRequestInput {
  serviceId: string;
  communityId?: string;
  flatNumber?: string;
  address?: string;
  raisedById: string;
  raisedByRole: ServiceRequest['raisedByRole'];
  priority: RequestPriority;
  description: string;
  scheduledFor?: string;
}

export async function createRequest(
  input: NewRequestInput,
): Promise<ServiceRequest> {
  const seq = 1000 + requests.length + 1;
  const request: ServiceRequest = {
    id: uid('r'),
    ticketNo: `MTX-${seq}`,
    assignedTechnicianId: null,
    status: 'pending',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...input,
  };
  requests.push(request);
  return delay(clone(request));
}

export async function assignTechnician(
  requestId: string,
  technicianId: string,
): Promise<ServiceRequest | undefined> {
  const request = requests.find((r) => r.id === requestId);
  if (request) {
    request.assignedTechnicianId = technicianId;
    request.status = 'assigned';
    request.updatedAt = nowIso();
  }
  return delay(clone(request));
}

export async function updateRequestStatus(
  requestId: string,
  status: RequestStatus,
): Promise<ServiceRequest | undefined> {
  const request = requests.find((r) => r.id === requestId);
  if (request) {
    request.status = status;
    request.updatedAt = nowIso();
  }
  return delay(clone(request));
}

// ---------------------------------------------------------------------------
// Work logs
// ---------------------------------------------------------------------------

export async function listWorkLogs(requestId: string): Promise<WorkLog[]> {
  return delay(
    clone(
      workLogs
        .filter((w) => w.requestId === requestId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    ),
  );
}

export interface NewWorkLogInput {
  requestId: string;
  technicianId: string;
  status: RequestStatus;
  remarks: string;
  photoUris?: string[];
  signatureUri?: string;
}

export async function addWorkLog(input: NewWorkLogInput): Promise<WorkLog> {
  const log: WorkLog = {
    id: uid('wl'),
    photoUris: input.photoUris ?? [],
    createdAt: nowIso(),
    completedAt: input.status === 'completed' ? nowIso() : undefined,
    ...input,
  };
  workLogs.push(log);
  // Keep the parent request status in sync with the latest log.
  await updateRequestStatus(input.requestId, input.status);
  return delay(clone(log));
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

export async function getAmcUsageForFlat(
  communityId: string,
  flatNumber: string,
): Promise<AmcServiceUsage[]> {
  const community = findCommunity(communityId);
  const amc = community?.amcContract;

  if (!amc) {
    return [];
  }

  // Get completed requests for this flat
  const completedRequests = requests.filter(
    (r) =>
      r.communityId === communityId &&
      r.flatNumber === flatNumber &&
      r.status === 'completed',
  );

  const getCount = (filterFn: (r: ServiceRequest) => boolean) =>
    completedRequests.filter(filterFn).length;

  return [
    {
      categoryLabel: 'Plumbing Checks',
      categoryKey: 'plumbingChecksPerFlat',
      allowed: amc.plumbingChecksPerFlat,
      completed: getCount((r) => {
        const s = findService(r.serviceId);
        return s?.category === 'Plumbing';
      }),
      pending: 0,
      icon: 'water-outline',
    },
    {
      categoryLabel: 'Electrical Checks',
      categoryKey: 'electricalChecksPerFlat',
      allowed: amc.electricalChecksPerFlat,
      completed: getCount((r) => {
        const s = findService(r.serviceId);
        return s?.category === 'Electrical';
      }),
      pending: 0,
      icon: 'flash-outline',
    },
    {
      categoryLabel: 'HVAC Checks',
      categoryKey: 'hvacChecksPerFlat',
      allowed: amc.hvacChecksPerFlat,
      completed: getCount((r) => {
        const s = findService(r.serviceId);
        return s?.category === 'AC';
      }),
      pending: 0,
      icon: 'snow-outline',
    },
    {
      categoryLabel: 'Deep Cleaning',
      categoryKey: 'deepCleaningsPerFlat',
      allowed: amc.deepCleaningsPerFlat,
      completed: getCount((r) => {
        const s = findService(r.serviceId);
        return s?.category === 'Cleaning';
      }),
      pending: 0,
      icon: 'brush-outline',
    },
    {
      categoryLabel: 'Pest Control',
      categoryKey: 'pestControlsPerFlat',
      allowed: amc.pestControlsPerFlat,
      completed: getCount((r) => {
        const s = findService(r.serviceId);
        return s?.category === 'Pest Control';
      }),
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

export async function getAmcUsageForCommunity(
  communityId: string,
): Promise<CommunityAmcStats> {
  const community = findCommunity(communityId);
  const amc = community?.amcContract;
  const totalFlats = community?.totalFlats ?? 0;

  if (!amc) {
    return { flatUsageSummary: [], commonUsage: [] };
  }

  // Get completed requests for this community
  const communityRequests = requests.filter(
    (r) => r.communityId === communityId && r.status === 'completed',
  );

  const flatRequests = communityRequests.filter((r) => !!r.flatNumber);
  const commonRequests = communityRequests.filter((r) => !r.flatNumber);

  const getFlatCount = (filterFn: (r: ServiceRequest) => boolean) =>
    flatRequests.filter(filterFn).length;

  const getCommonCount = (filterFn: (r: ServiceRequest) => boolean) =>
    commonRequests.filter(filterFn).length;

  const flatUsageSummary = [
    {
      categoryLabel: 'Plumbing Checks',
      categoryKey: 'plumbingChecksPerFlat',
      allowed: amc.plumbingChecksPerFlat * totalFlats,
      completed: getFlatCount((r) => findService(r.serviceId)?.category === 'Plumbing'),
      pending: 0,
      icon: 'water-outline',
    },
    {
      categoryLabel: 'Electrical Checks',
      categoryKey: 'electricalChecksPerFlat',
      allowed: amc.electricalChecksPerFlat * totalFlats,
      completed: getFlatCount((r) => findService(r.serviceId)?.category === 'Electrical'),
      pending: 0,
      icon: 'flash-outline',
    },
    {
      categoryLabel: 'HVAC Checks',
      categoryKey: 'hvacChecksPerFlat',
      allowed: amc.hvacChecksPerFlat * totalFlats,
      completed: getFlatCount((r) => findService(r.serviceId)?.category === 'AC'),
      pending: 0,
      icon: 'snow-outline',
    },
    {
      categoryLabel: 'Deep Cleaning',
      categoryKey: 'deepCleaningsPerFlat',
      allowed: amc.deepCleaningsPerFlat * totalFlats,
      completed: getFlatCount((r) => findService(r.serviceId)?.category === 'Cleaning'),
      pending: 0,
      icon: 'brush-outline',
    },
    {
      categoryLabel: 'Pest Control',
      categoryKey: 'pestControlsPerFlat',
      allowed: amc.pestControlsPerFlat * totalFlats,
      completed: getFlatCount((r) => findService(r.serviceId)?.category === 'Pest Control'),
      pending: 0,
      icon: 'bug-outline',
    },
    {
      categoryLabel: 'Emergency Calls',
      categoryKey: 'emergencyCallsPerFlat',
      allowed: amc.emergencyCallsPerFlat * totalFlats,
      completed: getFlatCount((r) => r.priority === 'high'),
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
