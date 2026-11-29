-- Run in Supabase SQL Editor as postgres. Safe to rerun.
-- Seeds gardens and owner polls only: no fake users, votes or interactions.
begin;

insert into public.gardens (id, name, categories, price) values
  ('blue-bottle-university-avenue', 'Blue Bottle Coffee', 'Coffee', '$$'),
  ('joe-and-the-juice-hamilton', 'Joe & The Juice', 'Coffee', '$$'),
  ('ramen-nagi-palo-alto', 'Ramen Nagi', 'Food', '$$'),
  ('wildseed-palo-alto', 'Wild Seed', 'Food', '$$'),
  ('sushi-house-palo-alto', 'Sushi House', 'Food', '$$'),
  ('philz-forest-avenue', 'Philz Coffee', 'Coffee', '$$'),
  ('manresa-bread-palo-alto', 'Manresa Bread', 'Bakery', '$$'),
  ('antoines-cookie-shop-palo-alto', 'Antoine''s Cookie Shop', 'Bakery · Dessert', '$$'),
  ('boba-guys-palo-alto', 'Boba Guys', 'Boba', '$$'),
  ('goodthing-coffee-palo-alto', 'Goodthing', 'Coffee', '$$$'),
  ('penny-ice-creamery-palo-alto', 'The Penny Ice Creamery', 'Dessert', '$$')
on conflict (id) do nothing;

insert into public.polls (id, garden_id, question, options) values
  ('halloween-poll', 'blue-bottle-university-avenue', 'What was your favorite item on our Halloween menu?', '[{"id":"cookies","label":"Spooky sugar cookies"},{"id":"latte","label":"Pumpkin spice latte"},{"id":"cupcake","label":"Caramel apple cupcake"}]'),
  ('topping-poll', 'boba-guys-palo-alto', 'Which new topping should we try?', '[{"id":"foam","label":"Cheese foam"},{"id":"taro","label":"Taro balls"},{"id":"jelly","label":"Lychee jelly"}]')
on conflict (id) do nothing;

commit;
