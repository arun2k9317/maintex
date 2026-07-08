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
  communityId: string;
  flatNumber?: string;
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
