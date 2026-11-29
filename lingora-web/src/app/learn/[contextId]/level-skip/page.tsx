import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { loadLearnerHome } from '../../../../server/context/home-loader.ts';
import { LearnerShell } from '../../../../components/learner/LearnerShell.tsx';
import { toShellData } from '../../../../components/learner/helpers.ts';
import { getEligibility } from '../../../../server/level-skip/service.ts';
import { LevelSkipView } from './LevelSkipView';

export const dynamic = 'force-dynamic';

/** "Kiểm tra để nhảy cấp": a 15-question test made from the learner's current level (see server/level-skip). */
export default async function LevelSkipPage(props: { params: Promise<{ contextId: string }> | { contextId: string } }) {
  const { contextId } = await props.params;
  const cookieStore = await cookies();
  const result = await loadLearnerHome(cookieStore, { contextId });
  if (!result.ok) {
    if (result.status === 401) redirect('/login');
    return <LevelSkipView contextId={contextId} errorMessage={result.error.message} eligibility={null} />;
  }
  const eligibility = await getEligibility(result.data.learner.id, contextId).catch(() => null);
  const ctx = result.data.contexts.find(c => c.id === contextId) ?? null;
  return (
    <LearnerShell shell={toShellData(result.data)} active="home" quests={false}>
      <LevelSkipView contextId={contextId} eligibility={eligibility} languageCode={ctx?.targetLanguage.code ?? null} />
    </LearnerShell>
  );
}
