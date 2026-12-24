import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const origin='https://ielts-platform-one-khaki.vercel.app'
const suffix=randomUUID()
function client(role){
  let id=0,cookie=''
  const email=role+'-'+suffix+'@example.invalid'
  return {email,get id(){return id},async call(path,data={},status=200){
    const response=await fetch(origin+'/api/school/'+path,{method:'POST',headers:{origin,cookie,'Content-Type':'application/json','x-student-id':String(id)},body:JSON.stringify(data)})
    assert.equal(response.status,status,path)
    if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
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
  await student.call('submit-assignment',{id:task.id,content:'Cities should plant more trees because shade makes it easier to walk in summer.'},201)
  const [review]=(await teacher.call('inbox')).rows
  const {draft}=await teacher.call('draft-feedback',{id:review.id})
  assert.ok(draft?.length>20)
  assert.equal((await student.call('inbox')).rows[0].feedback,null)
  await teacher.call('grade',{id:review.id,criteria:[5,6,6,6],band:6,corrected:'Cities should plant more trees.',feedback:draft})
  assert.equal((await student.call('inbox')).rows[0].feedback,draft)
  await teacher.call('import-material',{material:{skill:'Listening',title:'Bad',questions:[{}]}},400)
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
        'DELETE FROM reviews WHERE teacher=?','DELETE FROM sessions WHERE uid=?','DELETE FROM users WHERE id=?'
      ])db.prepare(sql).run(id)
    }
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  db.close()
}
