/**
 * Domain model for Maintex.
 *
 * These interfaces describe the shape of the dummy JSON data today and are the
 * contract the eventual PostgreSQL-backed API is expected to honour. Keep the
 * JSON files in `src/data` in sync with these types.
 */

export type UserRole = 'admin' | 'caretaker' | 'resident' | 'technician' | 'public';

/** A field staff member is either a skilled technician or a helper. */
export type StaffType = 'technician' | 'helper';

/** Whether a resident owns or rents the flat. */
export type Ownership = 'owner' | 'tenant';

/** Fields shared by every user regardless of role. */
export interface BaseUser {
  id: string;
  name: string;
  email: string;
  /** Plain-text only because this is dummy data; real auth will hash this. */
  password: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

/** Maintex company administrator with global visibility. */
export interface AdminUser extends BaseUser {
  role: 'admin';
}

/** Caretaker / association manager scoped to a single community. */
export interface CaretakerUser extends BaseUser {
  role: 'caretaker';
  communityId: string;
}

/** Flat owner or tenant scoped to a community + flat. */
export interface ResidentUser extends BaseUser {
  role: 'resident';
  communityId: string;
  block?: string;
  flatNumber: string;
  ownership: Ownership;
}

/** General public user not associated with any community. */
export interface PublicUser extends BaseUser {
  role: 'public';
  address: string;
}

/** Field staff member who fulfils service requests. */
export interface TechnicianUser extends BaseUser {
  role: 'technician';
  staffType: StaffType;
  skills: ServiceCategory[];
  available: boolean;
}

export type User =
  | AdminUser
  | CaretakerUser
  | ResidentUser
  | PublicUser
  | TechnicianUser;

export interface AmcContract {
  plumbingChecksPerFlat: number;
  electricalChecksPerFlat: number;
  hvacChecksPerFlat: number;
  deepCleaningsPerFlat: number;
  pestControlsPerFlat: number;
  emergencyCallsPerFlat: number;
  commonDeepCleanings: number;
  commonPestControls: number;
}

export interface AmcServiceUsage {
  categoryLabel: string;
  categoryKey: string;
  allowed: number;
  completed: number;
  pending: number; // quota remaining (allowed - completed)
  icon: string;
}

export interface CommunityAmcStats {
  flatUsageSummary: AmcServiceUsage[];
  commonUsage: AmcServiceUsage[];
}

/** A flat association / gated community managed by Maintex. */
export interface Community {
  id: string;
  name: string;
  address: string;
  city: string;
  totalFlats: number;
  /** Caretaker assigned to run the community day-to-day. */
  caretakerId: string | null;
  /** Services included in this community's AMC catalog. */
  amcServiceIds: string[];
  amcContract?: AmcContract;
  createdAt: string;
}

export type ServiceCategory =
  | 'AC'
  | 'Plumbing'
  | 'Electrical'
  | 'Cleaning'
  | 'Painting'
  | 'Pest Control'
  | 'Carpentry'
  | 'General';

/** A bookable service offered in the catalog. */
export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  basePrice: number;
  estimatedDurationMins: number;
  active: boolean;
}

export type RequestStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type RequestPriority = 'low' | 'medium' | 'high';

/** A ticket raised by a resident or caretaker for a service. */
export interface ServiceRequest {
  id: string;
  ticketNo: string;
  serviceId: string;
  communityId?: string;
  /** Present when the request is for a specific flat. */
  flatNumber?: string;
  /** Present when a request is raised by a public user. */
  address?: string;
  /** User who created the request (resident, caretaker or public). */
  raisedById: string;
  raisedByRole: UserRole;
  assignedTechnicianId: string | null;
  status: RequestStatus;
  priority: RequestPriority;
  description: string;
  scheduledFor?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * A record of work performed against a request by a technician. A request can
 * accumulate multiple work logs (e.g. a status change then a completion entry).
 */
export interface WorkLog {
  id: string;
  requestId: string;
  technicianId: string;
  /** Status the technician set when creating this log entry. */
  status: RequestStatus;
  remarks: string;
  /** Post-work photo URIs captured via camera / image picker. */
  photoUris: string[];
  /** Captured digital signature (data URI) closing out the task. */
  signatureUri?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

/** Aggregated numbers used by dashboards and reports. */
export interface RequestSummary {
  total: number;
  pending: number;
  assigned: number;
  inProgress: number;
  completed: number;
  cancelled: number;
}
