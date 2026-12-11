import { Suspense } from 'react';
import { TabLoadingFallback } from '@/components/layout/PortalShared';
import { TestDriveView } from '@/components/views/TestDriveView';

export default function TestDriveRoutePage() {
  return (
    <Suspense fallback={<TabLoadingFallback message="Loading Toyota vehicles…" />}>
      <TestDriveView />
    </Suspense>
  );
}
