<div align="center">

<img src="icons/icon-128.png" width="72" alt="Rumble Strip logo: an R made of a lane line and a rumble strip">

# Rumble Strip

**A Firefox extension that wakes you up before the next video.**

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue)](LICENSE)
![Firefox 140 or later](https://img.shields.io/badge/Firefox-140%2B-orange)

</div>

The grooves along the edge of a motorway do not stop your car. They make enough noise that you notice where you are heading. Rumble Strip does that for YouTube: Shorts and recommendations are gone, and every video you open has to answer one question first. Is this useful, or is it filler?

You do the sorting. There is no account, no subscription and no server. If you get tired of answering, an [optional helper](#the-optional-helper) on your own computer can do it for you.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/office_dark.png"><img src="assets/office.png" alt="A white card on light grey: &quot;In between. Have you been outside today?&quot; Below it, a reason is written in the field, and a blue slider says &quot;Slide to watch, 12 min left today&quot;"></picture>

<details>
<summary><b>Table of contents</b></summary>

- [Why Rumble Strip exists](#why-rumble-strip-exists)
- [What happens when you open a video](#what-happens-when-you-open-a-video)
- [What else it does](#what-else-it-does)
- [Install](#install)
- [The optional helper](#the-optional-helper)
- [Privacy](#privacy)
- [FAQ](#faq)
- [Development](#development)
- [License](#license)

</details>

## Why Rumble Strip exists

You open YouTube to find out how to change a tap washer. Forty minutes later you are watching a stranger rank fast food, and the tap still drips. Most of us know the feeling, and most of us blame ourselves for it.

It is not only you. In 2018, YouTube said that [70% of the time people spend there](https://qz.com/1178125/youtubes-recommendations-drive-70-of-what-we-watch/) comes from videos it recommends, not from what they search for. Its engineers have written that those videos are ranked mostly by [how long you are expected to watch](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/). Not by whether you learn something, or are glad afterwards. Time is what it measures, and time is what it gets.

That is how the money is made. YouTube took in [more than $60 billion in 2025](https://blog.google/company-news/inside-google/message-ceo/alphabet-earnings-q4-2025/) from ads and subscriptions. More of your time means more ads. Sean Parker, Facebook's first president, has said that the question when they built it was ["How do we consume as much of your time and conscious attention as possible?"](https://www.axios.com/2017/12/15/sean-parker-facebook-was-designed-to-exploit-human-vulnerability-1513306782)

### They removed the places where you would stop

A newspaper has a last page. A TV show used to end, and you had to get up. Those small stops gave you a moment to ask if you wanted more. A lot of design work has gone into removing them:

| What they do | What it does to you | What Rumble Strip does |
|:---|:---|:---|
| **Autoplay** | The next video starts unless you act. Doing nothing means watching more | Turns it off |
| **Endless feed** | There is never a last page, so there is never a natural time to leave | Stops after 50 videos |
| **Recommendations** | You came for one video and leave with five you never looked for | Removes them |
| **Thumbnails** | Shocked faces and big arrows compete for your eye before you have read the title | Shows the title and description instead |
| **Shorts** | The next one is a flick away, and you never know if it is the good one. Slot machines work the same way | Removes them |
| **The bell** | Brings you back when you were doing something else | Removes it |

It does matter. When 76 Netflix users took part in [an experiment with autoplay](https://arxiv.org/abs/2412.16040), those who turned it off watched about 21 minutes less a day.

### Why a bump and not a wall

Knowing all this does not help much at eleven in the evening. You don't decide to watch the sixth video. It just happens, and that is the point where something has to make a noise.

A block is too much. It treats the lecture and the prank compilation alike, so sooner or later you turn it off. A short pause is often enough. In [a study of one sec](https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409/), an app that stops you for a moment before you open another app, 280 people opened the apps they had chosen 57% less after six weeks. What helped most was not the waiting. It was being offered a way out. That is why every stop screen here has a **Go home** button.

Two honest notes: one of the authors of that study made the app, and nobody has tested Rumble Strip in the same way.

### What it cannot do

Rumble Strip does not fix YouTube, and it does not fix the reason YouTube is like this. It works on one small thing: the moment between wanting to click and having clicked. What you do with that moment is up to you. Watch the video, if you want it. Or fix the tap.

[Defang](https://github.com/Scandiking/Defang#philosophy) does the same for apps on Android phones, and says more about the thinking behind both.

## What happens when you open a video

The video stays paused, and you are asked: "Does this seem useful to you?" If you have turned on the helper, it sorts the video for you:

| Sorted as | For example | What happens |
|:---|:---|:---|
| **Useful** | How-to videos, lectures, documentaries | Plays right away |
| **In between** | News, podcasts, self-help, entertainment | You write why you want to watch it, then slide to play. These videos share a daily limit of 20 minutes |
| **Filler** | Pranks, drama, celebrity gossip, gaming, sport | Is stopped, with a small **Watch anyway** link |

This is where it starts. With the helper, you decide what is filler: move gaming to Useful or news to Filler in the settings, if that is right for you.

Videos are sorted by subject, never by political side. Music only needs a slide, and does not use the limit.

**Watch anyway** is a hurdle, not a wall: turn a shape until it matches another, or name a capital, then slide. A wrong answer gives you a new task. It opens that one video, and the time counts towards the daily limit. The same link is there when the limit is used up.

You have the final word. Every filler screen has a **This is not filler** button, and next to each video you can mark it as Useful, In between or Filler. Your choice counts from the next time you open the video, and can also count for similar videos from the same channel.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/filler_dark.png"><img src="assets/filler.png" alt="The filler screen: &quot;This is filler. Aim for action. Have you been outside today?&quot; The buttons are This is not filler, Go home and a small link, Watch anyway"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/task_dark.png"><img src="assets/task.png" alt="The small task behind Watch anyway: turn the right shape until it matches the left one"></picture>

| In between | The question |
|:---:|:---:|
| <picture><source media="(prefers-color-scheme: dark)" srcset="assets/in-between_dark.png"><img src="assets/in-between.png" alt="The in-between screen asks why you are watching, with a slider and the minutes left today"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="assets/ask-me_dark.png"><img src="assets/ask-me.png" alt="You see the title and description, and are asked: Does this seem useful to you?"></picture> |

## What else it does

**On YouTube**
- Removes Shorts, recommendations, end screens, autoplay, comments and the notification bell.
- Turns video lists into plain text: one title and a description per line, no thumbnails.
- Ends the endless feed. Home, subscriptions, search and channel pages stop after 50 videos, with a button if you want 50 more.
- Puts a warning after every tenth video on home and subscriptions, like the ones on a pack of cigarettes: "This is called doomscrolling." You can write your own.
- Shows tags in video lists: how it is sorted, if you or the helper have done that, the subject, and up to three of the channel's own tags. You can turn them off.
- Can show who each video is from, and a small still. The still is a frame from the video itself, not the thumbnail the channel made. These two are off until you turn them on.
- Removes the glow YouTube puts around the video in dark theme.
- Shows only the title under the video. The channel, Save and the description open with **About this video**.
- Shows a quiet panel next to the video with minutes left, time watched and videos you walked away from.
- Has a [statistics page](#statistics) you can look at once a week.
- Has lists for channels that always play, or are always stopped. They are empty until you fill them in, and the introduction asks who is worth your time.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/office-player_dark.jpg"><img src="assets/office-player.jpg" alt="YouTube in the Office look: a paused video with a blue progress line, and a white panel next to it with minutes left today"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/office-feed_dark.jpg"><img src="assets/office-feed.jpg" alt="A video list in the Office look: white cards on light grey with title, channel, description and tags. Between two of them is a warning: &quot;This is called doomscrolling.&quot;"></picture>

**On other sites**

TikTok, Instagram and any site you add can have **Breaks**: slide to get in, then a pause every five minutes, or the number of minutes you choose for that site. You can always continue. **After each video** is for series and films: the pause comes when the episode is over, however long it is. **Closed** shuts a site completely. On Instagram only the feed, Reels and Explore are affected, so messages stay open. Turn a site on with its switch in the settings. Your browser then asks if Rumble Strip may access it.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/break_dark.png"><img src="assets/break.png" alt="The break screen: &quot;Time for a break. Here today: 25 min.&quot;"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/sites_dark.png"><img src="assets/sites.png" alt="The list of other sites in the settings. Each site has a choice between Breaks, After each video and Closed, and a switch"></picture>

### Looks

There are three looks, each with a light and a dark version. They cover the stop screens, YouTube's top bar, the video lists, the player, the panel and the settings. You choose one in the introduction, and can change it in the settings at any time.

**Office** is the one you start with, and the one in the other pictures here. It is light grey, white and blue, so it fits in at work, on campus or in a café.

**Flat** is plain and quiet, with the least movement. It is a good choice for an older computer.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/flat_dark.png"><img src="assets/flat.png" alt="The in-between screen in the Flat look: black text straight on a white page, with a plain slider"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/flat-player_dark.jpg"><img src="assets/flat-player.jpg" alt="YouTube in the Flat look: a paused video, and a plain panel next to it with minutes left today"></picture>

**Asphalt** is road signs, metal knobs and tarmac, from when buttons looked like buttons. Videos on home and search are yellow signs on a road, with rumble strips along the edges and grass outside. In the player, a traffic light replaces the play and pause icons: green when playing, yellow when paused, blinking yellow while loading and red when the connection is lost. While a page loads, a wheel spins instead of YouTube's grey boxes. In the settings, the scrollbar is a knob that rattles over the grooves.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/asphalt_dark.jpg"><img src="assets/asphalt.jpg" alt="A yellow road sign on tarmac: &quot;In between. Have you been outside today?&quot; Below it, a metal slider: &quot;Slide to watch, 12 min left today&quot;"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/asphalt-feed_dark.jpg"><img src="assets/asphalt-feed.jpg" alt="A video list in the Asphalt look: yellow signs on a road with white lines, rumble strips and grass. Between two of them is a warning: &quot;This is called doomscrolling.&quot;"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/asphalt-player_dark.jpg"><img src="assets/asphalt-player.jpg" alt="YouTube in the Asphalt look: a paused video with a traffic light showing yellow, a tarmac control bar, and a dark blue sign with minutes left today next to the video"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/asphalt-sites_dark.jpg"><img src="assets/asphalt-sites.jpg" alt="The list of other sites in the settings, in the Asphalt look. Each site has a choice between Breaks and Closed, and a yellow switch"></picture>

The Rumble Strip icon in the toolbar follows the look: blue in Office, yellow in the other two. If you would rather have the other colour, choose it in the settings under **Look**.

### Statistics

Where did the time go? The statistics page says it in a sentence or two, then shows it: useful or filler, subjects, time of day, weekdays, week by week, what you walked away from, and time on other sites. You are only compared with your own earlier weeks. There are no points, streaks or notifications.

The page opens from the settings, and from the panel next to the video. Numbers are kept for 3 months. You can choose 12 months, or to never delete them. Time per channel and tag is only counted if you turn it on.

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/statistics_dark.png"><img src="assets/statistics.png" alt="The statistics page in the Office look, with example numbers: &quot;You spent 407 minutes on gaming in the last 30 days. Did it better your life?&quot; Below it, bars for useful, in between, filler and music"></picture>

You can change the limits, the sites and nearly all the messages in the settings. The stop screens follow YouTube's light or dark theme, and your browser's theme on other sites.

## Install

Rumble Strip needs Firefox 140 or later, or a browser built on it. It is made and used in Waterfox on Windows 11.

It is not on addons.mozilla.org yet. Until then:

- **Firefox:** download this repository, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick `manifest.json`. It is removed when Firefox closes.
- **Waterfox:** build the `.xpi` file ([see below](#build)). Then open `about:addons`, click the gear and choose **Install Add-on From File**.

Click the icon in the toolbar to open the settings.

## The optional helper

The helper is a small AI model that sorts videos so you don't have to. It is **off until you choose it**, and Rumble Strip works without it.

- **$0 for the model, $0 for the subscription.** There is no subscription.
- **No account and no API key.** Nothing to sign up for, and no key to bring.
- **An open-weight model on your own computer.** It works by reading the title and description. The sorting happens on your computer, and Rumble Strip does not send any of it out.
- **One job.** It sorts videos. It does not chat, write or nag you to upgrade.

What it does cost: about 5.5 GB of downloads on Windows (2.1 GB for Ollama, the free program that runs the model, and 3.3 GB for the model) and a fairly powerful computer.

To turn it on, choose **A helper on my computer** in the settings. Your browser asks if Rumble Strip may share website content and browsing activity. That is the details of the videos you open, and they only go to the helper on your own computer. Then the page takes you through it with ordinary buttons: get the Ollama installer, run it, then click **Download the helper**. You do not need PowerShell or an Ollama account.

The settings page tests the speed by itself. If a video takes more than five seconds to sort, you are asked instead. The default model is `qwen3.5:4b`, developed with a graphics card with 8 GB of memory in mind.

## Privacy

Social media companies make money by studying what holds your attention, and using it to keep you there. Rumble Strip has nothing to sell and no one to report to.

**Your answers, your reasons and your statistics never leave your computer. There is no server to send them to.** What you watch in private windows is not saved. Rumble Strip does ask YouTube for the details of videos, and YouTube still sees what you do on its pages. Cloud models in Ollama are refused. The details are in [PRIVACY.md](PRIVACY.md), and under **Privacy notice** in the settings.

## FAQ

**Why not just block YouTube?**
Because some of it is worth watching. The lecture and the washing machine repair live on the same site as the prank compilation. A blocker treats them alike, so sooner or later you turn it off.

**Can I get around it?**
Easily. It is your browser, and you can remove the extension in two clicks. The point is to make you notice the choice, not to take it away.

**The helper got it wrong. What now?**
Click **This is not filler**, or click **Sorted wrong?** next to the video. If it does not answer at all, the video is treated as In between, so nothing is stopped because of an error.

**Does it work in private windows?**
Yes, but browsers keep extensions off there until you allow them. Press Ctrl + Shift + A, click **Rumble Strip** and set **Run in Private Windows** to **Allow**. Nothing you do there is saved.

**Why is there a look with road signs and metal knobs?**
Flat design won because it suits the companies that sell your attention: on a plain grey page, the ad is the thing that pops. That is my view, not a law of nature. Asphalt is a nod to a web that was more than six corporate sites full of ads and endless feeds, when people passed on Badger Badger Badger because it was funny, not because a feed pushed it.

**YouTube changed and something is showing again.**
That will happen from time to time. Please [open an issue](https://github.com/Scandiking/Rumble-Strip/issues/new) and say which page you were on.

**Is there something like this for my phone?**
Yes. [Defang](https://github.com/Scandiking/Defang) is an Android launcher built on the same idea.

## Development

Plain JavaScript and CSS. No dependencies and no build step beyond zipping the files.

| File | Does |
|:---|:---|
| `background.js` | Settings, storage, timers and the connection to Ollama |
| `classifier.js` | The prompt, the categories and the rules around them |
| `content.js`, `content.css` | The stop screens and the panel on YouTube, and what is hidden there |
| `history.js` | The sums behind the statistics |
| `statistics.*` | The statistics page |
| `hurdle.js` | The small tasks behind "Watch anyway" |
| `classic.js`, `classic.css` | Video lists as plain text, 50 videos at a time |
| `asphalt.css`, `grass.webp` | The Asphalt look |
| `fonts` | The Ubuntu font, with its licence |
| `office.css` | The Office look |
| `icon.svg`, `icon-blue.svg` | The icon in yellow and blue |
| `sites.js` | Breaks on other sites |
| `ui.js`, `ui.css` | The stop screen and slider, shared by all sites |
| `options.*` | The settings page |
| `dropdown.js` | Dropdown lists in the Office look of the settings |
| `welcome.*` | The introduction, shown once after installing |

### Build

With [7-Zip](https://www.7-zip.org/) on your path:

```sh
7z a -tzip rumble-strip.xpi manifest.json icon.svg icon-blue.svg grass.webp LICENSE THIRD-PARTY.txt fonts *.js *.css *.html
```

Check the result with Mozilla's linter: `npx web-ext lint --source-dir rumble-strip.xpi`.

### Testing the statistics

`node --test test/history.mjs` checks the sums. It needs nothing but Node.

### Testing your own sorting

`node --test test/sorting.mjs` checks how your choices, trusted channels and the model's answer work together. It needs nothing but Node.

### Testing the classifier

Needs Node and a running Ollama.

1. `node test/label.mjs` lets you label the 30 test videos by hand.
2. `node test/run.mjs` scores the model against your labels. The goal is 27 of 30, with nothing useful blocked.

`node test/run.mjs tuning` scores the separate set used while writing the prompt. Do not change the prompt to fix single test videos, or the score stops meaning anything.

## License

[GPLv3](LICENSE)

The Office look uses colours, corners and shadows from Microsoft's [Fluent UI](https://github.com/microsoft/fluentui), under the MIT license in [THIRD-PARTY.txt](THIRD-PARTY.txt). Rumble Strip is not made or endorsed by Microsoft.

The Flat look, and the title under the video in Asphalt, use the [Ubuntu font](https://design.ubuntu.com/font) from Canonical, unmodified, under the Ubuntu Font Licence in [fonts/LICENCE.txt](fonts/LICENCE.txt). It is part of Rumble Strip, so nothing is fetched from the web.

The grass is [Grass004](https://ambientcg.com/view?id=Grass004) from ambientCG, [CC0](https://docs.ambientcg.com/license/).
