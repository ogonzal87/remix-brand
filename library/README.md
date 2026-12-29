# Brand Precedents

`remix-brand` and `remix-brand-distill` read the same index. The shared lookup builds it on demand from the **17 shared notes** in [decisions](decisions/). Personal mode adds private digests from a separate workspace. The index is built in memory for each lookup. A row ends in `shared` or `private`.

This library is small on purpose. It holds only decisions about brand work, and it grows as new sources are distilled and published.

## Whose idea is it?

Each heading says what to do. **Use when** names the situation, **Do** and **Why** give the advice, and **Skip if** names an exception when there is one. **Example** is what a real person or product did, and **Source** links to it. The advice is Remix’s wording unless the example says the person recommended it. An example that starts with “Imagine” is invented. If you share a note, credit the source for what they did or said and Remix for the rest.

## Find a decision

Each decision carries one or two discipline tags. Start with the problem. Keep a connection only if it changes what you would try. Repeated accounts of one event count as one source.

From the repository root, try the same lookup the skills use.

```sh
python3 -B core/library.py index --standard
python3 -B core/library.py show character/build-the-brand-from-something-the-staff-already-do --standard
```

| What are you deciding? | Notes |
| --- | --- |
| [What would people care about?](decisions/character.md) | Show people something they made last time when they return. Save special animations for moments that happen once. Put the brand’s personality in the part people use most. Check that people remember the brand, not only the ad. Build the brand from something the staff already do. Polish one detail far more than the rest. Replace decorative pictures with one animation that explains the product. Write to your first customers by hand. |
| [Which decisions should a system make for us?](decisions/systems.md) | Automate resizing only after the layout is settled. Build a campaign where only one part changes. List what is off limits and skip approval for everything else. |
| [How can we get past the obvious idea?](decisions/unexpected.md) | Try one version in a style you don’t like. Put the message on an object people already use. |
| [How can people steer AI while they think?](decisions/voice.md) | Answer a vague word with three different pictures. |
| [How will the work reach people?](decisions/reach.md) | Give each city its own social account with local people. Pay for ads when the product is too plain to go viral. Film hands, not faces, so you can change the language. |

The [digest format](schema/decision.md) describes how to add personal notes. The ID of a shared note comes from its filename and heading. If you change a heading, add the old and new ID to [renamed.json](decisions/renamed.json) so that older links still work. Private digests have explicit IDs. [Installation and scope](../README.md) explain how to select a library.

## Reuse the notes

The original notes are available under [CC BY 4.0](../LICENSES/CC-BY-4.0.txt). Follow the source links for the creators’ own accounts. See [attribution and exclusions](../NOTICE.md).
