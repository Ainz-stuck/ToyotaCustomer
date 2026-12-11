import { Suspense } from 'react';
import { TabLoadingFallback } from '@/components/layout/PortalShared';
import { VehicleDetailsView } from '@/components/views/VehicleDetailsView';

export default function VehicleDetailsRoutePage() {
  return (
    <Suspense fallback={<TabLoadingFallback message="Loading Toyota vehicles…" />}>
      <VehicleDetailsView />
    </Suspense>
  );
}
