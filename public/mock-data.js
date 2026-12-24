const UI_MOCK = {
  sources:['STN Practice','STN Academic','STN Mock Test'],
  topics:['Education','Environment','Community','Technology','Travel'],
  words:[
    {word:'vivid',meaning:'sống động, rõ nét',definition:'Producing clear and strong images in the mind.',example:'A vivid image can make a word easier to remember.',translation:'Một hình ảnh sống động có thể giúp bạn nhớ từ dễ hơn.'},
    {word:'sustainable',meaning:'bền vững',definition:'Able to continue without exhausting resources.',example:'The city is investing in sustainable transport.',translation:'Thành phố đang đầu tư vào giao thông bền vững.'},
    {word:'efficient',meaning:'hiệu quả',definition:'Working well without wasting time or energy.',example:'A short daily routine can be more efficient.',translation:'Một thói quen ngắn mỗi ngày có thể hiệu quả hơn.'},
    {word:'recall',meaning:'nhớ lại',definition:'To bring information back into your memory.',example:'Try to recall the word before checking the answer.',translation:'Hãy thử nhớ lại từ trước khi xem đáp án.'},
    {word:'resources',meaning:'nguồn lực, tài nguyên',definition:'Supplies used to achieve a purpose.',example:'Libraries provide valuable learning resources.',translation:'Thư viện cung cấp những tài nguyên học tập giá trị.'},
    {word:'familiar',meaning:'quen thuộc',definition:'Well known to you.',example:'Connect new vocabulary with familiar places.',translation:'Kết nối từ mới với các địa điểm quen thuộc.'},
    {word:'pedestrian',meaning:'người đi bộ',definition:'A person travelling on foot.',example:'This street is a pedestrian area.',translation:'Con phố này là khu vực dành cho người đi bộ.'},
    {word:'intervals',meaning:'các khoảng thời gian',definition:'Periods between events.',example:'Review the words at regular intervals.',translation:'Ôn các từ ở những khoảng thời gian đều đặn.'}
  ],
  dictation:[
    ['Welcome to our community library.','Chào mừng bạn đến với thư viện cộng đồng.'],
    ['We are open every weekday.','Chúng tôi mở cửa vào tất cả các ngày trong tuần.'],
    ['Please bring a photo ID.','Vui lòng mang theo giấy tờ có ảnh.'],
    ['The conversation club meets on Thursday.','Câu lạc bộ hội thoại gặp nhau vào thứ Năm.'],
    ['You do not need to register.','Bạn không cần đăng ký.'],
    ['Please arrive ten minutes early.','Vui lòng đến sớm mười phút.'],
    ['The train leaves at eight fifteen.','Tàu khởi hành lúc tám giờ mười lăm.'],
    ['Breakfast is included in the price.','Bữa sáng đã được bao gồm trong giá.'],
    ['We can visit the museum after lunch.','Chúng ta có thể đến bảo tàng sau bữa trưa.'],
    ['A little practice every day makes a difference.','Luyện tập một chút mỗi ngày sẽ tạo nên sự khác biệt.']
  ],
  sampleEssay:'The chart compares the number of visits to a community library by three age groups in 2020 and 2025. Overall, library visits increased in all three groups. Adults aged 18–59 remained the largest group, while the figures for younger and older visitors also rose.\n\nIn 2020, adults recorded 40 thousand visits, compared with 20 thousand for people under 18. By 2025, these figures had reached 55 thousand and 35 thousand respectively. Both groups therefore experienced an increase of 15 thousand visits.\n\nThe group aged 60 and over made the fewest visits in each year. However, their number doubled from 15 thousand to 30 thousand. Although this group remained smaller than the others, its proportional growth was the strongest.\n\nTaken together, the figures indicate a broad increase in library use across the community. The overall number of visits rose from 75 thousand to 120 thousand over the five-year period.',
  draftEssay:'The chart illustrate the number of visits to a library in two different years. Overall, visits increased in every age group, and adults had the most visits.\n\nIn 2020, adults made 40 thousand visits. This number increased to 55 thousand in 2025. Young people also increased from 20 to 35 thousand. The older group was more lower, at 15 thousand in 2020, but reached 30 thousand five years later.\n\nIt is clear that the library became more popular. There are many reasons for this growth, such as better services and more interesting books.',
  criteria:{
    Writing:[['TA','Task Achievement','Đáp ứng yêu cầu đề bài',6.5],['CC','Coherence & Cohesion','Mạch lạc và liên kết',6],['LR','Lexical Resource','Từ vựng',6.5],['GR','Grammatical Range','Ngữ pháp',6]],
    Speaking:[['FC','Fluency & Coherence','Trôi chảy và mạch lạc',6.5],['LR','Lexical Resource','Từ vựng',6],['GR','Grammatical Range','Ngữ pháp',6],['PR','Pronunciation','Phát âm',6.5]]
  },
  corrections:[
    {code:'GR',before:'The chart illustrate',after:'The chart illustrates',why:'Chủ ngữ “The chart” là số ít nên động từ cần thêm -s.'},
    {code:'LR',before:'more lower',after:'lower',why:'“Lower” đã là dạng so sánh hơn, không dùng thêm “more”.'},
    {code:'TA',before:'There are many reasons for this growth, such as better services and more interesting books.',after:'Total visits rose from 75 thousand to 120 thousand.',why:'Task 1 yêu cầu mô tả dữ liệu được cung cấp, tránh suy đoán nguyên nhân.'},
    {code:'CC',before:'Young people also increased',after:'The number of visits by younger people also increased',why:'Nêu rõ đối tượng tăng là số lượt ghé thư viện, giúp câu văn rõ nghĩa.'}
  ],
  comments:[{name:'Mai Anh',text:'Mình thấy chia bài viết theo từng đoạn dễ theo dõi hơn.',time:'2 giờ trước'},{name:'Minh Khoa',text:'Nên xem lại câu sai rồi làm lại một lần để nhớ cách xử lý.',time:'Hôm qua'}],
  notifications:[{title:'Kế hoạch tuần này đã sẵn sàng',text:'Một buổi Reading và một buổi Listening đang chờ bạn.',route:'plan'},{title:'Đến giờ ôn 8 từ vựng',text:'Ôn nhanh những từ đã gặp trong bài luyện.',route:'vocabulary'},{title:'Bài chấm Writing minh họa',text:'Khám phá nhận xét theo bốn tiêu chí.',route:'review/writing-learning'}]
};
let FULL_EXAMS=[];
function initializeMockTests(){
  tests.forEach((t,i)=>Object.assign(t,{source:i%2?'STN Academic':'STN Practice',topic:UI_MOCK.topics[i%5],part:t.skill==='Reading'||t.skill==='Listening'?1:t.skill==='Writing'?(t.task||2):t.id==='speaking-hometown'?1:2,kind:'single',questionType:t.questions?'Multiple choice':t.skill==='Writing'?(t.task===1?'Bar chart':'Opinion essay'):'Speaking topic',cover:['book','city','headphones','travel','chart','park','mic','skills'][i]}));
  const memory=tests[0],cities=tests[1],listen=tests[2];
  const advanced=[
    {id:'reading-headings',title:'Memory strategies · Matching headings',questionType:'Matching headings',skill:'Reading',base:memory,questions:[{type:'matching',q:'Paragraph 1',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:0,why:'The opening paragraph introduces meaningful connections.'},{type:'matching',q:'Paragraph 2',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:1,why:'Paragraph 2 explains the memory palace.'},{type:'matching',q:'Paragraph 3',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:2,why:'Paragraph 3 introduces spaced review.'}]},
    {id:'reading-features',title:'Greener cities · Matching information',questionType:'Matching information',skill:'Reading',base:cities,questions:[{type:'matching',q:'Which paragraph explains why cities retain heat?',options:['A','B','C','D'],answer:0,why:'Paragraph A explains heat absorption by concrete and asphalt.'},{type:'matching',q:'Which paragraph discusses fair distribution of resources?',options:['A','B','C','D'],answer:2,why:'Paragraph C discusses using data to prioritise neighbourhoods.'},{type:'multi',q:'Choose TWO cooling measures mentioned in the passage.',options:['Reflective roofs','Removing every road','Trees','Closing libraries'],answer:[0,2],why:'Trees and reflective roofs are both mentioned.'}]},
    {id:'listening-map',title:'Community centre · Map labelling',questionType:'Map labelling',skill:'Listening',base:listen,map:true,questions:[{type:'matching',q:'Reception',options:['A · Entrance','B · Main hall','C · Garden','D · Café'],answer:0,why:'On the demonstration plan, reception is by the entrance.'},{type:'matching',q:'Conversation club',options:['A · Entrance','B · Main hall','C · Garden','D · Café'],answer:1,why:'The main hall hosts group activities in this sample.'},{type:'multi',q:'Which TWO documents are mentioned in the library announcement?',options:['Photo ID','Proof of address','School report','Train ticket'],answer:[0,1],why:'The announcement asks for photo ID and proof of address.'}]},
    {id:'listening-table',title:'Library information · Table completion',questionType:'Table completion',skill:'Listening',base:listen,table:true,questions:[{type:'gap',q:'Weekday closing time (hour)',answer:'6',accept:['six'],why:'The library closes at six.'},{type:'gap',q:'Saturday closing time (hour)',answer:'4',accept:['four'],why:'The library closes at four on Saturday.'},{type:'gap',q:'Conversation club room',answer:'3',accept:['three'],why:'The club meets in Room Three.'}]}
  ];
  for(const x of advanced){const {base,...rest}=x;tests.push({...structuredClone(base),...rest,source:'STN Academic',kind:'single',level:'B2–C1',minutes:20})}
  for(const [type,title] of [['line','Transport choices over time'],['pie','Household spending'],['table','Library visits by age'],['process','Recycling paper'],['map','A community centre layout']]){tests.push({...structuredClone(tests.find(t=>t.id==='writing-learning')),id:'writing-'+type,title:'Task 1 · '+title,chartType:type,prompt:({line:'The line graph shows changes in the use of public transport and private cars between 2020 and 2025. Summarise the main features and make comparisons where relevant.',pie:'The pie chart shows the proportion of household spending in four categories. Summarise the information and make comparisons where relevant.',table:'The table shows library visits by age group in 2020 and 2025. Summarise the main features and compare the figures.',process:'The diagram shows the stages in paper recycling. Summarise the process by describing the main stages.',map:'The plan shows the layout of a community centre. Describe the main features and locations.'})[type],source:'STN Academic',questionType:type,topic:'Community'})}
  tests.push({...structuredClone(tests.find(t=>t.id==='speaking-skill')),id:'speaking-part3',title:'Part 3 · Learning and society',part:3,prompts:['Why do people need to keep learning throughout life?','Should schools focus more on practical skills?','How has technology changed the way people learn?'],source:'STN Academic'});
  installOriginals();
  tests.push(...youpassReceptive);
  for(const [title,subtitle,prompt,modelEssay,modelSource] of youpassWriting){
    tests.push({id:'youpass-writing-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),skill:'Writing',part:2,task:2,minutes:40,level:'IELTS Academic',title,subtitle,prompt,modelEssay,modelSource,source:'YouPass',instructions:'Viết ít nhất 250 từ.'})
  }
  for(const {title,questions} of youpassSpeaking){
    tests.push({id:'youpass-speaking-'+questions[0].url.split('/').pop(),skill:'Speaking',part:1,title,subtitle:'Speaking Part 1',level:'IELTS Academic',source:'YouPass',minutes:Math.max(3,questions.length),prompts:questions.map(q=>q.prompt),promptLinks:questions.map(q=>q.url)})
  }
  for(const item of youpassTaskOne){
    tests.push({...item,skill:'Writing',part:1,task:1,minutes:20,level:'IELTS Academic',source:'YouPass',
      kind:'single',chart:true,subtitle:item.questionType,instructions:'Viết ít nhất 150 từ.'})
  }
  const speakingMockParts = ['speaking-hometown','speaking-skill','speaking-part3'].map((source,index)=>{
    const part=structuredClone(tests.find(t=>t.id===source))
    part.sampleExt='wav'
    part.id='mock-speaking-part-'+(index+1)
    if(index===0)part.prompts.push('How do you usually travel around your town?', 'Where do you like to spend weekends?', 'What would you change about your neighbourhood?', 'What do you usually do in the morning?', 'Do you prefer studying alone?', 'Where do you concentrate best?', 'What do you enjoy reading?', 'How do you choose a book?', 'Do you ever recommend books to friends?')
    if(index===1)part.prompts=part.prompts.slice(0,1)
    if(index===2)part.prompts.push('What can communities do to help adults learn new skills?')
    tests.push(part)
    return part.id
  })
  FULL_EXAMS.push({id:'full-writing',title:'IELTS Academic Writing · Full Test',skill:'Writing',partIds:['writing-learning','writing-cities'],questions:2,minutes:60,source:'STN Mock Test',kind:'full'},{id:'full-speaking',title:'IELTS Speaking · Parts 1–2–3',skill:'Speaking',partIds:['speaking-hometown','speaking-skill','speaking-part3'],questions:3,minutes:15,source:'STN Mock Test',kind:'full'},{id:'mock-academic',title:'IELTS Academic · Mock Test 01',skill:'All',partIds:[...FULL_EXAMS.find(x=>x.id==='full-reading').partIds,...FULL_EXAMS.find(x=>x.id==='full-listening').partIds,'writing-learning','writing-cities',...speakingMockParts],questions:4,minutes:165,source:'STN Mock Test',kind:'mock'});
}
