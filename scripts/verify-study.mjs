import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'
import {createServer} from 'node:http'
import {coach} from './coach.mjs'

const history=[]
const context=vm.createContext({
  document:{addEventListener(){}},allHistory:()=>history,
  tests:['Reading','Writing','Listening','Speaking'].map(skill=>({id:skill,skill,minutes:20,level:'B1'}))
})
vm.runInContext(await readFile(new URL('../public/study.js',import.meta.url),'utf8'),context)
const run=code=>vm.runInContext(code,context)
assert.equal(run('monday(new Date(2026,11,27)).getDate()'),21)
assert.equal(run('accuracy([{score:2,total:3},{score:1,total:1}])'),'75%')
run("const p={days:weekday,current:'5.5',target:'7.0',goals:{Writing:'8.5'},minutes:30,exam:'2999-01-01'}")
assert.equal(run('createSchedule(p)[0].id'),'Writing')
assert.equal(run('new Set(createSchedule(p).slice(0,4).map(x=>x.id)).size'),4)
assert.equal(run("createSchedule({...p,exam:'2000-01-01'}).length"),0)
assert.equal(run("createSchedule({...p,days:['CN']}).every(x=>new Date(x.date).getDay()===0)"),true)
const listen=s=>new Promise(resolve=>s.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+s.address().port)))
const mock=createServer(async(req,res)=>{
  let raw=''
  for await(const chunk of req)raw+=chunk
  const {model,messages}=JSON.parse(raw)
  const content=Array.isArray(messages[1].content)?messages[1].content[1].input_audio.format:model
  res.end(JSON.stringify({choices:[{message:{content}}]}))
})
const server=createServer((req,res)=>coach(req,res,server.address().port))
try{
  delete process.env.IELTS_AI_KEY
  process.env.IELTS_AI_URL=await listen(mock)
  process.env.IELTS_AI_MODEL='text-test'
  process.env.IELTS_AUDIO_MODEL='audio-test'
  const origin=await listen(server)
  const send=(mode,site=origin)=>fetch(origin,{method:'POST',headers:{origin:site,'Content-Type':'application/json'},body:JSON.stringify({mode,prompt:'Test',response:'Test',audio:'UklG'})})
  assert.equal((await send('Tutor','https://example.org')).status,403)
  assert.equal((await send('Unknown')).status,400)
  for(const mode of ['Tutor','Writing','Speaking','Audio']){
    assert.equal((await (await send(mode)).json()).answer,mode==='Audio'?'wav':'text-test')
  }
  delete process.env.IELTS_AI_URL
  assert.equal((await send('Tutor')).status,503)
  console.log('Verified schedule, analytics and coach adapter with local test responses.')
}finally{server.close();mock.close()}
