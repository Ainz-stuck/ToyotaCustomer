-- Sync the Philippines Toyota lineup and public vehicle view.
-- Prices/specs are provisional references checked December 2, 2026; verify before retail use.
-- New entries are reservation-only until dealership stock is confirmed.
begin;

alter table public.vehicles add column if not exists catalog_source text;
alter table public.vehicles add column if not exists spec_source text;
alter table public.vehicles add column if not exists variant_details jsonb not null default '[]'::jsonb;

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
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_variant_details_array'
  ) then
    alter table public.vehicles add constraint vehicles_variant_details_array
      check (jsonb_typeof(variant_details) = 'array') not valid;
  end if;
end $$;

alter table public.vehicles validate constraint vehicles_catalog_source_check;
alter table public.vehicles validate constraint vehicles_spec_source_check;
alter table public.vehicles validate constraint vehicles_variant_details_array;

drop index if exists public.vehicles_public_lineup_idx;
create index vehicles_public_lineup_idx
  on public.vehicles (model, year, (jsonb_array_length(variant_details) > 0) desc, price asc nulls last, id asc)
  where published and status in ('Available','Reserved');

create or replace view public.public_vehicles with (security_invoker = true) as
  select distinct on (v.model, v.year)
         v.id, v.model, v.trim_level, v.year, v.category, v.seats, v.summary, v.image_url,
         case when v.status = 'Available' then 'Available' else 'For Reservation' end as availability,
         coalesce(
           (select array_agg(elem->>'name')
              from jsonb_array_elements(v.variant_details) as elem
             where coalesce(elem->>'name', '') <> ''),
           (select array_agg(distinct v2.trim_level order by v2.trim_level)
              from public.vehicles v2
             where v2.model = v.model and v2.year = v.year and v2.trim_level is not null
               and v2.published and v2.status in ('Available','Reserved'))
         ) as variants,
         v.price, v.catalog_source, v.spec_source,
         v.variant_details
  from public.vehicles v
  where v.published and v.status in ('Available','Reserved')
  order by v.model, v.year, (jsonb_array_length(v.variant_details) > 0) desc, v.price asc nulls last, v.id asc;
grant select (catalog_source, spec_source, variant_details) on public.vehicles to anon;
grant select on public.public_vehicles to anon, authenticated;

with lineup(model, category, image_url, year, seats, price, summary, catalog_source, variant_details) as (
  values
    ('Alphard', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1009/002_1009_1776852115045_000.webp', 2026, 7, 4691000, '2.5L hybrid, CVT, 7 seats, 185 hp.', 'zigwheels', '[{"name":"2.5 HEV CVT","price":4691000,"engine":"Hybrid, 4-cylinder, In-Line, 16-valve DOHC, Chain Drive (with Dual VWT-i)","transmission":null}]'::jsonb),
    ('ATIV', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/963/002_963_1761814066200_000.webp', 2026, 5, 916000, '1.3L gasoline MT/CVT or 1.5L gasoline/hybrid CVT, 5 seats, 90-105 hp.', 'zigwheels', '[{"name":"1.3 E M/T","price":916000,"engine":"1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-i","transmission":"5-speed MT"},{"name":"1.3 E CVT","price":980000,"engine":"1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-i","transmission":"CVT"},{"name":"1.5 G CVT","price":1069000,"engine":"4-Cylinder, In-line, 16-Valve, Dual VVT-i","transmission":"CVT"},{"name":"1.5 HEV CVT","price":1208000,"engine":"Hybrid, 4-Cylinder, In-line, 16-Valve, Dual VVT-i","transmission":"CVT"}]'::jsonb),
    ('Avanza', 'MPV', 'https://content.toyota.com.ph/uploads/prices/737/002_737_1732172331342_000.webp', 2026, 7, 844000, '1.3L/1.5L gasoline, MT/CVT, 7 seats, 97-105 hp.', 'zigwheels', '[{"name":"1.3 J M/T","price":844000,"engine":"1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I","transmission":"5-speed MT"},{"name":"1.3 E M/T","price":959000,"engine":"1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I","transmission":"5-speed MT"},{"name":"1.3 E CVT","price":1016000,"engine":"1NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I","transmission":"CVT"},{"name":"1.5 G CVT","price":1071000,"engine":"2NR-VE 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT-I","transmission":"CVT"}]'::jsonb),
    ('bZ4X', 'SUV', 'https://content.toyota.com.ph/uploads/prices/981/002_981_1762496113831_000.webp', 2026, 5, 2753000, 'Battery-electric AWD, automatic, 5 seats, 342 hp.', 'zigwheels', '[]'::jsonb),
    ('Camry', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1015/002_1015_1776941087004_000.webp', 2026, 5, 2677000, '2.5L hybrid, CVT, 5 seats, 183 hp.', 'zigwheels', '[{"name":"2.5 V HEV CVT","price":2677000,"engine":"A25A-FXS: In-Line 4, 16-valve DOHC,Chain Drive, Hybrid","transmission":null}]'::jsonb),
    ('Coaster', 'Van', 'https://content.toyota.com.ph/uploads/prices/449/002_449_1732271751092_000.webp', 2026, 29, 4306000, '4.0L diesel, manual, 29 seats, 133 hp.', 'zigwheels', '[{"name":"29-Seater","price":4306000,"engine":"Engine Type 4-cylinder, In-Line, 16-valve OHV, Gear Drive","transmission":null}]'::jsonb),
    ('Commuter Deluxe', 'Van', 'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp', 2026, 15, 1686000, '2.8L diesel, manual, 15 seats, 174 hp.', 'zigwheels', '[{"name":"2.8L Deluxe Cargo","price":1686000,"engine":null,"transmission":null},{"name":"2.8L Diesel M/T","price":1952000,"engine":"1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)","transmission":null}]'::jsonb),
    ('Corolla Altis', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1016/002_1016_1776942263728_000.webp', 2026, 5, 1213000, '1.8L gasoline or hybrid, CVT, 5 seats, 97-138 hp.', 'zigwheels', '[{"name":"1.8 E CVT","price":1213000,"engine":"2ZR-FE: In-Line 4, 16 Valve DOHC, Chain Drive with Dual VVT-I","transmission":null},{"name":"1.8 E HEV CVT","price":1504000,"engine":"2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid","transmission":null},{"name":"1.8 G HEV CVT","price":1617000,"engine":"2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid","transmission":null},{"name":"1.8 GR-S HEV CVT","price":1771000,"engine":"2ZR-FXE: In-Line 4, 16-Valve DOHC, Chain Drive with Dual VVT-I, Hybrid","transmission":null}]'::jsonb),
    ('Corolla Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/784/002_784_1732184240610_000.webp', 2026, 5, 1514000, '1.8L hybrid, CVT, 5 seats, 97 hp.', 'zigwheels', '[{"name":"1.8 G HEV CVT","price":1514000,"engine":"Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i","transmission":null},{"name":"1.8 V HEV CVT","price":1810000,"engine":"Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i","transmission":null},{"name":"1.8 GR-S HEV","price":1947000,"engine":"Hybrid, 4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive with VVT-i","transmission":null}]'::jsonb),
    ('Fortuner', 'SUV', 'https://content.toyota.com.ph/uploads/prices/913/002_913_1733805355275_000.webp', 2026, 7, 1775000, '2.4L/2.8L diesel, MT/AT, 7 seats, 148-201 hp.', 'zigwheels', '[{"name":"2.4 G 4x2 M/T","price":1775000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.4 G 4x2 A/T","price":1867000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.4 V 4x2 A/T","price":2000000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.8 Q 4x2 A/T","price":2200000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.8 LTD 4x2 A/T","price":2406000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.8 LTD 4x4 A/T","price":2569000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"GR-S 4x4 A/T","price":2656000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null}]'::jsonb),
    ('Fortuner GR-S', 'SUV', 'https://content.toyota.com.ph/uploads/prices/699/002_699_1733805317740_000.webp', 2026, 7, 2650000, '2.8L diesel, automatic, 7 seats, 201 hp.', 'zigwheels', '[{"name":"4x4 2.8 A/T","price":2650000,"engine":null,"transmission":null}]'::jsonb),
    ('GL Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/459/002_459_1732270747656_000.webp', 2026, 12, 2417000, '2.8L diesel, MT/AT, 12 seats, 174 hp.', 'zigwheels', '[{"name":"2.8 Diesel M/T","price":2417000,"engine":"1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)","transmission":"6-Speed Manual"},{"name":"2.8 Diesel A/T","price":2481000,"engine":"1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)","transmission":"6-Speed Automatic"}]'::jsonb),
    ('GL Grandia Tourer', 'Van', 'https://content.toyota.com.ph/uploads/prices/454/002_454_1732271163148_000.webp', 2026, 14, 2649000, '2.8L diesel, automatic, 14 seats, 161 hp.', 'zigwheels', '[{"name":"2.8 Diesel A/T","price":2649000,"engine":"1GD-FTV (4 Cylinder In-line Type DOHC, 16-Valve)","transmission":"6-Speed Automatic"}]'::jsonb),
    ('GR 86', 'Other', 'https://content.toyota.com.ph/uploads/prices/799/002_799_1732273457280_000.webp', 2026, 4, 2736000, '2.4L gasoline, MT/AT, 4 seats, 232 hp.', 'zigwheels', '[{"name":"2.4 M/T","price":2736000,"engine":"FA24 4-Cylinders, Horizontally-Opposed, DOHC, 16-Valve","transmission":"6MT with 2 Drive Modes (Normal, Track)"},{"name":"2.4 A/T","price":2871000,"engine":"FA24 4-Cylinders, Horizontally-Opposed, DOHC, 16-Valve","transmission":"6AT with 4 Drive Modes (Normal, Sport, Snow, Track)"}]'::jsonb),
    ('GR Corolla', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/989/002_989_1766131915000_000.webp', 2026, 5, 3811000, '1.6L turbo gasoline, MT/AT, 5 seats, 296 hp.', 'zigwheels', '[]'::jsonb),
    ('GR Supra', 'Other', 'https://content.toyota.com.ph/uploads/prices/887/002_887_1748497995109_000.webp', 2026, 2, 5652000, '3.0L gasoline, MT/AT, 2 seats, 382 hp.', 'zigwheels', '[{"name":"3.0L A/T","price":5652000,"engine":"6-cylinder, In-Line, 24-Valve DOHC, chain drive, with VVT (IN/EX)","transmission":"8-Speed AT"},{"name":"3.0L M/T","price":5652000,"engine":"6-cylinder, In-Line, 24-Valve DOHC, chain drive, with VVT (IN/EX)","transmission":"6 -Speed MT w/ IMT"}]'::jsonb),
    ('GR Yaris', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/681/002_681_1754384932754_000.webp', 2026, 4, 3391000, '1.6L turbo gasoline, MT/AT, 4 seats, 276 hp.', 'zigwheels', '[{"name":"1.6L Turbo M/T","price":3391000,"engine":"G16E-GTS: In-line 3-cylinder, DOHC 4-Valve Roller-Rocker, Turbocharged","transmission":"6-Speed M/T"},{"name":"1.6L Turbo A/T","price":3570000,"engine":"G16E-GTS: In-line 3-cylinder, DOHC 4-Valve Roller-Rocker, Turbocharged","transmission":"8-Speed A/T"}]'::jsonb),
    ('Hiace', 'Van', 'https://content.toyota.com.ph/uploads/prices/651/002_651_1732270109424_000.webp', 2026, 3, 1249000, '2.8L/3.0L diesel, MT/AT, 3-15 seats, 134-174 hp.', 'zigwheels', '[{"name":"Cargo","price":1249000,"engine":"1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC","transmission":null},{"name":"Commuter","price":1534000,"engine":"1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC","transmission":null},{"name":"Ambulance","price":1578000,"engine":"1KD-FTV 4 Cylinders, L Type with 16-Valve DOHC","transmission":null}]'::jsonb),
    ('Hilux', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/1048/002_1048_1784685422571_000.webp', 2026, 3, 1582000, '2.4L/2.8L diesel, MT/AT, 3-5 seats, 148-221 hp.', 'zigwheels', '[{"name":"2.4 E 4x2 M/T","price":1582000,"engine":"2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed MT"},{"name":"2.4 G 4x2 M/T","price":1649000,"engine":"2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null},{"name":"2.4 E 4x2 A/T","price":1662000,"engine":"2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed AT"},{"name":"2.4 G 4x2 A/T","price":1740000,"engine":"2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed AT"},{"name":"2.4 CONQUEST 4x2 A/T","price":1960000,"engine":"2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed AT"},{"name":"2.8 CONQUEST 4x4 M/T","price":2308000,"engine":"2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed MT w/ IMT"},{"name":"2.8 CONQUEST 4x4 A/T","price":2364000,"engine":"2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed AT"},{"name":"2.8 GR-S 4x4 A/T","price":2480000,"engine":"2.8L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":null}]'::jsonb),
    ('Hilux Fleet', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/592/002_592_1790777483722_000.webp', 2026, 3, 891000, 'Base 2.4L diesel Cab & Chassis, 5-speed manual, 3 seats, 150 PS.', 'toyota', '[{"name":"2.4 Cab & Chassis 4x2 M/T","price":891000,"engine":"2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler.","transmission":"5-Speed M/T"},{"name":"2.4 Cargo 4x2 M/T","price":1007000,"engine":"2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"5-Speed MT"},{"name":"2.4 J 4X2 M/T","price":1098000,"engine":"2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"5-Speed M/T"},{"name":"2.4 FX w/ Rear Aircon 4x2 M/T","price":1130000,"engine":"2GD-FTV (Low), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"5-Speed M/T"},{"name":"2.4 J 4x4 M/T","price":1320000,"engine":"2GD-FTV (High), 2.4L Diesel, 4-Cylinder, 16-Valve DOHC Variable Nozzle Turbo with Air-cooled Intercooler","transmission":"6-Speed M/T"}]'::jsonb),
    ('Innova', 'MPV', 'https://content.toyota.com.ph/uploads/prices/897/002_897_1732173600579_000.webp', 2026, 8, 1267000, '2.8L diesel, MT/AT, 7-8 seats, 168-172 hp.', 'zigwheels', '[{"name":"2.8L J DSL M/T","price":1267000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 5-speed M/T","transmission":null},{"name":"2.8 XE A/T","price":1381000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T","transmission":null},{"name":"2.8L E DSL A/T","price":1535000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T","transmission":null},{"name":"2.8L G DSL M/T","price":1619000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 5-speed M/T","transmission":null},{"name":"2.8L G DSL A/T","price":1689000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T","transmission":null},{"name":"2.8L V DSL A/T","price":1829000,"engine":"4-Cylinder In-Line, 16 Valve Double Overhead Camshaft (Turbo) w/ 6-speed A/T","transmission":null}]'::jsonb),
    ('Land Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/687/002_687_1732184873443_000.webp', 2026, 7, 5773000, '3.3L V6 diesel, automatic, 7 seats, 302 hp.', 'zigwheels', '[{"name":"3.3 V6 ZX A/T","price":5773000,"engine":"6-Cylinder V type, 24-Valve DOHC, Chain Drive, Twin Turbo w/ 10-speed A/T, Diesel","transmission":null},{"name":"LC300 3.5 V6 ZX HEV","price":6945000,"engine":"V35A-FTS, 6-Cylinder V type, 24-Valve DOHC, Chain Drive, Twin Turbo, 1-Motor Hybrid","transmission":null}]'::jsonb),
    ('Land Cruiser FJ', 'SUV', 'https://content.toyota.com.ph/uploads/prices/1040/002_1040_1786504281451_000.webp', 2027, 5, null, 'Upcoming model; reference lists a 2.7L gasoline 4WD, 6-speed automatic, 5 seats, 160 hp. Price not announced.', 'zigwheels', '[]'::jsonb),
    ('Land Cruiser Prado', 'SUV', 'https://content.toyota.com.ph/uploads/prices/907/002_907_1732185083750_000.webp', 2026, 7, 4806000, '2.4L turbo gasoline, automatic, 7 seats, 277 hp.', 'zigwheels', '[{"name":"2.4 Turbo A/T","price":4806000,"engine":"4-Cylinder, In-Line, 16-Valve DOHC, Chain Drive, Turbo Engine w/ 8-speed A/T, Gasoline","transmission":null}]'::jsonb),
    ('Lite Ace', 'Van', 'https://content.toyota.com.ph/uploads/prices/791/002_791_1732271507268_000.webp', 2026, 2, 651000, '1.5L gasoline, manual, 2-12 seats, 97 hp.', 'zigwheels', '[{"name":"Dropside","price":651000,"engine":"2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i","transmission":"5-Speed MT"},{"name":"Cargo","price":705000,"engine":"2NR-VE, 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i, 98 PS at 6,000 RPM, 5-Speed MT","transmission":null},{"name":"Panel Van","price":706000,"engine":"2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i","transmission":"5-Speed MT"},{"name":"FX","price":758000,"engine":"2NR-VE 4-Cylinder, In-line, 16 Valve DOHC with Dual VVT-i","transmission":null},{"name":"Patrol Vehicle","price":826000,"engine":"2NR-VE 4-Cylinder, In-line, 16-Valve DOHC, with Dual VVT-i","transmission":null},{"name":"Patient Transport Vehicle","price":951000,"engine":"2NR-VE 4-Cylinder, In-line, 16-Valve DOHC, with Dual VVT-i","transmission":null},{"name":"MPUV Class 1","price":1004000,"engine":null,"transmission":null}]'::jsonb),
    ('Raize', 'SUV', 'https://content.toyota.com.ph/uploads/prices/713/002_713_1732181820284_000.webp', 2026, 5, 757000, '1.2L/1.0L turbo gasoline, MT/CVT, 5 seats, 87-97 hp.', 'zigwheels', '[{"name":"1.2 E M/T","price":757000,"engine":"WA-VE 3-Cylinder, In-line, 12-Valve DOHC with Dual VVT-i","transmission":"5-speed MT"},{"name":"1.2 E CVT","price":847000,"engine":"3 cylinders, Inline, 12-valve DOHC with Dual VVT-i w/ CVT","transmission":null},{"name":"1.2 G CVT","price":942000,"engine":"3 cylinders, Inline, 12-valve DOHC with Dual VVT-i w/ CVT","transmission":null},{"name":"1.0 Turbo CVT","price":1074000,"engine":"Turbo Charged, 3 cylinders, Inline, 12-valve DOHC VVT-i w/ CVT","transmission":null}]'::jsonb),
    ('RAV4', 'SUV', 'https://content.toyota.com.ph/uploads/prices/727/002_727_1773741117029_000.webp', 2026, 5, 2183000, '2.5L hybrid, CVT, 5 seats, 183 hp.', 'zigwheels', '[{"name":"2.5 Adventure HEV CVT","price":2183000,"engine":"16-Valve DOHC, 4 Cylinders, In-line type, with VVT-iE and VVT-I, Hybrid w/ e-CVT, gasoline","transmission":null},{"name":"2.5 Limited HEV CVT","price":2514000,"engine":"16-Valve DOHC, 4 Cylinders, In-line type, with VVT-iE and VVT-I, Hybrid w/ e-CVT, gasoline","transmission":null}]'::jsonb),
    ('Rush', 'SUV', 'https://content.toyota.com.ph/uploads/prices/272/002_272_1732182956663_000.webp', 2026, 7, 1208000, '1.5L gasoline, automatic, 7 seats, 102 hp.', 'zigwheels', '[{"name":"1.5 G GR-S A/T","price":1208000,"engine":"4 Cylinder, In-line, 16-Valve DOHC with Dual VVT-I w/ 4-speed A/T","transmission":null}]'::jsonb),
    ('Super Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/92/002_92_1732270502033_000.webp', 2026, 10, 3080000, '2.8L diesel, automatic, 10 seats, 174 hp.', 'zigwheels', '[{"name":"2.8 A/T (Leather)","price":3080000,"engine":"4 Cylinder In-line Type DOHC, 16-Valve w/ 6-Speed A/T","transmission":null},{"name":"Elite 2.8 A/T","price":3464000,"engine":"4 Cylinder In-line Type DOHC, 16-Valve w/ 6-Speed A/T","transmission":null}]'::jsonb),
    ('Tamaraw', 'Other', 'https://content.toyota.com.ph/uploads/prices/917/002_917_1733392635169_000.webp', 2026, 2, 937000, '2.0L gasoline or 2.4L diesel, MT/AT, 2-14 seats, 137-148 hp.', 'zigwheels', '[{"name":"2.4 Dropside DSL M/T","price":937000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.0 Utility Van Gas M/T","price":1025000,"engine":"1TR-FE 4-Cylinder, In-line, 16-Valve DOHC","transmission":"5MT"},{"name":"2.4 Aluminum Cargo DSL M/T","price":1041000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.4 GL Dropside DSL A/T","price":1075000,"engine":"2GD-FTV","transmission":"6AT"},{"name":"2.4 GL Aluminum Cargo Diesel A/T","price":1167000,"engine":"2GD-FTV","transmission":"6AT"},{"name":"2.4 Patrol Car DSL M/T","price":1169000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.4 Utility Van DSL M/T","price":1199000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.4 Telco Van DSL M/T","price":1206000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.4 Ambulance DSL M/T","price":1356000,"engine":"2GD-FTV","transmission":"5MT"},{"name":"2.4 GL Utility Van DSL A/T","price":1359000,"engine":"2GD-FTV","transmission":"6AT"},{"name":"2.4 Ref Van DSL M/T","price":1589000,"engine":"2GD-FTV","transmission":"5MT"}]'::jsonb),
    ('Urban Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/999/002_999_1773737081261_000.webp', 2026, 5, 2135000, 'Battery-electric 2WD, automatic, 5 seats, 174 hp.', 'zigwheels', '[]'::jsonb),
    ('Veloz', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1010/002_1010_1776852377693_000.webp', 2026, 7, 1104000, '1.5L gasoline, CVT, 7 seats, 105 hp.', 'zigwheels', '[{"name":"1.5 E CVT","price":1104000,"engine":"2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT","transmission":null},{"name":"1.5 G CVT","price":1237000,"engine":"2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT","transmission":null},{"name":"1.5 V CVT","price":1277000,"engine":"2NR-V 4-Cylinder, In-line, 16-Valve DOHC with Dual VVT","transmission":null}]'::jsonb),
    ('Vios', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/332/002_332_1732166676874_000.webp', 2026, 5, 738000, '1.3L gasoline, MT/CVT, 5 seats, 98 hp.', 'zigwheels', '[{"name":"1.3 J M/T","price":738000,"engine":"Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI","transmission":"5-Speed M/T"},{"name":"1.3 XE CVT","price":780000,"engine":"Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI","transmission":"CVT"},{"name":"1.3 XLE M/T","price":868000,"engine":"Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI","transmission":"5-Speed M/T"},{"name":"1.3 XLE CVT","price":908000,"engine":"Dual VVT-i, 4-Cylinder In-Line DOHC 16V EFI","transmission":"CVT"}]'::jsonb),
    ('Wigo', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/855/002_855_1764822410038_000.webp', 2026, 5, 615000, '1.0L gasoline, MT/CVT, 5 seats, 65 hp.', 'zigwheels', '[{"name":"J M/T","price":615000,"engine":"1KR-VE 3-cylinder, In-Line, 12-valve DOHC","transmission":"5-speed MT"},{"name":"E CVT","price":690000,"engine":"1KR-VE 3-cylinder, In-Line, 12-valve DOHC","transmission":"CVT"},{"name":"G CVT","price":735000,"engine":"1KR-VE 3-cylinder, In-Line, 12-valve DOHC","transmission":"CVT"}]'::jsonb),
    ('Yaris Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/959/002_959_1754043258295_000.webp', 2026, 5, 1210000, '1.5L gasoline or hybrid, CVT, 5 seats, 90-105 hp.', 'zigwheels', '[{"name":"1.5 G CVT","price":1210000,"engine":"2NR-VE 4-Cylinder, In-Line, 16-Valve, Dual VVT-i","transmission":"CVT"},{"name":"1.5 V CVT","price":1318000,"engine":"2NR-VE 4-Cylinder, In-Line, 16-Valve, Dual VVT-i","transmission":"CVT"},{"name":"1.5 S HEV CVT","price":1610000,"engine":"Hybrid 4-cylinder, In-Line, 16-Valve, Dual VVT-i","transmission":null},{"name":"1.5 SE HEV CVT","price":1690000,"engine":"Hybrid 4-cylinder, In-Line, 16-Valve, Dual VVT-i","transmission":null}]'::jsonb),
    ('Zenix', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1797467431616_000.webp', 2026, 7, 1676000, '2.0L gasoline or hybrid, CVT, 7 seats, 150-174 hp.', 'zigwheels', '[{"name":"2.0 V CVT","price":1676000,"engine":"M20A-FKS 4-cylinder, In-Line, 16-Valve DOHC; Chain Drive (with Dual VVT-i)","transmission":null},{"name":"2.0 Q HEV CVT","price":2006000,"engine":"M20A-FXS Hybrid; 4-cylinder, In-Line, 16-Valve DOHC; Chain Drive (with Dual VVT-i)","transmission":null}]'::jsonb)
),
updated as (
  update public.vehicles v
     set image_url = case
           when coalesce(v.image_url, '') = ''
             or v.image_url in (
               '/images/vehicles/commuter-deluxe.png',
               'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp'
             )
             then l.image_url
           else v.image_url
         end,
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
         spec_source = coalesce(v.spec_source, l.catalog_source),
         variant_details = case when jsonb_array_length(v.variant_details) = 0 then l.variant_details else v.variant_details end
    from lineup l
   where lower(trim(v.model)) = lower(l.model)
     and (coalesce(v.image_url, '') = '' or v.image_url in ('/images/vehicles/commuter-deluxe.png', 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp') or v.catalog_source is not null or v.price is null or v.spec_source is null or (jsonb_array_length(v.variant_details) = 0 and jsonb_array_length(l.variant_details) > 0))
  returning v.id
),
inserted as (
  insert into public.vehicles (model, year, category, seats, price, catalog_source, spec_source, variant_details, status, summary, image_url, published)
  select l.model, l.year, l.category, l.seats, l.price, l.catalog_source, l.catalog_source, l.variant_details, 'Reserved',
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
