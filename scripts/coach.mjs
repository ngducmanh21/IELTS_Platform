// Local-only adapter for a Chat Completions compatible service.
export async function coach(req,res,port){
  const fail=status=>{res.writeHead(status);res.end()}
  if(req.method!=='POST'||!['localhost','127.0.0.1'].some(h=>req.headers.origin==='http://'+h+':'+port&&req.headers.host===h+':'+port)||req.headers['content-type']!=='application/json')return fail(403)
  const {IELTS_AI_URL:url,IELTS_AI_MODEL:model,IELTS_AI_KEY:key}=process.env
  if(!url||!model)return fail(503)
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){
    raw+=chunk
    if(raw.length>10600000)return fail(413)
  }
  let data
  try{data=JSON.parse(raw)}catch{return fail(400)}
  const {mode,prompt,response,audio}=data||{}
  if(!['Writing','Speaking','Tutor','Audio'].includes(mode)||typeof prompt!=='string'||typeof response!=='string'||!response.trim())return fail(400)
  if(prompt.length+response.length>64000)return fail(413)
  if(mode==='Audio'&&!process.env.IELTS_AUDIO_MODEL)return fail(503)
  if(mode==='Audio'&&(typeof audio!=='string'||!audio.startsWith('UklG')))return fail(400)
  const content=mode==='Audio'?[{type:'text',text:prompt},{type:'input_audio',input_audio:{data:audio,format:'wav'}}]:JSON.stringify({prompt,response})
  const instruction=mode==='Audio'?'Chép lại câu trả lời và đánh giá IELTS Speaking theo bốn tiêu chí, chỉ rõ phát âm, độ trôi chảy và lỗi cần sửa kèm ví dụ. Nếu âm thanh không rõ, không suy đoán.':mode==='Tutor'?'Giải đáp câu hỏi IELTS từng bước, giải thích paraphrase, bẫy, cho ví dụ.':
    'Nhận xét IELTS '+mode+' theo từng tiêu chí, trích lỗi và giải thích, sửa câu, gợi ý từ vựng và bản nâng cấp giữ nguyên ý. '+(mode==='Speaking'?'Chỉ có transcript. Không chấm phát âm, độ trôi chảy hay band tổng.':'Ước lượng band từng tiêu chí và tổng nếu đủ dữ liệu. Không bịa số liệu biểu đồ.')
  try{
    const headers={'Content-Type':'application/json'}
    if(key)headers.Authorization='Bearer '+key
    const upstream=await fetch(url,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(90000),
      body:JSON.stringify({model:mode==='Audio'?process.env.IELTS_AUDIO_MODEL:model,messages:[{role:'system',content:'Bạn là trợ giảng IELTS. Phản hồi bằng tiếng Việt. '+instruction},{role:'user',content}]})})
    if(!upstream.ok)return fail(502)
    const answer=(await upstream.json()).choices?.[0]?.message?.content
    if(typeof answer!=='string'||!answer.trim())return fail(502)
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify({answer}))
  }catch{return fail(502)}
}
