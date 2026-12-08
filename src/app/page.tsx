import CustomerApp from '../components/CustomerApp';
import type { PortalVehicle } from '../lib/api';
import { getInitialVehicles } from '../lib/vehicles-server';

export default async function Page() {
  let initialVehicles: PortalVehicle[] = [];
  try {
    initialVehicles = await getInitialVehicles();
  } catch {
    // Let client refresh fetch when cached SSR fails.
  }
  return <CustomerApp initialVehicles={initialVehicles} />;
}
