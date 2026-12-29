-- 006: Kolhapur city guide places. Safe to re-run. Run after 001-005.
insert into public.places (city_id, name, slug, place_type, area, description, map_url, price_range, is_featured)
select c.id, v.name, v.slug, v.place_type, v.area, v.description, v.map_url, v.price_range, v.is_featured
from public.cities c, (values
  ('Mahalaxmi (Ambabai) Temple', 'mahalaxmi-temple-kolhapur', 'attraction', 'Old City', 'The city''s best-known temple, surrounded by old market lanes. Expect queues on Fridays and during Navratri.', 'https://maps.google.com/?q=Mahalaxmi+%28Ambabai%29+Temple+Kolhapur', 'Free', true),
  ('Rankala Lake', 'rankala-lake', 'attraction', 'Rankala', 'Lakeside promenade with street snacks. A relaxed spot for an evening ride.', 'https://maps.google.com/?q=Rankala+Lake+Kolhapur', 'Free', true),
  ('New Palace Museum', 'new-palace-kolhapur', 'attraction', 'Kasaba Bawada Road', 'Royal residence with a museum on Kolhapur''s Maratha history.', 'https://maps.google.com/?q=New+Palace+Museum+Kolhapur', '₹', false),
  ('Panhala Fort', 'panhala-fort', 'viewpoint', 'Panhala', 'Historic hill fort with wide valley views, a popular half-day ride.', 'https://maps.google.com/?q=Panhala+Fort+Kolhapur', '₹', true),
  ('Jyotiba Temple', 'jyotiba-temple', 'attraction', 'Wadi Ratnagiri', 'Hilltop temple that pairs well with a Panhala trip.', 'https://maps.google.com/?q=Jyotiba+Temple+Kolhapur', 'Free', false),
  ('Siddhagiri Gramjivan Museum', 'kaneri-math', 'attraction', 'Kaneri', 'Open-air museum of village life with life-size sculptures, at Kaneri Math.', 'https://maps.google.com/?q=Siddhagiri+Gramjivan+Museum+Kolhapur', '₹', false),
  ('Radhanagari', 'radhanagari', 'viewpoint', 'Radhanagari', 'Dam backwaters and forest near the wildlife sanctuary. Start early and check entry rules.', 'https://maps.google.com/?q=Radhanagari+Kolhapur', '₹', false),
  ('Misal breakfast', 'kolhapuri-misal', 'food', 'Across the city', 'The spicy Kolhapuri misal is the classic first meal. Ask for less tikhat if you are new to it.', 'https://maps.google.com/?q=misal+Kolhapur', '₹', true),
  ('Tambda–Pandhra Rassa thali', 'tambda-pandhra-rassa', 'food', 'Across the city', 'The red and white curries Kolhapur is known for, served in many local dining halls.', 'https://maps.google.com/?q=tambda+pandhra+rassa+Kolhapur', '₹₹', false)
) as v(name, slug, place_type, area, description, map_url, price_range, is_featured)
where c.slug = 'kolhapur'
on conflict (slug) do nothing;
