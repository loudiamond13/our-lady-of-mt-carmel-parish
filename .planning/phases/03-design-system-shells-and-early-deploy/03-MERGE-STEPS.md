# Phase 3: the end of the phase

*Created: 2026-12-29T16:28:43-06:00 · Updated: 2026-12-29T16:28:43-06:00*

These steps were Task 1 of plan 03-32. The deploy itself moved to Phase 6 (D-337). The reviews and the merge stay here and come after plan 03-31. They need no hosting. "Proof file" means `03-MERGE-PROOF.md` in this folder. The owner rules of the plans of this phase apply.

<files>.planning/phases/03-design-system-shells-and-early-deploy/03-MERGE-PROOF.md, .planning/phases/03-design-system-shells-and-early-deploy/03-REVIEW-DISPOSITION.md, .planning/phases/03-design-system-shells-and-early-deploy/03-SECURITY.md</files>
  <precondition>`03-REVIEW.md`, `03-REVIEW-DISPOSITION.md` and `03-SECURITY.md` are in the phase folder, and every finding in them has an outcome: fixed, put off with a reason, or accepted by the owner. If one is missing, stop and say so: the code review and the security review of this branch are run first, in the main session (D-316).</precondition>
  <read_first>
    - .planning/PROJECT.md, rulings D-85, D-118, D-224, D-301, D-303, D-316, D-318
    - `03-REVIEW.md`, `03-REVIEW-DISPOSITION.md`, `03-SECURITY.md` and `03-EARLY-CHECKS.md` in the phase folder
    - 03-RESEARCH.md, assumptions A3, A11 and A12
    - The merge record of Phase 2 in `.planning/phases/02-extra-gates/` (how its branch was pushed and merged)
  </read_first>
  <action>
    First show the owner a short list: how many findings each review had, how many are fixed, and each one that was put off or accepted, with its reason. Do the same for the problems in `03-EARLY-CHECKS.md` (D-318). A finding without an outcome gets one first. A repair is made test first, and the review looks at the repaired lines again. The rows of the security review that belong to the real host stay open until Plan 06-02, Task 3 (the second deploy), which gives each one an outcome. The list says so, and their ids go into the proof file.

    Then ask for a yes to push the phase branch and open its pull request. A yes given in Plan 35 does not count for this push. If the pull request of Plan 35 is still open, use it. Before the push run the scans that the project uses before each push. Wait for all checks. A red check is repaired on the branch, test first. If the keep-rules check says that Web Deploy is missing on the build machine, and Plan 35 did not settle that, stop and give the owner options. Record each answer as a dated ruling.

    Right before the merge window, look for changes that no review has seen. Run `git diff --name-only REVIEWED LAST -- . ":(exclude).planning"`. REVIEWED stands for the commit that the reviews covered, and LAST for the last commit of the pull request. If the two reviews covered different commits, use the older one. The code review and the security review both look at the changed lines of every file in that list, in the main session. A repair that was looked at already keeps its result. Each finding gets an outcome in `03-REVIEW-DISPOSITION.md` or `03-SECURITY.md`.

    Write the section "Changes after the reviews" into the proof file: each file, why it changed, what both reviews found, and the outcome. If the list was empty, write "None". LAST is now the reviewed commit, and the proof file names it. A repair after that starts this step again. Commit and push these notes and wait for the checks before the merge window opens.

    The merge is the owner's act, through `node tools/merge/merge-pull-request.mjs <number>`. A session may start it, but never clicks.

    After the merge: wait until `ci` and `codeql` have passed on `main`, and write down that commit id. Run `git fetch origin main`, then the same comparison between the reviewed commit and the merged one. It must list nothing. If it lists a file, tell the owner, and both reviews look at that file first. The next phase starts on a new branch from the new `main`.
  </action>
  <instructions>
    1. Here is what the two reviews found, and what became of each point. Is anything in the list not right for you?
    2. May I push the phase branch and open its pull request? Everyone can see it then. A yes also covers repairs and notes for this pull request, until the merge.
    3. All checks are green now. These files changed after the reviews, and this is what a second look at them found. I start the merge window. Read the title and the results in it, tick the boxes of the pull request that are true, and click Merge. Phase 4 starts from this work.
  </instructions>
  <verification>
    - The proof file names the commit that the reviews covered, and the numbers of findings by outcome.
    - `gh run list --branch main --limit 5` shows `ci` and `codeql` as passed for the merged commit.
    - `git diff --name-only REVIEWED MERGED -- . ":(exclude).planning"` lists nothing, with the reviewed and the merged commit id in place of the two words. Quote it.
  </verification>
  <acceptance_criteria>
    - "Changes after the reviews" in the proof file has an outcome for each file, or says "None".
    - No finding is without an outcome, the answers to 1 and 2 are in the proof file or in rulings, and the owner did the merge.
  </acceptance_criteria>
  <resume-signal>The owner answers questions 1 and 2, and later clicks in the merge window. If the owner is away, park this in `.planning/BACKLOG.md`. Nothing after it can start.</resume-signal>
