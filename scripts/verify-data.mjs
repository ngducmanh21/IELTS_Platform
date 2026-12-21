import { readFile, access } from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root = new URL('../public/', import.meta.url);
const workspace = await readFile(new URL('workspace.js', root), 'utf8');
const base = (await readFile(new URL('app.js', root), 'utf8')).split('const labels=')[0];
const completion = await readFile(new URL('completion-ui.js', root), 'utf8');
const data = await readFile(new URL('mock-data.js', root), 'utf8');
const state = vm.runInNewContext(workspace + '\n' + base + '\n' + data + '\n' + completion + '\nenrichPracticeData();initializeMockTests();addQuestionTemplates();({tests,FULL_EXAMS,UI_MOCK});', {document:{addEventListener(){}},structuredClone});
const ids = state.tests.map(t => t.id);
assert.equal(new Set(ids).size, ids.length, 'Test IDs must be unique');
for (const test of state.tests) {
  for (const q of test.questions || []) {
    if (q.type === 'gap') assert.ok(String(q.answer).trim());
    else for (const i of Array.isArray(q.answer) ? q.answer : [q.answer]) assert.ok(q.options[i] !== undefined, `Invalid answer: ${test.id}`);
  }
}
for (const exam of state.FULL_EXAMS) {
  for (const id of exam.partIds) assert.ok(ids.includes(id), `Missing full-test part: ${id}`);
  if (['Reading','Listening'].includes(exam.skill)) assert.equal(exam.partIds.reduce((sum,id)=>sum+state.tests.find(t=>t.id===id).questions.length,0),40);
}
for (let i=0;i<state.UI_MOCK.dictation.length;i++) {await access(new URL(`assets/audio/dictation-${i}.mp3`,root));await access(new URL(`assets/audio/dictation-${i}-female.mp3`,root));}
for (const t of state.tests.filter(t=>t.skill==='Speaking')) for (let i=0;i<t.prompts.length;i++) await access(new URL(`assets/audio/${t.id}-${i}.mp3`,root));
for (const file of ['index.html','styles.css','workspace.css','platform.css','completion-ui.css','completion-ui.js','app.js','workspace.js','mock-data.js','platform.js']) await access(new URL(file,root));
console.log(`Verified ${state.tests.length} test records, ${state.FULL_EXAMS.length} full/mock exams, and audio assets.`);
