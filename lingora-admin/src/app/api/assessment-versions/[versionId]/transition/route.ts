import { transitionAssessmentVersion } from '../../../../../server/assessments/version-review.ts';
import { runAssessmentApi } from '../../../../../server/assessments/http.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ versionId: string }> }) {
  const { versionId } = await params;
  return runAssessmentApi(request, {
    role: 'ADMIN',
    mutating: true,
    readsJson: true,
    action: (accountId, body) => transitionAssessmentVersion(accountId, versionId, body),
  });
}
