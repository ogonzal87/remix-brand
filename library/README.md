# Brand Precedents

`remix-brand` and `remix-brand-distill` read the same index. The shared lookup builds it on demand from the **17 shared notes** in [decisions](decisions/). Personal mode adds private digests from a separate workspace. The index is built in memory for each lookup. A row ends in `shared` or `private`.

This library is small on purpose. It holds only decisions about brand work, and it grows as new sources are distilled and published.

## Whose idea is it?

Each heading names a lesson Remix draws from the material. **Source summary** paraphrases the linked account. **Remix’s take** explains how we think the decision might apply elsewhere. **Try** describes an experiment we propose. Its outcome is still an open question. If you share an example, credit the source for what they described and Remix for the proposed experiment.

## Find a decision

Each decision carries one or two discipline tags. Start with the problem. Keep a connection only if it changes what you would try. Repeated accounts of one event count as one source.

From the repository root, try the same lookup the skills use.

```sh
python3 -B core/library.py index --standard
python3 -B core/library.py show character/find-an-identity-in-a-familiar-practice --standard
```

| What are you deciding? | Notes |
| --- | --- |
| [What would people care about?](decisions/character.md) | Carry a first gesture into the next visit. Spend novelty where it changes the relationship. Give the tool people touch most a recognizable identity. Check who gets credit for a memorable campaign. Find an identity in a familiar practice. Put unusual care into one detail a client will notice. Let one animation explain what the product does. Write to the first customers yourself. |
| [Which decisions should a system make for us?](decisions/systems.md) | Automate the repeatable adaptation. Build a campaign on a pairing with one part to swap. Name the off-limits topics and skip review for the rest. |
| [How can we get past the obvious idea?](decisions/unexpected.md) | Break one of your own taste preferences. Put the message on something the audience already handles. |
| [How can people steer AI while they think?](decisions/voice.md) | Give an ordinary word several visible meanings. |
| [How will the work reach people?](decisions/reach.md) | Give each city its own account and its own faces. Pay for reach when the product is too plain to spread. Film it so the voice can be replaced. |

The [digest format](schema/decision.md) describes how to add personal notes. The shared Markdown sections keep their IDs, derived from filenames and headings. Preserve those IDs when editing. Private digests have explicit IDs. [Installation and scope](../README.md) explain how to select a library.

## Reuse the notes

The original summaries and experiments are available under [CC BY 4.0](../LICENSES/CC-BY-4.0.txt). Follow the source links for the creators’ own accounts. See [attribution and exclusions](../NOTICE.md).
