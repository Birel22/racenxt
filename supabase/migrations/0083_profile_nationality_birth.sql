-- Sign-up "About you": nationality (ISO country code) and date of birth for drivers,
-- country and founding year for teams. Shown later in the driver info popup on fan pages.
alter table public.profiles
  add column if not exists nationality text check (nationality is null or nationality ~ '^[A-Z]{2}$'),
  add column if not exists birth_date date check (birth_date is null or (birth_date > '1900-01-01' and birth_date < '2100-01-01')),
  add column if not exists founded_year smallint check (founded_year is null or founded_year between 1880 and 2100);
