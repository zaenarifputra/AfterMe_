-- ============================================================
-- AfterMe - Supabase Database Schema
-- Jalankan file ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. BUSINESSES
create table if not exists businesses (
  id text primary key,
  slug text unique,
  slug_change_count integer default 0,
  last_slug_changed_at timestamptz,
  name text not null,
  description text,
  image_url text,
  images jsonb default '[]',
  video_url text,
  category text,
  opening_hours text,
  current_number integer default 0,
  total_waiting integer default 0,
  avg_wait_time_per_person integer default 10,
  how_it_works jsonb default '[]',
  key_differentiators jsonb default '[]',
  features jsonb default '[]',
  is_open boolean default true,
  visit_notes text,
  address text,
  notification_settings jsonb default '{"enabled": true, "minutesBefore": 60, "messageTemplate": "Reminder: Your appointment at {business} is at {time}."}',
  created_at timestamptz default now()
);

-- 2. SERVICES
create table if not exists services (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  name text not null,
  price numeric default 0,
  duration integer default 30,
  description text,
  instructions text,
  created_at timestamptz default now()
);

-- 3. REVIEWS
create table if not exists reviews (
  id text primary key,
  service_id text references services(id) on delete cascade,
  user_id text not null,
  user_name text not null,
  rating integer check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz default now()
);

-- 4. USERS
create table if not exists users (
  id text primary key,
  name text not null,
  email text unique not null,
  password_hash text,
  password_updated_at timestamptz,
  role text default 'user' check (role in ('user', 'owner')),
  created_at timestamptz default now()
);

alter table users add column if not exists password_hash text;
alter table users add column if not exists password_updated_at timestamptz;
alter table users add column if not exists role text default 'user' check (role in ('user', 'owner'));
alter table businesses add column if not exists owner_id text references users(id) on delete set null;
alter table businesses add column if not exists slug text unique;
alter table businesses add column if not exists slug_change_count integer default 0;
alter table businesses add column if not exists last_slug_changed_at timestamptz;
create unique index if not exists businesses_slug_unique_idx on businesses (slug) where slug is not null;

-- 4a. USER PREFERENCES
create table if not exists user_preferences (
  user_id text primary key references users(id) on delete cascade,
  push_enabled boolean default true,
  email_enabled boolean default true,
  location_enabled boolean default true,
  public_profile boolean default false,
  autoplay_video boolean default true,
  theme text default 'system' check (theme in ('light','dark','system')),
  locale text default 'en' check (locale in ('en','id')),
  updated_at timestamptz default now()
);

-- 4b. USER FAVORITES
create table if not exists user_favorites (
  user_id text not null references users(id) on delete cascade,
  business_id text not null references businesses(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, business_id)
);

-- 4c. PAYMENT TRANSACTIONS
create table if not exists payment_transactions (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  owner_id text references users(id) on delete set null,
  plan_id text not null check (plan_id in ('growth','pro')),
  amount integer not null,
  currency text default 'IDR',
  status text not null default 'pending',
  payment_provider text default 'midtrans',
  payment_type text,
  transaction_time timestamptz,
  fraud_status text,
  snap_token text,
  snap_redirect_url text,
  raw_response jsonb default '{}',
  raw_notification jsonb default '{}',
  settled_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists payment_transactions_business_idx on payment_transactions(business_id);
create index if not exists payment_transactions_owner_idx on payment_transactions(owner_id);

-- 5. QUEUES
create table if not exists queues (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  user_id text not null,
  user_name text not null,
  services jsonb default '[]',
  service_notes jsonb default '{}',
  queue_number integer not null,
  status text default 'waiting' check (status in ('waiting','calling','ongoing','completed','cancelled')),
  called_at timestamptz,
  created_at timestamptz default now()
);

alter table queues add column if not exists called_at timestamptz;

-- 6. APPOINTMENTS
create table if not exists appointments (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  user_id text not null,
  user_name text not null,
  services jsonb default '[]',
  service_notes jsonb default '{}',
  date text not null,
  time text not null,
  status text default 'booked' check (status in ('booked','completed','cancelled')),
  created_at timestamptz default now()
);

-- 7. MESSAGES
create table if not exists messages (
  id text primary key,
  user_id text not null,
  business_id text references businesses(id) on delete cascade,
  sender text check (sender in ('user','business')),
  text text not null,
  type text default 'chat' check (type in ('chat','notification')),
  related_id text,
  read boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- SEED DATA - 8 Businesses
-- ============================================================

insert into businesses (id, name, description, image_url, images, video_url, category, opening_hours, current_number, total_waiting, avg_wait_time_per_person, how_it_works, key_differentiators, features, is_open, visit_notes, address) values
(
  'b_barber', 'Golden Barbershop',
  'A classic barbershop experience tailored for the modern man. Enjoy a premium haircut, a hot towel shave, and a relaxing atmosphere.',
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80',
  '["https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&q=80","https://images.unsplash.com/photo-1582236814631-c4ea9aa24e13?w=800&q=80","https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=800&q=80","https://images.unsplash.com/photo-1512496225686-218dc3ee05ac?w=800&q=80","https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&q=80"]',
  '', 'Lifestyle', '09:00 - 19:00', 5, 3, 20,
  '["Book your slot via the AfterMe app.","Arrive at the shop and relax in our lounge.","A barber will call you when your chair is ready."]',
  '["Experienced master barbers.","Complimentary beverage with every service.","Premium grooming products."]',
  '[{"icon":"Wifi","label":"Free Wifi"},{"icon":"Coffee","label":"Complimentary Drinks"},{"icon":"Scissors","label":"Premium Products"}]',
  true, 'Please arrive 5 minutes early. We recommend washing your hair before the visit.',
  '123 Main Street, Suite 4B, City Center'
),
(
  'b1', 'The Apple Store',
  'Experience the intersection of innovation and support. Our flagship location offers expert technical guidance at the Genius Bar, hands-on product discovery with specialists, and personalized setup for all your devices.',
  'https://images.unsplash.com/photo-1542744094-24638eff58bb?w=800&q=80',
  '["https://images.unsplash.com/photo-1588702545922-db809f30b91e?w=800&q=80","https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80","https://images.unsplash.com/photo-1555774698-0b77e0d5fac6?w=800&q=80","https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800&q=80"]',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'Services', '10:00 - 21:00', 15, 8, 10,
  '["Check in via the AfterMe app or at the store entrance.","Our specialists will review your needs and assign the best technician.","Receive real-time notifications when your spot is approaching.","Head to the designated counter for a personalized session."]',
  '["Certified Apple Specialists and Technicians.","Authentic Apple parts and sophisticated diagnostic tools.","Seamless integration with your Apple ID and existing ecosystem."]',
  '[{"icon":"Wifi","label":"Free Wifi"},{"icon":"Accessibility","label":"Fully Accessible"},{"icon":"ShieldCheck","label":"Warranty Support"},{"icon":"Leaf","label":"Eco Friendly"}]',
  true, 'We recommend arriving 5 minutes before your time slot.',
  'Apple Fifth Avenue, 767 5th Ave, New York, NY 10153'
),
(
  'b2', 'Blue Bottle Coffee',
  'A sanctuary for coffee enthusiasts dedicated to the art of the perfect brew. We source the finest beans globally and roast them in small batches to preserve their unique flavor profiles.',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',
  '["https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=800&q=80","https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&q=80","https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=800&q=80","https://images.unsplash.com/photo-1445116572660-236099ac4631?w=800&q=80"]',
  null, 'Food', '07:00 - 19:00', 42, 12, 4,
  '["Select your favorite beans and brewing method.","Watch our baristas meticulously prepare your cup.","Enjoy your coffee in our minimalist, serene seating area."]',
  '["Small-batch roasting for peak freshness.","Precision brewing techniques for distinct flavor clarity.","Exceptional hospitality and a focused aesthetic environment."]',
  '[{"icon":"Coffee","label":"Fresh Roast"},{"icon":"Wind","label":"Outdoor Seating"},{"icon":"Zap","label":"Fast Pick-up"},{"icon":"Wifi","label":"Free Wifi"}]',
  true, 'Our busiest hours are typically between 8 AM and 10 AM.',
  'Blue Bottle Coffee, 300 W 46th St, New York, NY 10036'
),
(
  'b3', 'Aesop Skincare',
  'Established in Melbourne in 1987, Aesop offers sophisticated skin, hair, and body care formulations created with meticulous attention to detail.',
  'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=800&q=80',
  '["https://images.unsplash.com/photo-1556228720-192a6af4e86e?w=800&q=80","https://images.unsplash.com/photo-1571781526291-c477ebfd024b?w=800&q=80","https://images.unsplash.com/photo-1556228578-831e33abf4e6?w=800&q=80","https://images.unsplash.com/photo-1615397323632-159e13b82141?w=800&q=80"]',
  null, 'Health', '11:00 - 20:00', 5, 3, 15,
  '["Begin with a brief aromatic sensory journey.","Discuss your skincare routines and concerns with our specialists.","Experience our formulations through a personalized guided trial.","Receive a curated selection of samples to test at home."]',
  '["Meticulously crafted formulations with plant-based ingredients.","Dedicated one-on-one consultation in award-winning architectural spaces.","A unique focus on sensory pleasure and efficacy."]',
  '[{"icon":"Sparkles","label":"Sensory Trial"},{"icon":"Gem","label":"Luxury Space"},{"icon":"Heart","label":"Vegan Friendly"}]',
  true, 'Consultations are most relaxed during weekday afternoons.',
  'Aesop, 1070 Madison Ave, New York, NY 10028'
),
(
  'b4', 'Auto Fix Plus',
  'Expert automotive repair and maintenance services you can trust. Our facility is equipped with state-of-the-art diagnostic tools, and our ASE-certified mechanics treat every car like it is their own.',
  'https://images.unsplash.com/photo-1530906358829-e84b2769121f?w=800&q=80',
  '["https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=800&q=80","https://images.unsplash.com/photo-1503376766461-1b91ebde7ced?w=800&q=80","https://images.unsplash.com/photo-1486495570076-2e5f5f4b2326?w=800&q=80","https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80"]',
  null, 'Automotive', '08:00 - 18:00', 12, 3, 45,
  '["Drop your car off and hand keys to the service advisor.","We run a full digital inspection and provide an itemized quote.","Approve repairs right from your phone.","Relax in our lounge or take a complimentary loaner vehicle."]',
  '["ASE-Certified Master Mechanics.","Transparent digital vehicle inspections with photos.","24-month/24,000-mile nationwide warranty on all repairs."]',
  '[{"icon":"Wifi","label":"Free Wifi"},{"icon":"Coffee","label":"Free Coffee"},{"icon":"ShieldCheck","label":"Warranty"},{"icon":"Accessibility","label":"Waiting Lounge"}]',
  true, 'Please ensure you bring your vehicle registration and insurance.',
  'Corner Ave & 3rd St, City Center'
),
(
  'b5', 'ZARA Flagship',
  'Experience the latest fashion trends for men, women, and kids in our newly renovated multi-story flagship location.',
  'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80',
  '["https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&q=80","https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80","https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80","https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80"]',
  null, 'Fashion', '10:00 - 22:00', 56, 5, 5,
  '["Browse our latest collections across 3 vast floors.","Use the app to reserve a fitting room once you have your items.","A stylist will guide you to a cleaned, spacious room.","Check out effortlessly using our self-service kiosks or mobile checkout."]',
  '["Exclusive capsule collections only available at flagship locations.","Interactive mirrors in VIP fitting rooms.","On-site tailoring and alterations."]',
  '[{"icon":"Sparkles","label":"Personal Styling"},{"icon":"Accessibility","label":"Spacious Rooms"},{"icon":"Zap","label":"Self Checkout"}]',
  true, 'Fitting room queues can be long on weekends.',
  '5th Avenue Mall, Ground Floor'
),
(
  'b6', 'Anytime Fitness Premium',
  'Experience fitness on your terms at our 24/7 premium facility. We boast top-of-the-line cardio equipment, an extensive free weight area, functional training zones, and elite personal trainers.',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',
  '["https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&q=80","https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80","https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&q=80","https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800&q=80"]',
  null, 'Lifestyle', '00:00 - 23:59', 8, 2, 10,
  '["Use your secure fob to enter at any hour.","Check in via the app for classes or training sessions.","Follow your trainer or enjoy the facility independently.","Refresh in our premium locker rooms equipped with private showers."]',
  '["True 24/7/365 access globally.","State-of-the-art Echelon and Hammer Strength equipment.","Highly certified personal trainers specializing in various disciplines."]',
  '[{"icon":"Heart","label":"Heart Rate Tech"},{"icon":"Zap","label":"Smoothie Bar"},{"icon":"ShieldCheck","label":"24/7 Security"}]',
  true, 'Staffed hours for tours and sign-ups are 9 AM - 7 PM.',
  '100 Fitness Blvd, Core City'
),
(
  'b7', 'Sony Style Center',
  'Immerse yourself in the extraordinary world of Sony entertainment. Our interactive showroom allows you to experience the breathtaking clarity of Bravia OLED TVs, the raw power of PlayStation 5.',
  'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=800&q=80',
  '["https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800&q=80","https://images.unsplash.com/photo-1558227691-41ea78d1f631?w=800&q=80","https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80","https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&q=80"]',
  null, 'Entertainment', '10:00 - 20:00', 22, 4, 10,
  '["Check in via the app to reserve a spot in our specialized demo rooms.","Explore the open floor hands-on while you wait.","A Product Specialist will guide your dedicated demo session.","Purchase directly from the showroom floor or arrange home delivery."]',
  '["Dedicated acoustic sound rooms for pure audio testing.","Full living room mockups equipped with smart home tech.","Exclusive pre-release hands-on gaming sessions."]',
  '[{"icon":"Wifi","label":"Gigabit Wifi"},{"icon":"Accessibility","label":"Wheelchair Friendly"},{"icon":"Zap","label":"Charging Stations"}]',
  true, 'Weekend demo slots fill up fast. We highly recommend booking in advance.',
  'Innovation Park, Block A'
)
on conflict (id) do nothing;

-- ============================================================
-- SEED SERVICES
-- ============================================================

insert into services (id, business_id, name, price, duration, description, instructions) values
-- Golden Barbershop
('s_bb_1','b_barber','Classic Haircut',35,30,'A traditional men''s haircut tailored to your preferences, finished with a straight razor neck shave.','Please communicate any specific style preferences to your barber.'),
('s_bb_2','b_barber','Hot Towel Shave',25,20,'Experience a traditional hot towel, straight razor shave with premium shaving cream and aftershave.','Relax and enjoy.'),
('s_bb_3','b_barber','Haircut & Beard Trim',50,45,'Complete grooming package. Classic haircut combined with a precise beard shaping and trim.','Let us know how much length you want to keep on your beard.'),
-- Apple Store
('s1','b1','Genius Bar Support',0,20,'Personalized technical support for hardware and software issues provided by certified Apple technicians.','Please bring your device and ensure it is backed up before your appointment.'),
('s2','b1','Product Setup',0,15,'New device configuration including account migration, email setup, and essential app installation.','Have your Apple ID and passwords ready for a smooth setup.'),
('s3','b1','Personal Shopping',0,30,'One-on-one session with a Specialist to find the perfect products for your lifestyle or business.','Check in with a specialist upon arrival at the store.'),
('s1_4','b1','Screen Replacement',199,90,'Complete screen assembly replacement using genuine parts.','Device will be erased during repair. Backup is mandatory.'),
('s1_5','b1','Battery Replacement',89,45,'Install a new battery to restore maximum performance and capacity.','Ensure charge level is below 30% if possible before arrival.'),
-- Blue Bottle Coffee
('s4','b2','Pourover Coffee',6,5,'Hand-poured extraction for optimal clarity and vibrant flavor notes.',null),
('s5','b2','Espresso Drinks',5,3,'Precisely pulled shots combined with silky, velvet-textured microfoam.',null),
('s6','b2','Pastries',4,2,'Artisanal baked goods delivered fresh every morning from local partner kitchens.',null),
('s2_4','b2','Cold Brew',5.5,2,'Slow-steeped over 12 hours for a exceptionally smooth, naturally sweet profile.',null),
('s2_5','b2','Coffee Bean Retail',22,2,'Purchase a 12oz bag of our signature blends or single origin beans.',null),
-- Aesop
('s7','b3','Skin Consultation',0,20,'An in-depth analysis of your skin concerns followed by a curated regimen selection.',null),
('s8','b3','Hand Massage',15,15,'A restorative treatment using our signature aromatique hand balms and oils.',null),
('s3_3','b3','Custom Fragrance Pairing',0,15,'Discover your signature scent through a guided exploration of our Eau de Parfum range.',null),
('s3_4','b3','Express Facial',45,30,'A revitalizing 30-minute facial using products specifically tailored to your skin type.',null),
('s3_5','b3','Gift Curating',0,20,'Work with a consultant to build a beautifully packaged, bespoke gift set.',null),
-- Auto Fix Plus
('s9','b4','Full Synthetic Oil Change',89,30,'Includes up to 5 quarts of premium synthetic oil and a new filter.',null),
('s4_2','b4','Brake Pad Replacement (Front)',150,60,'Install premium ceramic brake pads and resurface rotors.',null),
('s4_3','b4','Check Engine Diagnostics',99,45,'Comprehensive computer scan and mechanical inspection to identify issues.',null),
('s4_4','b4','Tire Rotation & Balance',40,30,'Rotate all four tires and balance to ensure even wear and smooth driving.',null),
('s4_5','b4','AC Recharge',129,60,'Evacuate old refrigerant, test for leaks, and recharge the system.',null),
-- ZARA
('s10','b5','Fitting Room Reservation',0,25,'Skip the physical line and reserve a standard fitting room.','Wait for the notification before bringing your items to the fitting room entrance.'),
('s5_2','b5','Personal Styling Session',0,45,'One-on-one session with a Zara stylist to build a seasonal wardrobe.','Available on the 3rd floor styling lounge.'),
('s5_3','b5','Garment Alterations',15,20,'Express hemming and minor adjustments to ensure the perfect fit.','Garments must be purchased in-store today.'),
('s5_4','b5','Online Order Pickup',0,5,'Pick up your zara.com order directly from our automated tower.','Have your QR code ready at the scanner.'),
('s5_5','b5','Wardrobe Refresh Consultation',50,60,'A comprehensive session focusing on transitioning your wardrobe pieces.','Fee is waived with a purchase over $200.'),
-- Anytime Fitness
('s11','b6','1-on-1 PT Session',80,60,'Intense, customized 60-minute personal training session.','Meet your trainer by the turf zone.'),
('s6_2','b6','Fitness Assessment',0,30,'Body composition scan, mobility test, and goal setting.','Do not eat heavily 2 hours prior.'),
('s6_3','b6','Group HIIT Class',20,45,'High intensity interval training led by top instructors.','Bring a water bottle and towel.'),
('s6_4','b6','Yoga Recovery',15,50,'Vinyasa flow focused on active recovery and stretching.','Mats are provided. Barefoot class.'),
('s6_5','b6','Nutrition Consultation',65,45,'Build a sustainable meal plan with our registered dietitians.','Bring a log of your last 3 days of eating.'),
-- Sony
('s7_1','b7','Bravia Home Theater Demo',0,20,'Experience the cinematic quality of OLED paired with Dolby Atmos soundbars.','Located in Demo Room 1.'),
('s7_2','b7','PlayStation 5 Trial',0,15,'Hands-on gameplay with the newest releases and the DualSense controller.','Wait by the Gaming Zone.'),
('s7_3','b7','Alpha Camera Masterclass',30,45,'Learn advanced settings and techniques for your Sony mirrorless camera.','Bring your camera and lenses.'),
('s7_4','b7','Headphone Fitting & Audit',0,15,'Test the XM5 and other premium headphones with your own device.','Please make sure your phone has bluetooth enabled.'),
('s7_5','b7','Tech Ecosystem Consult',0,30,'Learn how to perfectly integrate your TV, sound system, and console.','Speak with our Home Integration Expert.')
on conflict (id) do nothing;

-- ============================================================
-- SEED REVIEWS
-- ============================================================

insert into reviews (id, service_id, user_id, user_name, rating, comment) values
('r_bb_1','s_bb_1','u1','John',5,'Best fade in town.'),
('r1','s1','u1','Alice',5,'Great service!'),
('r2','s1','u2','Bob',4,'Very helpful.'),
('r3','s2','u3','Charlie',5,'Set up my new iPhone quickly.'),
('r4','s1_4','u4','Diana',3,'A bit expensive but good.'),
('r5','s1_4','u5','Eve',4,'Looks brand new.'),
('r6','s4','u1','Frank',5,'Best pourover in town.'),
('r7','s4','u2','Grace',5,'Phenomenal.'),
('r8','s5','u3','Hank',4,'Good but sometimes a long wait.'),
('r9','s2_4','u4','Ivy',5,'So smooth!')
on conflict (id) do nothing;

update businesses
set slug = lower(regexp_replace(regexp_replace(id, '^b_', ''), '[^a-zA-Z0-9]+', '-', 'g'))
where slug is null;

update businesses
set slug_change_count = 0
where slug_change_count is null;
