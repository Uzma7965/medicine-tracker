import { router } from 'expo-router';
import Landing from '../screens/Landing';

export default function Welcome() {
  return <Landing onStart={() => router.push('/signup')} />;
}
