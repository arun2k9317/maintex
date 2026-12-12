import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { findProperty, findService, findUser } from '@/services/api';
import type { ServiceRequest } from '@/types';
import { getPropertyLabels } from '@/constants/property-labels';
import { useAuth } from '@/context/AuthContext';

import { Card } from './Card';
import { PriorityBadge, StatusBadge } from './Badge';
import { StarRating } from './StarRating';
import { Text } from './Text';

interface RequestCardProps {
  request: ServiceRequest;
  onPress?: () => void;
  /** Show which property the request belongs to (admin view). */
  showProperty?: boolean;
}

/** Shared list row summarising a service request. */
export function RequestCard({ request, onPress, showProperty }: RequestCardProps) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const service = findService(request.serviceId);
  const technician = findUser(request.assignedTechnicianId);
  const property = findProperty(request.propertyId);
  const labels = getPropertyLabels(property?.propertyType ?? 'residential');
  const isTechnician = user?.role === 'technician';

  const locationParts = [];
  if (request.propertyId) {
    if (showProperty && property?.name) locationParts.push(property.name);
    locationParts.push(request.unitNumber ? `${labels.unit} ${request.unitNumber}` : 'Common area');
  } else if (request.address) {
    locationParts.push(request.address);
  }

  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <Text variant="mono" color="textSecondary">
          {request.ticketNo}
        </Text>
        <StatusBadge status={request.status} />
      </View>

      <Text variant="heading">{service?.name ?? 'Unknown service'}</Text>

      {locationParts.length > 0 && (
        <Text variant="caption" color="textSecondary">
          {locationParts.join(' · ')}
        </Text>
      )}

      <Text variant="body" color="textSecondary" numberOfLines={2}>
        {request.description}
      </Text>

      <View style={styles.footer}>
        <PriorityBadge priority={request.priority} />
        <Text variant="caption" color="textSecondary">
          {technician ? `Tech: ${technician.name}` : 'Unassigned'}
        </Text>
      </View>

      {/* Rating indicator for completed requests – hide "Rate now" for technicians */}
      {request.status === 'completed' && (
        <View style={styles.ratingRow}>
          {request.customerRating ? (
            <StarRating value={request.customerRating} readonly compact />
          ) : !isTechnician ? (
            <Text variant="caption" style={{ color: colors.statusWarning, fontWeight: '600' }}>
              ⭐ Rate now
            </Text>
          ) : null}
        </View>
      )}
    </Card>
  );
}


const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  ratingRow: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
