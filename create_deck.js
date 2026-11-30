const pptxgen = require('pptxgenjs');
const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'HunarSuno';
pptx.subject = 'Round 2 hackathon prototype pitch';
pptx.title = 'HunarSuno - Practical skills deserve a voice';
pptx.company = 'HunarSuno';
pptx.lang = 'en-IN';
pptx.theme = { headFontFace: 'Aptos Display', bodyFontFace: 'Aptos', lang: 'en-IN' };
pptx.defineSlideMaster({
  title: 'BASE',
  background: { color: 'F6F8FC' },
  objects: [
    { line: { x: 0.55, y: 7.08, w: 12.2, h: 0, line: { color: 'E4E9F1', width: 1 } } },
    { text: { text: 'HUNARSUNO  /  ROUND 2 PROTOTYPE', options: { x: 0.58, y: 7.13, w: 5.4, h: 0.18, fontFace: 'Aptos', fontSize: 7.5, bold: true, color: '8A96A8', margin: 0 } } },
  ],
  slideNumber: { x: 12.45, y: 7.11, color: '8A96A8', fontFace: 'Aptos', fontSize: 8 }
});
const C = { navy:'101828', ink:'172235', blue:'3559D8', blue2:'5575EA', mint:'82DEC6', green:'167D66', pale:'EAF0FF', paper:'F6F8FC', white:'FFFFFF', muted:'778398', line:'E4E9F1', amber:'F2B15F', softMint:'E3F6EF', lightBlue:'EFF3FF', lightGray:'F0F3F8', red:'B65D55' };
const S = pptx.ShapeType;
function txt(slide, text, x, y, w, h, size=14, color=C.ink, bold=false, opts={}) {
  slide.addText(text, { x,y,w,h,fontFace:opts.fontFace || (bold ? 'Aptos Display' : 'Aptos'),fontSize:size,color,bold,margin:0,breakLine:false,fit:'shrink',valign:opts.valign || 'mid',paraSpaceAfterPt:0,bullet:opts.bullet,align:opts.align || 'left',transparency:opts.transparency, ...opts });
}
function rect(slide,x,y,w,h,fill, radius=0.14, line=fill, transparency=0) {
  slide.addShape(S.roundRect,{x,y,w,h,rectRadius:radius,fill:{color:fill,transparency},line:{color:line,transparency:line===fill?100:0,width:1}});
}
function dot(slide,x,y,d,fill){slide.addShape(S.ellipse,{x,y,w:d,h:d,fill:{color:fill},line:{color:fill,transparency:100}})}
function title(slide,kicker,heading,sub=''){
  txt(slide,kicker.toUpperCase(),0.68,0.45,6,0.22,8.5,C.green,true,{});
  txt(slide,heading,0.68,0.78,11.9,0.55,27,C.navy,true);
  if(sub) txt(slide,sub,0.68,1.39,11.6,0.37,11,C.muted,false);
}
function tag(slide,text,x,y,w,color=C.blue,bg=C.pale){rect(slide,x,y,w,0.27,bg,0.09,bg);txt(slide,text,x+0.09,y+0.01,w-0.18,0.22,7.5,color,true,{});}

// Slide 1 — Cover
{
  const slide=pptx.addSlide(); slide.background={color:C.navy};
  // quiet abstract voice-wave motif
  for(let i=0;i<8;i++){
    const h=0.38 + (i%3)*0.28;
    slide.addShape(S.roundRect,{x:8.15+i*0.39,y:2.45-h/2,w:0.12,h,rectRadius:0.06,fill:{color:i%2?C.mint:C.blue2,transparency:12},line:{color:C.navy,transparency:100}});
  }
  slide.addShape(S.ellipse,{x:8.05,y:1.55,w:3.75,h:3.75,line:{color:'30415C',width:1.2,transparency:18},fill:{color:C.navy,transparency:100}});
  slide.addShape(S.ellipse,{x:8.55,y:2.05,w:2.75,h:2.75,line:{color:'30415C',width:1.2,transparency:18},fill:{color:C.navy,transparency:100}});
  rect(slide,0.75,0.75,1.65,0.42,'1D3347',0.1,'1D3347');
  txt(slide,'EDUCATION  /  INDIA',0.91,0.82,1.35,0.22,8,C.mint,true,{});
  txt(slide,'hunar',0.75,1.62,1.53,0.5,27,C.white,true,{fontFace:'Aptos Display'});
  txt(slide,'suno',2.18,1.62,1.45,0.5,27,C.mint,true,{fontFace:'Aptos Display'});
  txt(slide,'Practical skills\ndeserve a voice.',0.75,2.38,7.2,1.36,36,C.white,true,{breakLine:false,valign:'mid',fontFace:'Aptos Display'});
  txt(slide,'A voice-first practical learning prototype for ITI and polytechnic students.',0.78,4.02,6.25,0.62,15,'C2CDDC',false,{breakLine:false,valign:'top'});
  tag(slide,'ROUND 2 WORKING PROTOTYPE',0.78,5.02,2.52,C.mint,'1D3347');
  txt(slide,'Electrician scenarios  •  English, Hindi & Marathi  •  Voice + text fallback',0.78,5.66,7.9,0.35,10,'A7B5C8',false);
  txt(slide,'HunarSuno',8.55,5.9,2.7,0.4,14,C.white,true,{align:'center'});
  txt(slide,'Practice  /  Reflect  /  Improve',8.10,6.28,3.6,0.28,9,'9DB0C8',false,{align:'center'});
}

// Slide 2 — Problem and solution
{
  const slide=pptx.addSlide('BASE'); title(slide,'01  /  Problem & solution','Practical knowledge needs practice, not just notes.','Vocational learners need more chances to explain decisions in realistic situations and receive useful feedback.');
  rect(slide,0.68,2.05,5.55,3.95,C.white,0.16,C.line);
  tag(slide,'THE LEARNING GAP',0.98,2.35,1.55,'A86B2A','FFF3E0');
  txt(slide,'Students may know the steps, but struggle to explain the “why”.',0.98,2.82,4.75,0.85,21,C.navy,true,{valign:'top'});
  const pains=[['Limited 1:1 time','One instructor cannot give every learner unlimited viva practice.'],['Language confidence','English fluency or accent can make technical explanations harder.'],['Few repeat attempts','Learners need safe, low-pressure opportunities to practise.']];
  pains.forEach((p,i)=>{
    dot(slide,1.0,4.05+i*0.56,0.11,C.amber);
    txt(slide,p[0],1.22,4.0+i*0.56,1.75,0.22,10,C.ink,true);
    txt(slide,p[1],2.85,4.0+i*0.56,2.95,0.34,9,C.muted,false,{valign:'top'});
  });
  rect(slide,6.48,2.05,6.14,3.95,'EAF7F2',0.16,'D7EEE5');
  tag(slide,'OUR RESPONSE',6.80,2.35,1.25,C.green,'D7F0E6');
  txt(slide,'HunarSuno turns a trade scenario into a spoken practice session.',6.80,2.82,5.2,0.85,21,C.navy,true,{valign:'top'});
  const steps=[['01','Hear a workplace scenario'],['02','Answer in your preferred language'],['03','Respond to follow-up questions'],['04','Review a transparent practice checklist']];
  steps.forEach((s,i)=>{
    dot(slide,6.84,4.05+i*0.42,0.27,C.green);
    txt(slide,s[0],6.84,4.08+i*0.42,0.27,0.16,7,C.white,true,{align:'center'});
    txt(slide,s[1],7.25,4.06+i*0.42,4.6,0.23,10,C.ink,i===3);
  });
  txt(slide,'The goal: more confident explanations and safer practical thinking.',0.78,6.34,11.4,0.3,12,C.blue,true);
}

// Slide 3 — Product flow
{
  const slide=pptx.addSlide('BASE'); title(slide,'02  /  Product experience','A simple voice loop, from scenario to feedback.','The prototype focuses on one trade first: Electrician. Two simulated workplace scenarios are implemented.');
  const steps=[
    ['01','CHOOSE','Trade, level\nand language'],
    ['02','LISTEN','Hear the scenario\nspoken aloud'],
    ['03','RESPOND','Speak or type;\nedit transcript'],
    ['04','EXPLORE','Answer follow-ups\non safety & diagnosis'],
    ['05','IMPROVE','See checklist,\nscore & next steps']
  ];
  const x0=0.7, gap=0.19, w=2.28;
  steps.forEach((s,i)=>{
    const x=x0+i*(w+gap);
    rect(slide,x,2.37,w,2.1,C.white,0.14,C.line);
    dot(slide,x+0.19,2.62,0.38,i===4?C.green:C.blue);
    txt(slide,s[0],x+0.19,2.70,0.38,0.14,8,C.white,true,{align:'center'});
    txt(slide,s[1],x+0.19,3.18,w-0.38,0.22,9,C.green,true,{});
    txt(slide,s[2],x+0.19,3.52,w-0.38,0.6,14,C.navy,true,{valign:'top'});
    if(i<4) txt(slide,'→',x+w+0.025,3.1,0.15,0.3,17,C.blue,true,{align:'center'});
  });
  rect(slide,0.72,4.92,5.85,1.1,'EFF3FF',0.12,'E1E7FA');
  txt(slide,'LANGUAGE SUPPORT',0.98,5.15,1.55,0.18,8,C.blue,true,{});
  txt(slide,'English  •  Hindi  •  Marathi',0.98,5.48,4.95,0.24,13,C.navy,true);
  rect(slide,6.78,4.92,5.85,1.1,'EAF7F2',0.12,'D7EEE5');
  txt(slide,'ACCESSIBILITY BY DESIGN',7.04,5.15,2.2,0.18,8,C.green,true,{});
  txt(slide,'Microphone where supported; editable text fallback always available.',7.04,5.47,5.1,0.32,10,C.navy,true);
  txt(slide,'Current scenarios: Motor overheating  /  Safe wiring inspection',0.78,6.45,10.8,0.22,9,C.muted,false);
}

// Slide 4 — users and impact
{
  const slide=pptx.addSlide('BASE'); title(slide,'03  /  Users & impact','Start small, measure what changes.','A focused pilot can test whether repeated spoken practice helps learners explain safe procedures more clearly.');
  rect(slide,0.72,2.08,4.05,3.98,C.navy,0.16,C.navy);
  txt(slide,'FIRST USERS',1.02,2.42,2,0.22,8,C.mint,true,{});
  txt(slide,'ITI & polytechnic\nElectrician learners',1.02,2.88,3.3,0.92,24,C.white,true,{valign:'top'});
  txt(slide,'Especially learners in smaller cities and rural communities who have limited access to repeated individual practice.',1.02,4.13,3.2,0.83,11,'C2CDDC',false,{valign:'top'});
  tag(slide,'INITIAL PILOT TARGET',1.02,5.26,1.93,C.mint,'1D3347');
  const metrics=[['100','students'],['2–3','institutes'],['5–10','instructors']];
  metrics.forEach((m,i)=>{
    const x=5.15+i*2.45;
    rect(slide,x,2.08,2.18,1.36,C.white,0.13,C.line);
    txt(slide,m[0],x+0.18,2.34,1.8,0.43,25,C.blue,true);
    txt(slide,m[1],x+0.18,2.88,1.8,0.2,10,C.muted,true);
  });
  txt(slide,'FOUR-WEEK PILOT SIGNALS',5.17,3.86,4,0.2,8,C.green,true,{});
  const targets=[['+20%','target improvement in average trainer-approved scenario score'],['70 / 100','target learners completing at least three practice scenarios']];
  targets.forEach((t,i)=>{
    const y=4.27+i*0.75;
    txt(slide,t[0],5.18,y,1.25,0.36,18,C.navy,true);
    txt(slide,t[1],6.53,y+0.02,5.4,0.33,10,C.muted,false,{valign:'top'});
  });
  rect(slide,5.15,5.82,7.4,0.38,'FFF4E4',0.09,'FFF4E4');
  txt(slide,'These are proposed pilot targets, not achieved results. Validate the wider market size through institute and enrolment data.',5.34,5.9,7.05,0.2,8,'986B31',true);
}

// Slide 5 — dependencies and resilience
{
  const slide=pptx.addSlide('BASE'); title(slide,'04  /  Technology & dependencies','A keyless prototype that still works.','The current build avoids paid API keys so judges can start the main app from the repository.');
  const blocks=[
    ['BROWSER UI','HTML · CSS · JavaScript','Student flow and responsive screens',C.blue,C.pale],
    ['VOICE INPUT','Web Speech Recognition','Browser/device support varies',C.green,'E4F6EF'],
    ['SPOKEN OUTPUT','SpeechSynthesis API','Uses available installed voices',C.green,'E4F6EF'],
    ['FEEDBACK','Local checklist logic','Transparent keyword-based rubric',C.amber,'FFF4E4'],
    ['STORAGE & RUN','localStorage · Nginx · Docker','Local history; port 3000 → 80',C.blue,C.pale]
  ];
  blocks.forEach((b,i)=>{
    const y=2.06+i*0.76;
    rect(slide,0.72,y,7.28,0.61,C.white,0.1,C.line);
    rect(slide,0.9,y+0.11,1.54,0.38,b[4],0.08,b[4]);
    txt(slide,b[0],1.02,y+0.19,1.32,0.14,7.5,b[3],true,{align:'center'});
    txt(slide,b[1],2.68,y+0.11,2.35,0.18,10,C.navy,true);
    txt(slide,b[2],5.08,y+0.13,2.62,0.28,8.5,C.muted,false,{valign:'top'});
  });
  rect(slide,8.36,2.06,4.2,4.18,C.navy,0.15,C.navy);
  txt(slide,'WHEN A DEPENDENCY FAILS',8.68,2.38,3.55,0.2,8,C.mint,true,{});
  const fallbacks=[['No speech recognition','Type an answer; edit the transcript.'],['No spoken voice','Read the displayed question and feedback.'],['No API key / LLM service','Core app still starts; rubric feedback remains available.'],['Speech quality or cost changes','Swap speech provider only after privacy and cost review.']];
  fallbacks.forEach((f,i)=>{
    const y=2.91+i*0.72;
    txt(slide,f[0],8.68,y,3.45,0.19,9,C.white,true);
    txt(slide,f[1],8.68,y+0.24,3.45,0.31,8.2,'B8C6D8',false,{valign:'top'});
  });
  txt(slide,'Honest boundary: this prototype does not use a hosted LLM. Its score is a visible, deterministic practice rubric — not a certified assessment.',0.78,6.45,11.9,0.32,9,C.red,true);
}

// Slide 6 — launch plan and risks
{
  const slide=pptx.addSlide('BASE'); title(slide,'05  /  Launch plan','Earn trust in one trade before expanding.','Begin with instructors and one local learner cohort; improve the scenarios using observed practice sessions.');
  const phases=[
    ['01','RECRUIT','Partner with 2–3 local ITI / polytechnic institutes in Maharashtra. Identify electrician trainers and invite a 100-learner pilot cohort.'],
    ['02','PILOT','Run a four-week practice cycle. Demonstrate scenarios in class, collect learner and instructor feedback, and compare trainer-reviewed scenario scores.'],
    ['03','IMPROVE','Review speech errors, missed safety steps and completion rates. Refine language support, rubric wording and scenario clarity with instructors.'],
    ['04','EXPAND','Add more electrician scenarios first. Validate demand before extending to Fitter, Mechanic or additional trades.']
  ];
  phases.forEach((p,i)=>{
    const y=2.02+i*0.86;
    rect(slide,0.74,y,11.55,0.70,C.white,0.12,C.line);
    dot(slide,0.96,y+0.17,0.34,i===3?C.green:C.blue);
    txt(slide,p[0],0.96,y+0.26,0.34,0.13,8,C.white,true,{align:'center'});
    txt(slide,p[1],1.55,y+0.15,1.55,0.18,8,C.green,true);
    txt(slide,p[2],3.18,y+0.13,8.75,0.40,9.2,C.muted,false,{valign:'top'});
  });
  rect(slide,0.74,5.67,11.55,0.58,'FFF3E4',0.1,'F8E8CD');
  txt(slide,'MAIN RISKS',0.98,5.87,1.1,0.16,8,'9A6C30',true);
  txt(slide,'Noisy workshops • accent / language recognition errors • rubric oversimplification • limited device access',2.16,5.80,9.72,0.30,9.2,'795B35',true);
  txt(slide,'Mitigation: text fallback, editable transcripts, instructor-approved checklists, small pilot and honest reporting.',0.78,6.50,11.3,0.22,9,C.green,true);
}

pptx.writeFile({ fileName: '/mnt/data/hunarsuno-prototype/HunarSuno_Pitch_Deck.pptx' });
