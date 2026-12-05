-- Sprout prototype content from src/data/mockData.ts. Run as postgres in SQL Editor.
-- Preserves the existing copy and counts; no credentials or login sessions are seeded.
-- Safe to rerun: existing content, owner decisions, and real guest interactions stay intact.
-- Temporary tables below only organize this import and disappear at commit.
begin;

-- 5 named demo authors + 84 fictional supporters. Stable UUIDs keep reruns unique.
create temporary table seed_users on commit drop as
select mock_id, md5('sprout-demo:' || mock_id)::uuid as id, name, initials
from (
  select * from (values
  ('dom', 'Dominic Cheng', 'DC'),
  ('kelly', 'Kelly Su', 'KS'),
  ('anthony', 'Anthony Shen', 'AS'),
  ('ryan', 'Ryan Li', 'RL'),
  ('sophie', 'Sophie Diaz', 'SD')
  ) as authors(mock_id, name, initials)
  union all
  select 'supporter-' || n, 'Community Member ' || (n + 1), 'CM'
  from generate_series(0, 83) as n
) as demo;

-- Auth placeholders satisfy profiles' foreign key; they have no login credentials.
-- These are separate from the anonymous accounts created when testers open the app.
insert into auth.users (id, raw_user_meta_data, created_at, updated_at)
select id, jsonb_build_object('name', name, 'sprout_demo', true), now(), now()
from seed_users
on conflict (id) do nothing;

insert into public.profiles (id, name, initials)
select id, name, initials from seed_users
on conflict (id) do nothing;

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

-- Only Dominic's fictional memberships are seeded. Testers join gardens themselves.
insert into public.memberships (user_id, garden_id)
select u.id, g.garden_id
from seed_users u cross join (values
  ('blue-bottle-university-avenue'),
  ('boba-guys-palo-alto'),
  ('joe-and-the-juice-hamilton'),
  ('ramen-nagi-palo-alto')
) as g(garden_id)
where u.mock_id = 'dom'
on conflict (user_id, garden_id) do nothing;

-- One record per idea: 4 seeds, 11 selected plants, and 7 implemented flowers.
-- Ages are in days before the first import; reruns preserve the original dates.
create temporary table seed_ideas (
  id text, garden_id text, author_key text, text text, status text,
  created_days integer, selected_days integer, implemented_days integer,
  seed_upvotes integer, waters integer
) on commit drop;
insert into seed_ideas values
  ('oat-milk', 'boba-guys-palo-alto', 'kelly', 'Oat milk for every tea', 'selected', 0, 0, null, 0, 3),
  ('less-sweet', 'boba-guys-palo-alto', 'kelly', 'Less sweet options for every drink', 'selected', 3, 0, null, 8, 8),
  ('study-tables', 'boba-guys-palo-alto', 'anthony', 'Study tables by the window', 'selected', 1, 0, null, 6, 6),
  ('taro-slush', 'boba-guys-palo-alto', 'kelly', 'Taro slush for summer', 'selected', 0, 0, null, 0, 7),
  ('cold-brew', 'boba-guys-palo-alto', 'kelly', 'Cold brew oolong', 'selected', 0, 0, null, 0, 2),
  ('quiet-mornings', 'blue-bottle-university-avenue', 'kelly', 'Quieter music in the mornings', 'selected', 4, 0, null, 5, 5),
  ('cranberry-scones', 'blue-bottle-university-avenue', 'ryan', 'Cranberry orange scones on weekends', 'selected', 2, 0, null, 9, 9),
  ('bloom-1', 'blue-bottle-university-avenue', 'dom', 'Seasonal veggie bowl', 'implemented', 0, 0, 0, 0, 0),
  ('seed-5', 'blue-bottle-university-avenue', 'sophie', 'Lavender honey latte', 'implemented', 5, 5, 5, 3, 0),
  ('bloom-3', 'blue-bottle-university-avenue', 'dom', 'Weekend jazz sessions', 'implemented', 3, 3, 3, 0, 0),
  ('seed-8', 'boba-guys-palo-alto', 'ryan', 'Reusable cup discount', 'implemented', 7, 7, 7, 4, 0),
  ('seed-1', 'blue-bottle-university-avenue', 'dom', 'Peppermint mocha with oat milk', 'seed', 4, null, null, 12, 0),
  ('seed-2', 'blue-bottle-university-avenue', 'dom', 'Oat milk cold foam', 'seed', 5, null, null, 4, 0),
  ('brown-butter-cookie', 'antoines-cookie-shop-palo-alto', 'kelly', 'Brown butter sea salt cookie', 'selected', 3, 0, null, 0, 7),
  ('gluten-free-cookie', 'antoines-cookie-shop-palo-alto', 'sophie', 'A gluten-free cookie every day', 'selected', 2, 0, null, 0, 4),
  ('friday-late-hours', 'antoines-cookie-shop-palo-alto', 'anthony', 'Stay open until 11 on Fridays', 'selected', 1, 0, null, 0, 2),
  ('cookie-dough-scoops', 'antoines-cookie-shop-palo-alto', 'ryan', 'Edible cookie dough by the scoop', 'selected', 0, 0, null, 0, 1),
  ('bloom-5', 'antoines-cookie-shop-palo-alto', 'dom', 'Warm batch out of the oven at 3pm', 'implemented', 6, 6, 6, 0, 0),
  ('bloom-6', 'antoines-cookie-shop-palo-alto', 'dom', 'Cookie and milk pairing flight', 'implemented', 10, 10, 10, 0, 0),
  ('bloom-7', 'antoines-cookie-shop-palo-alto', 'dom', 'Pumpkin snickerdoodles for fall', 'implemented', 14, 14, 14, 0, 0),
  ('seed-9', 'antoines-cookie-shop-palo-alto', 'anthony', 'Ice cream cookie sandwiches', 'seed', 2, null, null, 7, 0),
  ('seed-10', 'antoines-cookie-shop-palo-alto', 'kelly', 'Mini cookie boxes for gifting', 'seed', 1, null, null, 5, 0);

-- Add historical seed upvotes before applying owner decisions, with validation enabled.
-- Track only newly inserted ideas so reruns never reset an existing idea's lifecycle.
create temporary table seed_new_ideas (id text primary key) on commit drop;
with inserted as (
  insert into public.ideas (id, garden_id, author_id, text, created_at)
  select s.id, s.garden_id, u.id, s.text, now() - s.created_days * interval '1 day'
  from seed_ideas s join seed_users u on u.mock_id = s.author_key
  on conflict (id) do nothing
  returning id
)
insert into seed_new_ideas select id from inserted;

insert into public.reactions (user_id, kind, idea_id, created_at)
select u.id, 'seed_upvote', s.id, i.created_at
from seed_ideas s join seed_new_ideas fresh on fresh.id = s.id
join public.ideas i on i.id = s.id
cross join lateral generate_series(0, s.seed_upvotes - 1) as n
join seed_users u on u.mock_id = 'supporter-' || n
on conflict do nothing;

update public.ideas i
set status = s.status,
    selected_at = now() - s.selected_days * interval '1 day',
    implemented_at = now() - s.implemented_days * interval '1 day'
from seed_ideas s join seed_new_ideas fresh on fresh.id = s.id
where i.id = s.id;

-- Give each demo bloom its own flower; leave any non-default style untouched on reruns.
update public.ideas i
set flower_style = f.style
from (values
  ('bloom-1', 'sunflower'),
  ('seed-5', 'lavender'),
  ('bloom-3', 'iris'),
  ('seed-8', 'cornflower'),
  ('bloom-5', 'dahlia-orange'),
  ('bloom-6', 'tulip'),
  ('bloom-7', 'poppy-pink')
) as f(id, style)
where i.id = f.id and i.flower_style = 'daisy';

-- Waters remain individual reactions, so real guests can add/remove only their own.
insert into public.reactions (user_id, kind, idea_id)
select u.id, 'water', s.id
from seed_ideas s join public.ideas i on i.id = s.id and i.status = 'selected'
cross join lateral generate_series(0, s.waters - 1) as n
join seed_users u on u.mock_id = 'supporter-' || n
on conflict do nothing;

insert into public.polls (id, garden_id, question, options) values
  ('halloween-poll', 'blue-bottle-university-avenue', 'What was your favorite item on our Halloween menu?', '[{"id":"cookies","label":"Spooky sugar cookies"},{"id":"latte","label":"Pumpkin spice latte"},{"id":"cupcake","label":"Caramel apple cupcake"}]'),
  ('topping-poll', 'boba-guys-palo-alto', 'Which new topping should we try?', '[{"id":"foam","label":"Cheese foam"},{"id":"taro","label":"Taro balls"},{"id":"jelly","label":"Lychee jelly"}]')
on conflict (id) do nothing;

-- Each supporter casts one vote per poll. Totals: Halloween 29/21/34, toppings 12/9/6.
insert into public.poll_votes (user_id, poll_id, option_id)
select u.id, v.poll_id, v.option_id
from (values
  ('halloween-poll', 'cookies', 0, 29),
  ('halloween-poll', 'latte', 29, 21),
  ('halloween-poll', 'cupcake', 50, 34),
  ('topping-poll', 'foam', 0, 12),
  ('topping-poll', 'taro', 12, 9),
  ('topping-poll', 'jelly', 21, 6)
) as v(poll_id, option_id, first_supporter, votes)
join public.polls p on p.id = v.poll_id
cross join lateral generate_series(v.first_supporter, v.first_supporter + v.votes - 1) as n
join seed_users u on u.mock_id = 'supporter-' || n
where (p.closes_at is null or p.closes_at > clock_timestamp())
  and exists (select 1 from jsonb_array_elements(p.options) o where o->>'id' = v.option_id)
on conflict (user_id, poll_id) do nothing;

create temporary table seed_replies (
  id text, author_key text, idea_id text, text text, upvotes integer
) on commit drop;
insert into seed_replies values
  ('reply-1', 'kelly', 'oat-milk', 'yes please, oat milk in the jasmine green would be so good', 3),
  ('reply-2', 'anthony', 'oat-milk', 'Do it for the cheese foam too', 1),
  ('reply-ls-1', 'kelly', 'less-sweet', 'Yes! I always have to ask for 25% sugar', 4),
  ('reply-cs-1', 'ryan', 'cranberry-scones', 'Sunday mornings would be perfect for this', 2),
  ('reply-bb-1', 'sophie', 'brown-butter-cookie', 'The salty-sweet ones are always the first to sell out', 3),
  ('reply-bb-2', 'anthony', 'brown-butter-cookie', 'Keep the big chocolate chunks please', 1),
  ('reply-gf-1', 'ryan', 'gluten-free-cookie', 'My roommate would come every week for this', 2);

insert into public.replies (id, author_id, idea_id, text)
select r.id, u.id, r.idea_id, r.text
from seed_replies r join seed_users u on u.mock_id = r.author_key
join public.ideas i on i.id = r.idea_id and i.status in ('selected', 'implemented')
on conflict (id) do nothing;

insert into public.reactions (user_id, kind, reply_id)
select u.id, 'reply_upvote', r.id
from seed_replies r join public.replies existing on existing.id = r.id
cross join lateral generate_series(0, r.upvotes - 1) as n
join seed_users u on u.mock_id = 'supporter-' || n
on conflict do nothing;

-- No notification table exists; the two mock activity messages are not imported.
commit;
