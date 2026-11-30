'use strict';

const STORAGE_KEY = 'hunarsuno.practice.v1';
const state = {
  view: 'practice',
  scenario: 'motor',
  questionIndex: 0,
  answers: [],
  recognition: null,
  isRecording: false,
  history: loadHistory(),
  lastResult: null
};

const scenarios = {
  motor: {
    title: 'Motor overheating',
    questions: [
      { en: 'A workshop motor has become unusually hot and is making a grinding noise. What is the first thing you would do?', hi: 'कार्यशाला की एक मोटर बहुत गर्म हो रही है और उससे घरघराहट की आवाज़ आ रही है। आप सबसे पहले क्या करेंगे?', mr: 'वर्कशॉपमधील एक मोटर खूप गरम झाली आहे आणि घरघर आवाज करत आहे. तुम्ही सर्वप्रथम काय कराल?', hint: 'Think about safety before diagnosis. Explain your first action and why.' },
      { en: 'Before anyone inspects the motor, how would you make the work area and equipment safe?', hi: 'मोटर की जाँच से पहले आप उपकरण और कार्यस्थल को सुरक्षित कैसे बनाएँगे?', mr: 'मोटर तपासण्यापूर्वी तुम्ही उपकरण आणि कामाची जागा सुरक्षित कशी कराल?', hint: 'Explain how you would isolate the supply and confirm it is safe.' },
      { en: 'Once the equipment is safely isolated, what possible causes would you check and which tools might help?', hi: 'उपकरण सुरक्षित रूप से बंद और अलग करने के बाद आप किन संभावित कारणों की जाँच करेंगे और कौन-से औज़ार उपयोग करेंगे?', mr: 'उपकरण सुरक्षितपणे बंद व अलग केल्यानंतर तुम्ही कोणती संभाव्य कारणे तपासाल आणि कोणती साधने वापराल?', hint: 'Think about ventilation, load, bearings and suitable inspection tools.' }
    ],
    criteria: [
      { id: 'stop', title: 'Stops the machine and keeps people clear', terms: ['stop', 'switch off', ' बंद', 'बंद', 'थांबवा', 'थांबव', 'दूर', 'clear', 'isolate'] },
      { id: 'isolate', title: 'Isolates and verifies the electrical supply', terms: ['isolate', 'isolator', 'lockout', 'lock out', 'tag out', 'power supply', 'voltage', 'test', 'verify', 'supply off', 'बिजली बंद', 'विद्युत', 'पुरवठा', 'तपास', 'व्होल्टेज'] },
      { id: 'diagnose', title: 'Considers logical causes of overheating or noise', terms: ['overload', 'load', 'bearing', 'friction', 'ventilation', 'fan', 'lubrication', 'alignment', 'dust', 'cooling', 'लोड', 'बेअरिंग', 'घर्षण', 'हवा', 'पंखा', 'वंगण', 'घर्षण'] },
      { id: 'tools', title: 'Mentions appropriate inspection tools', terms: ['multimeter', 'clamp meter', 'thermal', 'thermometer', 'insulation tester', 'megger', 'tool', 'मीटर', 'मल्टीमीटर', 'क्लॅम्प', 'तापमान'] },
      { id: 'explain', title: 'Explains the reason for the steps', terms: ['because', 'so that', 'to prevent', 'reason', 'check', 'first', 'then', 'क्योंकि', 'ताकि', 'इसलिए', 'कारण', 'म्हणून', 'कारणाने', 'आधी', 'नंतर'] }
    ]
  },
  wiring: {
    title: 'Safe wiring inspection',
    questions: [
      { en: 'A wall socket is sparking intermittently. What is your immediate response?', hi: 'दीवार के सॉकेट से रुक-रुककर चिंगारी निकल रही है। आपकी तुरंत क्या प्रतिक्रिया होगी?', mr: 'भिंतीवरील सॉकेटमधून मधूनमधून ठिणग्या निघत आहेत. तुम्ही त्वरित काय कराल?', hint: 'Prioritise people and fire/electrical safety before investigating.' },
      { en: 'How would you isolate the circuit and confirm it is safe before inspection?', hi: 'जाँच से पहले आप सर्किट को कैसे अलग करेंगे और सुरक्षा की पुष्टि कैसे करेंगे?', mr: 'तपासणीपूर्वी तुम्ही सर्किट कसे अलग कराल आणि सुरक्षिततेची खात्री कशी कराल?', hint: 'Mention the correct isolation point and a suitable test procedure.' },
      { en: 'What would you inspect after isolation, and when would you call a qualified supervisor?', hi: 'सर्किट अलग करने के बाद आप क्या जाँचेंगे और कब योग्य सुपरवाइज़र को बुलाएँगे?', mr: 'सर्किट अलग केल्यानंतर तुम्ही काय तपासाल आणि पात्र पर्यवेक्षकाला कधी बोलवाल?', hint: 'Consider damaged insulation, loose connections and escalation.' }
    ],
    criteria: [
      { id: 'stop', title: 'Keeps people away and stops use of the socket', terms: ['stop', 'switch off', 'do not use', 'keep away', 'people', 'बंद', 'वापरू नका', 'दूर', 'थांबवा'] },
      { id: 'isolate', title: 'Safely isolates and verifies the circuit', terms: ['isolate', 'breaker', 'mcb', 'switch off', 'voltage', 'test', 'verify', 'lockout', 'सर्किट', 'वीज', 'तपास', 'व्होल्टेज'] },
      { id: 'diagnose', title: 'Checks for damage or loose connections after isolation', terms: ['insulation', 'wire', 'wiring', 'loose connection', 'terminal', 'damage', 'burn', 'जोडणी', 'तार', 'इन्सुलेशन', 'नुकसान', 'जळ'] },
      { id: 'tools', title: 'Uses suitable testing and inspection tools', terms: ['tester', 'multimeter', 'voltage tester', 'insulated tool', 'मीटर', 'टेस्टर', 'मल्टीमीटर', 'इन्सुलेटेड'] },
      { id: 'explain', title: 'Escalates unsafe or uncertain work', terms: ['supervisor', 'qualified', 'electrician', 'report', 'help', 'मदत', 'पर्यवेक्षक', 'तज्ञ', 'इलेक्ट्रिशियन'] }
    ]
  }
};

const translations = {
  en: { name: 'English', ready: 'Ready', recording: 'LISTENING…', speak: 'Speak answer', stop: 'Stop recording', submit: 'Submit answer', next: 'Next question', finish: 'See my feedback', repeat: 'Please repeat that. I could not hear clearly.', saved: 'Practice saved on this device.' },
  hi: { name: 'Hindi', ready: 'तैयार', recording: 'सुन रहा है…', speak: 'बोलकर जवाब दें', stop: 'रिकॉर्डिंग रोकें', submit: 'जवाब जमा करें', next: 'अगला सवाल', finish: 'मेरी प्रतिक्रिया देखें', repeat: 'कृपया फिर से बोलें। आवाज़ साफ़ नहीं आई।', saved: 'आपका अभ्यास इसी डिवाइस पर सेव हुआ।' },
  mr: { name: 'Marathi', ready: 'तयार', recording: 'ऐकत आहे…', speak: 'बोलून उत्तर द्या', stop: 'रेकॉर्डिंग थांबवा', submit: 'उत्तर सबमिट करा', next: 'पुढील प्रश्न', finish: 'माझा अभिप्राय पाहा', repeat: 'कृपया पुन्हा बोला. आवाज स्पष्ट ऐकू आला नाही.', saved: 'तुमचा सराव या डिव्हाइसवर सेव्ह झाला.' }
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const languageCode = () => ($('#language-select').value.split('-')[0] || 'en');
const currentScenario = () => scenarios[state.scenario];

function loadHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch (error) {
    console.warn('Could not read local practice history.', error);
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(0, 30)));
  } catch (error) {
    showToast('Could not save history. Your current report is still available.');
    console.warn('Local storage unavailable.', error);
  }
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function setView(view) {
  state.view = view;
  $$('.view').forEach(section => section.classList.remove('active-view'));
  $(`#${view}-view`).classList.add('active-view');
  $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  const titles = { practice: 'Practice room', session: 'Voice practice', results: 'Practice report', progress: 'My progress', trainer: 'Trainer view' };
  $('#page-title').textContent = titles[view] || 'Learning space';
  $('#sidebar').classList.remove('open');
  if (view === 'progress') renderProgress();
  if (view === 'trainer') renderTrainer();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateProfile() {
  const name = $('#student-name').value.trim() || 'Student learner';
  $('#sidebar-name').textContent = name;
  $('#sidebar-trade').textContent = `${$('#trade-select').selectedOptions[0].text} · ${$('#level-select').value}`;
  const lang = languageCode();
  $('#header-language').innerHTML = `${lang.toUpperCase()} <span>⌄</span>`;
  $('#conversation-language').textContent = translations[lang].name;
}

function scenarioQuestion(index) {
  const question = currentScenario().questions[index];
  const lang = languageCode();
  const key = lang === 'hi' ? 'hi' : lang === 'mr' ? 'mr' : 'en';
  return question[key] || question.en;
}

function startSession() {
  updateProfile();
  state.questionIndex = 0;
  state.answers = [];
  state.lastResult = null;
  $('#conversation-log').innerHTML = '';
  $('#answer-input').value = '';
  setView('session');
  renderQuestion();
}

function renderQuestion() {
  const scenario = currentScenario();
  const index = state.questionIndex;
  const item = scenario.questions[index];
  $('#question-counter').textContent = `QUESTION ${index + 1} OF ${scenario.questions.length}`;
  $('#progress-label').textContent = index === 0 ? 'Scenario briefing' : index === 1 ? 'Safety and isolation' : 'Diagnosis and tools';
  $('#progress-fill').style.width = `${((index + 1) / scenario.questions.length) * 100}%`;
  $('#question-text').textContent = scenarioQuestion(index);
  $('#question-hint').textContent = item.hint;
  $('#answer-input').value = '';
  $('#send-answer').innerHTML = index === scenario.questions.length - 1 ? `${translations[languageCode()].finish} <span>→</span>` : `${translations[languageCode()].next} <span>→</span>`;
  $('#recording-indicator').textContent = `● ${translations[languageCode()].ready.toUpperCase()}`;
  $('#mic-label').textContent = translations[languageCode()].speak;
  $('#speech-status').textContent = supportsSpeechRecognition() ? 'Microphone input available in this browser' : 'Speech recognition unavailable — use the text box';
}

function supportsSpeechRecognition() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function speak(text) {
  if (!('speechSynthesis' in window)) {
    showToast('Spoken playback is not supported in this browser.');
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = $('#language-select').value;
  utterance.rate = 0.94;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

function stopRecognition() {
  if (state.recognition) {
    try { state.recognition.stop(); } catch (error) { console.debug('Recognition already stopped.', error); }
  }
  state.isRecording = false;
  $('#mic-button').classList.remove('recording');
  $('#mic-label').textContent = translations[languageCode()].speak;
  $('#recording-indicator').textContent = `● ${translations[languageCode()].ready.toUpperCase()}`;
}

function toggleRecognition() {
  if (state.isRecording) {
    stopRecognition();
    return;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    showToast('Voice input is unavailable here. Please type your answer.');
    $('#answer-input').focus();
    return;
  }
  const recognition = new Recognition();
  recognition.lang = $('#language-select').value;
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 1;
  state.recognition = recognition;
  state.isRecording = true;
  $('#mic-button').classList.add('recording');
  $('#mic-label').textContent = translations[languageCode()].stop;
  $('#recording-indicator').textContent = `● ${translations[languageCode()].recording.toUpperCase()}`;
  let finalTranscript = $('#answer-input').value.trim();
  recognition.onresult = (event) => {
    let interim = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const text = event.results[index][0].transcript;
      if (event.results[index].isFinal) finalTranscript += `${finalTranscript ? ' ' : ''}${text}`;
      else interim += text;
    }
    $('#answer-input').value = [finalTranscript, interim].filter(Boolean).join(' ');
    $('#transcript-help').textContent = interim ? 'Live transcript — wait for the sentence to finish, or stop recording.' : 'Transcript ready. You can edit it before continuing.';
  };
  recognition.onerror = (event) => {
    stopRecognition();
    const messages = { 'not-allowed': 'Microphone permission was blocked. Type your answer instead.', 'no-speech': 'No speech was detected. Please try again or type your answer.', 'network': 'Speech service is unavailable. Please type your answer.' };
    showToast(messages[event.error] || 'Voice input stopped. You can continue by typing.');
  };
  recognition.onend = () => {
    state.isRecording = false;
    $('#mic-button').classList.remove('recording');
    $('#mic-label').textContent = translations[languageCode()].speak;
    $('#recording-indicator').textContent = `● ${translations[languageCode()].ready.toUpperCase()}`;
  };
  try { recognition.start(); } catch (error) { stopRecognition(); showToast('Could not start the microphone. Please type your answer.'); }
}

function addLog(role, text) {
  const entry = document.createElement('div');
  entry.className = `log-entry ${role}`;
  const label = document.createElement('strong');
  label.textContent = role === 'examiner' ? 'HunarSuno: ' : 'You: ';
  entry.append(label, document.createTextNode(text));
  $('#conversation-log').append(entry);
}

function submitAnswer() {
  stopRecognition();
  const answer = $('#answer-input').value.trim();
  if (answer.length < 3) {
    showToast('Please speak or type a little more before continuing.');
    $('#answer-input').focus();
    return;
  }
  state.answers.push(answer);
  addLog('learner', answer);
  if (state.questionIndex < currentScenario().questions.length - 1) {
    state.questionIndex += 1;
    const followup = scenarioQuestion(state.questionIndex);
    addLog('examiner', followup);
    renderQuestion();
    return;
  }
  state.lastResult = evaluateAnswers();
  saveResult(state.lastResult);
  renderResults(state.lastResult);
  setView('results');
}

function evaluateAnswers() {
  const text = state.answers.join(' ').toLowerCase();
  const criteria = currentScenario().criteria;
  const checks = criteria.map(item => ({
    ...item,
    passed: item.terms.some(term => text.includes(term.toLowerCase()))
  }));
  const passed = checks.filter(item => item.passed).length;
  const score = Math.round((passed / checks.length) * 100);
  const missedSafety = !checks.find(item => item.id === 'isolate').passed;
  let message = 'A good start';
  if (score >= 80) message = 'Strong practical thinking';
  else if (score >= 60) message = 'Good progress';
  else if (score < 40) message = 'Keep practising the basics';
  return {
    id: `${Date.now()}`,
    date: new Date().toISOString(),
    scenario: state.scenario,
    scenarioTitle: currentScenario().title,
    score,
    message,
    checks,
    missedSafety,
    answerCount: state.answers.length,
    note: 'Prototype rubric score based on visible keyword checks; it is not an AI-certified assessment.'
  };
}

function saveResult(result) {
  state.history.unshift(result);
  state.history = state.history.slice(0, 30);
  saveHistory();
}

function renderResults(result) {
  $('#score-value').textContent = result.score;
  $('#score-ring').style.background = `conic-gradient(#3a65d7 ${result.score * 3.6}deg,#eef1f7 ${result.score * 3.6}deg)`;
  $('#score-message').textContent = result.message;
  $('#score-description').textContent = 'This practice score comes from a transparent prototype checklist. Ask your instructor to validate your method.';
  const list = $('#feedback-list');
  list.innerHTML = '';
  result.checks.forEach(check => {
    const item = document.createElement('div');
    item.className = 'feedback-item';
    const mark = document.createElement('span');
    mark.className = `feedback-mark ${check.passed ? 'good' : 'missed'}`;
    mark.textContent = check.passed ? '✓' : '•';
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = check.title;
    const desc = document.createElement('p');
    desc.textContent = check.passed ? 'Your answer included a relevant point. Keep explaining why this step matters.' : 'This point was not clearly identified in your answer. Review it with your trainer and practise again.';
    copy.append(title, desc);
    item.append(mark, copy);
    list.append(item);
  });
}

function renderProgress() {
  const history = state.history;
  $('#stat-sessions').textContent = history.length;
  $('#stat-average').textContent = history.length ? `${Math.round(history.reduce((sum, item) => sum + item.score, 0) / history.length)}%` : '—';
  $('#stat-scenarios').textContent = new Set(history.map(item => item.scenario)).size;
  const list = $('#history-list');
  list.innerHTML = '';
  if (!history.length) {
    list.innerHTML = '<div class="empty-state">Your completed practice sessions will appear here.</div>';
    return;
  }
  history.forEach(item => {
    const row = document.createElement('div');
    row.className = 'history-item';
    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = item.scenarioTitle;
    const date = document.createElement('small');
    date.textContent = new Date(item.date).toLocaleString();
    info.append(title, date);
    const score = document.createElement('span');
    score.className = 'history-score';
    score.textContent = `${item.score}%`;
    row.append(info, score);
    list.append(row);
  });
}

function renderTrainer() {
  $('#trainer-total').textContent = state.history.length;
}

function openRubric() { $('#rubric-modal').hidden = false; }
function closeRubric() { $('#rubric-modal').hidden = true; }

function bindEvents() {
  $$('.nav-item').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  $('#mobile-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#student-name').addEventListener('input', updateProfile);
  $('#trade-select').addEventListener('change', updateProfile);
  $('#level-select').addEventListener('change', updateProfile);
  $('#language-select').addEventListener('change', () => { updateProfile(); if (state.view === 'session') renderQuestion(); });
  $$('.scenario-card').forEach(button => button.addEventListener('click', () => {
    state.scenario = button.dataset.scenario;
    $$('.scenario-card').forEach(card => { const selected = card === button; card.classList.toggle('selected', selected); card.setAttribute('aria-pressed', String(selected)); });
  }));
  $('#start-session').addEventListener('click', startSession);
  $('#speak-question').addEventListener('click', () => speak(scenarioQuestion(state.questionIndex)));
  $('#mic-button').addEventListener('click', toggleRecognition);
  $('#send-answer').addEventListener('click', submitAnswer);
  $('#clear-answer').addEventListener('click', () => { $('#answer-input').value = ''; $('#answer-input').focus(); });
  $('#exit-session').addEventListener('click', () => { stopRecognition(); setView('practice'); });
  $('#retry-session').addEventListener('click', startSession);
  $('#back-to-practice').addEventListener('click', () => setView('practice'));
  $('#view-rubric').addEventListener('click', openRubric);
  $$('[data-close-modal]').forEach(button => button.addEventListener('click', closeRubric));
  $('#rubric-modal').addEventListener('click', event => { if (event.target === $('#rubric-modal')) closeRubric(); });
  $('#clear-history').addEventListener('click', () => {
    if (!window.confirm('Clear all practice history stored on this device?')) return;
    state.history = [];
    saveHistory();
    renderProgress();
    showToast('Local practice history cleared.');
  });
  $('#about-button').addEventListener('click', () => showToast('HunarSuno is a hackathon prototype. Scores are illustrative practice feedback, not certification.'));
  window.addEventListener('beforeunload', stopRecognition);
}

function init() {
  bindEvents();
  updateProfile();
  renderProgress();
  if (!supportsSpeechRecognition()) {
    $('#speech-status').textContent = 'This browser may not support voice input. Text answers are always available.';
  }
}

init();
