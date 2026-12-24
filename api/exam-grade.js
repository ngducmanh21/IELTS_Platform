import keys from '../scripts/exam-keys.json' with {type:'json'}

export function grade(id,answers){
  const questions=Object.hasOwn(keys,id)?keys[id]:null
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
export default function handler(req,res){
  if(req.method!=='POST')return res.status(405).end()
  const result=grade(req.body?.id,req.body?.answers)
  res.setHeader('Cache-Control','no-store')
  return result?res.status(200).json(result):res.status(400).json({error:'Đề hoặc bài nộp không hợp lệ.'})
}
