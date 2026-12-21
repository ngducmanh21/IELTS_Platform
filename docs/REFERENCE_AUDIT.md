# YouPass reference audit and implementation scope

Last observed: 2026-12-21. This record distinguishes direct browser observations from mock designs. It is not a claim of exhaustive or pixel-identical replication.

## Direct observations

| Reference | Observed | Implemented counterpart |
| --- | --- | --- |
| YouPass Reading catalogue | Single/full sections, source and question-type filters, completed/unfinished states | Catalogue filters, full exam cards, completion state, pagination |
| Authenticated Reading practice | Independent panes, draggable split, Highlight H, Notes N, dictionary T, notes/settings, answer navigation | Reading workspace, text tools, notes, dictionary, layout/settings |
| Authenticated Listening practice | Question sheet, audio player, replay/speed, note tools and finish action | Listening workspace, audio/range controls, multiple answer templates |
| Authenticated Writing Task 1 | Prompt/chart/guidance, paragraph editor, word count, sample toggle, dictionary | Free/guided editor, charts, sample panel, four-step writing checklist |
| Public graded Writing sample | Four criteria, original/corrections/upgrade/sample tabs, error filters, feedback | Labelled illustrative report with those tabs and interactions |
| Authenticated Speaking Part 1 | Topic selector, prompt/audio, record action, step-by-step hints and dictionary | Speaking workspace, prompts, planner, recording/sample recording, editable mock transcript |
| Dashboard and vocabulary | Goals/date/calendar/history; contextual word information; learning/mastered vocabulary | Dashboard, plan/history, word notebook, flashcard/quiz and local review schedule |
| Dictation | Session length, sentence-by-sentence audio, repeats/speed, hidden-word hints, comprehension milestones | Dictation session, hints, comparison, comprehension checkpoint, summary |
| `https://shadowing.youpass.vn/#/cau/t01-q1-s1` | Topic/question sequence, model sentence, Vietnamese toggle, female/male voice, speed/volume, microphone, match meter with 80% marker | Shadowing steps, two synthesized voices, controls, mock match feedback, free response step |
| Full Reading catalogue | Full tests grouped by source, progress count and start controls | Full test detail, preflight, part/question overview, timer, confirmation and results |

## Not confirmed end to end on YouPass

- Every full-test transition, timeout and submitted result variant. The catalogue was observed; the attempted start did not expose a stable full-test session in the inspected tab.
- Speaking processing and graded results after recording. No user voice was recorded or sent to YouPass during inspection.
- Paid PRO grading/builders and every content-dependent state. No paid request or quota-consuming submission was made.
- Hidden account, network, moderation, quota and server-failure states.

These areas have functional mock screens in this frontend. Their interaction designs should be reviewed as proposed implementations rather than verified replicas.

## Added frontend states

- Demo login, registration, email verification, recovery and reset; passwords are never stored or transmitted.
- Draft resume/restart, save-and-exit confirmation, preflight audio check, answer overview, submission confirmation and expired-attempt handling.
- Loading, error, empty, offline, saving, saved, submitting, grading, grading-failure, expiry, microphone-denied, audio-failure, quota and success previews.
- Drag/drop with keyboard/select fallback, ordering, summary, form, diagram, flow-chart, yes/no/not-given and short-answer templates.
- Writing planning/review stages, chart zoom, speaking transcript review, remedial question workflow, Dictation comprehension/summary, Shadowing comparison and vocabulary scheduling.

Open `/#ui-review` to inspect the routes and states. Backend, real authentication and real grading remain out of scope for this frontend review.
