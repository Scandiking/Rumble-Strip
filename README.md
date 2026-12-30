# Defang Tube

## Setup (Windows 11)
1. Install Ollama, then: `ollama pull qwen3.5:4b`
2. Let the extension talk to Ollama. In PowerShell: `setx OLLAMA_ORIGINS "moz-extension://*"`
   Then quit Ollama from the tray and start it again.
   Note: this lets any installed Firefox/Waterfox extension use your Ollama.
3. Waterfox: `about:debugging#/runtime/this-firefox` > Load Temporary Add-on > pick `manifest.json`.
   Temporary add-ons disappear on restart.
4. Permanent: `about:addons` > gear > Install Add-on From File > `defang-tube-0.3.2.xpi`.
   Then restart Waterfox. This matters most if a temporary copy is loaded: it keeps running until the restart. Tested in Waterfox 6.7.11, which accepts the unsigned file.
   If Waterfox refuses the unsigned file, get it signed as "unlisted" on addons.mozilla.org.

Settings: `about:addons` > Defang Tube > Preferences.

## Testing the classifier
Needs Node and a running Ollama.
1. `node test/label.mjs` to label the 30 test videos by hand.
2. `node test/run.mjs` to score them. The goal is 27 of 30 on block or not, with none wrongly blocked.

`node test/run.mjs tuning` scores the separate set used while writing the prompt.
Do not change the prompt to fix single test videos, or the score stops meaning anything.
