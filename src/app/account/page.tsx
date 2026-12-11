import { Suspense } from 'react';
import { TabLoadingFallback } from '@/components/layout/PortalShared';
import { AccountView } from '@/components/views/AccountView';

export default function AccountRoutePage() {
  return (
    <Suspense fallback={<TabLoadingFallback />}>
      <AccountView />
    </Suspense>
  );
}
