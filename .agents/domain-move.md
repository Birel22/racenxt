# Domain move checklist

**Status (8 Dec 2026):** moved to whatsthelink.app. DNS on Cloudflare (DNS only, grey cloud) → GitHub Pages; code switched. Old links on louisdeletraz.app dropped on purpose (only test profiles). Still to do: Supabase Auth URLs, Stripe website/portal, Resend email, Search Console.

The site currently runs on louisdeletraz.app. That is NOT the final domain.
When the real domain is chosen, everything below must be redone. Don't do more
SEO work tied to the address until then.

## In the code (search the repo for `louisdeletraz.app` to catch anything new)
- docs/CNAME: the GitHub Pages domain
- docs/index.html: canonical, og:url, og:image, twitter:image, the app structured data (url)
- docs/sitemap.xml: every URL
- docs/robots.txt: the Sitemap line
- docs/404.html: the whatsthelink link next to the language button and "Get your own Race Hub" in the footer
- docs/rnx-data.js: comments and the "Open an athlete's page" example
- docs/admin/index.html: the help text "louisdeletraz.app/…" for the page address
- tools/previews.py: the SITE default (or set RNX_SITE in the workflow)
- supabase/functions/billing/index.ts: RETURN_HOSTS and the fallback return URL, then redeploy the function
- The generated page previews (docs/<slug>/index.html): rebuild them after the change

## Outside the code
- Email (Resend), to do once the real domain is connected: create a free Resend account, add the domain
  there and paste the DNS lines it gives into the domain's settings, choose the sender (e.g. invites@<domain>),
  then put the Resend API key in Supabase secrets (never in chat or the repo). Then build: collaborator
  invite emails (Account → People → Invite, Editor = full access to the page) and the
  "Your championship is live" email.
- DNS for the new domain, pointing at GitHub Pages; turn on HTTPS in the repo's Pages settings
- Supabase Auth: Site URL and redirect URLs (sign-in emails and links)
- Stripe: checkout success and cancel URLs, customer portal return URL, business website on the account
- Calendar subscription links (ics) already saved by fans: keep the old domain working, or redirect it
- Google Search Console: add the new domain, submit the sitemap, use Change of Address if the old one was indexed
- Social bios, Instagram link stickers and anything already shared that uses the old address
- The share image og.jpg: no address in it, so it can stay as it is

## Decide when it happens
- Does louisdeletraz.app stay as Louis's own page and redirect to the new domain, or keep both?
- 301 redirects from old addresses so no shared link breaks
