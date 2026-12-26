# Brand Studio

The skill works with a brief alone. Brand Studio is an optional companion that runs in a browser. Open the local [Brand Studio](brand-studio/index.html) file. It uses Postpetal, a fictional campaign planner. Its sample content is a simulation.

Brand Studio stores directions in this browser. Export a PNG for the artwork or a JSON file to reopen a direction. An export may include photos you supplied. Check it before sharing.

| Tool | What it does | How the skill uses it |
| --- | --- | --- |
| Brand Studio | Compare visual directions, pin assets and try a new format. | `remix-brand` can inspect the controls with `path brand-studio` when asked. The example accepts a direction file, not an arbitrary brand kit. |

## Connect your own copy

Both modes can use the bundled copy. In Personal mode you can point Remix to your own copy instead. Replace the example path with a real HTML file.

```sh
python3 -B install.py --personal --brand-studio "/path/to/brand-studio/index.html"
python3 -B core/library.py status
```

The lookup first checks your connection in Personal mode. Otherwise it resolves the bundled `tools/brand-studio/index.html`. A connection identifies a file. It never launches or changes a tool on its own.

Without the tool, Remix Brand compares directions in conversation. To remove a connection use `python3 -B install.py --disconnect brand_studio`. This leaves the connected file untouched.
