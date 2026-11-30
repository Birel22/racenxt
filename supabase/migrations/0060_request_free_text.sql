-- championship requests: one free-text box; a website is optional
alter table public.championship_requests alter column website_url drop not null;
alter table public.championship_requests drop constraint if exists championship_requests_website_url_check;
alter table public.championship_requests add constraint championship_requests_website_url_check check (website_url is null or website_url ~* '^https?://[^ ]+\.[^ ]+');
