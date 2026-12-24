import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const origin='https://ielts-platform-one-khaki.vercel.app'
const suffix=randomUUID()
function client(role){
  let id=0,cookie=''
  const email=role+'-'+suffix+'@example.invalid'
  return {email,get id(){return id},async call(path,data={},status=200,clip=''){
    const response=await fetch(origin+'/api/school/'+path,{method:'POST',headers:{origin,cookie,'Content-Type':clip?'audio/wav':'application/json','x-clip':clip,'x-student-id':String(id)},body:clip?data:JSON.stringify(data)})
    assert.equal(response.status,status,path)
    if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
    if(path==='attachment'&&status===200)return Buffer.from(await response.arrayBuffer())
    const body=await response.json()
    if(path==='session')id=body.user.id
    return body
  }}
}
const teacher=client('teacher'),student=client('student'),db=new DatabaseSync('/var/lib/ielts/school.sqlite')
try{
  const invite=readFileSync('/var/lib/ielts/teacher-code.txt','utf8').trim()
  for(const actor of [teacher,student]){
    await actor.call('register',{email:actor.email,name:'Deployment check',password:randomUUID(),...(actor===teacher?{invite}:{})})
    await actor.call('session')
  }
  await teacher.call('create-class',{name:'Deployment check'},201)
  const [group]=(await teacher.call('classes')).classes
  await student.call('join-class',{code:group.code})
  await teacher.call('assign',{class:group.id,title:'Essay test',lesson:'writing-cities',due:Date.now()+600000},201)
  const [task]=(await student.call('classes')).classes[0].work
  assert.equal(task.review,null)
  await teacher.call('assign',{class:group.id,student:student.id,title:'Timed submission',lesson:'writing-cities',due:Date.now()+1500},201)
  const timed=(await student.call('classes')).classes[0].work.find(row=>row.title==='Timed submission')
  await new Promise(done=>setTimeout(done,Math.max(0,timed.due-Date.now()+100)))
  await student.call('submit-assignment',{id:timed.id,content:'Late submission check'},201)
  const late=(await teacher.call('classes')).classes[0].work.find(row=>row.id===timed.id)
  assert.ok(late.created>late.due)
  await student.call('submit-assignment',{id:task.id,content:'Cities should plant more trees because shade makes it easier to walk in summer.'},201)
  const [review]=(await teacher.call('inbox')).rows
  const {draft}=await teacher.call('draft-feedback',{id:review.id})
  assert.ok(draft?.length>20)
  assert.equal((await student.call('inbox')).rows[0].feedback,null)
  await teacher.call('grade',{id:review.id,criteria:[5,6,6,6],band:6,corrected:'Cities should plant more trees.',feedback:draft})
  assert.equal((await student.call('inbox')).rows[0].feedback,draft)
  await teacher.call('import-material',{material:{skill:'Listening',title:'Bad',questions:[{}]}},400)
  const materials=[
    {skill:'Reading',title:'Test passage',passage:'The test starts in June.',questions:[{type:'gap',q:'Month?',answer:'June',why:'The passage gives the month.'}]},
    {skill:'Writing',part:2,title:'Test essay',prompt:'Discuss the role of libraries.'},
    {skill:'Speaking',part:1,title:'Test speaking',prompts:['What do you read?']},
    {skill:'Vocabulary',title:'Test set',words:[{word:'borrow',meaning:'mượn'}]}
  ]
  await teacher.call('import-material',{material:{...materials[0],questions:[{type:'gap',q:'Month?',why:'Month in passage.'}]}},400)
  const header='524946462600000057415645666d74201000000001000100401f0000803e00000200100064617461020000000000'
  const sample=Buffer.from(header,'hex')
  const audio='data:audio/wav;base64,'+sample.toString('base64')
  const listening=await teacher.call('import-material',{material:{...materials[0],skill:'Listening'},audio},201)
  assert.equal((await student.call('material-audio',{id:listening.id})).audio,audio)
  for(const material of materials){
    const {id}=await teacher.call('import-material',{material},201)
    assert.ok((await student.call('materials')).items.some(item=>item.id===id))
  }
  const lesson='speaking-hometown'
  await teacher.call('assign',{class:group.id,lesson,title:'Audio assignment',due:Date.now()+600000},201)
  const speaking=(await student.call('classes')).classes[0].work.find(w=>w.lesson===lesson)
  const clips=[]
  for(let i=0;i<2;i++){
    const key=lesson+'-'+i+'-'+randomUUID()
    await student.call('clip',sample,200,key)
    clips.push({question:i,key})
  }
  await student.call('submit-assignment',{id:speaking.id,clips},201)
  const audioReview=(await teacher.call('inbox')).rows.find(r=>r.lesson===lesson)
  assert.deepEqual(audioReview.audioQuestions,[0,1])
  for(const question of audioReview.audioQuestions)assert.deepEqual(await teacher.call('attachment',{id:audioReview.id,question}),sample)
  console.log('Speaking assignment: both submitted recordings retrieved by teacher.')
  await teacher.call('reset-student',{class:group.id,student:student.id,password:randomUUID()})
  await student.call('inbox',{},401)
  console.log('Production classroom, assignment, AI draft isolation, marking, import validation and password reset passed.')
}finally{
  db.exec('PRAGMA foreign_keys=ON; BEGIN')
  try{
    for(const actor of [teacher,student]){
      const account=db.prepare('SELECT id FROM users WHERE email=?').get(actor.email)
      if(!account)continue
      const id=account.id
      for(const sql of [
        'DELETE FROM recipients WHERE assignment IN (SELECT a.id FROM assignments a JOIN classes c ON c.id=a.class WHERE c.teacher=?)',
        'DELETE FROM assignments WHERE class IN (SELECT id FROM classes WHERE teacher=?)',
        'DELETE FROM members WHERE class IN (SELECT id FROM classes WHERE teacher=?)',
        'DELETE FROM classes WHERE teacher=?','DELETE FROM marking WHERE review IN (SELECT id FROM reviews WHERE teacher=?)',
        'DELETE FROM reviews WHERE teacher=?','DELETE FROM imports WHERE teacher=?','DELETE FROM recordings WHERE uid=?','DELETE FROM sessions WHERE uid=?','DELETE FROM users WHERE id=?'
      ])db.prepare(sql).run(id)
    }
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  db.close()
}
