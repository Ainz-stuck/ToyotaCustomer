-- Sync the Philippines Toyota lineup and public vehicle view.
-- Prices/specs are provisional references checked December 2, 2026; verify before retail use.
-- New entries are reservation-only until dealership stock is confirmed.
begin;

alter table public.vehicles add column if not exists catalog_source text;
alter table public.vehicles add column if not exists spec_source text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_catalog_source_check'
  ) then
    alter table public.vehicles add constraint vehicles_catalog_source_check
      check (catalog_source is null or catalog_source in ('zigwheels','toyota')) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_spec_source_check'
  ) then
    alter table public.vehicles add constraint vehicles_spec_source_check
      check (spec_source is null or spec_source in ('zigwheels','toyota')) not valid;
  end if;
end $$;

alter table public.vehicles validate constraint vehicles_catalog_source_check;
alter table public.vehicles validate constraint vehicles_spec_source_check;

create or replace view public.public_vehicles with (security_invoker = true) as
  select v.id, v.model, v.trim_level, v.year, v.category, v.seats, v.summary, v.image_url,
         case when v.status = 'Available' then 'Available' else 'For Reservation' end as availability,
         (select array_agg(distinct v2.trim_level order by v2.trim_level)
            from public.vehicles v2
           where v2.model = v.model and v2.year = v.year and v2.trim_level is not null
             and v2.published and v2.status in ('Available','Reserved')) as variants,
         v.price, v.catalog_source, v.spec_source
  from public.vehicles v
  where v.published and v.status in ('Available','Reserved');
grant select (catalog_source, spec_source) on public.vehicles to anon;
grant select on public.public_vehicles to anon, authenticated;

with lineup(model, category, image_url, year, seats, price, summary, catalog_source) as (
  values
    ('Alphard', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1009/002_1009_1776852115045_000.webp', 2026, 7, 4671000, '2.5L hybrid, CVT, 7 seats, 185 hp.', 'zigwheels'),
    ('ATIV', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/963/002_963_1761814066200_000.webp', 2026, 5, 916000, '1.3L gasoline MT/CVT or 1.5L gasoline/hybrid CVT, 5 seats, 90-105 hp.', 'zigwheels'),
    ('Avanza', 'MPV', 'https://content.toyota.com.ph/uploads/prices/737/002_737_1732172331342_000.webp', 2026, 7, 844000, '1.3L/1.5L gasoline, MT/CVT, 7 seats, 97-105 hp.', 'zigwheels'),
    ('bZ4X', 'SUV', 'https://content.toyota.com.ph/uploads/prices/981/002_981_1762496113831_000.webp', 2026, 5, 2753000, 'Battery-electric AWD, automatic, 5 seats, 342 hp.', 'zigwheels'),
    ('Camry', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1015/002_1015_1776941087004_000.webp', 2026, 5, 2657000, '2.5L hybrid, CVT, 5 seats, 183 hp.', 'zigwheels'),
    ('Coaster', 'Van', 'https://content.toyota.com.ph/uploads/prices/449/002_449_1732271751092_000.webp', 2026, 29, 4114000, '4.0L diesel, manual, 29 seats, 133 hp.', 'zigwheels'),
    ('Commuter Deluxe', 'Van', 'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp', 2026, 15, 1877000, '2.8L diesel, manual, 15 seats, 174 hp.', 'zigwheels'),
    ('Corolla Altis', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1016/002_1016_1776942263728_000.webp', 2026, 5, 1213000, '1.8L gasoline or hybrid, CVT, 5 seats, 97-138 hp.', 'zigwheels'),
    ('Corolla Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/784/002_784_1732184240610_000.webp', 2026, 5, 1514000, '1.8L hybrid, CVT, 5 seats, 97 hp.', 'zigwheels'),
    ('Fortuner', 'SUV', 'https://content.toyota.com.ph/uploads/prices/913/002_913_1733805355275_000.webp', 2026, 7, 1775000, '2.4L/2.8L diesel, MT/AT, 7 seats, 148-201 hp.', 'zigwheels'),
    ('Fortuner GR-S', 'SUV', 'https://content.toyota.com.ph/uploads/prices/699/002_699_1733805317740_000.webp', 2026, 7, 2656000, '2.8L diesel, automatic, 7 seats, 201 hp.', 'zigwheels'),
    ('GL Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/459/002_459_1732270747656_000.webp', 2026, 12, 2310000, '2.8L diesel, MT/AT, 12 seats, 174 hp.', 'zigwheels'),
    ('GL Grandia Tourer', 'Van', 'https://content.toyota.com.ph/uploads/prices/454/002_454_1732271163148_000.webp', 2026, 14, 2547000, '2.8L diesel, automatic, 14 seats, 161 hp.', 'zigwheels'),
    ('GR 86', 'Other', 'https://content.toyota.com.ph/uploads/prices/799/002_799_1732273457280_000.webp', 2026, 4, 2716000, '2.4L gasoline, MT/AT, 4 seats, 232 hp.', 'zigwheels'),
    ('GR Corolla', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/989/002_989_1766131915000_000.webp', 2026, 5, 3811000, '1.6L turbo gasoline, MT/AT, 5 seats, 296 hp.', 'zigwheels'),
    ('GR Supra', 'Other', 'https://content.toyota.com.ph/uploads/prices/887/002_887_1748497995109_000.webp', 2026, 2, 5552000, '3.0L gasoline, MT/AT, 2 seats, 382 hp.', 'zigwheels'),
    ('GR Yaris', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/681/002_681_1754384932754_000.webp', 2026, 4, 3391000, '1.6L turbo gasoline, MT/AT, 4 seats, 276 hp.', 'zigwheels'),
    ('Hiace', 'Van', 'https://content.toyota.com.ph/uploads/prices/651/002_651_1732270109424_000.webp', 2026, 3, 1219000, '2.8L/3.0L diesel, MT/AT, 3-15 seats, 134-174 hp.', 'zigwheels'),
    ('Hilux', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/1048/002_1048_1784685422571_000.webp', 2026, 3, 891000, '2.4L/2.8L diesel, MT/AT, 3-5 seats, 148-221 hp.', 'zigwheels'),
    ('Hilux Fleet', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/592/002_592_1790777483722_000.webp', 2026, 3, 891000, 'Base 2.4L diesel Cab & Chassis, 5-speed manual, 3 seats, 150 PS.', 'toyota'),
    ('Innova', 'MPV', 'https://content.toyota.com.ph/uploads/prices/897/002_897_1732173600579_000.webp', 2026, 8, 1267000, '2.8L diesel, MT/AT, 7-8 seats, 168-172 hp.', 'zigwheels'),
    ('Land Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/687/002_687_1732184873443_000.webp', 2026, 7, 5758000, '3.3L V6 diesel, automatic, 7 seats, 302 hp.', 'zigwheels'),
    ('Land Cruiser FJ', 'SUV', 'https://content.toyota.com.ph/uploads/prices/1040/002_1040_1786504281451_000.webp', 2027, 5, null, 'Upcoming model; reference lists a 2.7L gasoline 4WD, 6-speed automatic, 5 seats, 160 hp. Price not announced.', 'zigwheels'),
    ('Land Cruiser Prado', 'SUV', 'https://content.toyota.com.ph/uploads/prices/907/002_907_1732185083750_000.webp', 2026, 7, 4806000, '2.4L turbo gasoline, automatic, 7 seats, 277 hp.', 'zigwheels'),
    ('Lite Ace', 'Van', 'https://content.toyota.com.ph/uploads/prices/791/002_791_1732271507268_000.webp', 2026, 2, 651000, '1.5L gasoline, manual, 2-12 seats, 97 hp.', 'zigwheels'),
    ('Raize', 'SUV', 'https://content.toyota.com.ph/uploads/prices/713/002_713_1732181820284_000.webp', 2026, 5, 757000, '1.2L/1.0L turbo gasoline, MT/CVT, 5 seats, 87-97 hp.', 'zigwheels'),
    ('RAV4', 'SUV', 'https://content.toyota.com.ph/uploads/prices/727/002_727_1773741117029_000.webp', 2026, 5, 2183000, '2.5L hybrid, CVT, 5 seats, 183 hp.', 'zigwheels'),
    ('Rush', 'SUV', 'https://content.toyota.com.ph/uploads/prices/272/002_272_1732182956663_000.webp', 2026, 7, 1208000, '1.5L gasoline, automatic, 7 seats, 102 hp.', 'zigwheels'),
    ('Super Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/92/002_92_1732270502033_000.webp', 2026, 10, 3331000, '2.8L diesel, automatic, 10 seats, 174 hp.', 'zigwheels'),
    ('Tamaraw', 'Other', 'https://content.toyota.com.ph/uploads/prices/917/002_917_1733392635169_000.webp', 2026, 2, 937000, '2.0L gasoline or 2.4L diesel, MT/AT, 2-14 seats, 137-148 hp.', 'zigwheels'),
    ('Urban Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/999/002_999_1773737081261_000.webp', 2026, 5, 2135000, 'Battery-electric 2WD, automatic, 5 seats, 174 hp.', 'zigwheels'),
    ('Veloz', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1010/002_1010_1776852377693_000.webp', 2026, 7, 1104000, '1.5L gasoline, CVT, 7 seats, 105 hp.', 'zigwheels'),
    ('Vios', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/332/002_332_1732166676874_000.webp', 2026, 5, 738000, '1.3L gasoline, MT/CVT, 5 seats, 98 hp.', 'zigwheels'),
    ('Wigo', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/855/002_855_1764822410038_000.webp', 2026, 5, 615000, '1.0L gasoline, MT/CVT, 5 seats, 65 hp.', 'zigwheels'),
    ('Yaris Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/959/002_959_1754043258295_000.webp', 2026, 5, 1210000, '1.5L gasoline or hybrid, CVT, 5 seats, 90-105 hp.', 'zigwheels'),
    ('Zenix', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp', 2026, 7, 1676000, '2.0L gasoline or hybrid, CVT, 7 seats, 150-174 hp.', 'zigwheels')
),
updated as (
  update public.vehicles v
     set image_url = case when coalesce(v.image_url, '') = '' then l.image_url else v.image_url end,
         year = case when v.catalog_source is not null or v.price is null then l.year else v.year end,
         category = case when v.catalog_source is not null or v.price is null then l.category else v.category end,
         seats = case when v.catalog_source is not null or v.price is null then l.seats else v.seats end,
         price = case when v.catalog_source is not null or v.price is null then l.price else v.price end,
         summary = case
           when v.catalog_source is not null or v.price is null then l.summary
           when position(l.summary in coalesce(v.summary, '')) > 0 then v.summary
           else concat_ws(E'\n\n', nullif(btrim(v.summary), ''), l.summary)
         end,
         catalog_source = case when v.catalog_source is not null or v.price is null then l.catalog_source else v.catalog_source end,
         spec_source = coalesce(v.spec_source, l.catalog_source)
    from lineup l
   where lower(trim(v.model)) = lower(l.model)
     and (coalesce(v.image_url, '') = '' or v.catalog_source is not null or v.price is null or v.spec_source is null)
  returning v.id
),
inserted as (
  insert into public.vehicles (model, year, category, seats, price, catalog_source, spec_source, status, summary, image_url, published)
  select l.model, l.year, l.category, l.seats, l.price, l.catalog_source, l.catalog_source, 'Reserved',
         l.summary, l.image_url, true
    from lineup l
   where not exists (
     select 1 from public.vehicles v
      where lower(trim(v.model)) = lower(l.model)
        and v.published and v.status in ('Available', 'Reserved')
   )
  returning id
)
select (select count(*) from updated) as catalog_rows_updated,
       (select count(*) from inserted) as models_added;

commit;
