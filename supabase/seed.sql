-- Demo seed data for B-VERTE clone (fictional authors, generated imagery).
-- Idempotent-ish: posts are inserted only when the same body is absent.
-- Applied 2026-12-30 to Supabase project vcjhcotikzercjfntiur ("b-verte").

insert into public.profiles (id, display_name, bio) values
('55555555-5555-4555-8555-555555555555','Club RFI Bukavu','Club RFI Bukavu — environnement et engagement jeunesse au Sud-Kivu.'),
('66666666-6666-4666-8666-666666666666','Aline MUGISHA','Reboisement et éducation environnementale, Bukavu.')
on conflict (id) do nothing;

insert into public.posts (author_id, body, media_path, category, created_at)
select '55555555-5555-4555-8555-555555555555','Nettoyage de la berge ce matin : 40 bénévoles, 120 sacs de plastique retirés de la rivière. Merci à toutes les mains vertes ! 🌿 #Bukavu #Environnement','/demo/river-cleanup.jpg','Vert', now() - interval '1 day'
where not exists (select 1 from public.posts p where p.body like 'Nettoyage de la berge ce matin%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '66666666-6666-4666-8666-666666666666','Notre pépinière compte maintenant 800 plants prêts à partir : eucalyptus, avocatiers et goyaviers pour les collines de Bukavu. Qui veut planter avec nous ce week-end ?','/demo/tree-nursery.jpg','Vert', now() - interval '3 days'
where not exists (select 1 from public.posts p where p.body like 'Notre pépinière compte%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '11111111-1111-4111-8111-111111111111','Salongo spécial samedi à Beni : rendez-vous à 7h au rond-point. Apportez gants, pelles et votre bonne humeur — ensemble pour une ville propre ! #Salongo #ClubRFIBeni',null,'Vert', now() - interval '6 days'
where not exists (select 1 from public.posts p where p.body like 'Salongo spécial samedi%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '33333333-3333-4333-8333-333333333333','Des microplastiques ont été détectés dans le sang humain et jusqu''au placenta. Ces particules naissent des déchets que nous abandonnons : réduire le plastique à la source, c''est protéger notre santé.',null,'Vert', now() - interval '12 days'
where not exists (select 1 from public.posts p where p.body like 'Des microplastiques ont été%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '22222222-2222-4222-8222-222222222222','Collecte de bouteilles plastiques au marché : les commerçants nous ont accueillis avec le sourire et leurs sacs pleins ! Le tri commence ici. #Bukavu','/demo/plastic-awareness.jpg','Vert', now() - interval '18 days'
where not exists (select 1 from public.posts p where p.body like 'Collecte de bouteilles%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '44444444-4444-4444-8444-444444444444','Trier nos déchets, c''est déjà agir : plastique d''un côté, organique de l''autre. Petit geste du quotidien, grand effet pour notre ville.','/demo/salongo.jpg','Vert', now() - interval '26 days'
where not exists (select 1 from public.posts p where p.body like 'Trier nos déchets%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '55555555-5555-4555-8555-555555555555','Sensibiliser les jeunes sur la protection de la nature : atelier plantation et dessin avec les enfants du quartier, chacun repart avec un plant à entretenir. 🌱','/demo/reforestation.jpg','Vert', now() - interval '34 days'
where not exists (select 1 from public.posts p where p.body like 'Sensibiliser les jeunes sur%');

insert into public.posts (author_id, body, media_path, category, created_at)
select '66666666-6666-4666-8666-666666666666','Face à la destruction de la forêt du Bassin du Congo, le silence n''est pas une option. Observons, plantons, protégeons — restez connecté·es pour la suite !',null,'Vert', now() - interval '45 days'
where not exists (select 1 from public.posts p where p.body like 'Face à la destruction%');

-- Demo likes from demo profiles so counts show in the live backend feed.
insert into public.likes (post_id, user_id)
select p.id, u.id from public.posts p cross join public.profiles u
where (p.body like 'Nettoyage de la berge ce matin%' and u.id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','44444444-4444-4444-8444-444444444444'))
   or (p.body like 'Notre pépinière compte%' and u.id in ('11111111-1111-4111-8111-111111111111','44444444-4444-4444-8444-444444444444'))
   or (p.body like 'Salongo spécial samedi%' and u.id in ('22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333','55555555-5555-4555-8555-555555555555','66666666-6666-4666-8666-666666666666'))
   or (p.body like 'Des microplastiques ont été%' and u.id in ('11111111-1111-4111-8111-111111111111','66666666-6666-4666-8666-666666666666'))
   or (p.body like 'Collecte de bouteilles%' and u.id in ('33333333-3333-4333-8333-333333333333','55555555-5555-4555-8555-555555555555'))
   or (p.body like 'Trier nos déchets%' and u.id in ('22222222-2222-4222-8222-222222222222','66666666-6666-4666-8666-666666666666'))
   or (p.body like 'Sensibiliser les jeunes sur%' and u.id in ('11111111-1111-4111-8111-111111111111','44444444-4444-4444-8444-444444444444'))
   or (p.body like 'Face à la destruction%' and u.id = '33333333-3333-4333-8333-333333333333')
on conflict do nothing;
