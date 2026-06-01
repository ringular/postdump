// ============================================================
// Sample Posts — Curated writing examples across styles
// Used by the Sample Posts onboarding screen.
// ============================================================

export interface SamplePost {
  id: string;
  content: string;
  platform: 'linkedin' | 'x';
  style: string; // e.g. 'storytelling', 'data-driven', 'humorous', 'direct', 'thoughtful'
  label: string; // short display label like "Storytelling"
}

// 12 posts — 6 LinkedIn, 6 X — across 5 styles
export const SAMPLE_POSTS: SamplePost[] = [
  // ──────────────────── LINKEDIN ────────────────────
  {
    id: 'li-storytelling',
    platform: 'linkedin',
    style: 'storytelling',
    label: 'Storytelling',
    content: `Three years ago, I was convinced I'd never learn to code.

I'd tried five times. Watched the courses. Read the books. Nothing stuck.

Then a friend told me: "Stop trying to learn everything. Learn one thing that solves a problem you actually have."

So I did. I learned just enough Python to automate my monthly expense spreadsheet. Took me two afternoons.

That tiny win unlocked everything. Within six months I'd built a dashboard for my team. Within a year I'd switched roles.

The lesson isn't "learn to code." The lesson is: motivation follows momentum, not the other way round.

Start ludicrously small. Ship something in 2 hours. Let the dopamine do the rest.`,
  },

  {
    id: 'li-data-driven',
    platform: 'linkedin',
    style: 'data-driven',
    label: 'Data-driven',
    content: `We ran the same A/B test three times. Three different conclusions.

Version A: +4% conversion (p < 0.05). Great, ship it.
Version B: +7% conversion. Wait, which one is this?
Version C: -2%. Now I'm confused.

Turns out the test framework was running multiple variants simultaneously and our traffic allocation was non-deterministic. We'd been "testing" random noise for six weeks.

Three things this cost us:
• 6 weeks of roadmap delay 
• 2 mis-shipped "winners" with zero real lift
• One very awkward investor update

The fix was embarrassingly simple: a single flag that enforced mutual exclusion. Two hours of work. Six weeks of waste.

Don't let your infrastructure lie to you. Audit your testing framework before you trust its output.`,
  },

  {
    id: 'li-direct',
    platform: 'linkedin',
    style: 'direct',
    label: 'Direct',
    content: `If you're hiring for a senior role, stop asking LeetCode questions.

Here's what actually matters:
- Can they debug a production incident in 30 minutes?
- Can they explain a technical decision to a non-technical stakeholder?
- Have they maintained a system for 12+ months through changing requirements?

Hire for the job they'll do, not the interview you wish you could give.

The best engineers I've worked with would fail most FAANG-style interviews. And the best interviewees I've seen were mediocre engineers.

There's a reason for that.`,
  },

  {
    id: 'li-thoughtful',
    platform: 'linkedin',
    style: 'thoughtful',
    label: 'Thoughtful',
    content: `Something I've been thinking about: the pressure to be "always shipping."

I took three weeks off from building last month. No commits. No deploys. No "what I shipped this week" posts.

I read books. Walked a lot. Had conversations that had nothing to do with work.

When I came back, I rewrote a core module in two days that I'd been stuck on for two months. The solution was obvious, I just couldn't see it through the noise.

We've optimised for visible output at the cost of invisible insight. The best ideas don't come from grinding. They come from space.

If you're stuck, step away. The work will still be there. Your perspective might be different.`,
  },

  {
    id: 'li-humorous',
    platform: 'linkedin',
    style: 'humorous',
    label: 'Humorous',
    content: `My resume: "Led cross-functional initiative resulting in 40% efficiency gain."

The reality: I wrote a 12-line Python script that replaced a 3-person manual process and nobody told me I was supposed to build a whole platform so I just... didn't.

The script is still running. Two years later. Zero maintenance.

I'm not sure if this makes me a great engineer or a terrible employee but the servers are up and nobody's complaining so I'm calling it a win.

Sometimes the best solution is the one that gets you back to lunch fastest.`,
  },

  {
    id: 'li-thoughtful-2',
    platform: 'linkedin',
    style: 'thoughtful',
    label: 'Thoughtful',
    content: `The best career advice I ever got wasn't about skills or networking.

It was: "Pay attention to what you're doing when you lose track of time."

Not what you're good at. Not what pays well. Not what looks impressive.

What absorbs you so completely that hours feel like minutes.

For me, it was explaining things. Writing docs nobody asked for. Drawing diagrams on whiteboards nobody was looking at. I thought it was a distraction from "real work."

It was the real work. I just hadn't given myself permission to see it that way.

Your attention is the most honest signal you have. Listen to it.`,
  },

  // ──────────────────── X / TWITTER ────────────────────
  {
    id: 'x-direct',
    platform: 'x',
    style: 'direct',
    label: 'Direct',
    content: `hot take: microservices were a solution to organisational scaling problems that we sold as technical best practice

if your team fits in one room and your app fits on one server, you do not need 14 services and a Kafka cluster`,
  },

  {
    id: 'x-humorous',
    platform: 'x',
    style: 'humorous',
    label: 'Humorous',
    content: `me, writing code at 11pm: "this is elegant, this is beautiful, future me will weep with gratitude"

me, reading same code at 9am: "who wrote this garbage and what were they trying to do"`,
  },

  {
    id: 'x-data-driven',
    platform: 'x',
    style: 'data-driven',
    label: 'Data-driven',
    content: `analysed 200 SaaS landing pages. the #1 predictor of conversion rate wasn't copy, design, or pricing.

it was: did the visitor understand what the product does within 5 seconds?

median conversion rate when the answer was "yes": 4.2%
median when "no": 1.3%

clarity > cleverness. every time.`,
  },

  {
    id: 'x-thoughtful',
    platform: 'x',
    style: 'thoughtful',
    label: 'Thoughtful',
    content: `the most underrated skill in tech: knowing when to say "I don't know"

spent years pretending I knew things. exhausting. ineffective.

now I lead with uncertainty and people trust me more, not less

confidence isn't having all the answers. it's being comfortable with the questions`,
  },

  {
    id: 'x-storytelling',
    platform: 'x',
    style: 'storytelling',
    label: 'Storytelling',
    content: `junior dev: "let me over-engineer this with a framework"

mid dev: "let me keep it simple, just a few functions"

senior dev: "let me over-engineer this with a framework... but I can explain exactly why, and I know when to delete it"

growth is a spiral, not a line`,
  },

  {
    id: 'x-direct-2',
    platform: 'x',
    style: 'direct',
    label: 'Direct',
    content: `the fastest way to learn something: build it in public and be wrong loudly

someone will correct you within 10 minutes and you'll learn more from their reply than from 3 hours of reading docs

the internet is the world's best code review and it runs 24/7`,
  },
];
