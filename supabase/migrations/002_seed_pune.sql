-- =============================================================================
-- Rental Hatke — Phase 2 Pune Seed Data (Idempotent)
-- =============================================================================
-- Seeds:
--   - 1 city (Pune)
--   - 3 categories (Hotels & Homestays, Bikes & Scooters, Camping Gear)
--   - 4 providers (StayBazaar, PuneYatra Stays, RideOn Pune, Sahyadri Outdoors)
--   - 15 listings (5 per category) with multiple provider_listings,
--     price_snapshots (historical + latest), rental_policies, and reviews
--   - 6 Pune local guide places + 4 partner shops + 4 student discount offers
--     (Demo shop verification PIN for all seeded shops: 1234)
-- =============================================================================

do $$
declare
  v_pune_id uuid;
  v_cat_stays uuid;
  v_cat_bikes uuid;
  v_cat_camping uuid;

  v_prov_staybazaar uuid;
  v_prov_puneyatra uuid;
  v_prov_rideon uuid;
  v_prov_sahyadri uuid;

  v_listing_id uuid;
  v_pl_1 uuid;
  v_pl_2 uuid;

  v_place_vaishali uuid;
  v_place_kp uuid;
  v_place_sinhagad uuid;

  v_shop_id uuid;

  rec record;
begin
  -- 1. City: Pune
  insert into public.cities (name, slug, state, is_active)
  values ('Pune', 'pune', 'Maharashtra', true)
  on conflict (slug) do update set name = excluded.name
  returning id into v_pune_id;

  -- 2. Categories (3)
  insert into public.categories (name, slug, description, unit_label, sort_order)
  values
    ('Hotels & Homestays', 'hotels-homestays', 'Verified hotels, studios, and hostels across Pune.', 'night', 1),
    ('Bikes & Scooters', 'bikes-scooters', 'Daily and weekly two-wheelers for city & Sahyadri rides.', 'day', 2),
    ('Camping Gear', 'camping-gear', 'Tents, sleeping bags, and trek kits for weekend getaways.', 'weekend', 3)
  on conflict (slug) do update set
    name = excluded.name,
    description = excluded.description,
    unit_label = excluded.unit_label;

  select id into v_cat_stays from public.categories where slug = 'hotels-homestays';
  select id into v_cat_bikes from public.categories where slug = 'bikes-scooters';
  select id into v_cat_camping from public.categories where slug = 'camping-gear';

  -- 3. Providers (4)
  insert into public.providers (name, slug, adapter_key, website_url, affiliate_param, commission_rate_pct, is_active)
  values
    ('StayBazaar', 'staybazaar', 'manual', 'https://example.com/partners/staybazaar', 'sub_id', 6.50, true),
    ('PuneYatra Stays', 'puneyatra-stays', 'manual', 'https://example.com/partners/puneyatra', 'sub_id', 7.00, true),
    ('RideOn Pune', 'rideon-pune', 'manual', 'https://example.com/partners/rideon', 'sub_id', 8.00, true),
    ('Sahyadri Outdoors', 'sahyadri-outdoors', 'manual', 'https://example.com/partners/sahyadri', 'sub_id', 9.00, true)
  on conflict (slug) do update set
    name = excluded.name,
    website_url = excluded.website_url;

  select id into v_prov_staybazaar from public.providers where slug = 'staybazaar';
  select id into v_prov_puneyatra from public.providers where slug = 'puneyatra-stays';
  select id into v_prov_rideon from public.providers where slug = 'rideon-pune';
  select id into v_prov_sahyadri from public.providers where slug = 'sahyadri-outdoors';

  -- 4. Seed 15 Listings + Provider Listings + Price Snapshots + Policies + Reviews
  for rec in
    select * from (values
      -- 5 Hotels & Homestays
      (
        'kp-lane7-boutique-studio',
        'Lane 7 Boutique Studio',
        'hotels-homestays',
        'Koregaon Park',
        'Bright AC studio apartment steps from German Bakery and KP cafes, ideal for weekend stays and remote work.',
        2, 4.6::numeric, 42,
        array['High-speed Wi-Fi', 'AC', 'Kitchenette', 'Work Desk', '24x7 Check-in'],
        0::numeric, 'Standard room inspection at checkout; no hidden linen fees.', 'Not applicable', 'Not applicable', 'Aadhaar or Passport required at check-in',
        'staybazaar', 2100::numeric, 252::numeric, true, 14,
        'puneyatra-stays', 1950::numeric, 234::numeric, true, 28
      ),
      (
        'baner-skyline-homestay',
        'Baner Skyline 1BHK Homestay',
        'hotels-homestays',
        'Baner',
        'Quiet 1BHK homestay near Balewadi High Street with balcony seating and covered two-wheeler parking.',
        3, 4.4::numeric, 29,
        array['Wi-Fi', 'Balcony', 'Parking', 'Washing Machine', 'AC'],
        1000::numeric, 'Refundable ₹1,000 security deposit returned via UPI on checkout.', 'Not applicable', 'Not applicable', 'Government ID required for all guests',
        'staybazaar', 1750::numeric, 210::numeric, false, 19,
        'puneyatra-stays', 1820::numeric, 190::numeric, true, 9
      ),
      (
        'viman-nagar-student-loft',
        'Viman Nagar Aero Loft',
        'hotels-homestays',
        'Viman Nagar',
        'Compact serviced room 10 mins from Pune Airport and Symbiosis campus, great for visiting parents and interns.',
        2, 4.3::numeric, 35,
        array['Wi-Fi', 'AC', 'Breakfast Included', 'Airport Proximity'],
        0::numeric, 'No deposit required; card/ID verified at front desk.', 'Not applicable', 'Not applicable', 'Valid Govt ID or College + Govt ID',
        'staybazaar', 1490::numeric, 179::numeric, true, 35,
        'puneyatra-stays', 1420::numeric, 170::numeric, false, 12
      ),
      (
        'fc-road-backpacker-pod',
        'FC Road Heritage Hostel Pod',
        'hotels-homestays',
        'FC Road',
        'Clean private pod and twin room right off Fergusson College Road with common lounge and lockers.',
        2, 4.5::numeric, 61,
        array['Wi-Fi', 'Personal Locker', 'Common Lounge', 'Cafe Discount'],
        500::numeric, '₹500 key & locker deposit refunded on key return.', 'Not applicable', 'Not applicable', 'Original Aadhaar / Passport',
        'staybazaar', 899::numeric, 108::numeric, true, 6,
        'puneyatra-stays', 960::numeric, 96::numeric, true, 42
      ),
      (
        'hinjewadi-phase1-exec-suite',
        'Hinjewadi Phase 1 Work Stay',
        'hotels-homestays',
        'Hinjewadi',
        'Business-friendly hotel room near IT Park Phase 1 with ergonomic chair, backup power, and gym access.',
        2, 4.2::numeric, 18,
        array['100 Mbps Wi-Fi', 'Power Backup', 'Gym', 'AC', 'Breakfast'],
        0::numeric, 'Zero deposit for verified bookings.', 'Not applicable', 'Not applicable', 'Govt ID required',
        'staybazaar', 2350::numeric, 282::numeric, true, 22,
        'puneyatra-stays', 2490::numeric, 299::numeric, true, 50
      ),

      -- 5 Bikes & Scooters
      (
        'honda-activa-6g-fc-road',
        'Honda Activa 6G (2024 Model)',
        'bikes-scooters',
        'FC Road',
        'Well-maintained daily commuter scooter with 1 complimentary ISI helmet and phone mount.',
        2, 4.7::numeric, 84,
        array['1 Free Helmet', 'Phone Mount', 'USB Charger', 'PUC & Insurance'],
        1000::numeric, 'Minor scratches covered; mirror/panel breakage billed at OEM parts rate.', 'Pay-as-you-use (return at same fuel bar)', '120 km/day included (₹4/km extra)', 'Original Driving License + Aadhaar copy',
        'rideon-pune', 449::numeric, 54::numeric, true, 8,
        'puneyatra-stays', 480::numeric, 48::numeric, false, 31
      ),
      (
        'royal-enfield-himalayan-411',
        'Royal Enfield Himalayan 411',
        'bikes-scooters',
        'Kothrud',
        'Touring-ready Himalayan serviced for Lonavala, Tamhini Ghat, and Mahabaleshwar weekend rides.',
        2, 4.8::numeric, 53,
        array['2 Helmets', 'Saddle Stay', 'Tool Kit', 'Bungee Cords'],
        3000::numeric, '₹3,000 refundable deposit; off-road clutch/lever damage billed at actuals.', 'Tank-to-tank fuel policy', '250 km/day included (₹7/km extra)', 'Valid Two-Wheeler DL + Aadhaar',
        'rideon-pune', 1299::numeric, 156::numeric, true, 16,
        'sahyadri-outdoors', 1190::numeric, 160::numeric, true, 11
      ),
      (
        'ather-450x-electric-scooter',
        'Ather 450X Electric Scooter',
        'bikes-scooters',
        'Viman Nagar',
        'Zippy EV scooter with fast-charging grid access across Pune and zero fuel expense.',
        2, 4.6::numeric, 31,
        array['Portable Charger', '1 Helmet', 'Ather Grid Access', 'Regen Braking'],
        1500::numeric, 'Charger loss/damage charged at OEM cost; deposit refunded instantly on drop-off.', 'Electric — return with >= 20% battery', '100 km/day included', 'Valid DL + Digital DigiLocker ID',
        'rideon-pune', 599::numeric, 72::numeric, true, 24,
        'puneyatra-stays', 640::numeric, 64::numeric, true, 47
      ),
      (
        'tvs-ntorq-125-baner',
        'TVS NTorq 125 Race Edition',
        'bikes-scooters',
        'Baner',
        'Sporty 125cc scooter with Bluetooth navigation console and spacious under-seat boot.',
        2, 4.5::numeric, 39,
        array['1 Helmet', 'Navigation Display', 'Boot Storage'],
        1000::numeric, 'Deposit refunded via UPI within 2 hours of inspection.', 'Same fuel level on return', '120 km/day included', 'Valid Two-Wheeler DL',
        'rideon-pune', 499::numeric, 60::numeric, false, 18,
        'sahyadri-outdoors', 530::numeric, 50::numeric, true, 27
      ),
      (
        'royal-enfield-classic-350-kp',
        'Royal Enfield Classic 350 Reborn',
        'bikes-scooters',
        'Koregaon Park',
        'Smooth J-series Classic 350 cruiser ideal for Lavasa and Mulshi Dam morning rides.',
        2, 4.7::numeric, 46,
        array['2 Helmets', 'Mobile Holder', 'First-Aid Pouch'],
        2500::numeric, '₹2,500 refundable deposit; late return ₹150/hour.', 'Return with same fuel level', '200 km/day included (₹6/km extra)', 'Original DL + Local/Student/Work ID',
        'rideon-pune', 1050::numeric, 126::numeric, true, 13,
        'puneyatra-stays', 990::numeric, 139::numeric, false, 36
      ),

      -- 5 Camping Gear
      (
        'quechua-2-person-tent-kit',
        '2-Person Waterproof Tent + Mats Kit',
        'camping-gear',
        'Kothrud',
        'Easy-pitch Quechua MH100 2-person dome tent with 2 insulated foam mats and LED lantern.',
        2, 4.8::numeric, 64,
        array['Rainfly Cover', '2 Foam Mats', 'Rechargeable Lantern', 'Carry Bag'],
        800::numeric, 'Minor mud stains included in wash; torn flysheet/broken pole billed per part.', 'Not applicable', 'Not applicable', 'Aadhaar or College ID',
        'sahyadri-outdoors', 450::numeric, 54::numeric, true, 7,
        'rideon-pune', 499::numeric, 45::numeric, true, 29
      ),
      (
        'pawna-4-person-family-tent',
        '4-Person Pawna Lake Camping Tent',
        'camping-gear',
        'Wakad',
        'Spacious 4-person double-layer tent with vestibule, groundsheet, and 2 lanterns for Pawna or Bhandardara.',
        4, 4.6::numeric, 38,
        array['Double-Layer Waterproof', 'Groundsheet', '2 LED Lanterns', 'Pegs & Guy Ropes'],
        1500::numeric, 'Return dry and shake out sand; wet/mildew cleaning fee ₹200 if returned soaked.', 'Not applicable', 'Not applicable', 'Valid Govt ID',
        'sahyadri-outdoors', 750::numeric, 90::numeric, true, 15,
        'puneyatra-stays', 820::numeric, 80::numeric, false, 40
      ),
      (
        'sahyadri-winter-sleeping-bag-combo',
        'Sub-Zero Sleeping Bag Pair (0°C)',
        'camping-gear',
        'Shivajinagar',
        'Sanitized 0°C comfort sleeping bags (set of 2) with fleece liners for winter Rajmachi & Harishchandragad treks.',
        2, 4.7::numeric, 27,
        array['Freshly Sanitized', 'Fleece Liners', 'Compression Sacks'],
        600::numeric, 'Zero charge for normal trail dust; burn holes billed at replacement value.', 'Not applicable', 'Not applicable', 'Aadhaar or Student ID',
        'sahyadri-outdoors', 399::numeric, 48::numeric, true, 21,
        'rideon-pune', 440::numeric, 40::numeric, true, 55
      ),
      (
        'complete-weekend-trek-backpack-kit',
        '60L Trek Pack + Stove + Headlamps Kit',
        'camping-gear',
        'FC Road',
        'All-in-one weekend trek kit: 60L rain-cover rucksack, portable butane stove, cookware set, and 2 headlamps.',
        2, 4.5::numeric, 22,
        array['60L Rucksack', 'Camp Stove', 'Mess Tin Set', '2 Headlamps'],
        1200::numeric, 'Butane canister purchased separately; stove burner inspected on return.', 'Butane canister excluded', 'Not applicable', 'Govt Photo ID',
        'sahyadri-outdoors', 650::numeric, 78::numeric, true, 10,
        'puneyatra-stays', 710::numeric, 70::numeric, false, 33
      ),
      (
        'portable-camp-table-chairs-bbq',
        'Foldable Camp Chairs (2) + Table + Grill',
        'camping-gear',
        'Baner',
        'Car-camping comfort bundle with 2 reclining camp chairs, aluminum roll-top table, and portable charcoal grill.',
        4, 4.4::numeric, 19,
        array['2 Camp Chairs', 'Folding Table', 'Portable Grill', 'Tongs'],
        1000::numeric, 'Empty ash from grill before return to avoid ₹150 cleaning fee.', 'Charcoal excluded', 'Not applicable', 'Govt Photo ID',
        'sahyadri-outdoors', 590::numeric, 71::numeric, true, 25,
        'rideon-pune', 625::numeric, 65::numeric, true, 44
      )
    ) as t(
      slug, title, cat_slug, area, description, max_guests, rating, reviews,
      amenities, deposit, damage_policy, fuel_policy, km_limit, id_req,
      p1_slug, p1_base, p1_tax, p1_free_cancel, p1_mins_ago,
      p2_slug, p2_base, p2_tax, p2_free_cancel, p2_mins_ago
    )
  loop
    insert into public.listings (
      city_id, category_id, title, slug, area, description,
      photos, amenities, max_guests, rating_avg, review_count, is_active
    )
    values (
      v_pune_id,
      case rec.cat_slug
        when 'hotels-homestays' then v_cat_stays
        when 'bikes-scooters' then v_cat_bikes
        else v_cat_camping
      end,
      rec.title,
      rec.slug,
      rec.area,
      rec.description,
      array['/images/placeholder-' || rec.cat_slug || '.svg'],
      rec.amenities,
      rec.max_guests,
      rec.rating,
      rec.reviews,
      true
    )
    on conflict (slug) do update set
      title = excluded.title,
      area = excluded.area,
      description = excluded.description,
      amenities = excluded.amenities,
      rating_avg = excluded.rating_avg,
      review_count = excluded.review_count
    returning id into v_listing_id;

    -- Structured rental policy
    insert into public.rental_policies (
      listing_id, deposit_amount, deposit_notes, damage_policy,
      fuel_policy, km_limit, id_requirements, check_in_out_notes
    )
    values (
      v_listing_id,
      rec.deposit,
      case when rec.deposit = 0 then 'No upfront security deposit required'
           else 'Refundable security deposit via UPI/card at pickup or check-in' end,
      rec.damage_policy,
      rec.fuel_policy,
      rec.km_limit,
      rec.id_req,
      'Flexible pickup/check-in between 8:00 AM and 9:00 PM IST'
    )
    on conflict (listing_id) do update set
      deposit_amount = excluded.deposit_amount,
      damage_policy = excluded.damage_policy,
      fuel_policy = excluded.fuel_policy,
      km_limit = excluded.km_limit;

    -- Provider Listing #1
    insert into public.provider_listings (listing_id, provider_id, external_id, affiliate_url, is_active)
    values (
      v_listing_id,
      (select id from public.providers where slug = rec.p1_slug),
      rec.p1_slug || '-' || rec.slug,
      'https://example.com/book/' || rec.p1_slug || '/' || rec.slug,
      true
    )
    on conflict (listing_id, provider_id) do update set
      affiliate_url = excluded.affiliate_url
    returning id into v_pl_1;

    -- Provider Listing #2
    insert into public.provider_listings (listing_id, provider_id, external_id, affiliate_url, is_active)
    values (
      v_listing_id,
      (select id from public.providers where slug = rec.p2_slug),
      rec.p2_slug || '-' || rec.slug,
      'https://example.com/book/' || rec.p2_slug || '/' || rec.slug,
      true
    )
    on conflict (listing_id, provider_id) do update set
      affiliate_url = excluded.affiliate_url
    returning id into v_pl_2;

    -- Only insert initial snapshots if none exist yet for these provider_listings
    if not exists (select 1 from public.price_snapshots where provider_listing_id = v_pl_1) then
      -- Older snapshot (1 day ago) + Latest snapshot
      insert into public.price_snapshots (
        provider_listing_id, base_price, taxes_and_fees, total_price,
        currency, deposit, cancellation_policy, free_cancellation,
        availability_status, fetched_at
      )
      values
        (
          v_pl_1,
          rec.p1_base + 50,
          rec.p1_tax,
          rec.p1_base + 50 + rec.p1_tax,
          'INR',
          rec.deposit,
          case when rec.p1_free_cancel then 'Free cancellation up to 24 hrs before pickup/check-in'
               else '50% refund up to 24 hrs before start' end,
          rec.p1_free_cancel,
          'available',
          now() - interval '1 day'
        ),
        (
          v_pl_1,
          rec.p1_base,
          rec.p1_tax,
          rec.p1_base + rec.p1_tax,
          'INR',
          rec.deposit,
          case when rec.p1_free_cancel then 'Free cancellation up to 24 hrs before pickup/check-in'
               else '50% refund up to 24 hrs before start' end,
          rec.p1_free_cancel,
          'available',
          now() - (rec.p1_mins_ago || ' minutes')::interval
        );
    end if;

    if not exists (select 1 from public.price_snapshots where provider_listing_id = v_pl_2) then
      insert into public.price_snapshots (
        provider_listing_id, base_price, taxes_and_fees, total_price,
        currency, deposit, cancellation_policy, free_cancellation,
        availability_status, fetched_at
      )
      values
        (
          v_pl_2,
          rec.p2_base + 40,
          rec.p2_tax,
          rec.p2_base + 40 + rec.p2_tax,
          'INR',
          rec.deposit,
          case when rec.p2_free_cancel then 'Free cancellation up to 24 hrs before pickup/check-in'
               else 'Non-refundable promotional rate' end,
          rec.p2_free_cancel,
          'available',
          now() - interval '1 day'
        ),
        (
          v_pl_2,
          rec.p2_base,
          rec.p2_tax,
          rec.p2_base + rec.p2_tax,
          'INR',
          rec.deposit,
          case when rec.p2_free_cancel then 'Free cancellation up to 24 hrs before pickup/check-in'
               else 'Non-refundable promotional rate' end,
          rec.p2_free_cancel,
          'available',
          now() - (rec.p2_mins_ago || ' minutes')::interval
        );
    end if;

    -- Sample review if none exists yet
    if not exists (select 1 from public.reviews where listing_id = v_listing_id) then
      insert into public.reviews (listing_id, author_name, rating, comment)
      values (
        v_listing_id,
        'Aarav K.',
        5,
        'Transparent pricing and smooth pickup in ' || rec.area || '. Total price matched exactly at checkout.'
      );
    end if;
  end loop;

  -- 5. Pune Local Guide Places (6)
  insert into public.places (city_id, name, slug, place_type, area, description, photo_path, map_url, price_range, is_featured)
  values
    (
      v_pune_id,
      'Vaishali Restaurant (FC Road)',
      'vaishali-fc-road',
      'food',
      'FC Road',
      'Iconic Pune breakfast spot famous for Mysore Masala Dosa, SPDP, and student-friendly filter coffee.',
      'places/vaishali-fc-road.jpg',
      'https://maps.google.com/?q=Vaishali+Restaurant+FC+Road+Pune',
      '₹',
      true
    ),
    (
      v_pune_id,
      'Vohuman Cafe',
      'vohuman-cafe-dhole-patil',
      'cafe',
      'Dhole Patil Road',
      'Heritage Irani cafe loved for bun maska, cheese omelette, and strong Irani chai since 1978.',
      'places/vohuman-cafe.jpg',
      'https://maps.google.com/?q=Vohuman+Cafe+Pune',
      '₹',
      true
    ),
    (
      v_pune_id,
      'Lane 7 & German Bakery Walk',
      'german-bakery-kp',
      'cafe',
      'Koregaon Park',
      'Leafy cafe strip in Koregaon Park ideal for remote work, sourdough toast, and evening strolls.',
      'places/german-bakery-kp.jpg',
      'https://maps.google.com/?q=German+Bakery+Koregaon+Park+Pune',
      '₹₹',
      true
    ),
    (
      v_pune_id,
      'Sinhagad Fort Ridge',
      'sinhagad-fort',
      'attraction',
      'Donje Gaon',
      'Classic Sahyadri hill fort 30 km from Pune—pair a bike rental with pithla bhakri & kanda bhaji at the top.',
      'places/sinhagad-fort.jpg',
      'https://maps.google.com/?q=Sinhagad+Fort+Pune',
      '₹',
      true
    ),
    (
      v_pune_id,
      'Vetal Tekdi Sunrise Point',
      'vetal-tekdi-pune',
      'viewpoint',
      'Kothrud / Law College Road',
      'Pune''s favorite urban hill trail for sunrise views over the city and quiet morning walks.',
      'places/vetal-tekdi.jpg',
      'https://maps.google.com/?q=Vetal+Tekdi+Pune',
      'Free',
      false
    ),
    (
      v_pune_id,
      'Pawna Lake Camping Shore',
      'pawna-lake-shore',
      'viewpoint',
      'Lonavala / Pawna',
      'Scenic lakeside camping destination 55 km from Pune—rent a 2-person or 4-person tent before heading out.',
      'places/pawna-lake.jpg',
      'https://maps.google.com/?q=Pawna+Lake+Maharashtra',
      '₹₹',
      true
    )
  on conflict (slug) do update set
    name = excluded.name,
    description = excluded.description,
    map_url = excluded.map_url;

  select id into v_place_vaishali from public.places where slug = 'vaishali-fc-road';
  select id into v_place_kp from public.places where slug = 'german-bakery-kp';
  select id into v_place_sinhagad from public.places where slug = 'sinhagad-fort';

  -- 6. Partner Shops & Student Offers (4 shops, 4 active offers)
  -- Demo Shop PIN for all 4 shops: '1234'
  insert into public.shops (city_id, place_id, name, slug, shop_type, area, address, map_url, photo_path, owner_pin_hash, is_active)
  values (
    v_pune_id,
    v_place_vaishali,
    'Goodluck Roast & Study Cafe',
    'goodluck-roast-fc-road',
    'Cafe & Snacks',
    'FC Road',
    '114 Fergusson College Rd, Shivajinagar, Pune 411004',
    'https://maps.google.com/?q=FC+Road+Pune',
    'shops/goodluck-roast.jpg',
    encode(sha256('1234'::bytea), 'hex'),
    true
  )
  on conflict (slug) do update set name = excluded.name
  returning id into v_shop_id;

  if not exists (select 1 from public.offers where shop_id = v_shop_id) then
    insert into public.offers (shop_id, title, description, discount_label, code_prefix, terms, valid_until)
    values (
      v_shop_id,
      '20% Off Cold Brew & Sandwiches',
      'Show your college ID + QR coupon at the FC Road counter.',
      '20% OFF',
      'RHFC20',
      'Valid Mon–Fri on orders above ₹199 with valid college ID.',
      now() + interval '180 days'
    );
  end if;

  insert into public.shops (city_id, place_id, name, slug, shop_type, area, address, map_url, photo_path, owner_pin_hash, is_active)
  values (
    v_pune_id,
    v_place_sinhagad,
    'Sahyadri Trail Gear & Rentals',
    'sahyadri-trail-gear-kothrud',
    'Camping & Trek Shop',
    'Kothrud',
    'Shop 4, Paud Rd, Near MIT College Gate, Kothrud, Pune 411038',
    'https://maps.google.com/?q=Kothrud+Pune',
    'shops/sahyadri-trail.jpg',
    encode(sha256('1234'::bytea), 'hex'),
    true
  )
  on conflict (slug) do update set name = excluded.name
  returning id into v_shop_id;

  if not exists (select 1 from public.offers where shop_id = v_shop_id) then
    insert into public.offers (shop_id, title, description, discount_label, code_prefix, terms, valid_until)
    values (
      v_shop_id,
      'Flat ₹150 Off Weekend Tent & Gear',
      'Extra student discount on weekend tent, sleeping bag, and trek pole rentals.',
      '₹150 OFF',
      'RHTREK',
      'Valid on minimum rental of ₹500. One redemption per student per month.',
      now() + interval '180 days'
    );
  end if;

  insert into public.shops (city_id, place_id, name, slug, shop_type, area, address, map_url, photo_path, owner_pin_hash, is_active)
  values (
    v_pune_id,
    v_place_kp,
    'KP Helmet & Riding Accessories',
    'kp-helmet-riding-accessories',
    'Bike Gear & Accessories',
    'Koregaon Park',
    'Lane 5, Koregaon Park, Pune 411001',
    'https://maps.google.com/?q=Lane+5+Koregaon+Park+Pune',
    'shops/kp-helmet.jpg',
    encode(sha256('1234'::bytea), 'hex'),
    true
  )
  on conflict (slug) do update set name = excluded.name
  returning id into v_shop_id;

  if not exists (select 1 from public.offers where shop_id = v_shop_id) then
    insert into public.offers (shop_id, title, description, discount_label, code_prefix, terms, valid_until)
    values (
      v_shop_id,
      'Free Pillion Helmet Add-on + 15% Off Gloves',
      'Claim before picking up your weekend bike rental in Pune.',
      '15% OFF',
      'RHRIDE',
      'Show student ID at pickup counter.',
      now() + interval '180 days'
    );
  end if;

  insert into public.shops (city_id, place_id, name, slug, shop_type, area, address, map_url, photo_path, owner_pin_hash, is_active)
  values (
    v_pune_id,
    null,
    'Viman Nagar Study Roastery',
    'viman-nagar-study-roastery',
    'Cafe & Co-working',
    'Viman Nagar',
    'Datta Mandir Chowk, Viman Nagar, Pune 411014',
    'https://maps.google.com/?q=Viman+Nagar+Pune',
    'shops/viman-roastery.jpg',
    encode(sha256('1234'::bytea), 'hex'),
    true
  )
  on conflict (slug) do update set name = excluded.name
  returning id into v_shop_id;

  if not exists (select 1 from public.offers where shop_id = v_shop_id) then
    insert into public.offers (shop_id, title, description, discount_label, code_prefix, terms, valid_until)
    values (
      v_shop_id,
      'Buy 1 Get 1 Filter Coffee / Matcha',
      'Student study-hour special from 11 AM to 6 PM daily.',
      'BOGO',
      'RHCAFE',
      'Valid for college students with active coupon QR.',
      now() + interval '180 days'
    );
  end if;
end $$;
