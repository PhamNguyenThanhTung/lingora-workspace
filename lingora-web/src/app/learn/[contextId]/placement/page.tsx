import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { loadLearnerHome } from '../../../../server/context/home-loader.ts';
import { LearnerShell } from '../../../../components/learner/LearnerShell.tsx';
import { toShellData } from '../../../../components/learner/helpers.ts';
import { getAssessmentAvailability } from '../../../../server/assessment/service.ts';
import { PlacementView } from './PlacementView';

export const dynamic = 'force-dynamic';

/** Placement test authored in Admin; re-bases a context that has not completed any lesson yet. */
export default async function PlacementPage(props: { params: Promise<{ contextId: string }> | { contextId: string } }) {
  const { contextId } = await props.params;
  const result = await loadLearnerHome(await cookies(), { contextId });
  if (!result.ok) redirect(result.status === 401 ? '/login' : '/home');
  const { available } = await getAssessmentAvailability(result.data.learner.id, contextId, 'PLACEMENT').catch(() => ({ available: false }));
  const ctx = result.data.contexts.find(c => c.id === contextId) ?? null;
  return (
    <LearnerShell shell={toShellData(result.data)} active="home" quests={false}>
      <PlacementView contextId={contextId} available={available} languageCode={ctx?.targetLanguage.code ?? null} />
    </LearnerShell>
  );
}
