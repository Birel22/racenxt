-- Rally: two people share the car. The athlete says whether they are the driver or the co-driver;
-- the name typed next to it is the other member of the crew.
alter table public.entries add column if not exists crew_role text check (crew_role in ('driver', 'co_driver'));
