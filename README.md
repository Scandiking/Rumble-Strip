# Rumble Strip

## Setup (Windows 11)
1. Install the extension (below). Its settings page opens and guides you through the rest:
   installing Ollama from https://ollama.com and downloading the model with a button.
   Without Ollama it still works: you are asked about each video.
   `OLLAMA_ORIGINS` is not needed. The extension removes the Origin header from its own requests.
2. Temporary, in Waterfox: `about:debugging#/runtime/this-firefox` > Load Temporary Add-on > pick `manifest.json`.
   Temporary add-ons disappear on restart.
3. Permanent: `about:addons` > gear > Install Add-on From File > `rumble-strip-0.5.0.xpi`.
   Then restart Waterfox. This matters most if a temporary copy is loaded: it keeps running until the restart. Tested in Waterfox 6.7.11, which accepts the unsigned file.
   If Waterfox refuses the unsigned file, get it signed as "unlisted" on addons.mozilla.org.

Settings: `about:addons` > Rumble Strip > Preferences.

## Testing the classifier
Needs Node and a running Ollama.
1. `node test/label.mjs` to label the 30 test videos by hand.
2. `node test/run.mjs` to score them. The goal is 27 of 30 on block or not, with none wrongly blocked.

`node test/run.mjs tuning` scores the separate set used while writing the prompt.
Do not change the prompt to fix single test videos, or the score stops meaning anything.
