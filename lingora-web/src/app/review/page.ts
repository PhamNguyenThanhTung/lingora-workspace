import { redirect } from 'next/navigation.js';

export const dynamic = 'force-dynamic';

/** The standalone review page is gone: old SRS cards are mixed into lessons, Writing SRS lives in /write. */
export default function ReviewPage(): never {
  redirect('/home');
}
