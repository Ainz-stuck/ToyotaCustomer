-- Sync the official Toyota Philippines model catalog into the public vehicle list.
-- New entries are reservation-only until dealership stock is confirmed.
with lineup(model, category, image_url) as (
  values
    ('Alphard', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1009/002_1009_1776852115045_000.webp'),
    ('ATIV', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/963/002_963_1761814066200_000.webp'),
    ('Avanza', 'MPV', 'https://content.toyota.com.ph/uploads/prices/737/002_737_1732172331342_000.webp'),
    ('bZ4X', 'SUV', 'https://content.toyota.com.ph/uploads/prices/981/002_981_1762496113831_000.webp'),
    ('Camry', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1015/002_1015_1776941087004_000.webp'),
    ('Coaster', 'Van', 'https://content.toyota.com.ph/uploads/prices/449/002_449_1732271751092_000.webp'),
    ('Commuter Deluxe', 'Van', 'https://content.toyota.com.ph/uploads/prices/953/002_953_1764823152132_000.webp'),
    ('Corolla Altis', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/1016/002_1016_1776942263728_000.webp'),
    ('Corolla Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/784/002_784_1732184240610_000.webp'),
    ('Fortuner', 'SUV', 'https://content.toyota.com.ph/uploads/prices/913/002_913_1733805355275_000.webp'),
    ('Fortuner GR-S', 'SUV', 'https://content.toyota.com.ph/uploads/prices/699/002_699_1733805317740_000.webp'),
    ('GL Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/459/002_459_1732270747656_000.webp'),
    ('GL Grandia Tourer', 'Van', 'https://content.toyota.com.ph/uploads/prices/454/002_454_1732271163148_000.webp'),
    ('GR 86', 'Other', 'https://content.toyota.com.ph/uploads/prices/799/002_799_1732273457280_000.webp'),
    ('GR Corolla', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/989/002_989_1766131915000_000.webp'),
    ('GR Supra', 'Other', 'https://content.toyota.com.ph/uploads/prices/887/002_887_1748497995109_000.webp'),
    ('GR Yaris', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/681/002_681_1754384932754_000.webp'),
    ('Hiace', 'Van', 'https://content.toyota.com.ph/uploads/prices/651/002_651_1732270109424_000.webp'),
    ('Hilux', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/1048/002_1048_1784685422571_000.webp'),
    ('Hilux Fleet', 'Pickup', 'https://content.toyota.com.ph/uploads/prices/592/002_592_1790777483722_000.webp'),
    ('Innova', 'MPV', 'https://content.toyota.com.ph/uploads/prices/897/002_897_1732173600579_000.webp'),
    ('Land Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/687/002_687_1732184873443_000.webp'),
    ('Land Cruiser FJ', 'SUV', 'https://content.toyota.com.ph/uploads/prices/1040/002_1040_1786504281451_000.webp'),
    ('Land Cruiser Prado', 'SUV', 'https://content.toyota.com.ph/uploads/prices/907/002_907_1732185083750_000.webp'),
    ('Lite Ace', 'Van', 'https://content.toyota.com.ph/uploads/prices/791/002_791_1732271507268_000.webp'),
    ('Raize', 'SUV', 'https://content.toyota.com.ph/uploads/prices/713/002_713_1732181820284_000.webp'),
    ('RAV4', 'SUV', 'https://content.toyota.com.ph/uploads/prices/727/002_727_1773741117029_000.webp'),
    ('Rush', 'SUV', 'https://content.toyota.com.ph/uploads/prices/272/002_272_1732182956663_000.webp'),
    ('Super Grandia', 'Van', 'https://content.toyota.com.ph/uploads/prices/92/002_92_1732270502033_000.webp'),
    ('Tamaraw', 'Other', 'https://content.toyota.com.ph/uploads/prices/917/002_917_1733392635169_000.webp'),
    ('Urban Cruiser', 'SUV', 'https://content.toyota.com.ph/uploads/prices/999/002_999_1773737081261_000.webp'),
    ('Veloz', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1010/002_1010_1776852377693_000.webp'),
    ('Vios', 'Sedan', 'https://content.toyota.com.ph/uploads/prices/332/002_332_1732166676874_000.webp'),
    ('Wigo', 'Hatchback', 'https://content.toyota.com.ph/uploads/prices/855/002_855_1764822410038_000.webp'),
    ('Yaris Cross', 'SUV', 'https://content.toyota.com.ph/uploads/prices/959/002_959_1754043258295_000.webp'),
    ('Zenix', 'MPV', 'https://content.toyota.com.ph/uploads/prices/1012/002_1012_1787667789688_000.webp')
),
updated as (
  update public.vehicles v
     set image_url = l.image_url
    from lineup l
   where lower(trim(v.model)) = lower(l.model)
     and coalesce(v.image_url, '') = ''
  returning v.id
),
inserted as (
  insert into public.vehicles (model, year, category, seats, status, summary, image_url, published)
  select l.model, 2026, l.category, null, 'Reserved',
         'Toyota Philippines catalog model. Confirm stock and specifications with your dealership.',
         l.image_url, true
    from lineup l
   where not exists (
     select 1 from public.vehicles v
      where lower(trim(v.model)) = lower(l.model)
        and v.published and v.status in ('Available', 'Reserved')
   )
  returning id
)
select (select count(*) from updated) as images_added,
       (select count(*) from inserted) as models_added;
