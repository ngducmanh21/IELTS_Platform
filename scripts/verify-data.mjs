import { readFile, access } from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root = new URL('../public/', import.meta.url);
const workspace = await readFile(new URL('workspace.js', root), 'utf8');
const base = (await readFile(new URL('app.js', root), 'utf8')).split('const labels=')[0];
const completion = await readFile(new URL('completion-ui.js', root), 'utf8');
const youpass = (await Promise.all(['youpass-task-one.js','youpass-writing.js'].map(file=>readFile(new URL(file,root),'utf8')))).join('\n');
const speaking = await readFile(new URL('youpass-speaking.js', root), 'utf8');
const receptive = await readFile(new URL('youpass-receptive.js', root), 'utf8');
const data = receptive + '\n' + speaking + '\n' + youpass + '\n' + await readFile(new URL('mock-data.js', root), 'utf8');
const bank = await readFile(new URL('bank.js',root),'utf8')+'\n'+await readFile(new URL('speaking-bank.js',root),'utf8');
const exams = await readFile(new URL('exams.js',root),'utf8');
const state = vm.runInNewContext(bank+'\n'+exams+'\n'+workspace + '\n' + base + '\n' + data + '\n' + completion + '\nenrichPracticeData();initializeMockTests();addQuestionTemplates();({tests,FULL_EXAMS,UI_MOCK});', {document:{addEventListener(){}},structuredClone});
const privateKeys=JSON.parse(await readFile(new URL('../scripts/exam-keys.json',root),'utf8'));
for(const t of state.tests.filter(t=>t.serverGraded))t.questions.forEach((q,i)=>{assert.equal(q.answer,undefined);Object.assign(q,privateKeys[t.id][i])});
const writingModels = state.tests.filter(t => t.skill === 'Writing' && t.source === 'YouPass' && t.modelEssay);
assert.deepEqual([1, 2].map(task => writingModels.filter(t => t.task === task).length), [409, 513]);
assert.equal(new Set(writingModels.map(t => t.modelSource)).size, writingModels.length);
const taskOne = state.tests.filter(t => t.source === 'YouPass' && t.task === 1);
assert.equal(taskOne.length, 412);
for (const t of taskOne) await access(new URL(t.chartImage, root));
for (const t of writingModels) {
  assert.ok(t.prompt.trim() && t.modelEssay.split(/\n\s*\n/).length >= 3, 'Missing model for '+t.id);
  assert.ok(!/^(?:\$[\da-f]+)$/m.test(t.modelEssay) && new URL(t.modelSource).hostname === 'youpass.vn', 'Invalid model source for '+t.id);
}
const ids = state.tests.map(t => t.id);
assert.equal(new Set(ids).size, ids.length, 'Test IDs must be unique');
assert.equal(new Set(state.FULL_EXAMS.map(ex=>ex.id)).size,state.FULL_EXAMS.length);
for (const test of state.tests) {
  if(test.formats){
    assert.deepEqual([...new Set(test.questions.map(q=>q.format))],[...test.formats]);
    assert.ok(test.questions.every(q=>q.why?.trim()&&q.q?.trim()));
  }
  for (const q of test.questions || []) {
    if (q.type === 'gap') assert.ok(String(q.answer).trim());
    else for (const i of Array.isArray(q.answer) ? q.answer : [q.answer]) assert.ok(q.options[i] !== undefined, `Invalid answer: ${test.id}`);
  }
}
for(const t of state.tests.filter(t=>t.audioExt)) await access(new URL('assets/audio/'+t.audioFile+'.'+t.audioExt,root));
for (const exam of state.FULL_EXAMS) {
  const prompts=exam.partIds.flatMap(id=>state.tests.find(t=>t.id===id)?.questions?.map(q=>q.q)||[]);
  assert.equal(new Set(prompts).size,prompts.length,'Repeated questions in '+exam.id);
  for (const id of exam.partIds) assert.ok(ids.includes(id), `Missing full-test part: ${id}`);
  if (['Reading','Listening'].includes(exam.skill)) assert.equal(exam.partIds.reduce((sum,id)=>sum+state.tests.find(t=>t.id===id).questions.reduce((n,q)=>n+(q.requiredChoices||1),0),0),40);
}
for (let i=0;i<state.UI_MOCK.dictation.length;i++) {await access(new URL(`assets/audio/dictation-${i}.mp3`,root));await access(new URL(`assets/audio/dictation-${i}-female.mp3`,root));}
for(const t of state.tests.filter(t=>t.promptLinks)){assert.equal(t.promptLinks.length,t.prompts.length);assert.ok(t.promptLinks.every(url=>/^https:\/\/e-learning\.youpass\.vn\/practice\/speaking-part-1\/\d+$/.test(url)))}
for (const t of state.tests.filter(t=>t.skill==='Speaking'&&!t.promptLinks)) for (let i=0;i<t.prompts.length;i++) await access(new URL(`assets/audio/${t.id}-${i}.${t.sampleExt||"mp3"}`,root));
for (const file of ['index.html','interface.js','interface.css','school.js','exams.js','bank.js','speaking-bank.js','study.css','styles.css','workspace.css','platform.css','completion-ui.css','completion-ui.js','study.js','app.js','workspace.js','mock-data.js','platform.js']) await access(new URL(file,root));
console.log(`Verified ${state.tests.length} test records, ${state.FULL_EXAMS.length} full/mock exams, and audio assets.`);
