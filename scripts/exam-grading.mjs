import { readFileSync } from 'node:fs'

const file = process.env.IELTS_EXAM_KEYS_PATH || '/var/lib/ielts/private/exam-keys.json'
let keys
function loadKeys(){
  if(!keys)keys=JSON.parse(readFileSync(file,'utf8'))
  return keys
}

export function grade(id,answers){
  const bank=loadKeys()
  const questions=Object.hasOwn(bank,id)?bank[id]:null
  if(!questions||!answers||typeof answers!=='object'||Array.isArray(answers))return null
  const normalize=value=>String(value).trim().toLowerCase().replace(/[.,!?]+$/,'')
  let score=0,total=0
  for(const [i,q] of questions.entries()){
    const value=answers[i]
    total+=q.type==='multi'?q.answer.length:1
    if(value==null||value==='')continue
    if(q.type==='multi'){
      if(Array.isArray(value)&&value.length<=q.answer.length){
        const selected=new Set(value.filter(v=>v!==''&&v!==null).map(Number))
        score+=q.answer.filter(n=>selected.has(n)).length
      }
    }else if(q.type==='gap'){
      score+=Number([q.answer,...(q.accept||[])].some(a=>normalize(a)===normalize(value)))
    }else score+=Number(!Array.isArray(value)&&Number(value)===q.answer)
  }
  return {score,total,feedback:questions}
}
