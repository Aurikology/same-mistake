# Same Mistake

Wrong answers usually follow a rule. Find it.

A student who writes 52 − 38 = 26 isn't guessing. They took the smaller digit from the bigger one, and they'll do it again. Type in a few of a student's answers, and Same Mistake names the rule, shows how it gives each answer, predicts the next wrong one, and suggests something to try.

If it isn't sure, it picks the next question to ask. You can also try to fool it: pick a wrong rule, answer its questions, and see if it catches you.

## Run it

It is a static page with no build step and no dependencies. The diagnosis uses no AI model, and nothing typed leaves the page.

    npm start           # http://localhost:4321
    npm test            # needs Node 20 or later
    npm run evaluate    # rebuilds evaluation.json, about 2 minutes

## How it works

- `rules.js`: 13 wrong rules for subtraction and 5 for adding fractions, each written as a procedure that really does the sum the wrong way.
- `diagnose.js`: Bayes' rule over those procedures. It allows for slips, and "no rule at all" is always an option. It names a rule only at 90% or more, with at least two wrong answers explained. The next question is the one the remaining rules disagree on most.

## How well it works

Simulated students follow one rule and slip on 1 question in 10 (1,400 students per line, subtraction):

| Questions | Chosen by the app | Random |
|---|---|---|
| 1 | 71% | 40% |
| 2 | 93% | 57% |
| 3 | 97% | 68% |
| 8 | 100% | 88% |

Across all the tests it named a wrong rule 9,608 times and never picked the wrong one. For 2,000 students whose mistakes followed no rule, it blamed a rule once.

These students are simulated and use rules the app already knows. It has not been tried with real students yet.

## What testing changed

- The first evaluation run crashed: when a student's mistakes fit no rule, every rule fell below the cut-off and there was no next question to choose. Rules are now compared with each other, and a test covers it.
- The first font drew zeros with a slash. That is a bad idea on a page about zeros, so the font changed.

## Where the rules come from

Brown and Burton (1978), "Diagnostic models for procedural bugs in basic mathematical skills", and VanLehn (1990), *Mind Bugs*. The idea of diagnosing arithmetic bugs by computer is theirs. What this adds is a page anyone can open, the next-question chooser, and the "no rule" option.

Built December 2026 with Claude Code (AI) writing much of the code. MIT licence.
