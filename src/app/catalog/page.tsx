import { Suspense } from 'react';
import { TabLoadingFallback } from '@/components/layout/PortalShared';
import { CatalogView } from '@/components/views/CatalogView';

export default function CatalogPage() {
  return (
    <Suspense fallback={<TabLoadingFallback message="Loading Toyota vehicles…" />}>
      <CatalogView />
    </Suspense>
  );
}
