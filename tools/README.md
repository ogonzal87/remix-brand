# Brand Studio

The skill works with a brief alone. Brand Studio is an optional companion that runs in a browser. Open the local [Brand Studio](brand-studio/index.html) file. It uses Postpetal, a fictional campaign planner. Its sample content is a simulation.

Brand Studio stores directions in this browser. Export a PNG for the artwork or a JSON file to reopen a direction. An export may include photos you supplied. Check it before sharing.

| Tool | What it does | How the skill uses it |
| --- | --- | --- |
| Brand Studio | Compare visual directions, pin assets and try a new format. | `remix-brand` can inspect the controls with `path brand-studio` when asked. The example accepts a direction file, not an arbitrary brand kit. |

## Generate from a reference

For a quick comparison, start the local launcher and choose **Compare → Compare example references** or open [the two example runs](http://127.0.0.1:8765/#references) on the default port. The pottery poster and the striped facade went through Codex with the same Postpetal brief. The examples are stored design data and open without spending any plan allowance. **Same copy** puts the words from the first design on both sides. Turn it off for the original copy. Choose a side to explore all three directions and their dials on the canvas.

1. Install a recent Codex CLI and sign in with ChatGPT using `codex login`. Studio requires that sign-in and refuses API-key sessions.
2. In the Remix Brand folder, run `python3 -B studio.py`. It serves Studio at `http://127.0.0.1:8765/` on this computer only. Use `--no-open` to skip opening a tab or `--port 8766` if needed. Stop with Ctrl+C. If the launcher stops while you have an image selected, keep that tab open, start it again on the same port, and choose **Check again**. Reconnecting does not submit the image. The standalone HTML cannot use this connection.
3. Drop a JPG, PNG or WebP onto the canvas or choose **Add reference**. Enter a brand and an optional brief. **Analyze with Codex** sends a JPEG up to 1280 pixels on the long edge and the two fields through your own Codex session. This uses your plan allowance. Only submit material you are authorized to share with OpenAI.
4. Preview up to three ideas on the same asset. Studio skips any proposal without a valid set of layouts and controls. Switch formats to check how one idea travels. **Use as direction** updates the six unpinned formats. Change the dials, colors or photography, open an asset to edit its text, or try the newsletter header.
5. To experiment on one asset, open it and pin it. Its controls now apply to that asset alone. **Use as direction** carries its design back across the unpinned board. Unpinning discards the local override.

The launcher supplies the bundled Brand skill and a selection of shared Standard notes. Codex sets type, color, layered artwork and seven individual layouts for each direction. It also defines two to four dials, the properties they control and their ranges. Hover over a dial or focus it with the keyboard for its description. Double-click it to restore its original setting. The controls update locally. The launcher checks for completion without resending the photo and keeps a finished response in memory for five minutes for retries. The browser composes the design using local fonts, geometry and optional photography slots. The generated data can only address supported properties. Studio does not execute model-generated code. The Photography panel shows the slots used by the selected composition. The reference is separate from the photography slots. Studio excludes the source image and input brief from saved directions and exports. Generated text may reflect either. A JSON export includes the three ideas, their observations, refinements, pins and any artwork photos you supplied. Keep it private as appropriate.

**Compare** includes the previous reference while it is in the undo history. Use **Save direction** before changing references to keep a named version for later. Matching copy is available when both sides have generated text and neither side has pinned assets. Choosing the second side with this option on also applies the matched words.

Browser storage is specific to the browser profile and address, including the port. Export a direction before changing browsers or ports. Import it from the **Export** menu to resume.

## Connect your own copy

Both modes can use the bundled copy. In Personal mode you can point Remix to your own copy instead. Replace the example path with a real HTML file.

```sh
python3 -B install.py --personal --brand-studio "/path/to/brand-studio/index.html"
python3 -B core/library.py status
```

The lookup first checks your connection in Personal mode. Otherwise it resolves the bundled `tools/brand-studio/index.html`. A connection identifies a file. It never launches or changes a tool on its own.

Without the tool, Remix Brand compares directions in conversation. To remove a connection use `python3 -B install.py --disconnect brand_studio`. This leaves the connected file untouched.
