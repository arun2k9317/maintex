import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { findCommunity, findService, findUser } from '@/services/api';
import type { ServiceRequest } from '@/types';

import { Card } from './Card';
import { PriorityBadge, StatusBadge } from './Badge';
import { Text } from './Text';

interface RequestCardProps {
  request: ServiceRequest;
  onPress?: () => void;
  /** Show which community the request belongs to (admin view). */
  showCommunity?: boolean;
}

/** Shared list row summarising a service request. */
export function RequestCard({ request, onPress, showCommunity }: RequestCardProps) {
  const service = findService(request.serviceId);
  const technician = findUser(request.assignedTechnicianId);
  const community = findCommunity(request.communityId);

  const locationParts = [];
  if (request.communityId) {
    if (showCommunity && community?.name) locationParts.push(community.name);
    locationParts.push(request.flatNumber ? `Flat ${request.flatNumber}` : 'Common area');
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
});
