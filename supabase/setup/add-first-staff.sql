-- Mpho Lefophane OT Administrative: give the first two logins access. Run AFTER all-migrations.sql, and after creating
-- both logins in Supabase (Authentication → Users → Add user). Put Mpho's login email in below (replace MPHO-LOGIN-EMAIL), check the developer's, then Run.
-- Everyone after these two is added in the app: More → Staff → Add.

insert into public.staff (user_id, display_name, role, is_admin, hpcsa_no)
select id, 'Mpho Lefophane', 'clinician', true, null
from auth.users where lower(email) = lower('MPHO-LOGIN-EMAIL');

insert into public.staff (user_id, display_name, role, is_admin, hpcsa_no)
select id, 'Blue Monday Studios', 'reception', true, null
from auth.users where lower(email) = lower('admin@bluemondaystudios.co.za');

-- Check: this should list both people. If one is missing, its email above doesn't match the login.
select s.display_name, s.role, s.is_admin, u.email from public.staff s join auth.users u on u.id = s.user_id;
