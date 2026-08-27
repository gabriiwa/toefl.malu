import { redirect } from 'next/navigation';
import { getChatGPTUser } from '../chatgpt-auth';
import CoachApp, { type Screen } from '../components/coach-app';

export const dynamic = 'force-dynamic';

const screens: Screen[] = ['plan', 'learn', 'practice', 'mocks', 'speaking', 'tutor', 'mistakes', 'progress', 'settings', 'onboarding', 'diagnostic'];

export default async function CoachView({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!screens.includes(view as Screen)) redirect('/');

  const user = await getChatGPTUser();
  return <CoachApp initialScreen={view as Screen} user={user ? { displayName: user.displayName, email: user.email } : null} />;
}
