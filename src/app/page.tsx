import CustomerApp from '../components/CustomerApp';
import { getInitialVehicles } from '../lib/vehicles-server';

export default async function Page() {
  const initialVehicles = await getInitialVehicles();
  return <CustomerApp initialVehicles={initialVehicles} />;
}
