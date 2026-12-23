const base = 'https://zkyhhoxcrjkhywblzehr.supabase.co';
export const endpoint = base + '/functions/v1/n9n-delivery/download';

export function access(hash) {
  const params = new URLSearchParams(hash.slice(1));
  if (params.size !== 1) return null;
  const token = params.get('token');
  const session_id = params.get('session_id');
  if (/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) return {token};
  if (/^cs_(test|live)_[a-zA-Z0-9]{18,180}$/.test(session_id)) return {session_id};
  return null;
}

export function validDownload(data) {
  const url = new URL(data.download_url);
  return url.origin === base &&
    url.pathname.startsWith('/storage/v1/object/sign/n9n-masters/') &&
    !!url.searchParams.get('token') &&
    typeof data.title === 'string' && Number.isInteger(data.expires_in) &&
    data.expires_in > 0 && data.expires_in <= 900;
}
