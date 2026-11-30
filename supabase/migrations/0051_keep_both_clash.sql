-- Clashes (30 Nov 2026): two of an athlete's races on the same weekend. In the editor the athlete picks one
-- (the other is hidden from fans: hidden = true) or keeps both (keep_both = true on both: no clash badge any more).
alter table public.event_overrides add column if not exists keep_both boolean not null default false;
