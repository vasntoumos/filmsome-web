-- Operator-only, read-only snapshot of missing scores for the upcoming Paris programme.
-- Copy the returned review_queue JSON as a local .json file; never publish the manifest.
begin read only;
with candidates as (
 select f.id,f.tmdb_id,f.title,f.title_en,f.release_year,min(s.starts_at) as first_screening
 from public.films f
 join public.screenings s on s.film_id=f.id
 join public.cinemas c on c.id=s.cinema_id
 join public.data_sources d on d.id=s.source_id
 where not f.is_demo and f.archived_at is null and f.tmdb_id between 1 and 9007199254740991
 and s.status='scheduled' and not s.is_demo and s.archived_at is null
 and s.starts_at>now() and s.starts_at<now()+interval '21 days'
 and not c.is_demo and c.archived_at is null and c.city='Paris' and c.country_code='FR'
 and d.rights_status='approved' and d.archived_at is null
 and not exists(select 1 from public.film_letterboxd_ratings r where r.film_id=f.id and r.tmdb_id=f.tmdb_id)
 group by f.id, f.tmdb_id, f.title, f.title_en, f.release_year
 order by first_screening,f.id limit 200
)
select jsonb_build_object('version',1,'method','manual_widget','records',
 coalesce(jsonb_agg(jsonb_build_object('filmId',id,'tmdbId',tmdb_id,'title',title,'titleEn',title_en,'year',release_year,
 'firstScreening',first_screening) order by first_screening,id),'[]'::jsonb)) as review_queue from candidates;
commit;
