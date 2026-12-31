# Privacy

Rumble Strip has no server, no account and no analytics. The developer receives nothing.

## Stored on your computer

Everything is kept in the browser's storage for the extension.

| What | How much is kept |
| --- | --- |
| Your settings, including your list of sites | Until you change them |
| The reasons you write and the videos you chose to watch anyway, with video ID, title, channel, time and outcome | The newest 1000 |
| Your own sorting, with video ID, title, channel, category and time | The newest 500 videos |
| Time watched and videos you walked away from, per day and kind of video | The last 7 days |
| Time used of the daily limit | Today |
| Time on other sites. Adult sites are counted together, without saying which | Today |
| The helper's answer for each video it has sorted, with video ID | No limit |
| The latest speed test of the helper | Until the next one |

Old days are removed the next time something is counted.

The helper's answers are kept so it does not have to sort the same video twice. Since there is no limit, they are also a list of videos you have opened. They only exist if you use the helper.

Nothing you do in private windows is saved. Time spent there is kept in memory until the browser closes, so that limits work.

## Deleting it

The settings page has buttons for deleting the reasons, your own sorting ("Forget my choices") and the helper's answers ("Sort all videos again"). Removing the extension deletes everything. Copies you save as files are yours to look after.

## Sent to Ollama on your own computer

Nothing, unless you turn on the helper in the settings. If you do, the title, channel, category, tags and first 800 characters of the description of a video you open are sent to it at `127.0.0.1`. This also applies in private windows, if you allow the extension there. Rumble Strip refuses Ollama's cloud models. Ollama is a separate program with its own privacy terms, and downloads the model from its own servers when you ask for it.

## Sent to YouTube

Rumble Strip asks YouTube for the details of the video you open, and for descriptions, channel names, subjects and tags of videos in lists near the screen. These are requested without cookies. If you turn on stills in the settings, one picture per video is also fetched from YouTube's picture server. YouTube can still see your IP address, as when you use the site normally.

## Questions

[Open an issue](https://github.com/Scandiking/Rumble-Strip/issues).
