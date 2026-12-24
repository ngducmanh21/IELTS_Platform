import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { accounts } from './accounts.mjs'
process.env.IELTS_TEACHER_CODE='local-test-invitation'
const api=accounts(':memory:')
const server=createServer((req,res)=>api(req,res,server.address().port))
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const origin='http://127.0.0.1:'+server.address().port
function browser(){
  let cookie='',id=0
  return async (path,data={},status=200)=>{
    const clip=path==='clip',headers={origin,cookie,'x-student-id':String(id),'x-clip':'example-0','content-type':clip?'audio/webm':'application/json'}
    const res=await fetch(origin+'/api/school/'+path,{method:'POST',headers,body:clip?data:JSON.stringify(data)})
    assert.equal(res.status,status,path)
    if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
    if(status===200&&['listen','attachment'].includes(path))return res.text()
    const body=await res.json()
    if(path==='session')id=body.user?.id||0
    return body
  }
}
try{
  const student=browser(),teacher=browser(),other=browser(),second=browser()
  const account=name=>({name,email:name+'@example.org',password:'temporary-test-password'})
  await teacher('register',{...account('teacher'),invite:'wrong'},403)
  await teacher('register',{...account('teacher'),invite:process.env.IELTS_TEACHER_CODE})
  const target=(await teacher('session')).user.id
  await student('register',account('learner'))
  await student('session')
  await other('register',account('other'))
  await other('session')
  await student('sync',{study:{stn_history:'[]'},version:0})
  await second('login',account('learner'))
  assert.equal((await second('session')).study.stn_history,'[]')
  await second('sync',{study:{},version:0},409)
  await student('clip','test audio')
  assert.equal(await second('listen'),'test audio')
  await student('submit',{title:'Example',content:'Transcript',teacher:target,clip:'example-0'},201)
  await student('clip','new audio')
  const [row]=(await teacher('inbox')).rows
  assert.equal(await teacher('attachment',{id:row.id}),'test audio')
  assert.equal((await other('inbox')).rows.length,0)
  await other('attachment',{id:row.id},404)
  const grade={id:row.id,band:7.5,feedback:'Test feedback'}
  await student('grade',grade,403)
  await teacher('grade',grade)
  assert.equal((await second('inbox')).rows[0].feedback,grade.feedback)
  await teacher('create-class',{name:'Test group'},201)
  const [group]=(await teacher('classes')).classes
  await student('join-class',{code:group.code})
  const [{members}]=(await teacher('classes')).classes
  assert.equal(members.length,1)
  const work={class:group.id,student:members[0].id,lesson:'writing-cities',title:'Writing test',due:Date.now()+60000}
  await teacher('assign',work,201)
  const [task]=(await student('classes')).classes[0].work
  await other('submit-assignment',{id:task.id,content:'Not assigned'},403)
  await student('submit-assignment',{id:task.id,content:'My essay'},201)
  const review=(await teacher('classes')).classes[0].work[0].review
  await teacher('grade',{id:review,criteria:[6,7,6.5,7],corrected:'Edited essay',band:6.5,feedback:'Published'})
  assert.ok((await student('classes')).classes[0].work[0].graded)
  assert.equal((await student('inbox')).rows[0].corrected,'Edited essay')
  await student('draft-feedback',{id:review},403)
  await teacher('import-material',{material:{skill:'Listening',title:'Bad',questions:[{}]}},400)
  await teacher('import-material',{material:{skill:'Vocabulary',title:'Set',words:[{word:'one',meaning:'một'}]}},201)
  assert.equal((await student('materials')).items.length,1)
  await teacher('reset-student',{class:group.id,student:members[0].id,password:'fresh-test-password'})
  await student('inbox',{},401)
  await student('login',{...account('learner'),password:'fresh-test-password'})
  await student('session')
  await student('logout')
  await student('inbox',{},401)
  console.log('Verified sessions, sync conflicts, teacher review, recording isolation and logout.')
}finally{server.close()}
