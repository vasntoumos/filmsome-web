export const PAGE_SIZE = 10;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PROJECT_URL = 'https://aaxkcatrdchkjtcniyev.supabase.co';
export function embedUrl(tmdbId) {
  if (!Number.isSafeInteger(tmdbId) || tmdbId < 1) throw Error('Invalid TMDB ID');
  return 'https://embed.letterboxd.com/tmdb/' + tmdbId + '/embed-histogram/?theme=light';
}
export function catalogueUrl(after = null) {
  if (after !== null && !UUID.test(after)) throw Error('Invalid catalogue cursor');
  const u = new URL('/rest/v1/films', PROJECT_URL);
  for (const [k,v] of Object.entries({select:'id,title,title_en,release_year,tmdb_id',is_demo:'eq.false',archived_at:'is.null',tmdb_id:'gt.0',order:'id.asc',limit:String(PAGE_SIZE + 1)})) u.searchParams.set(k,v);
  if(after) u.searchParams.set('id','gt.'+after);
  return u;
}
export function validatePage(rows) {
  if (!Array.isArray(rows) || rows.length > PAGE_SIZE+1) throw Error('Invalid catalogue response');
  let last = '';
  for (const f of rows) {
    if (!f || !UUID.test(f.id) || f.id.toLowerCase() <= last || typeof f.title !== 'string' || !f.title.trim() ||
        !Number.isSafeInteger(f.tmdb_id) || f.tmdb_id < 1 ||
        (f.title_en !== null && typeof f.title_en !== 'string') ||
        (f.release_year !== null && !Number.isInteger(f.release_year))) throw Error('Invalid film identity');
    last = f.id.toLowerCase();
  }
  return {films:rows.slice(0,PAGE_SIZE),hasMore:rows.length>PAGE_SIZE};
}
export async function fetchCatalogue(config, after, fetcher=fetch) {
  if(config?.url!==PROJECT_URL || typeof config.key!=='string' || !config.key.startsWith('sb_publishable_')) throw Error('Invalid public configuration');
  const response=await fetcher(catalogueUrl(after),{headers:{apikey:config.key},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error('Catalogue unavailable');
  return validatePage(await response.json());
}