/**
 * Domain model for Maintex.
 */

export type UserRole = 'admin' | 'caretaker' | 'resident' | 'technician' | 'public';

/** A field staff member is either a skilled technician or a helper. */
export type StaffType = 'technician' | 'helper';

/** Whether an occupant owns or rents the property unit. */
export type Ownership = 'owner' | 'tenant';

/** Fields shared by every user regardless of role. */
export interface BaseUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

/** Maintex company administrator with global visibility. */
export interface AdminUser extends BaseUser {
  role: 'admin';
}

/** Caretaker / property manager scoped to a single property. */
export interface CaretakerUser extends BaseUser {
  role: 'caretaker';
  propertyId: string;
}

/** Occupant (resident, tenant, office admin, store manager) scoped to a property + unit. */
export interface OccupantUser extends BaseUser {
  role: 'resident';
  propertyId: string;
  block?: string;
  unitNumber: string;
  ownership: Ownership;
}

/** General public user not associated with any specific property. */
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
  | OccupantUser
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

export interface PropertyAmcStats {
  flatUsageSummary: AmcServiceUsage[];
  commonUsage: AmcServiceUsage[];
}

export type PropertyType = 'residential' | 'commercial' | 'retail' | 'educational' | 'hospitality';

export type AmcPlanTier = 'silver' | 'gold' | 'platinum' | 'custom';

/** A property managed by Maintex. */
export interface Property {
  id: string;
  name: string;
  propertyType: PropertyType;
  amcPlan?: AmcPlanTier;
  address: string;
  city: string;
  totalUnits: number;
  /** Caretaker / Property Manager assigned to run the property day-to-day. */
  caretakerId: string | null;
  /** Services included in this property's AMC catalog. */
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

/** A ticket raised by an occupant or caretaker for a service. */
export interface ServiceRequest {
  id: string;
  ticketNo: string;
  serviceId: string;
  propertyId?: string;
  /** Present when the request is for a specific unit (flat, office, shop, room). */
  unitNumber?: string;
  /** Present when a request is raised by a public user. */
  address?: string;
  /** User who created the request (occupant, caretaker or public). */
  raisedById: string;
  raisedByRole: UserRole;
  assignedTechnicianId: string | null;
  status: RequestStatus;
  priority: RequestPriority;
  description: string;
  scheduledFor?: string;
  /** Customer star rating (1–5) for the completed service. */
  customerRating?: number;
  /** Optional text feedback from the customer. */
  customerFeedback?: string;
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
  /** Customer star rating (1–5) captured during work-done signing. */
  rating?: number;
  /** Optional text feedback from the customer during signing. */
  ratingFeedback?: string;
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

export interface AttendanceLog {
  id: string;
  userId: string;
  date: string;
  status: 'present' | 'off_duty';
  markedById?: string;
  createdAt: string;
}
