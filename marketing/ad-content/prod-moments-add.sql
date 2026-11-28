begin;

insert into auth.users (id, instance_id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_anonymous, confirmation_token, recovery_token, email_change_token_new, email_change) values
('0ec405d8-1a73-4924-b74b-c412f9af0fa2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Hannah","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Emma","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('3bb70f25-9599-4d09-a9fc-b2c24e6cb92e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Moritz","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('7ff8e58b-72b0-4997-9444-25e63a35aae9', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Paula","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('40c19b84-91e0-4c11-9c52-40a6d877f5d7', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"David","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Julia","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('868cb44d-7118-4f79-b3bd-a7b6c5e80695', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Laura","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('63e39ec8-d65c-4333-83dd-b3dd112c6f37', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Tobias","left_ad_content":true}', now(), now(), true, '', '', '', ''),
('a12358fc-5afa-41f5-becc-829cbf1dedcf', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', '{"name":"Liam","left_ad_content":true}', now(), now(), true, '', '', '', '');

insert into public.events (id, host_id, name, event_type, look, status, ends_at, max_members, roll_size, developed_at, created_at, cover)
     values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '0ec405d8-1a73-4924-b74b-c412f9af0fa2', 'Hannah & Luca’s Wedding', 'wedding', 'golden', 'developed',
             '2026-06-14T01:00:00.000Z', 50, 24, '2026-06-14T01:00:00.000Z', '2026-05-30T10:00:00.000Z', 'upload');

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '29d49d24-b78d-4223-a83c-905c15921df0', 'Dominik', 'guest', 3, '2026-06-13T09:59:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '0ec405d8-1a73-4924-b74b-c412f9af0fa2', 'Hannah', 'host', 0, '2026-06-13T10:03:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', 'fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', 'Emma', 'guest', 4, '2026-06-13T10:07:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3bb70f25-9599-4d09-a9fc-b2c24e6cb92e', 'Moritz', 'guest', 3, '2026-06-13T10:11:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '7ff8e58b-72b0-4997-9444-25e63a35aae9', 'Paula', 'guest', 2, '2026-06-13T10:15:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '40c19b84-91e0-4c11-9c52-40a6d877f5d7', 'David', 'guest', 3, '2026-06-13T10:19:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', 'Julia', 'guest', 4, '2026-06-13T10:23:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '868cb44d-7118-4f79-b3bd-a7b6c5e80695', 'Laura', 'guest', 0, '2026-06-13T10:27:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values ('ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '63e39ec8-d65c-4333-83dd-b3dd112c6f37', 'Tobias', 'guest', 0, '2026-06-13T10:31:00.000Z')
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('b39cb993-60fc-4672-a549-b49d2b61a77b', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', 'fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/b39cb993-60fc-4672-a549-b49d2b61a77b.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/b39cb993-60fc-4672-a549-b49d2b61a77b_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T11:27:00.000Z', '2026-06-13T11:27:00.000Z', 'L7Du#b02NH~A-.^iR+EM-UNdE3s.');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('cf0a16b1-177f-4bd9-bf38-8f056061dd41', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', 'fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/cf0a16b1-177f-4bd9-bf38-8f056061dd41.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/cf0a16b1-177f-4bd9-bf38-8f056061dd41_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T11:09:00.000Z', '2026-06-13T11:09:00.000Z', 'LIJ7pw~A~AIUrqnixC-o00WBxZoz');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('d3320a22-57a3-4a95-9e8d-9312cc46fc17', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', 'fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/d3320a22-57a3-4a95-9e8d-9312cc46fc17.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/d3320a22-57a3-4a95-9e8d-9312cc46fc17_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T11:22:00.000Z', '2026-06-13T11:22:00.000Z', 'LBIg#|^h00024oIU-okq00~V^%Rk');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('5072a929-7455-4b9a-9d12-3322f7a7fad8', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', 'fb110a2a-cd99-4d38-ab49-0f8f983a2a2e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/5072a929-7455-4b9a-9d12-3322f7a7fad8.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/fb110a2a-cd99-4d38-ab49-0f8f983a2a2e/5072a929-7455-4b9a-9d12-3322f7a7fad8_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T12:24:00.000Z', '2026-06-13T12:24:00.000Z', 'L6K^D=nNQ-.lKS02DhEk0g~U,:-n');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('d8e8bc61-88a7-4e71-919a-b1b3e3ef8eda', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3bb70f25-9599-4d09-a9fc-b2c24e6cb92e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/d8e8bc61-88a7-4e71-919a-b1b3e3ef8eda.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/d8e8bc61-88a7-4e71-919a-b1b3e3ef8eda_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T12:32:00.000Z', '2026-06-13T12:32:00.000Z', 'LBHw[C?H01IAX.X9~AIU%M%Lxa%1');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('324004e6-2fe9-478d-a359-58a172d37464', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3bb70f25-9599-4d09-a9fc-b2c24e6cb92e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/324004e6-2fe9-478d-a359-58a172d37464.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/324004e6-2fe9-478d-a359-58a172d37464_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T12:53:00.000Z', '2026-06-13T12:53:00.000Z', 'LFG*NA^k0M-TM|~B_1Ip-;%LxDNH');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('c12265ea-5fcf-4248-92fa-dbf3a093512e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3bb70f25-9599-4d09-a9fc-b2c24e6cb92e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/c12265ea-5fcf-4248-92fa-dbf3a093512e.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3bb70f25-9599-4d09-a9fc-b2c24e6cb92e/c12265ea-5fcf-4248-92fa-dbf3a093512e_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T12:39:00.000Z', '2026-06-13T12:39:00.000Z', 'LEFE$4IoM|-oj@Na~V%1I=of^%oy');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('b9c99851-13d8-4ab8-bfcc-a6c3f7080646', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '7ff8e58b-72b0-4997-9444-25e63a35aae9', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/7ff8e58b-72b0-4997-9444-25e63a35aae9/b9c99851-13d8-4ab8-bfcc-a6c3f7080646.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/7ff8e58b-72b0-4997-9444-25e63a35aae9/b9c99851-13d8-4ab8-bfcc-a6c3f7080646_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T13:38:00.000Z', '2026-06-13T13:38:00.000Z', 'LHGu2M~B004:0Loe-:fkS~S2$%%1');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('acc418cc-12e5-4af5-beb4-d0228272029c', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '7ff8e58b-72b0-4997-9444-25e63a35aae9', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/7ff8e58b-72b0-4997-9444-25e63a35aae9/acc418cc-12e5-4af5-beb4-d0228272029c.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/7ff8e58b-72b0-4997-9444-25e63a35aae9/acc418cc-12e5-4af5-beb4-d0228272029c_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T13:10:00.000Z', '2026-06-13T13:10:00.000Z', 'LmH_C}~UE29aM{NGkCofR*oexat7');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('85b22950-648c-491a-9b1c-b391a95a434c', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '29d49d24-b78d-4223-a83c-905c15921df0', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/85b22950-648c-491a-9b1c-b391a95a434c.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/85b22950-648c-491a-9b1c-b391a95a434c_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T14:38:00.000Z', '2026-06-13T14:38:00.000Z', 'LgMZgYxtxt%1~pt6ofj[kWWCWXfk');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('7cc44aab-6a34-4510-a794-547b215a4d7f', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '40c19b84-91e0-4c11-9c52-40a6d877f5d7', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/7cc44aab-6a34-4510-a794-547b215a4d7f.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/7cc44aab-6a34-4510-a794-547b215a4d7f_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T14:31:00.000Z', '2026-06-13T14:31:00.000Z', 'LGNl@|~V%g?a.7MxayaeENtlV@Rj');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('66a9788c-679c-4a9a-8dfa-8e17d2909b5f', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '40c19b84-91e0-4c11-9c52-40a6d877f5d7', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/66a9788c-679c-4a9a-8dfa-8e17d2909b5f.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/66a9788c-679c-4a9a-8dfa-8e17d2909b5f_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T15:57:00.000Z', '2026-06-13T15:57:00.000Z', 'LPF#%CoeRkxu~Bof%2t6xut7tRj@');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('8031fb2a-fbd7-411a-85f4-af04932a6ee6', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '40c19b84-91e0-4c11-9c52-40a6d877f5d7', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/8031fb2a-fbd7-411a-85f4-af04932a6ee6.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/40c19b84-91e0-4c11-9c52-40a6d877f5d7/8031fb2a-fbd7-411a-85f4-af04932a6ee6_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T15:11:00.000Z', '2026-06-13T15:11:00.000Z', 'LuJHQ.kBM|oe~Vayj@of%goLj[oe');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('fd71be7e-b864-4d6f-877a-fc8e16060e25', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/fd71be7e-b864-4d6f-877a-fc8e16060e25.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/fd71be7e-b864-4d6f-877a-fc8e16060e25_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T16:19:00.000Z', '2026-06-13T16:19:00.000Z', 'LNFFZ--oR-Nc~pt7xZ%14;t6WBWC');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('91fe29ab-7e70-4161-b4e8-3d597f74976f', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '29d49d24-b78d-4223-a83c-905c15921df0', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/91fe29ab-7e70-4161-b4e8-3d597f74976f.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/91fe29ab-7e70-4161-b4e8-3d597f74976f_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T17:35:00.000Z', '2026-06-13T17:35:00.000Z', 'LwNA6Kxtof%1~pofWBWXE2R*Rjf6');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('20ff0f8b-44fb-453e-8f33-b1b44b49a20c', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/20ff0f8b-44fb-453e-8f33-b1b44b49a20c.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/20ff0f8b-44fb-453e-8f33-b1b44b49a20c_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T17:30:00.000Z', '2026-06-13T17:30:00.000Z', 'L#Lp{ZxabH%1~poff6WXNHR*RjWB');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('6bd79a22-2440-49ec-a12e-5273c3a937c7', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/6bd79a22-2440-49ec-a12e-5273c3a937c7.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/6bd79a22-2440-49ec-a12e-5273c3a937c7_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T17:57:00.000Z', '2026-06-13T17:57:00.000Z', 'LzM%W4nh%2WV~pofa#t7s:kDM{xZ');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('439bbeee-3546-49c5-8d33-406917692b55', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '29d49d24-b78d-4223-a83c-905c15921df0', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/439bbeee-3546-49c5-8d33-406917692b55.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/29d49d24-b78d-4223-a83c-905c15921df0/439bbeee-3546-49c5-8d33-406917692b55_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T18:49:00.000Z', '2026-06-13T18:49:00.000Z', 'L:KdM3WBWBt6~VaeWCfkt7WBa#WV');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('8de21957-ef42-4c45-8230-270e94062d4e', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380', '3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/8de21957-ef42-4c45-8230-270e94062d4e.jpg', 'ed6cf1c7-8d3a-4375-99d0-693e9d19d380/3f8c66d5-087d-4b92-b2b4-cdf5ad842b7b/8de21957-ef42-4c45-8230-270e94062d4e_thumb.jpg', 2400, 3600, 'uploaded',
               '2026-06-13T18:04:00.000Z', '2026-06-13T18:04:00.000Z', 'L%HLI;t6WVof~Va}WBs:-:j[f6of');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('d10be65d-42d2-45db-9c39-69689e518502', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '661036c9-7d31-4652-80d3-0643da55f75d', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/661036c9-7d31-4652-80d3-0643da55f75d/d10be65d-42d2-45db-9c39-69689e518502.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/661036c9-7d31-4652-80d3-0643da55f75d/d10be65d-42d2-45db-9c39-69689e518502_thumb.jpg', 1920, 1280, 'uploaded',
               '2026-10-24T17:01:00.000Z', '2026-10-24T17:01:00.000Z', 'LBECg*_20N_No{s8-:tmJotS-ps.');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('1f357e80-fa70-452c-b6b3-9d6b0372503d', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', 'fbd1289b-83e9-43e6-a3b4-23fa31c4c866', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/fbd1289b-83e9-43e6-a3b4-23fa31c4c866/1f357e80-fa70-452c-b6b3-9d6b0372503d.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/fbd1289b-83e9-43e6-a3b4-23fa31c4c866/1f357e80-fa70-452c-b6b3-9d6b0372503d_thumb.jpg', 1920, 2880, 'uploaded',
               '2026-10-24T17:36:00.000Z', '2026-10-24T17:36:00.000Z', 'L5Dv4Stk03ob00%K~S%05RjY?Hbw');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('c52a700e-dfc6-4efe-b961-1b01fcbc751c', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '6341858b-de93-4fc8-b27a-12ce564cf796', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/6341858b-de93-4fc8-b27a-12ce564cf796/c52a700e-dfc6-4efe-b961-1b01fcbc751c.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/6341858b-de93-4fc8-b27a-12ce564cf796/c52a700e-dfc6-4efe-b961-1b01fcbc751c_thumb.jpg', 2400, 1600, 'uploaded',
               '2026-10-24T18:54:00.000Z', '2026-10-24T18:54:00.000Z', 'L69QBP5900~V1l-QrpNgvKNyyEMx');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('9cb7d96e-6fd8-46a7-8470-19d92a3cc063', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '29d49d24-b78d-4223-a83c-905c15921df0', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/29d49d24-b78d-4223-a83c-905c15921df0/9cb7d96e-6fd8-46a7-8470-19d92a3cc063.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/29d49d24-b78d-4223-a83c-905c15921df0/9cb7d96e-6fd8-46a7-8470-19d92a3cc063_thumb.jpg', 2400, 3000, 'uploaded',
               '2026-10-24T19:23:00.000Z', '2026-10-24T19:23:00.000Z', 'L59jWD-o000L00Io~W^j4TsT_3S$');

insert into public.event_members (event_id, user_id, display_name, role, joined_at)
       values ('cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', 'a12358fc-5afa-41f5-becc-829cbf1dedcf', 'Liam', 'guest', '2026-10-24T11:30:00.000Z');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('d08ff89e-a206-4084-b40b-5fb67bd62902', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', 'a12358fc-5afa-41f5-becc-829cbf1dedcf', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/a12358fc-5afa-41f5-becc-829cbf1dedcf/d08ff89e-a206-4084-b40b-5fb67bd62902.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/a12358fc-5afa-41f5-becc-829cbf1dedcf/d08ff89e-a206-4084-b40b-5fb67bd62902_thumb.jpg', 1920, 2876, 'uploaded',
               '2026-10-24T19:26:00.000Z', '2026-10-24T19:26:00.000Z', 'LFEV+,8{_N4.4T_NR5oz4o9FRjxv');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('8d17383c-5196-4f5b-80d8-590061a53e30', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', 'fbd1289b-83e9-43e6-a3b4-23fa31c4c866', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/fbd1289b-83e9-43e6-a3b4-23fa31c4c866/8d17383c-5196-4f5b-80d8-590061a53e30.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/fbd1289b-83e9-43e6-a3b4-23fa31c4c866/8d17383c-5196-4f5b-80d8-590061a53e30_thumb.jpg', 1920, 2880, 'uploaded',
               '2026-10-24T20:26:00.000Z', '2026-10-24T20:26:00.000Z', 'L8C%Kl?c%#~qrV008_Mx00t7xaD*');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('6d5ee3e9-ddf8-4703-929c-7445ee26b59f', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', 'a12358fc-5afa-41f5-becc-829cbf1dedcf', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/a12358fc-5afa-41f5-becc-829cbf1dedcf/6d5ee3e9-ddf8-4703-929c-7445ee26b59f.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/a12358fc-5afa-41f5-becc-829cbf1dedcf/6d5ee3e9-ddf8-4703-929c-7445ee26b59f_thumb.jpg', 1920, 1320, 'uploaded',
               '2026-10-24T21:35:00.000Z', '2026-10-24T21:35:00.000Z', 'LCDJCg%#9_~W00ni-oIUFwD%MdD%');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('9c114058-87b9-4d68-9ac5-93bb76ffbc90', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '29d49d24-b78d-4223-a83c-905c15921df0', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/29d49d24-b78d-4223-a83c-905c15921df0/9c114058-87b9-4d68-9ac5-93bb76ffbc90.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/29d49d24-b78d-4223-a83c-905c15921df0/9c114058-87b9-4d68-9ac5-93bb76ffbc90_thumb.jpg', 1920, 1273, 'uploaded',
               '2026-10-24T21:56:00.000Z', '2026-10-24T21:56:00.000Z', 'LCEfG}~W9c-;4:9F8_D$5Ao~Rk9G');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('7be21067-3ea1-4141-b5df-a1f9c9c6aa06', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '399a594a-256f-4116-a66f-5b47cb015ea9', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/399a594a-256f-4116-a66f-5b47cb015ea9/7be21067-3ea1-4141-b5df-a1f9c9c6aa06.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/399a594a-256f-4116-a66f-5b47cb015ea9/7be21067-3ea1-4141-b5df-a1f9c9c6aa06_thumb.jpg', 1920, 1280, 'uploaded',
               '2026-10-24T22:26:00.000Z', '2026-10-24T22:26:00.000Z', 'L39HIY4T00?u?bayIUt700RP~qxu');

insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values ('8fb32d1a-08f7-4ae4-87fa-c96f2a62e610', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343', '661036c9-7d31-4652-80d3-0643da55f75d', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/661036c9-7d31-4652-80d3-0643da55f75d/8fb32d1a-08f7-4ae4-87fa-c96f2a62e610.jpg', 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343/661036c9-7d31-4652-80d3-0643da55f75d/8fb32d1a-08f7-4ae4-87fa-c96f2a62e610_thumb.jpg', 1920, 1280, 'uploaded',
               '2026-10-24T23:19:00.000Z', '2026-10-24T23:19:00.000Z', 'LEA,Ukxa57$*~Vj[RjkCEMNH%1ay');

update public.event_members m set shots_taken = (select count(*) from public.photos p where p.event_id = m.event_id and p.user_id = m.user_id)
       where m.event_id = 'cac9d5bf-bd01-4fc6-97f9-d4bc9f0cb343';

commit;
