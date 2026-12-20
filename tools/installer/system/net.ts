// The system certificates for fetch, and stopping a local server.
import { connect } from 'node:net';
import tls from 'node:tls';

// fetch trusts only Node's bundled roots, so behind HTTPS inspection (ESET at work re-signs every site with a root in the
// Windows store) every download fails. Adding the OS store fixes fetch for this process; children don't inherit it.
export function trustSystemCerts() {
  try {
    tls.setDefaultCACertificates([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
  } catch (e) {
    return `couldn't load the system certificates (${e.message}), downloads trust Node's own roots only`;
  }
}

// Asks the local server on `port` to exit (POST /shutdown) and waits up to waitMs for the port to stop accepting;
// true when nothing listens any more (also when nothing did).
export async function stopLocalServer(port: number, waitMs = 2000) {
  await fetch(`http://127.0.0.1:${port}/shutdown`, { method: 'POST', signal: AbortSignal.timeout(1000) }).catch(
    () => {},
  );
  const open = () =>
    new Promise<boolean>((resolve) => {
      const s = connect(port, '127.0.0.1');
      s.on('connect', () => {
        s.destroy();
        resolve(true);
      });
      s.on('error', () => resolve(false));
    });
  for (const end = Date.now() + waitMs; Date.now() < end; await new Promise((r) => setTimeout(r, 50)))
    if (!(await open())) return true;
  return !(await open());
}
