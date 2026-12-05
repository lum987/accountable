# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected, what the checks caught, and the branch's commits since `main` (fixes made by hand during the build count too).
2. Earlier mistakes are listed in the review findings sections of `docs/STATUS.md`. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. The same kind of mistake in two places counts, even within one change. If a tool can catch it, add it to the checks instead, and prove the check fails on the code from before the fix.
3. Remove anything out of date.
4. Run `npm run check:quick`, and tell the person what changed in the harness and which mistakes were seen only once, so the next round can spot a repeat.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
