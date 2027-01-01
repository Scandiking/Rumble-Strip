# Rumble Strip PRD

29\. des. 2026 · @Scandiking

## Problem and goal

YouTube eats time through 30-second hopping. Ad-blocker filters have not kept Shorts away. Rumble Strip removes Shorts and puts a content-aware gate in front of every other video.

Proposed success test after two weeks: no Shorts watched, extension still enabled, fewer than 1 in 10 verdicts wrong.

## Where we are (1 January 2027)

Version 0.8.3: Office is the standard look. The settings have tabs. No channels are built in, the introduction asks who is worth your time, and the user decides which kinds of videos are filler. The statistics page and new pictures came in 0.7.0.

**Next:**

1. An idea, not decided: short facts with sources that take turns with the messages on the stop screens. Defang users said they learned a lot from the tidbits, and an introduction is only seen once.

**To check by hand:**

- [ ] The two README links that could not be opened by a script: Quartz (70% of watch time) and Axios (the Sean Parker quote). The Quartz link is also in the introduction.
- [ ] The profile menu in Office, while logged in. Only the logged-out menu has been seen.
- [ ] Breaks after each episode on Netflix itself. Only tested on a home-made page.
- [ ] The statistics page after a week of real use. So far it is tested with made-up numbers and a few seconds of video.
- [ ] Stills with channel names turned on. The size is calculated, but not seen on screen.

**On ice:** Twitch, and a version for Chromium browsers.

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
- No channels are built in. Nobody should find someone else's favourites in an extension they just installed.
- Each kind of video can be moved to Useful, In between or Filler in the settings. It is shown only with the helper, since nothing else knows the kind. The model is not changed, so it also counts for videos already sorted.
- Trusted channels play without a gate, unless the video is sorted as filler. An episode on food plays, one on a feud does not.
- Music (songs, mixes, mashups) only needs “Slide to listen”: no reason and no budget.
- News is Middle on purpose. It is rarely useful, and what truly matters reaches you through people.
- Useful podcasts are Middle, not Allow. They are long and work just as well as audio elsewhere.
- Talks about a real subject show a hint to listen on a walk or at the gym instead.
- One podcast channel can get different verdicts: an episode on food is Middle, one on a feud is Block.
- Shorts links redirect to the home page.
- If Ollama is down or returns junk, the video goes to the Middle gate.
- “Watch anyway” is a small link on the filler screen and on the limit screen. It asks for one small task (turn a shape, or name a capital), then “Slide to watch this video”. It covers that video only, and the time counts towards the daily limit.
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

- Five tabs: Videos, Other sites, Look, Messages and Your data. The page had grown to more than six screens, and the settings are a place to change one thing and leave. No search box and no more levels.
- Each tab has its own address, so other pages can link to it and the Back button works. In Asphalt they are direction signs.
- Says why before it asks for anything: what the extension does, the three outcomes, then who sorts.
- Screen words are Useful, In between and Filler. The code still says ALLOW, MIDDLE and BLOCK.
- Firefox asks before the helper is turned on. Mozilla counts data that leaves the browser as shared, also when it stays on the computer, so `websiteContent` and `browsingActivity` are optional data permissions. Without them the user sorts, whatever the setting says. Whoever had the helper on from before is shown the button once.
- Checks Ollama, the model and the speed by itself, and shows only the next step.
- The model is picked from a list of what is on the computer, so a name cannot be mistyped.
- Everything saves itself. Deleting, loading a copy and resetting the kinds take two clicks with a pause between them, so a double-click deletes nothing. Keeping statistics for a shorter time asks first, if there are older days. Technical choices are folded away.

## Old-school look

- Sidebar: square buttons, no animation. Profile images are square everywhere.
- No tags under the search box on home and search.
- Video lists show one title and description per line, with tags under: the sorting if it is known, the subject, and up to three of the channel’s tags. The lists never start the helper. No thumbnails, views, date, length or menu. The channel name and a small still are settings, off by default. The still is a frame picked by YouTube, never the thumbnail the channel made.
- After every tenth video on home and subscriptions comes a warning in the style of a cigarette pack. The lines can be edited in the settings.
- No endless feed: home, subscriptions, search and channel videos show 50 at a time, then a “Show 50 more” button.
- The search box has the same left edge and width as the list below it. Both are in the middle of the page.
- A short introduction opens once after installing, and from the settings: why it exists, why it is hard to stop (with sources), a real slider to try, channels that are always worth it, then the daily limit and the look. Five steps, can be skipped. Every claim in it and in the README has a source.
- The panel next to the video asks for nothing. No tags, since the video is already picked, and changing the sorting is a small link, “Sorted wrong?”, that opens the three choices.
- Under the video there is only the title. The rest is in a card that opens with “About this video”, and closes again with every new video.
- Stills are as high as the text next to them, so each row has one lower edge.
- YouTube tests a layout with a rail to the right of the video (More videos, Description, Comments). The rail is hidden, and the description is shown as plain text in the card. Only seen once, in a logged-out browser.
- YouTube squeezes the title under the video (YouTube Marquee, width 25). Rumble Strip sets it in a normal width: Ubuntu in Flat and Asphalt, Segoe UI in Office. Flat uses Ubuntu for all its text. The font comes from Canonical and is bundled, unmodified: converting it to a smaller format would need a new name under its licence.
- Office is the look from the start. Flat and Asphalt are choices.
- The icon in the toolbar and the logo in the settings follow the look: blue in Office, yellow in the others. A setting overrides it with yellow or blue. The README, the store and the browser's list of extensions always use the yellow one.
- Office is for use among other people: it looks like the programs at work. Values from Microsoft's Fluent UI (MIT), without its fonts, icons or name. Light grey page, white surfaces, thin lines, corners of 4 to 8 px and one blue. No blur or gradients. A frosted glass look was tried and dropped: too showy.
- In Office, the settings move a little when used: switches, ticks, the site list, the line under the tabs, dropdown lists, and the message in the corner, where a ring shows how long it stays. Not if the computer is set to less movement. Dropdown lists are our own there (`dropdown.js`), since Firefox cannot animate its own. Flat stays still and doubles as the look for older computers.
- YouTube's grey loading boxes are replaced in two looks: a spinning wheel in Asphalt and a ring in Office.
- In Asphalt, the top bar is tarmac and each video is a yellow sign. On home and search the signs stand on a road with white lines and rumble strips, with grass outside.
- YouTube's lists do not contain descriptions. They are fetched from YouTube for videos near the screen, without cookies.

## Player look

- YouTube's glow around the video (ambient mode) is hidden in both looks.
- Asphalt: the progress line is solid. Played is yellow, the rest is white, a little fainter where it is not loaded yet. SponsorBlock's colours lie on top.
- Asphalt: the play button is a traffic light. Green while playing, yellow on pause, blinking yellow while loading, red on errors, no connection, or 10 seconds of loading. The button is only the lit lamp, since a whole traffic light is too small there. A whole one flashes a little above the middle of the video on play and pause, and stays while the video is loading. Its lamps keep their places, so it works without colour vision.

## Other sites

Works on whole sites, without the model. Each site is Off, Limit or Block, and the user can add any site.

- **Limit** (default): slide to get in, then a break every 5 minutes with a hint and today's total. Slide for 5 more. There is no hard daily stop: a wall makes people remove the extension.
- A site can have its own number of minutes. Adult sites share one timer, so they cannot.
- **After each video** (default for Netflix, which is off until turned on): slide in, then a break when a video of at least 5 minutes is over, since episodes have different lengths. It counts as over when it ends, or when another one starts after 80 % was watched. Live streams and players inside a frame from another site are not noticed. To do: test on Netflix itself.
- **Block** is a choice, never the default.
- Twitch: on ice. Breaks can be used there like on any other site. If someone asks: remove recommendations and keep followed channels. No messages in the chat.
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

## When the minutes are used up

Status: partly built. The small task and the slider for one video work (`hurdle.js`). Not built: Save for tomorrow, the question about what you will remember, letting a video finish, and changes to the limit counting from tomorrow.

**Before the task was added:** the screen said “That was today's limit. Go do something else.” The only button was Go home, and it could cut a video off mid-sentence. Useful videos and music still play. That is a wall, and a wall makes people remove the extension. It also has a hole: raising the limit in the settings works at once.

**Goal:** going past the limit is possible, but never a reflex. No “Extend” button, and no pool of extra minutes. The user opens one video, not more time.

1. The screen says “That was today's 20 minutes.” with one thing to do instead. The main buttons are **Go home** and **Save for tomorrow**.
2. Below them, in plain small text: “I still want to watch this one.”
3. That asks “What will you remember from this tomorrow?” The user writes a short answer.
4. Then one small task, picked at random: turn a shape until it matches another, or a quiz question such as “What is the capital of Peru?”. A wrong answer gives a new task, never a lockout.
5. Then “Slide to watch this video”. It covers that video only. The next one starts again from the top.

- No waiting time: a forced wait makes people uninstall.
- The task must be dull enough not to become a game: no score, no streak. The questions are in the extension, so nothing is fetched.
- If the limit runs out with 5 minutes or less left of a video, it may finish. Otherwise the screen comes at that point, and the video continues from there afterwards.
- **Save for tomorrow** keeps a short list, shown the next day. Many of the videos will not seem worth it by then, and that is the point.
- Raising the limit in the settings counts from tomorrow. Lowering it counts at once.
- Marking a video as Useful after the limit is reached also counts from tomorrow.
- Time past the limit is shown in the statistics as a plain number. No scolding and no lost streak.
- Nothing is borrowed from tomorrow. A debt that grows is a reason to uninstall.

Done when nobody can get past the limit with one click, and nobody needs to turn off the extension to see one video.

## Statistics page

Status: built in 0.7.0 (`statistics.*`, sums in `history.js`).

Choices made while building: music has its own row, since it does not use the limit. “Days within the limit” counts only days with something watched. Weekdays use everything that is saved. Time of day is saved as four parts of the day, not as hours.

The line that should hit: “You spent 3000 minutes on gaming last month. Did it better your life?”

A page of its own, opened from the settings and from a small link in the panel next to the video. It answers one question: where did the time go? It is something to look at once a week, not a new feed.

| Part | Shows |
| --- | --- |
| In short | Two or three sentences: “You watched 3 h this week, mostly news. Sundays are your longest days.” |
| Useful, In between, Filler | Time watched and number of videos for each. For filler: how many were stopped, and how many were opened anyway |
| Subjects | Time per category, such as news, gaming or how-to |
| Tags | The ten most common tags on videos watched, by time |
| Channels | The ten channels with the most time |
| Weekdays | Average time per weekday |
| Time of day | Morning, afternoon, evening and night |
| Over time | Time per week for the last 12 weeks |
| Walked away | Videos left at the stop screen, and up to how much time that saved |
| The limit | Days within the limit, days past it, and extra videos opened |
| Other sites | Time per site. Adult sites as one total, hidden until the user opens it |

- Sentences first, then simple bars. Each chart also has its numbers as text.
- A pattern is only claimed when there is enough data: at least three weeks for weekdays.
- Compare the user only with their own earlier weeks, never with other people.
- No points, badges, streaks, red numbers or notifications.
- Follows the Flat, Office and Asphalt looks, light and dark. Office is the look to design it in first: tables and simple bars are at home there.

**The data**

- When the user sorts the videos, there is no category from the helper. YouTube's own is used for them.
- Sums per day, not a list of videos. Kept for 3 months, then deleted. A setting can change this to 12 months, or to never delete.
- Tags and channels say a lot about a person. They are saved only if the user turns that on, and can be deleted separately.
- Private windows are never counted. The page says so, since the numbers will then be too low.
- Days from before 0.7.0 have only time per category. The page says from which day the rest is counted.

## Categories and popup messages

The model returns a category as well as a verdict. Each category has its own popup lines, written by the user, not the model. No model training: rules and labelled examples go in the prompt.

| Category | Verdict | Popup |
| --- | --- | --- |
| Social and dating self-help | Middle, max 1 video a day (proposed) | “You don’t need 10 tips. Look people in the eye and smile. What will you try?” |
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

- **Comfort commentary** (someone giving opinions on the news of the day): Middle when it is about a real subject, Block when it is a feud or outrage. Middle popup: “You probably agree already. What’s new here?”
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
- [ ] Is a one-minute wait enough of a hurdle past the limit, or too much? Try it for two weeks.
- [x] Should filler that the user opens anyway have its own limit? No, it uses the daily limit, but is not stopped by it.
- [x] Are 12 months of statistics useful, or is 3 enough? 3 by default. The user can choose 12, or keep everything.
- [ ] Read transcripts when title and description are not enough?
- [ ] Does Waterfox accept the unsigned `.xpi`, or does it need unlisted signing?
