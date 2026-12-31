# What AI component libraries leave out, December 2026

On 29 December 2026 we compared our 20 AI components with five other sets, to find what is worth adding. The answer was not another chat bubble.

| Set | What it has, as listed on that day |
| --- | --- |
| [AI Elements for the AI SDK](https://elements.ai-sdk.dev/llms.txt) | About 50 parts: messages, reasoning, tools, plans, confirmation, checkpoints, voice, code, a canvas |
| [AI Elements in shadcn/ui](https://ui.shadcn.com/docs/ai-elements) | 21 patterns, since October 2026 |
| [Elements by assistant-ui](https://www.tool-ui.com) | 151 pieces, the widest: approval, handoff, permission grant, checkpoints, comparison, confidence |
| [prompt-kit](https://www.prompt-kit.com/llms.txt) | 19 parts around the chat |
| [CopilotKit](https://github.com/CopilotKit/CopilotKit) | A framework with a chat interface. Read only from its description |

They all cover the conversation well. The gap is what comes after an answer: steering it, trusting it and putting it right. [Smashing Magazine](https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/) describes some of these as patterns: a preview of what will happen, a dial for independence, an action log with undo. Research prototypes such as [LLMartini](https://arxiv.org/html/2510.19252) put several answers together. We found none of the eight below as a component in these sets.

| New here | The closest thing elsewhere | What is different |
| --- | --- | --- |
| Autonomy | Permission grant: one capability, yes or no | All actions in one list, and a cut you move through it |
| Undo trail | Checkpoints: back to a point in time | Any single step, with what was built on it, and until when |
| Decision deck | Approval card: one question | Many questions from many agents, answered with a throw or a key |
| Dry run | Reviewable diff: code | Many values at once, now and after, with rows to take out |
| Splice | Comparison: two options, one winner | The best pieces of each become one answer |
| Assumptions | Confidence: which claims are guesses | The guess can be changed, and only what hangs on it is out of date |
| Rewrite | Message branches: one version or the other | The words travel, so you see what changed |
| Tone pad | Regenerate menu | Two directions at once, and one sentence for the model |

## How sure we are

We read the lists these projects publish and searched the web for each idea. We did not go through every package on npm, so “nobody has this” is not something we can say. “Not in the sets people compare us with” is.
