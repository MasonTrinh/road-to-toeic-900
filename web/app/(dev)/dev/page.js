import { DevLogin } from '@/features/dev/DevLogin';
import { DevPanel } from '@/features/dev/DevPanel';
import { devPassword, isDevAuthorized } from '@/features/dev/session';
import { getActiveEvent } from '@/adapters/resources/theme';

// Depends on the session cookie, so it is rendered on every request.
export const dynamic = 'force-dynamic';

export default async function DevPage() {
  // Without DEV_ZONE_PASSWORD the zone is closed; there is no default password.
  if (!devPassword()) {
    return (
      <main className="dev-page">
        <div className="dev-card stack">
          <h1>Dev zone</h1>
          <p>Disabled. Set the DEV_ZONE_PASSWORD environment variable to turn it on.</p>
        </div>
      </main>
    );
  }
  if (!(await isDevAuthorized())) return <DevLogin />;
  return <DevPanel current={await getActiveEvent()} />;
}
