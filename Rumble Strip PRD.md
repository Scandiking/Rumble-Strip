# Rumble Strip PRD

29\. des. 2026 · @Scandiking

## Problem and goal

YouTube eats time through 30-second hopping. Ad-blocker filters have not kept Shorts away. Rumble Strip removes Shorts and puts a content-aware gate in front of every other video.

Proposed success test after two weeks: no Shorts watched, extension still enabled, fewer than 1 in 10 verdicts wrong.

## Scope

| In v1 | Not in v1 |
| --- | --- |
| Waterfox extension on Windows 11 | Classifying videos on other sites |
| Local classification with Ollama, 8 GB VRAM | Cloud APIs |
| Shorts, sidebar, end screens and autoplay removed | Phone (Android Defang’s territory) |
| Block screen, intent gate, daily budget | System-wide Windows app |
| Channel allow and block lists | Tamper-proofing |

## Behaviour

The video stays paused until it has a verdict. Sorting is by what the video gives the viewer: its subject, not its format or channel. Never by political side.

| Verdict | Examples | What happens |
| --- | --- | --- |
| Allow | How-to, courses and lectures, documentaries | Plays normally |
| Block | Brainrot, gossip, drama, feuds, conspiracies, reactions, gaming, money challenges | Modal: “This is filler.” and a line, both editable |
| Middle | News, popular science, productivity systems, style, self-help, podcasts and commentary on real subjects (health, science, politics), unsure | Type a reason, then spend from a 20 min daily budget |

- The allow and block lists override the model.
- Trusted channels play without a gate, unless the model blocks the video. An episode on food plays, one on a feud does not.
- Music (songs, mixes, mashups) only needs “Slide to listen”: no reason and no budget.
- News is Middle on purpose. It is rarely useful, and what truly matters reaches you through people.
- Useful podcasts are Middle, not Allow. They are long and work just as well as audio elsewhere.
- Talks about a real subject show a hint to listen on a walk or at the gym instead.
- One podcast channel can get different verdicts: an episode on food is Middle, one on a feud is Block.
- Shorts links redirect to the home page.
- If Ollama is down or returns junk, the video goes to the Middle gate.
- A “Wrong verdict” button on the block screen opens the Middle gate.

## Ask me mode

For PCs that are too slow for the model, or have no Ollama.

- On first run, a speed test loads the model and times one sample video. Over 5 seconds, or no answer, switches to Ask me mode. The user can override this in the settings and run the test again.
- The video stays paused. The screen shows title, channel, the start of the description and “Does this seem useful to you?”. No thumbnail.
- No goes home. Yes asks “What will you use it for?” and spends from the daily budget.
- Channel lists still decide first, without asking.
- Every gate ends with “Slide to watch” instead of a button, so watching never becomes a reflex.
- Reasons and answers are saved in a local log that can be exported and cleared.

The card follows YouTube's light or dark theme, has at least 7:1 text contrast and uses three font sizes.

## Settings page

Written for someone who knows ChatGPT from a browser and has never heard of Ollama or local models.

- Says why before it asks for anything: what the extension does, the three outcomes, then who sorts.
- Screen words are Useful, In between and Filler. The code still says ALLOW, MIDDLE and BLOCK.
- Checks Ollama, the model and the speed by itself, and shows only the next step.
- The model is picked from a list of what is on the computer, so a name cannot be mistyped.
- Everything saves itself. Deleting takes two clicks. Technical choices are folded away.

## Old-school look

- Sidebar: square buttons, no animation. Profile images are square everywhere.
- No tags under the search box on home and search.
- Video lists show one title and description per line. No thumbnails, channel name, views, date, length or menu.
- YouTube's lists do not contain descriptions. They are fetched from YouTube for videos near the screen, without cookies.

## Other sites

Works on whole sites, without the model. Each site is Off, Limit or Block, and the user can add any site.

- **Limit** (default): slide to get in, then a break every 5 minutes with a hint and today's total. Slide for 5 more. There is no hard daily stop: a wall makes people remove the extension.
- **Block** is a choice, never the default.
- The break fades in over 250 ms.
- A small label shows minutes spent today. Never time left, no running seconds, no warning colours. It can be turned off.
- Instagram only limits the feed, Reels and Explore. Messages and profiles stay open.
- Adult sites have their own hints and share one timer, across tabs and sites. Their addresses are not logged, only total minutes.
- The browser asks for access to each site. Private windows must be allowed by the user in about:addons.

## Dashboard

A calm text panel to the right of the video, where YouTube shows recommendations. It never shows running seconds.

- Minutes left today, an offline hint, time watched, and videos walked away from with their total length.
- Three buttons to label the video Allow, Middle or Block. The label counts from the next visit, so it cannot be used to dodge the budget halfway through a video.
- A label also covers the same kind of video from the same channel, except for kinds that are blocked. No model training, so each user gets their own rules.

## Categories and popup messages

The model returns a category as well as a verdict. Each category has its own popup lines, written by the user, not the model. No model training: rules and labelled examples go in the prompt.

| Category | Verdict | Popup |
| --- | --- | --- |
| Social and dating self-help (Psych Diamond, Francesca Psychology) | Middle, max 1 video a day (proposed) | “You don’t need 10 tips. Look people in the eye and smile. What will you try?” |
| Clothing and style | Middle | “Why this one?” |
| Brainrot and gossip | Block | “This is filler.” and a line, both editable |
| Commentary on a real subject | Middle | “Why this one?” |
| Feuds and conspiracies | Block | “This is filler.” and a line, both editable |

“Wrong verdict” saves the correct category. The latest corrections are sent to the model as examples.

## Gender-war trigger

Videos framed as men against women (feminism, patriarchy, matriarchy, men in power) always get the same popup: “Gender-war bait. Fights like this keep people watching. You’re the watch time.”

The model judges the framing, not keywords alone, so a history lecture on patriarchy is not flagged. The verdict stays as sorted; the popup is added on top.

## Learn instead

The block screen offers one practical skill from a list, with a YouTube search link. Ticked skills are not shown again. Starter list, to be edited:

| Area | Skills |
| --- | --- |
| Home | Clean a drain trap, reset a fuse or earth-leakage breaker, descale appliances, fix a running toilet |
| Clothes | Read wash labels, iron a shirt, sew on a button, care for wool and leather |
| Car | Change wheels, jump-start, check oil and tyre pressure, reverse a trailer |
| Admin | Check the tax return, understand a payslip, know what home insurance covers |
| Food and safety | Cook three solid dinners, sharpen a knife, basic first aid |

## Meat and potatoes

The test for a video is whether it gives something to do or learn, not whether it is agreeable.

- **Comfort commentary** (e.g. Asmongold TV): Middle when it is about a real subject, Block when it is a feud or outrage. Middle popup: “You probably agree already. What’s new here?”
- **Self-help:** the model flags sales pitches (course, coaching or book funnels). Helpful videos without a pitch rank higher. A sales link alone does not block.
- **Small creators:** under 100k subscribers (proposed) is a plus, never a requirement. Finding new creators is not in v1.

## Translated titles

The model and the modals use the original title, not YouTube’s auto-translation. Test with a Norwegian YouTube interface. Restoring titles across YouTube is left to an existing add-on.

## Feed filtering

Trash is removed from home and search before it is seen. Each thumbnail stays blank until its title and channel are classified, in batches.

- Block: replaced by a small “Did you think this through?” card, no title or thumbnail.
- The popups still apply to direct links.
- No next-video recommendations anywhere.

## Points instead of video

List and advice videos open as a short summary built from the transcript: each point with its “why”. A “Watch anyway” button goes through the usual gate.

Handyman and how-to videos play directly, because you need to see the hands.

Risk: fetching transcripts is likely the most fragile part. Without a transcript, fall back to the normal gate.

## Feed layout

Setting with two modes: **empty** (search and subscriptions only) or **reading list**. The reading list has one video per row: thumbnail left, description right, no infinite scroll. Raw descriptions are often sponsor links, so show a cleaned excerpt. Descriptions must be fetched per video, so load about 10 rows at a time.

## Engineering basics

| Area | Requirement |
| --- | --- |
| Errors | Timeouts and a visible message when Ollama is down or slow |
| YouTube changes | Selectors in one file; warn when the page no longer matches instead of silently showing everything |
| Logging | Local log of title, verdict, category, latency and errors; exportable and clearable |
| Privacy | The log is watch history. It never leaves the PC |
| Cache | Invalidate when the model, prompt or rules change; cap the size |
| Load | One queue to Ollama, so a full feed does not stall the GPU |
| Testing | A labelled video set and saved YouTube pages, rerun after every change |
| Setup | First-run check that Ollama, the model and origin access work |
| Settings | Export and import; a pause switch with friction |

## Technical design

- **Content script:** handles YouTube’s in-page navigation, pauses the player, draws the modals, counts budget seconds.
- **Background script:** calls `http://127.0.0.1:11434/api/chat` and caches verdicts by video ID.
- **Input to model:** title, channel, category, tags, first 800 characters of description.
- **Model:** `qwen3.5:4b`, thinking off, temperature 0, JSON-schema output. Compare against alternatives on real videos.
- **Setup:** set `OLLAMA_ORIGINS=moz-extension://*`. This lets any installed extension use Ollama.
- **Security:** video metadata is untrusted input. Never render it as HTML.
- **Code style:** English code. No hardcoded interface text; Norwegian lives in locale files.

A v0.1 prototype exists (`defang-tube.zip`). It passed simulated tests only, not real Waterfox or a real model.

## Languages

English is the default. Norwegian appears when Waterfox or Firefox runs in Norwegian.

- Use WebExtension i18n: `_locales/en`, `_locales/nb` and `_locales/nn`, with `"default_locale": "en"` in the manifest.
- All interface text goes through `browser.i18n.getMessage()`: modals, buttons, options page, default popup lines, skills list.
- The language follows the browser, not Windows. Norwegian Windows with an English browser shows English.
- Popup lines the user has edited are shown as written.
- The model prompt stays in English and must handle Norwegian video titles.
- Done when switching the browser between English and Norwegian changes every built-in string.

## Build order and acceptance

1. **Shorts and bait removal.** Done when no Shorts appear on home, search, subscriptions or sidebar.
2. **Classifier.** Done when 30 hand-labelled videos score at least 27 correct on block or not block, and no video the user wants is blocked.
3. **Gate and budget.** Done when a blocked video cannot be played by keyboard, miniplayer or back button.
4. **Speed.** Done when a warm-model verdict takes under 3 seconds.
5. **Permanent install.** Done when the extension survives a Waterfox restart.

## Open questions

- [ ] Keep the “Wrong verdict” button, or is it too easy a loophole?
- [ ] Is 20 minutes the right Middle budget?
- [ ] Read transcripts when title and description are not enough?
- [ ] Does Waterfox accept the unsigned `.xpi`, or does it need unlisted signing?
