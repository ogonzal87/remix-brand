# Remix Brand

**Remix Brand is an AI partner for exploring visual directions.**

Give it a message, an audience and what the brand must keep. It proposes distinct art directions, tests the strongest one across formats and tells you where it breaks. It draws on a [library of brand decisions](library/README.md) that you can add to.

Remix Brand is part of Remix, a small family of AI design partners. [Remix Product](https://github.com/ogonzal87/remix-product) explores product ideas, [Remix Brand](https://github.com/ogonzal87/remix-brand) explores visual directions and [Remix Design Systems](https://github.com/ogonzal87/remix-ds) tests component rules. Each one is a separate download with its own library.

## How it works

Remix Brand is two skills and a library of notes. A skill is a plain text file of instructions for your AI. The library holds 17 decisions distilled from interviews and articles, and you can add your own.

1. **Get it.** Download this repository. Attach one file to a chat app, or run one command for a coding agent. Both are described below.
2. **Bring a brief.** Type “Use remix-brand” and describe the audience, the message and what the brand must keep.
3. **Get directions.** Remix Brand starts from the simplest credible execution, then describes distinct visual ideas for the same message in plain language. It recommends one, makes the trade-off concrete and asks you one question.
4. **Riff and test.** Answer the question or push back. Ask it to take the strongest piece into a different format, or to try a much longer headline or a missing photo, and see where the direction breaks.
5. **Add your own notes.** Give `remix-brand-distill` an interview or article you saved. It lists the decisions worth reusing, you pick the ones you want, and it saves those to a private library on your computer.

## Set up

Pick the row that matches how you work.

| You use | Set up | Start with |
| --- | --- | --- |
| ChatGPT, Claude, Grok, Gemini or another chat app | Attach [chat/remix-brand.md](chat/remix-brand.md) to a conversation or project. No installation. | “Use remix-brand” |
| Codex | Run the installer below. | `$remix-brand` |
| Claude Code | Run the installer below. | `/remix-brand` |
| Grok Build | Run the installer below. | `/remix-brand` |
| Gemini CLI | Run the installer below. | “Use remix-brand” |
| Another agent that reads `SKILL.md` folders | Run the installer with `--skills-dir "/path/to/its/skills"`. | Name the skill |

The chat file holds both skills and the shared library in one document. A chat app cannot save to your computer, so Distill shows its result there without saving it. To keep your own library, use a coding agent.

### Install for coding agents

Keep the complete folder where you want the installation to live. The installer links both skills to this copy, so they stay next to the library they read. Use Python 3.9 or newer on a system that supports directory symlinks. The installation has been tested on macOS and Linux. It needs no package download, API key or server. You still need an AI agent to use the skills in conversation.

From the folder containing `install.py`, run these commands.

```sh
python3 -B install.py
python3 -B core/library.py status
```

On a new installation expect `standard | 17 shared | 0 private | 17 total`. Open a fresh conversation in your agent. If your current session still shows the old list, restart the client.

## Try it

> Use remix-brand. We sell a weekend pottery class. How could the offer stand out on a poster and still feel like us in a newsletter?

| Skill | When to use it | A question you can ask |
| --- | --- | --- |
| [Brand](skills/remix-brand/SKILL.md) · `remix-brand` | Turn a message into distinct visual ideas and test whether the direction holds across formats. | How could the offer stand out on a poster and still feel like us in a newsletter? |
| [Distill](skills/remix-brand-distill/SKILL.md) · `remix-brand-distill` | Add reusable decisions from a source you select to your [library](library/README.md). | What did this designer try, why did they change it and where would it fail? |

[Brand Studio](tools/README.md) is an optional browser companion. The skill works without it.

## Run Brand Studio with Codex

From the downloaded Remix Brand folder, run `python3 -B studio.py` with Python 3.9+ and a recent Codex CLI signed in through `codex login` with ChatGPT. Studio opens on this computer. Choose **Add reference** to explore three interpretations, then **Use as direction** to try one across the canvas. Each direction gets its own layouts and controls. Open **Compare → Compare example references** to try two recorded runs on the same brief. No skill installation or API key is needed.

Analysis sends a resized reference, brand name and brief to OpenAI using your Codex access and plan limits. Editing, saving and exporting run locally. See [the Studio guide](tools/README.md#generate-from-a-reference) for details.

## Add your own notes

The shared library is a starting point. Your own curated notes make it yours. This needs a coding agent, because the notes are saved on your computer.

Run this once from this folder.

```sh
python3 -B install.py --personal
```

Then hand Distill a source you saved.

> Use remix-brand-distill. Read the attached interview. Save useful decisions in my private library. Tell me which ones could change my next design and where they might fail.

Provide a source file with its original URL and labeled timestamps or Markdown headings. Distill checks each [note](library/schema/decision.md) against that file before saving, so every claim points to a passage you can open. Your notes live in `~/.remix/library/`, outside this folder, and are never uploaded or added to the shared library. If you install more than one Remix repository, they share that private library, so a note you save from one is available to the others. A new decision appears on the next lookup. Saving a clip never means you endorse it.

There are two modes. **Standard** uses the [shared library](library/README.md) alone. **Personal** adds your notes and optional design principles. Ask “Use only the public library for this brief” whenever you want a Standard run.

### Connect existing notes

This step is optional. Give the installer the paths you want to use. Supply either option or both. Your files stay where they are.

```sh
python3 -B install.py --personal --inbox "/path/to/clips" --judgment "/path/to/principles.md"
```

The note and inbox must live outside this checkout. The reader uses the text below a heading called **Working principles** until the next heading. Start each principle with a bold phrase, followed by its reasoning or an exception.

```md
## Working principles

**Let people protect a detail while exploring.** Test whether the detail still works in a new format.
```

Ask “What did you borrow from me?” to distinguish your preferences from other people’s decisions and the agent’s interpretation. Distill keeps personal judgment separate from evidence.

### Verify the scope

```sh
python3 -B core/library.py status
python3 -B core/library.py index --standard
python3 -B core/library.py show character/build-the-brand-from-something-the-staff-already-do --standard
python3 -B core/library.py find "campaign" --standard
```

Pass `--standard` or `--personal` after a command for one lookup. Run `python3 -B install.py --standard` to change the default without deleting your library. Run `python3 -B install.py --personal` to switch back. Standard skips personal notes and inboxes. It cannot erase information already shared with an agent.

## Publish a note to this library

This is for maintainers. Ask Distill to publish, from a git clone of this repository.

> Use remix-brand-distill. Read the attached clip and publish the brand decisions to the shared library.

Distill first lists the notes in the chat, numbered, and waits for you to pick. It writes only your picks in the shared format, updates the index, rebuilds the chat file, runs the tests and opens a pull request. Nothing reaches the main branch until you merge it. If a decision belongs to another Remix library, Distill says so and continues there when you have a clone of it.

## Where things live

| Location | What belongs there |
| --- | --- |
| [library/](library/README.md) | Shared decisions, source links, disciplines and the digest format. |
| [core/](core/guide.md) | One lookup and one set of rules for applying evidence. |
| [skills/](skills/) | Brand and Distill. |
| [chat/](chat/remix-brand.md) | One generated file for chat apps. |
| [tools/](tools/README.md) | Brand Studio, plus instructions for connecting your own copy. |
| `~/.remix/` | Your own `library/` and `settings.json`. This workspace lives outside the checkout. |

The installer links the skills into `~/.agents/skills/`, which Codex, Grok Build and Gemini CLI read, and `~/.claude/skills/` for Claude Code. You can set `CLAUDE_CONFIG_DIR` and `REMIX_HOME` to absolute paths before installing. Keep those environment variables consistent when you run it.

Lookup runs locally. In Personal mode the agent can see private summaries and the passages it requests. Keep private drafts, source files and personal settings outside the checkout. Back up your private workspace and original notes separately.

## Update and verify

Update the complete checkout in place and rerun `python3 -B install.py`. Existing links and personal settings are preserved. If a different skill already occupies a destination, the installer stops before creating any links.

After changing a skill, the guide or the shared library, run `python3 -B core/chat.py` to rebuild the chat file.

Run `python3 -B -m unittest discover -s tests -v` from this folder to exercise a fresh installation, isolated libraries and updates using fictional data.

## Reuse

The original software, skills and Brand Studio use the [MIT license](LICENSE). The shared decision notes, their index metadata and the READMEs use [CC BY 4.0](LICENSES/CC-BY-4.0.txt). See [credits and scope](NOTICE.md) for attribution, font and image licenses, and third-party exclusions.
