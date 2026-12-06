# CLAUDE.md

Rules for any Claude session working on this repo (whatsthelink, ex-Racenxt).

## Coding guidelines

From Andrej Karpathy's guidelines (github.com/forrestchang/andrej-karpathy-skills, MIT licence). They bias toward caution over speed; for trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

## This project

- Louis (the owner) is not a developer: explain things simply, in plain words.
- Designs always high-end and modern. Use full championship names; never invent short names.
- Race dates and schedules only from the championship's own official website.
- Never put keys or secrets in chat or in the repo (they live in Supabase). Stripe stays in test mode until Louis says otherwise.
- The site is served by GitHub Pages from /docs. Before every push run `python3 tools/stamp.py`: each script/style link gets ?v=<hash of that file>, so visitors only re-download files that changed. Don't bump all versions by hand.
- If a push is rejected, the "Link previews" bot has committed: fetch, rebase onto origin/main, push again. On conflicts in docs/<slug>/index.html, keep the bot's version.
- Edge functions (agent, billing, ics, results…) are deployed as small stubs importing the file from GitHub at a pinned commit, verify_jwt off. To update: push, then redeploy the stub with the new commit hash.
- Database changes: a numbered file in supabase/migrations.
- When adding a championship, add every round of the season in progress, past ones too (no timetable search for past rounds); a season that is completely over is left out.
- Results come only from official places, best first: (1) the official timing provider's result files / PDFs (Al Kamel, WSK…), free and exact; (2) an exact reader we built for an official site (formula1.com, fiaformula2/3.com); (3) the championship's own official results page, read for free when it is a table or PDF, by AI (paid) only when that fails. Never news, Wikipedia, fan or stats sites. A new place is always tested on a past race and approved in the Review queue.
