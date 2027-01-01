# Privacy

Rumble Strip has no server, no account and no analytics. The developer receives nothing.

## Stored on your computer

Everything is kept in the browser's storage for the extension.

| What | How much is kept |
| --- | --- |
| Your settings, including your list of sites | Until you change them |
| The reasons you write and the videos you chose to watch anyway, with video ID, title, channel, time and outcome | The newest 1000 |
| Your own sorting, with video ID, title, channel, category and time | The newest 500 videos |
| Statistics, as sums per day: time watched by subject, sorting and part of the day, how many videos you opened, were stopped at or walked away from, and time past the limit | 3 months. You can choose 12 months, or to never delete |
| Time on other sites, per day and site. Adult sites are counted together, without saying which | As long as the statistics |
| Time per channel and per tag, per day. Only if you turn it on | As long as the statistics |
| Time used of the daily limit | Today |
| The helper's answer for each video it has sorted, with video ID | No limit |
| The latest speed test of the helper | Until the next one |

Old days are removed when the browser starts, when something is counted, and when you choose a shorter time. The statistics never contain a list of videos.

The helper's answers are kept so it does not have to sort the same video twice. Since there is no limit, they are also a list of videos you have opened. They only exist if you use the helper.

Nothing you do in private windows is saved. Time spent there is kept in memory until the browser closes, so that limits work.

## Deleting it

The settings page has buttons for deleting the statistics, only the channels and tags in them, the reasons, your own sorting ("Forget my choices") and the helper's answers ("Sort all videos again"). Removing the extension deletes everything. Copies you save as files are yours to look after.

## Sent to Ollama on your own computer

Nothing, unless you turn on the helper in the settings and say yes when the browser asks for permission. You can take the permission back in `about:addons`, and the helper then stops. If you turn it on, the title, channel, category, tags and first 800 characters of the description of a video you open are sent to it at `127.0.0.1`. This also applies in private windows, if you allow the extension there. Rumble Strip refuses Ollama's cloud models. Ollama is a separate program with its own privacy terms, and downloads the model from its own servers when you ask for it.

## Sent to YouTube

Rumble Strip asks YouTube for the details of the video you open, and for descriptions, channel names, subjects and tags of videos in lists near the screen. These are requested without cookies. If you turn on stills in the settings, one picture per video is also fetched from YouTube's picture server. YouTube can still see your IP address, as when you use the site normally.

## Questions

[Open an issue](https://github.com/Scandiking/Rumble-Strip/issues).
