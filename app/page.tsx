import CoachApp from './components/coach-app';
import { getChatGPTUser } from './chatgpt-auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await getChatGPTUser();
  return <CoachApp initialScreen="dashboard" user={user ? { displayName: user.displayName, email: user.email } : null} />;
}
