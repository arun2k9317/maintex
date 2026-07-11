import type { PropertyType } from '@/types';

export interface PropertyLabels {
  property: string;
  properties: string;
  unit: string;
  units: string;
  occupant: string;
  occupants: string;
  addLabel: string;
}

const LABELS_MAP: Record<PropertyType, PropertyLabels> = {
  residential: {
    property: 'Community',
    properties: 'Communities',
    unit: 'Flat',
    units: 'Flats',
    occupant: 'Resident',
    occupants: 'Residents',
    addLabel: 'Add Community',
  },
  commercial: {
    property: 'Building',
    properties: 'Buildings',
    unit: 'Office',
    units: 'Offices',
    occupant: 'Office Admin',
    occupants: 'Office Admins',
    addLabel: 'Add Building',
  },
  retail: {
    property: 'Mall',
    properties: 'Malls',
    unit: 'Shop',
    units: 'Shops',
    occupant: 'Store Manager',
    occupants: 'Store Managers',
    addLabel: 'Add Mall',
  },
  educational: {
    property: 'Campus',
    properties: 'Campuses',
    unit: 'Room',
    units: 'Rooms',
    occupant: 'Student / Staff',
    occupants: 'Students / Staff',
    addLabel: 'Add Campus',
  },
  hospitality: {
    property: 'Hotel',
    properties: 'Hotels',
    unit: 'Room',
    units: 'Rooms',
    occupant: 'Guest / Staff',
    occupants: 'Guests / Staff',
    addLabel: 'Add Hotel',
  },
};

export function getPropertyLabels(type?: PropertyType): PropertyLabels {
  return LABELS_MAP[type || 'residential'] || LABELS_MAP.residential;
}
