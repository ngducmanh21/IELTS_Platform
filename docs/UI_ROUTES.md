# Frontend review map

This release uses mock data and local browser storage. No backend or AI grading service is required.

| Route | Reviewable flow |
| --- | --- |
| `/#dashboard` | Goal, exam date, sample skill trends, activity calendar, recommended tasks, recent attempts |
| `/#practice` | Skill/source/part/question-type filters, unfinished/completed tabs, pagination, full test cards |
| `/#exam-detail/full-reading` | 3 parts, 40 questions, start/resume/restart |
| `/#exam-detail/full-listening` | 4 sections, 40 questions, audio playback |
| `/#exam-detail/full-writing` | Task 1 and Task 2 |
| `/#exam-detail/full-speaking` | Parts 1, 2 and 3 |
| `/#exam-detail/mock-academic` | Combined 12-part academic mock flow |
| `/#full/{exam-id}` | Part navigation, answer drafts, running total timer, submission confirmation |
| `/#full-result/{exam-id}` | Per-part results and illustrative overall report |
| `/#test/reading-headings` | Matching heading controls |
| `/#test/reading-features` | Matching information and multiple-answer controls |
| `/#test/listening-map` | Plan labelling controls |
| `/#test/listening-table` | Table completion |
| `/#test/writing-line` | Line chart prompt |
| `/#test/writing-pie` | Pie chart prompt |
| `/#test/writing-process` | Process diagram prompt |
| `/#test/writing-map` | Plan prompt |
| `/#review/writing-learning` | Original essay, annotated corrections, criterion filters, upgrades, sample, local discussion |
| `/#review/speaking-hometown` | Sample transcript, pronunciation/fluency report, criterion panels |
| `/#plan` | Goals, date, learning days, weekly tasks, completion checkboxes |
| `/#history` | Skill filtering, title search, review links |
| `/#vocabulary` | Search/sort, add words, learned states, flashcards |
| `/#dictation` | Sentence count, repeated audio, speed, hints, word comparison, session summary |
| `/#shadowing` | Sentence list, model audio, recording, sample recording, comparison |
| `/#profile` | Editable local learner profile and goals |
| `/#help` | FAQ and locally stored feedback |

## Mock-data boundary

- Writing/Speaking criterion scores, annotated error examples, dashboards and recommendations are illustrative.
- Reading/Listening answer scoring and Dictation word comparison run locally.
- Full Reading/Listening use repeated sample question banks to populate a complete 40-question layout.
- Audio is synthesized demonstration content.
- Dictation, vocabulary and planning interactions persist in browser storage.
- Speaking/Shadowing offer a sample recording for interface review without microphone access.
- Backend integration can later replace records in `public/mock-data.js` and local-storage adapters.

## Validation

`npm run build` checks JavaScript syntax and validates IDs, answer indices, all full-test part references, 40-question totals and audio asset availability. Browser checks cover full-test navigation/results, matching/multiple-answer scoring, Writing feedback tabs, Dictation comparison, flashcards, plan form and desktop/mobile layouts.
