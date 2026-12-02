-- Run only against a disposable/local database after the migration.
-- Test data and helper functions are rolled back at the end.
begin;
create temporary table test_results (name text not null);
grant insert, select on test_results to authenticated, anon, service_role;
create function pg_temp.assert_true(value boolean, label text) returns void
language plpgsql as $$
begin
  if value is distinct from true then raise exception 'FAIL: %', label; end if;
  insert into test_results values (label);
end;
$$;
create function pg_temp.expect_error(statement text, expected_code text, label text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate <> expected_code then
      raise exception 'FAIL: % (expected %, got %: %)', label, expected_code, sqlstate, sqlerrm;
    end if;
    insert into test_results values (label);
    return;
  end;
  raise exception 'FAIL: % (statement unexpectedly succeeded)', label;
end;
$$;

insert into auth.users (id) values
 ('10000000-0000-0000-0000-000000000001'),
 ('10000000-0000-0000-0000-000000000002');
insert into public.gardens(id, name) values ('__test_garden', 'Test garden'), ('__test_other', 'Other garden');
select pg_temp.assert_true((select count(*) = 8 from pg_tables where schemaname = 'public'
  and tablename in ('profiles','gardens','memberships','ideas','polls','poll_votes','replies','reactions') and rowsecurity), 'RLS enabled on all eight tables');
select pg_temp.assert_true(not has_function_privilege('anon', 'public.garden_engagement(text)', 'EXECUTE'), 'anonymous cannot execute aggregate RPC');
select pg_temp.assert_true(not has_function_privilege('authenticated', 'sprout_private.validate_vote()', 'EXECUTE'), 'internal trigger helpers cannot be called by clients');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
insert into public.profiles(name, initials) values ('Alice', 'AL');
select pg_temp.expect_error($q$insert into public.profiles(id,name,initials) values ('10000000-0000-0000-0000-000000000002','Fake Bob','FB')$q$, '42501', 'cannot create another user profile');
insert into public.memberships(garden_id) values ('__test_garden');
update public.memberships set last_visited_at = now() where garden_id = '__test_garden';
select pg_temp.assert_true((select last_visited_at is not null from public.memberships where garden_id = '__test_garden'), 'own membership visit is saved');
select pg_temp.expect_error($q$insert into public.memberships(garden_id) values ('__test_garden')$q$, '23505', 'duplicate membership rejected');
select pg_temp.expect_error($q$insert into public.memberships(user_id,garden_id) values ('10000000-0000-0000-0000-000000000002','__test_garden')$q$, '42501', 'cannot join as another user');
select pg_temp.expect_error($q$update public.memberships set joined_at = now()$q$, '42501', 'membership creation time is protected');
insert into public.ideas(id, garden_id, text) values ('__test_seed', '__test_garden', 'A new idea');
select pg_temp.assert_true((select status = 'seed' and selected_at is null and author_id = auth.uid() from public.ideas where id = '__test_seed'), 'new idea defaults to own seed');
select pg_temp.expect_error($q$insert into public.ideas(garden_id,text,status) values ('__test_garden','Cheat','implemented')$q$, '42501', 'cannot insert implemented idea');
select pg_temp.expect_error($q$update public.ideas set status = 'selected', selected_at = now() where id = '__test_seed'$q$, '42501', 'cannot promote own seed');
select pg_temp.expect_error($q$insert into public.ideas(garden_id,text,author_id) values ('__test_garden','Fake author','10000000-0000-0000-0000-000000000002')$q$, '42501', 'cannot forge idea author');
select pg_temp.expect_error($q$insert into public.ideas(garden_id,text) values ('__test_garden','   ')$q$, '23514', 'blank idea rejected');
select pg_temp.expect_error($q$insert into public.ideas(garden_id,text) values ('__test_garden',repeat('x',281))$q$, '23514', 'oversized idea rejected');
select pg_temp.expect_error($q$insert into public.ideas(garden_id,text) values ('__missing','Idea')$q$, '23503', 'unknown garden rejected');
select pg_temp.expect_error($q$insert into public.polls(garden_id,question,options) values ('__test_garden','Question','[]')$q$, '42501', 'users cannot create owner polls');
select pg_temp.expect_error($q$insert into public.gardens(name) values ('Unauthorized garden')$q$, '42501', 'users cannot create gardens');
insert into public.reactions(kind,idea_id) values ('seed_upvote','__test_seed');
select pg_temp.expect_error($q$insert into public.reactions(kind,idea_id) values ('water','__test_seed')$q$, '23514', 'seed cannot be watered');
select pg_temp.expect_error($q$insert into public.replies(idea_id,text) values ('__test_seed','Too early')$q$, '23514', 'seed cannot receive discussion replies');

reset role;
-- Owner decisions are administrative fixture writes for this prototype.
set local role service_role;
update public.ideas set status = 'selected', selected_at = now() where id = '__test_seed';
insert into public.ideas(id,garden_id,author_id,text,status,selected_at,implemented_at) values
 ('__test_flower','__test_garden','10000000-0000-0000-0000-000000000001','Implemented','implemented',now(),now());
insert into public.polls(id,garden_id,question,options) values
 ('__test_poll','__test_garden','Which one?','[{"id":"a","label":"A"},{"id":"b","label":"B"}]'),
 ('__test_other_poll','__test_other','Which one?','[{"id":"a","label":"A"},{"id":"b","label":"B"}]');
select pg_temp.expect_error($q$insert into public.polls(garden_id,question,options) values ('__test_garden','Bad','[{"id":"a","label":"A"},{"id":"a","label":"B"}]')$q$, '23514', 'duplicate embedded option IDs rejected');
select pg_temp.expect_error($q$insert into public.polls(garden_id,question,options) values ('__test_garden','Bad','[{"label":"A"},{"id":"b","label":"B"}]')$q$, '23514', 'missing option ID rejected');
select pg_temp.expect_error($q$insert into public.polls(garden_id,question,options) values ('__test_garden','Bad','{}')$q$, '23514', 'non-array options rejected');
select pg_temp.expect_error($q$update public.ideas set status = 'implemented' where id = '__test_seed'$q$, '23514', 'implementation requires implementation date');
select pg_temp.expect_error($q$update public.ideas set selected_at = created_at - interval '1 day' where id = '__test_seed'$q$, '23514', 'lifecycle dates must be chronological');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
insert into public.reactions(kind,idea_id) values ('water','__test_seed');
select pg_temp.assert_true((select count(*) = 2 from public.reactions where idea_id = '__test_seed'), 'seed support survives promotion separately from water');
select pg_temp.expect_error($q$insert into public.reactions(kind,idea_id) values ('water','__test_seed')$q$, '23505', 'one water per user and idea');
select pg_temp.expect_error($q$insert into public.reactions(kind,idea_id) values ('seed_upvote','__test_seed')$q$, '23514', 'selected idea cannot receive new seed upvotes');
select pg_temp.expect_error($q$insert into public.reactions(kind,idea_id) values ('water','__test_flower')$q$, '23514', 'implemented idea cannot receive new waters');
insert into public.replies(id,idea_id,text) values ('__test_reply','__test_seed','Great idea');
insert into public.replies(id,poll_id,text) values ('__test_poll_reply','__test_poll','Poll comment');
insert into public.reactions(kind,reply_id) values ('reply_upvote','__test_reply');
select pg_temp.expect_error($q$insert into public.reactions(kind,reply_id) values ('reply_upvote','__test_reply')$q$, '23505', 'duplicate reply upvote rejected');
select pg_temp.expect_error($q$insert into public.replies(idea_id,poll_id,text) values ('__test_seed','__test_poll','Two parents')$q$, '23514', 'reply cannot have two parents');
select pg_temp.expect_error($q$insert into public.replies(text) values ('No parent')$q$, '23514', 'reply must have a parent');
select pg_temp.expect_error($q$insert into public.reactions(kind,idea_id) values ('reply_upvote','__test_seed')$q$, '23514', 'reaction kind must match target');
select pg_temp.expect_error($q$insert into public.reactions(kind,reply_id) values ('reply_upvote','__missing')$q$, '23503', 'missing reaction target rejected');
insert into public.poll_votes(poll_id,option_id) values ('__test_poll','a');
update public.poll_votes set option_id = 'b' where poll_id = '__test_poll';
select pg_temp.assert_true((select count(*) = 1 and min(option_id) = 'b' from public.poll_votes where poll_id = '__test_poll'), 'switching poll answer retains one vote');
select pg_temp.expect_error($q$insert into public.poll_votes(poll_id,option_id) values ('__test_poll','a')$q$, '23505', 'duplicate poll vote rejected');
select pg_temp.expect_error($q$update public.poll_votes set option_id = 'missing' where poll_id = '__test_poll'$q$, '23514', 'invalid option rejected');
select pg_temp.expect_error($q$update public.poll_votes set user_id = '10000000-0000-0000-0000-000000000002'$q$, '42501', 'vote owner cannot be changed');

-- A second user can see community content but not Alice's private interactions.
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
insert into public.profiles(name,initials) values ('Bob','BO');
select pg_temp.assert_true((select count(*) = 0 from public.memberships), 'other memberships are private');
select pg_temp.assert_true((select count(*) = 0 from public.poll_votes), 'other individual votes are private');
select pg_temp.assert_true((select count(*) = 0 from public.reactions), 'other individual reactions are private');
select pg_temp.assert_true((select count(*) = 2 from public.ideas), 'community ideas are readable');
select pg_temp.assert_true((select total = 1 from public.garden_engagement('__test_garden') where target_type='idea' and kind='water'), 'aggregate reveals count without voter rows');
update public.profiles set name = 'Hacked' where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.assert_true((select name = 'Alice' from public.profiles where id = '10000000-0000-0000-0000-000000000001'), 'cannot edit another profile');
delete from public.memberships where user_id = '10000000-0000-0000-0000-000000000001';
delete from public.reactions where user_id = '10000000-0000-0000-0000-000000000001';
update public.poll_votes set option_id = 'a' where user_id = '10000000-0000-0000-0000-000000000001';
select pg_temp.expect_error($q$insert into public.reactions(user_id,kind,idea_id) values ('10000000-0000-0000-0000-000000000001','water','__test_seed')$q$, '42501', 'cannot forge another users water');
select pg_temp.expect_error($q$insert into public.poll_votes(user_id,poll_id,option_id) values ('10000000-0000-0000-0000-000000000001','__test_other_poll','a')$q$, '42501', 'cannot forge another users poll vote');
select pg_temp.expect_error($q$insert into public.replies(author_id,idea_id,text) values ('10000000-0000-0000-0000-000000000001','__test_seed','Impersonation')$q$, '42501', 'cannot forge reply author');
insert into public.reactions(kind,idea_id) values ('water','__test_seed');
insert into public.poll_votes(poll_id,option_id) values ('__test_poll','a'), ('__test_other_poll','a');
insert into public.reactions(kind,reply_id) values ('reply_upvote','__test_poll_reply');
select pg_temp.assert_true((select total = 2 from public.garden_engagement('__test_garden') where target_type='idea' and kind='water'), 'aggregate counts both users');
select pg_temp.assert_true((select count(*) = 0 from public.garden_engagement('__test_garden') where target_id = '__test_other_poll'), 'aggregate is scoped to requested garden');
select pg_temp.assert_true((select total = 1 from public.garden_engagement('__test_garden') where target_id = '__test_poll_reply'), 'aggregate includes poll reply upvotes');
delete from public.reactions where kind='water' and idea_id='__test_seed';
select pg_temp.assert_true((select total = 1 from public.garden_engagement('__test_garden') where target_type='idea' and kind='water'), 'removing own water decreases count without deleting others');
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select pg_temp.assert_true((select count(*) = 1 from public.memberships), 'another user could not delete membership');
select pg_temp.assert_true((select option_id = 'b' from public.poll_votes where poll_id='__test_poll'), 'another user could not alter vote');
select pg_temp.assert_true((select count(*) = 3 from public.reactions), 'another user could not delete reactions');
delete from public.memberships where garden_id='__test_garden';
select pg_temp.assert_true((select count(*) = 0 from public.memberships), 'can leave own garden');

reset role;
select pg_temp.expect_error($q$update public.polls set options='[{"id":"a","label":"Changed"},{"id":"b","label":"B"}]' where id='__test_poll'$q$, '23514', 'owner cannot invalidate existing poll options');
update public.polls set created_at=now()-interval '2 days', closes_at=now()-interval '1 day' where id='__test_poll';
set local role authenticated;
select pg_temp.expect_error($q$update public.poll_votes set option_id='a' where poll_id='__test_poll'$q$, '23514', 'closed poll cannot receive changed votes');
select set_config('request.jwt.claim.sub', '', true);
select pg_temp.expect_error($q$select * from public.garden_engagement('__test_garden')$q$, '42501', 'aggregate requires an actual user identity');
reset role;
set local role anon;
select pg_temp.expect_error($q$select * from public.ideas$q$, '42501', 'anonymous cannot read app tables');
select pg_temp.expect_error($q$insert into public.memberships(garden_id) values ('__test_garden')$q$, '42501', 'anonymous cannot write app tables');
select pg_temp.expect_error($q$select * from public.garden_engagement('__test_garden')$q$, '42501', 'anonymous cannot query aggregates');
reset role;
select count(*) as passed_checks from test_results;
rollback;
