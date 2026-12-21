// The system certificates for fetch.
import tls from 'node:tls';

// fetch trusts only Node's bundled roots, so behind HTTPS inspection (ESET at work re-signs every site with a root in the
// Windows store) the check for a newer installer fails. Adding the OS store fixes fetch for this process; children don't
// inherit it.
export function trustSystemCerts() {
  try {
    tls.setDefaultCACertificates([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
  } catch (e) {
    return `couldn't load the system certificates (${e.message}), so the check for a newer installer trusts Node's own roots only`;
  }
}
