# Product Marketing Context

**Document version:** v2
**Last updated:** 2026-12-01

> Written from the app's code and copy and from Louis's decisions and corrections. **[to confirm]** = still a guess; **[to fill]** = nothing known yet.

## Product Overview
**One-liner:** Add your championships once; your race dates, schedules and where to watch stay up to date automatically, all in one place, at one link.
**The core:** automation. The driver adds the championships they race; everything else is kept up to date automatically and in one place: event dates (calendar), session schedules, and where to watch (official stream and live timing). Race results are coming soon.
**What it does:** An athlete signs up, picks the championships they race in, and gets a public page (their "Race Hub") at a single link. Calendars, session timetables and where-to-watch links are filled and updated automatically from official sources all season; the athlete only adds their car, team, number, photo, sponsors and any personal events. Fans open the link anywhere, with no app or account, and can add sessions to their own calendar.
**Product category:** Athlete fan page / link-in-bio for motorsport, built around automation (how people search: "link in bio for racing drivers", "race calendar page", "driver website") **[to confirm]**
**Scope:** Racing only for now (cars, single-seaters, karting, motorbikes); the goal is to open it to more sports later.
**Product type:** Web app (mobile-first), App Store / Play Store apps planned; subscription SaaS.
**Business model:** Free to create a profile; Standard plan USD 9.90/month with a 12-month commitment, paid on Stripe. Until subscribed, fans see "This page isn't active yet". A requested championship is free until it's live on the page. A Pro tier may come later.

## Target Audience
**Target users:** Any racing driver or rider who races in a championship, at any level (not only pro or semi-pro): karting, junior single-seaters, sportscars, motorbikes, one championship or several. Also their managers, who run several athletes' profiles.
**Championships covered:** Any championship. 22 already in the app on 1 Dec 2026, from F1, WEC, IMSA, Le Mans and MotoGP to F4 and WSK karting series; any other one is added within 24 hours of a request (it needs an official site publishing its calendar).
**Primary use case:** Give fans, partners, family and friends one always-correct place to see where and when the athlete races, and how to watch.
**Jobs to be done:**
- "Tell my fans and sponsors where I race next, without me updating anything."
- "Have one link for my bio that looks premium and is always right."
- "Show partners my car, team, races and sponsors in one place."
- "No maintenance: save me the time I spend keeping my schedule up to date."
**Use cases:**
- Link in Instagram bio / Story link sticker before a race weekend
- Sending sponsors and partners the season overview
- Family and friends checking session times in their own time zone
- Drivers racing in two or more championships with overlapping calendars

## Problems & Pain Points
**Core problem:** An athlete's season is scattered across several championship websites, each with its own calendar, timetables published late, times in different time zones, and different streaming services. Fans keep asking "when do you race / where can I watch?"
**Why alternatives fall short:**
- Link-in-bio tools (Linktree etc.) are static: someone has to type and update every date and time.
- Personal websites are expensive to build and go out of date.
- Championship apps cover one series, not one athlete across several.
- Instagram posts get buried and can't hold a timetable.
**What it costs them:** Hours re-posting schedules, wrong times shared, fans missing races, sponsors getting less visibility.
**Emotional tension:** Looking unprofessional with outdated info; feeling guilty that fans and family can't follow.

## Competitive Landscape
**Direct:** [to fill — any racing-specific athlete page tools]
**Secondary:** Linktree / Beacons / Koji-style link-in-bio pages — fall short because everything is manual and nothing is race-aware (no timetables, time zones or where to watch).
**Secondary:** A personal website (Squarespace, Wix, agency-built) — falls short because it's costly and someone must keep the calendar updated.
**Indirect:** Championship apps and websites (WEC app, IMSA app, F1 app) — cover one series, not the athlete's whole season.
**Indirect:** Posting the schedule on Instagram Stories every weekend — manual, temporary, easy to miss.

## Differentiation
**Key differentiators:**
- Automation first: calendars, schedules and where to watch (stream and live timing) filled and kept up to date automatically from official sources (an AI agent checks, a human approves); results coming soon
- Any championship: request it and it's added within 24 hours
- All championships an athlete races in, merged on one page, in each fan's own time zone
- Fans need no app or account; sessions can be added to their calendar
- Premium design built by a racing driver (it started as Louis Delétraz's own Race Hub)
- Classes handled (an IMSA GTP driver only sees GTP sessions)
**How we do it differently:** The athlete picks championships; the platform does the rest. Official timetables are never editable by the athlete, so they stay correct; athletes can add their own times and links on top.
**Why that's better:** Always right, zero upkeep, looks like a pro team's page.
**Why customers choose us:** "It updates itself." It's easy, looks professional, and fans love it.

## Objections
| Objection | Response |
|-----------|----------|
| "I already have a Linktree." | Keep your social links; What's The Link adds what Linktree can't: your race calendar and live timetables, updated for you. |
| "Why pay $9.90/month?" | It replaces hours of posting and a website that goes out of date; less than one set of tyres a year. |
| "My championship isn't there." | Request it: added within 24 hours, and nothing to pay until it's live on your page. |
| "12-month commitment?" | A season-long plan, billed monthly. |

**Anti-persona:** Fans (no fan accounts in V1); championships and teams (later, possibly "verified" pages); casual track-day drivers with no championship calendar. **[to confirm]**

## Switching Dynamics
**Push:** Tired of updating schedules by hand; fans and sponsors asking the same questions every weekend.
**Pull:** A premium page that keeps itself up to date; one link for everything.
**Habit:** Posting the schedule on Instagram each weekend; an existing Linktree.
**Anxiety:** Will the times be right? Will my championship be covered? Is it worth a monthly fee?

## Customer Language
**How they describe the problem:**
- [to fill — collect real quotes from drivers]
**How they describe us:**
- [to fill]
**Words to use:** Race Hub, your season, one link, updated automatically, timetables, where to watch, fans, partners
**Words to avoid:** "platform" for the athlete's page, "website builder", "social network" **[to confirm]**
**Glossary:**
| Term | Meaning |
|------|---------|
| Race Hub | An athlete's public page (e.g. "LOUIS RACE HUB") |
| Your season | The championships an athlete races this year |
| Where to watch | Official stream, TV broadcasters, and the race's own broadcast link |
| Request it | Asking for a championship not yet in the app (added within 24 hours) |

## Brand Voice
| Attribute | Means | Doesn't mean | Example line |
|-----------|-------|--------------|--------------|
| Simple | Short, plain sentences | Childish | "Your page link. Copy it in one tap for your bio, or to share." |
| Premium | Calm, confident, polished | Luxury clichés | "Calendars and interactive timetables, updated automatically all season" |
| Reassuring | Says what happens and what it costs | Over-promising | "Free until your requested championship is live on your page. Nothing is charged before." |
| Racing-native | Speaks the paddock's language | Jargon nobody outside a team knows | "Your car, team and races: one link to share with partners, fans, family and friends" |

**Tone by context:**
- Support: direct, fixes first **[to confirm]**
- Launch: proud, driver-built **[to confirm]**
- Errors: say what to do next ("Your last payment didn't go through. Update your card to keep your page.")
- Sales: the athlete's benefit, not the tech
- Social: [to fill]
**Terms we own:** Race Hub; "Everything in one place"
**Never use (and why):** [to fill]

## Proof Points
**Metrics:** [to fill]
**Customers:** Louis Delétraz (Cadillac / IMSA, Le Mans class winner) uses it for his own Race Hub. **[to confirm other athletes]**
**Testimonials:**
> [to fill]
**Value themes:**
| Theme | Proof |
|-------|-------|
| Always up to date | AI agent checks official sites (monthly calendars, weekly timetables), human review before fans see it |
| Built by a driver | Started as Louis Delétraz's own page |
| Any championship, one page | 22 championships in the app, any other added within 24 hours on request |

## Goals
**Business goal:** Paying athletes first; then fans and championships (verified championship pages as a possible revenue line).
**Conversion action:** Sign up → create the page → subscribe (Standard) after the tutorial.
**Current metrics:** [to fill]

## Learnings
*Decisions and tested lessons. Newest first. Keep it to about 20 active entries.*
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| | | | | |

## Changelog
*Newest first. One line per revision: what changed and why.*
- v2 (2026-12-01) — Louis's corrections: automation is the core (dates, schedules, stream and live timing; results soon); any championship covered on request; target is any championship racer, not only pros; added "no maintenance, saves time" job; confirmed costs, emotions, why-us and objections; racing now, more sports later.
- v1 (2026-12-01) — Initial context, drafted from the app and Louis's decisions.
