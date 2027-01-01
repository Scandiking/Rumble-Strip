# addons.mozilla.org listing

Upload at https://addons.mozilla.org/developers/addon/submit/ and choose **On this site**. Platform: Firefox for desktop only.

| Field | Value |
|:---|:---|
| Name | Rumble Strip |
| Source code needed? | No. Nothing is minified or generated |
| License | GNU General Public License v3.0 |
| Support website | https://github.com/Scandiking/Rumble-Strip/issues |
| Privacy policy | Paste `PRIVACY.md` |
| Screenshots | The `.png` files in this folder |

## Summary

A pause before the next video. Removes Shorts and recommendations, asks if a video is worth your time before it plays, and adds breaks on other sites. No account, no subscription.

## Description

Rumble Strip puts a short stop in front of each YouTube video, so you choose what to watch instead of sliding from one video to the next.

Before a video plays, you are asked: "Does this seem useful to you?" You can also turn on a helper that sorts videos for you:

- Useful (how-to, lectures, documentaries): plays right away.
- In between (news, podcasts, entertainment): you write why you want to watch it. These share a daily limit.
- Filler (pranks, drama, gossip, gaming, sport): is stopped. You can overrule it, or do a small task to watch anyway.

What changes on YouTube: Shorts, recommendations, end screens, autoplay, comments, the notification bell and some buttons are removed. Video lists show titles, descriptions and tags without thumbnails, 50 videos at a time.

Other sites: TikTok, Instagram and sites you add can have a break every few minutes or after each episode, or be closed. This works only on sites you allow. The list has a separate section for adult sites.

The helper is a small AI model, and it is off until you choose it. It runs on your own computer and costs nothing: no account, no API key, no subscription. It needs Ollama, a free separate program, about 5.5 GB of downloads in all on Windows and a fairly powerful computer.

Statistics: a page that tells you where the time went, in plain sentences and bars. No points, streaks or notifications. Kept for 3 months, or longer if you choose.

Three looks: Office in light grey, white and blue, Flat, which is plain and quiet, or Asphalt with road signs and metal knobs.

Privacy: Social media companies make money by studying what holds your attention, and using it to keep you there. Rumble Strip has nothing to sell and no one to report to. Your answers, your reasons and your statistics never leave your computer. There is no server to send them to. No account, no analytics. If you turn on the helper and give permission, the title, channel, category, tags and start of the description of videos you open are sent to Ollama on your own computer. Descriptions are fetched from YouTube.

## Notes for reviewers

No account or Ollama is needed to test. By default the extension asks the user about each video. Ollama is not contacted until the user chooses the helper.

1. Install. An introduction opens. Then click the toolbar icon to open the settings. Leave "Who sorts the videos?" on "Me".
2. Open any YouTube video. It stays paused behind "Does this seem useful to you?". Choose Yes, write at least 15 characters and drag the slider to the end. The video plays.
3. Open youtube.com/shorts. You are sent to the home page.
4. In the settings, open the tab "Other sites", turn on the switch next to tiktok.com and accept the browser's question, then open tiktok.com. A slider is shown first, and again after five minutes of use.

To test the helper: install Ollama from ollama.com, choose "A helper on my computer" in the settings, accept the browser's question and click "Download the helper".

Permissions:
- `http://127.0.0.1/*`: talks to Ollama on the user's own computer. Cloud models are refused.
- `webRequest`, `webRequestBlocking`: one listener, limited to `http://127.0.0.1/*` and to requests from this extension. It removes the Origin header, because Ollama rejects extension origins unless the user sets an environment variable. No other traffic is read or changed.
- `*://*.youtube.com/*`: the main function.
- `websiteContent`, `browsingActivity` (optional data permissions): asked for when the user turns on the helper. Without them, nothing is sent to Ollama.
- `*://*/*` (optional): requested one site at a time, when the user turns on the switch next to a site in their list, or for the listed sites together with "Turn on for all sites in both lists".

No data is required, and none goes to the developer or to any server of ours. The AI is optional and off by default. Ollama is a separate program outside the browser, so the data it gets is declared as optional, `websiteContent` and `browsingActivity`, and Firefox asks when the user turns the helper on. If the user says yes and has installed Ollama, the title, channel, category, tags and start of the description of the opened video are sent to it at 127.0.0.1, where a local model sorts the video. The extension also requests video details from YouTube itself, on YouTube's own pages.

Nothing is stored about activity in private windows. Time spent there is held in memory only. The code is not minified and has no dependencies.
