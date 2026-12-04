'use strict';

const lang = {
  ar: {
    coreProvider: 'مزود الحساب التجريبي', coreMt5: 'FxPro MT5 تجريبي', coreCt: 'cTrader تجريبي', coreProviderSave: 'احفظ المزود', coreProviderSaved: 'تم حفظ المزود التجريبي.', coreNeedJournal: 'التدريب يتطلب سجلاً ورقياً مكتمل النتائج.', coreNeedConnect: 'يلزم التحقق من اتصال الحساب التجريبي.',
    coreReplayFile: 'ملف إعادة اختبار PAPER بصيغة JSON', coreReplayRun: 'شغّل الاختبار', coreWait: 'بانتظار إعادة اختبار موثّقة', coreDemo: 'اتصال cTrader التجريبي', coreLocked: 'التداول الحقيقي معطّل', coreRunError: 'تعذّر تشغيل إعادة الاختبار. تحقّق من ملف JSON.', coreRunSaved: 'تم حفظ إعادة الاختبار.',
    trainingSessions: 'جلسات التدريب', trainingFile: 'تقرير التدريب JSON', importReport: 'استورد التقرير',
    trainingStatus: 'الحالة', oosAccuracy: 'الدقّة خارج العيّنة', baseline: 'خط الأساس', stability: 'الاستقرار',
    calibration: 'خطأ المعايرة', modelVersion: 'إصدار النموذج', SHADOW_REVIEW: 'بانتظار مراجعة STC-04 وSTC-09',
    REJECTED: 'مرفوض', noTraining: 'لا توجد جلسات تدريب مسجّلة بعد.', trainingSaved: 'تم استيراد التقرير.',
    trainingDuplicate: 'التقرير مسجّل مسبقاً.', invalid_training_report: 'اختر تقرير scikit-learn صالحاً.',
    training_history_full: 'هذا التقرير أقدم من سجلّ الجلسات المتاح.',
    signIn: 'الدخول إلى مساحة العمل', signInButton: 'دخول', email: 'البريد الإلكتروني', password: 'كلمة المرور',
    workspace: 'مساحة العمل', overview: 'نظرة عامة', council: 'مجلس ATLAS للذكاء الاصطناعي', risk: 'حوكمة المخاطر', bridge: 'اتصال MT5',
    paperMode: 'وضع PAPER', executionOff: 'التداول الحقيقي معطّل', demo: 'معاينة معزولة', refresh: 'تحديث', logout: 'خروج',
    heroDescription: 'تابع أداء مجلس ATLAS للذكاء الاصطناعي واختبر قواعد المخاطر وراقب اتصال MT5 التجريبي.',
    openCouncil: 'افتح مجلس ATLAS للذكاء الاصطناعي', bridgeHealth: 'حالة الاتصال', evaluationNote: 'التقييم الورقي التاريخي',
    compare: 'عرض المجلس', footer: 'ATLAS Intelligence · JUST AI', evaluationLabel: 'أبحاث دون اتصال',
    councilDescription: 'تابع تقارير جلسات scikit-learn للأبحاث خارج بيئة التنفيذ.',
    agent: 'الوكيل', trades: 'الصفقات', before: 'قبل التدريب', after: 'بعد التدريب', gain: 'التغيّر',
    factor: 'معامل الربح', drawdown: 'التراجع %', evidence: 'مصادر الأرقام',
    evidenceNote: 'القيم الرقمية من الصفحات ٢–٦ من النسخة ‎-1. النسخة الأولى توضّح العيّنة والقواعد. الأرقام نتائج تقييم ورقي.',
    riskDescription: 'اختبر سيناريو تداول ورقي وسجّل قرار الحوكمة.', scenario: 'اختبار سيناريو', symbol: 'الرمز',
    date: 'التاريخ UTC', leverage: 'الرافعة', ratio: 'العائد إلى المخاطرة', runRisk: 'قيّم السيناريو',
    resume: 'استئناف PAPER', roles: 'أدوار الحوكمة', execution: 'مسؤول التنفيذ', executionDetail: 'يقدّم السيناريو الورقي للتقييم.',
    governor: 'حاكم المخاطر', governorDetail: 'يطبّق الحدود ويوقف PAPER عند عتبة التراجع.',
    analyst: 'محلّل السيولة', analystDetail: 'يراجع سياق السيولة والتقلّب.', audit: 'سجل القرارات', all: 'الكل',
    PASS: 'اجتاز', VETO: 'مرفوض', PAUSED: 'متوقّف', RESUMED: 'استؤنف', time: 'الوقت', decision: 'القرار', reasons: 'السبب',
    bridgeDescription: 'بيانات تشغيل للقراءة فقط من جسر MT5 على Windows.', connectionPath: 'مسار الاتصال',
    governorReady: 'جاهز للتقييم', governorPaused: 'PAPER متوقّف', riskGovernor: 'حاكم المخاطر', paperOnly: 'محاكاة ورقية',
    pending: 'قيد التحقّق', weekendCap: 'رافعة عطلة الأسبوع', autoPause: 'إيقاف تلقائي', rewardBand: 'نطاق العائد إلى المخاطرة',
    bridgeState: 'حالة الجسر', lastSeen: 'آخر نبضة', positions: 'مراكز MT5 المفتوحة', connected: 'متصل', stale: 'بيانات قديمة',
    offline: 'غير متصل', noHeartbeat: 'بانتظار أول نبضة موثّقة من حساب MT5 تجريبي.', accessReadOnly: 'يصل الجسر ببيانات Demo للقراءة فقط.',
    staleNote: 'انتهت مهلة الاتصال. تظهر البيانات عند وصول نبضة حديثة.', emptyAudit: 'ما في قرارات مطابقة.',
    reasonDrawdown: 'التراجع بلغ عتبة الإيقاف', reasonLeverage: 'الرافعة تخطّت سقف عطلة الأسبوع',
    reasonRatio: 'العائد إلى المخاطرة خارج النطاق', reasonPaused: 'PAPER متوقّف', viewer: 'صلاحية عرض فقط',
    invalid_login: 'تحقّق من بيانات الدخول واسم مساحة العمل.', login_rate: 'محاولات متكرّرة. جرّب بعد دقيقة.',
    backend_unavailable: 'الخادم غير متاح مؤقتاً. جرّب التحديث.', invalid_scenario: 'راجع قيم السيناريو والتاريخ.',
    resume_drawdown: 'الاستئناف يتطلب تراجعاً أقل من 0.70%.', already_running: 'PAPER جاهز أصلاً.',
    login_required: 'انتهت الجلسة. سجّل دخولك من جديد.', owner_required: 'العملية تتطلّب صلاحية المالك.',
  },
  en: {
    coreProvider: 'Demo provider', coreMt5: 'FxPro MT5 Demo', coreCt: 'cTrader Demo', coreProviderSave: 'Save provider', coreProviderSaved: 'Demo provider saved.', coreNeedJournal: 'Training requires a settled PAPER journal.', coreNeedConnect: 'A verified demo connection is required.',
    coreReplayFile: 'PAPER replay JSON', coreReplayRun: 'Run replay', coreWait: 'Awaiting verified replay', coreDemo: 'cTrader demo connection', coreLocked: 'Live trading disabled', coreRunError: 'Could not run replay. Check the JSON file.', coreRunSaved: 'Replay recorded.',
    trainingSessions: 'Training sessions', trainingFile: 'JSON training report', importReport: 'Import report',
    trainingStatus: 'Status', oosAccuracy: 'Out-of-sample accuracy', baseline: 'Majority baseline', stability: 'Stability',
    calibration: 'Calibration error', modelVersion: 'Model version', SHADOW_REVIEW: 'Pending STC-04 and STC-09 review',
    REJECTED: 'Rejected', noTraining: 'No training sessions recorded yet.', trainingSaved: 'Report imported.',
    trainingDuplicate: 'This report is already recorded.', invalid_training_report: 'Choose a valid scikit-learn report.',
    training_history_full: 'This report is older than the available history.',
    signIn: 'Sign in to your workspace', signInButton: 'Sign in', email: 'Email', password: 'Password',
    workspace: 'Workspace', overview: 'Overview', council: 'ATLAS Intelligence Council', risk: 'Risk Governance', bridge: 'MT5 Bridge',
    paperMode: 'PAPER mode', executionOff: 'Live trading disabled', demo: 'Isolated preview', refresh: 'Refresh', logout: 'Sign out',
    heroDescription: 'Review council performance, evaluate paper risk, and monitor the MT5 demo bridge.',
    openCouncil: 'Open ATLAS Intelligence Council', bridgeHealth: 'Bridge health', evaluationNote: 'Historical PAPER evaluation from the source decks',
    compare: 'View council', footer: 'ATLAS Intelligence · JUST AI', evaluationLabel: 'Offline research',
    councilDescription: 'Track scikit-learn sessions from offline research reports.',
    agent: 'Agent', trades: 'Trades', before: 'Before training', after: 'After training', gain: 'Change',
    factor: 'Profit factor', drawdown: 'Drawdown %', evidence: 'Source evidence',
    evidenceNote: 'Numeric values come from pages 2–6 of the -1 deck. The first deck describes the sample and rules. These are paper evaluation results.',
    riskDescription: 'Test a paper trading scenario and record the governance decision.', scenario: 'Scenario check', symbol: 'Symbol',
    date: 'UTC date', leverage: 'Leverage', ratio: 'Reward to risk', runRisk: 'Evaluate scenario', resume: 'Resume PAPER',
    roles: 'Governance roles', execution: 'Execution lead', executionDetail: 'Submits a paper scenario for evaluation.',
    governor: 'Risk governor', governorDetail: 'Applies the limits and pauses PAPER at the drawdown threshold.',
    analyst: 'Liquidity analyst', analystDetail: 'Reviews liquidity and volatility context.', audit: 'Decision log', all: 'All decisions',
    PASS: 'Pass', VETO: 'Veto', PAUSED: 'Paused', RESUMED: 'Resumed', time: 'Time', decision: 'Decision', reasons: 'Reason',
    bridgeDescription: 'Read-only telemetry from the Windows MT5 bridge.', connectionPath: 'Connection path',
    governorReady: 'Ready', governorPaused: 'PAPER paused', riskGovernor: 'Risk governor', paperOnly: 'Paper simulation',
    pending: 'Pending verification', weekendCap: 'Weekend leverage', autoPause: 'Auto-pause threshold', rewardBand: 'Reward-to-risk band',
    bridgeState: 'Bridge status', lastSeen: 'Last heartbeat', positions: 'MT5 open positions', connected: 'Connected', stale: 'Stale',
    offline: 'Offline', noHeartbeat: 'Waiting for the first verified MT5 demo heartbeat.', accessReadOnly: 'The bridge reports MT5 demo telemetry in read-only mode.',
    staleNote: 'The heartbeat expired. Metrics return after a fresh heartbeat.', emptyAudit: 'No matching decisions.',
    reasonDrawdown: 'Drawdown reached the pause threshold', reasonLeverage: 'Leverage exceeded the weekend ceiling',
    reasonRatio: 'Reward-to-risk outside the allowed band', reasonPaused: 'PAPER is paused', viewer: 'View-only access',
    invalid_login: 'Check your credentials and workspace.', login_rate: 'Too many attempts. Try again in a minute.',
    backend_unavailable: 'The server is temporarily unavailable. Try refreshing.', invalid_scenario: 'Check scenario fields and date.',
    resume_drawdown: 'Resuming requires drawdown below 0.70%.', already_running: 'PAPER is already ready.',
    login_required: 'Your session expired. Sign in again.', owner_required: 'Owner access required.',
  },
};

Object.assign(lang.ar, {
  assistantDesc: 'اسأل عن حالة المنصّة واحفظ ملاحظاتك ومتابعاتك.', dialogue: 'المحادثة', clearChat: 'مسح المحادثة',
  readiness: 'موجز الجاهزية', explainVeto: 'اشرح قرار المخاطر', send: 'إرسال', question: 'اسأل ATLAS عن اللوحة…',
  memory: 'الذاكرة', note: 'معلومة ليتذكّرها ATLAS', save: 'حفظ', followups: 'المتابعات', followup: 'متابعة جديدة',
  due: 'تاريخ الاستحقاق', add: 'إضافة', local: 'تحليل محلي', claude: 'Claude', fallback: 'تحليل محلي · Claude غير متاح',
  localPrivacy: 'المحادثة محفوظة في حسابك. التحليل المحلي يغطي بيانات الداشبورد.',
  cloudPrivacy: 'Claude يستلم سؤالك وسياق المحادثة والملاحظات والمتابعات حتى يجاوب.',
  emptyChat: 'اختر أمر أو اكتب سؤال.', emptyList: 'ما في عناصر بعد.', you: 'أنت', complete: 'تمّ', reopen: 'إعادة فتح',
  remove: 'حذف', clearConfirm: 'تمسح سجل المحادثة؟', assistant_question: 'اكتب سؤالاً.', assistant_note: 'اكتب ملاحظة.',
  assistant_followup: 'تحقّق من المتابعة والتاريخ.', assistant_capacity: 'وصلت للحدّ الأقصى. احذف عنصراً لتضيف غيره.',
});
Object.assign(lang.en, {
  assistantDesc: 'Ask about the workspace, save context, and track your follow-ups.', dialogue: 'Conversation', clearChat: 'Clear chat',
  readiness: 'Readiness briefing', explainVeto: 'Explain risk decision', send: 'Send', question: 'Ask ATLAS about the workspace…',
  memory: 'Memory', note: 'Something ATLAS should remember', save: 'Save', followups: 'Follow-ups', followup: 'New follow-up',
  due: 'Due date', add: 'Add', local: 'Local analysis', claude: 'Claude', fallback: 'Local analysis · Claude unavailable',
  localPrivacy: 'Conversation history is stored in your account. Local analysis covers dashboard data.',
  cloudPrivacy: 'Claude receives your question, recent conversation, notes, and follow-ups to answer.',
  emptyChat: 'Choose a command or ask a question.', emptyList: 'No items yet.', you: 'You', complete: 'Complete', reopen: 'Reopen',
  remove: 'Delete', clearConfirm: 'Clear this conversation?', assistant_question: 'Enter a question.', assistant_note: 'Enter a note.',
  assistant_followup: 'Check the follow-up and date.', assistant_capacity: 'Limit reached. Remove an item before adding another.',
});

const $ = id => document.getElementById(id);
let locale = localStorage.getItem('atlas-language') === 'en' ? 'en' : 'ar';
let dashboard;
let session;
let loading = false;
let lastDecision;
let assistant;
let assistantBusy = false;
let trainingFeedback = '';
const t = key => lang[locale][key] ?? key;
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const pct = value => value.toFixed(1) + '%';
const factor = value => value.toFixed(2);
const numeric = value => '<bdi class="numeric">' + esc(value) + '</bdi>';
const dateLabel = (value, includeYear = false) => new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LB' : 'en-GB', {
  ...(includeYear ? { year: 'numeric' } : {}), month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Beirut',
}).format(new Date(value));
const reasons = { drawdown: 'reasonDrawdown', leverage: 'reasonLeverage', rewardRisk: 'reasonRatio', paused: 'reasonPaused' };
const decisionColor = { PASS: 'green', VETO: 'danger', PAUSED: 'amber', RESUMED: 'green' };
const agentName = agent => locale === 'ar' ? agent.ar : agent.name;
const showValue = (value, format = String) => value == null ? '<span class="missing" title="' + esc(t('pending')) + '">—</span>' : numeric(format(value));
const chip = (label, color = '') => '<span class="chip ' + color + '">' + esc(label) + '</span>';

async function api(path, options = {}) {
  const response = await fetch(path, options.body ? {
    ...options, headers: { 'content-type': 'application/json' }, body: JSON.stringify(options.body),
  } : options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

function metric(label, value, detail = '', accent = false) {
  return '<article class="plate metric' + (accent ? ' accent' : '') + '"><span>' + esc(t(label)) +
    '</span><strong>' + numeric(value) + '</strong>' + (detail ? '<small>' + esc(detail) + '</small>' : '') + '</article>';
}

function renderAudit() {
  if (!dashboard) return;
  const filter = $('audit-filter').value;
  const rows = dashboard.audit.filter(row => filter === 'all' || row.decision === filter);
  $('audit-rows').innerHTML = rows.length ? rows.map(row => '<tr><td><time datetime="' + esc(row.timestamp) + '">' +
    esc(dateLabel(row.timestamp)) + '</time></td><td>' + esc(row.symbol ?? '—') + '</td><td>' +
    chip(t(row.decision), decisionColor[row.decision]) + '</td><td>' + showValue(row.drawdown, v => v.toFixed(2) + '%') +
    '</td><td>' + esc(row.reasons.map(reason => t(reasons[reason])).join(' · ') || '—') + '</td></tr>').join('')
    : '<tr><td colspan="5" class="missing">' + esc(t('emptyAudit')) + '</td></tr>';
}

function renderDecision() {
  const result = $('risk-result');
  if (!lastDecision) return;
  result.hidden = false;
  if (lastDecision.error) result.textContent = t(lastDecision.error);
  else result.textContent = [t(lastDecision.decision), ...lastDecision.reasons.map(reason => t(reasons[reason]))].join(' · ');
}

function render() {
  if (!dashboard) return;
  const { evaluation, limits, bridge, bridgeStatus, paused, trainingSessions } = dashboard;
  const latest = trainingSessions[0];
  const governor = t(paused ? 'governorPaused' : 'governorReady');
  $('summary').innerHTML = [
    metric('trainingSessions', trainingSessions.length, 'scikit-learn', true),
    metric('oosAccuracy', latest ? pct(latest.accuracy * 100) : '—', latest?.agent),
    metric('trainingStatus', latest ? t(latest.status) : '—'),
    metric('riskGovernor', governor, t('paperOnly')),
  ].join('');
  const core = dashboard.core;
  const coreCards = (core?.roles ?? []).map(role => {
    const seat = core?.lastRun?.members.find(m=>m.id===role.id);
    return '<article class="plate agent"><div class="agent-head"><span class="agent-icon">◇</span><h3>'
      +esc(locale==='ar'?role.ar:role.en)+'</h3></div><bdi>'+esc(role.id)
      +'</bdi><p>'+esc(seat ? seat.vote+' · '+seat.code : t('coreWait'))+'</p></article>';
  }).join('');
  $('agents').innerHTML = coreCards;
  $('core-agents').innerHTML = coreCards;
  const replay = core?.lastRun;
  $('core-state').textContent = (replay ? ['PAPER REPLAY',replay.decision,dateLabel(replay.ranAt,true),...replay.corrections,...replay.reasons].join(' · ') : t('coreWait'))+' · '+t('coreLocked');
  const provider = core?.demoProviders;
  const mt5 = provider?.options.mt5_fxpro_demo;
  const ct = provider?.options.ctrader_demo;
  $('core-bridge').textContent = t('coreMt5')+': '+(mt5?.status ?? 'NOT_CONFIGURED')+(mt5?.loginMasked?' '+mt5.loginMasked:'')
    +' · '+t('coreCt')+': '+(ct?.status ?? 'UNVERIFIED');
  const select = $('core-provider');
  if (select.dataset.dirty !== 'true') select.value = provider?.selected ?? 'mt5_fxpro_demo';
  select.disabled = session.role !== 'owner';
  $('core-provider-save').hidden = session.role !== 'owner';
  $('core-training-readiness').textContent = provider?.trainingPrerequisite === 'SETTLED_PAPER_JOURNAL_REQUIRED'
    ? t('coreNeedJournal') : t('coreNeedConnect');
  $('core-replay').hidden = session.role !== 'owner';
  $('training-import').hidden = session.role !== 'owner';
  $('training-feedback').textContent = trainingFeedback ? t(trainingFeedback) : '';
  $('training-sessions').innerHTML = trainingSessions.length ? trainingSessions.map(run => '<tr><td>' +
    [numeric(dateLabel(run.finishedAt, true)), numeric(run.agent), chip(t(run.status), run.status === 'REJECTED' ? 'danger' : 'amber'),
      numeric(pct(run.accuracy * 100)), numeric(pct(run.baseline * 100)), numeric(run.stability.toFixed(3)),
      numeric(pct(run.calibration * 100)), numeric(run.version)].join('</td><td>') + '</td></tr>').join('')
    : '<tr><td colspan="8" class="missing">' + esc(t('noTraining')) + '</td></tr>';
  $('comparison').innerHTML = evaluation.agents.map(a => '<tr><td>' + esc(agentName(a)) + '</td><td>' +
    [showValue(a.trades), showValue(a.before, pct), showValue(a.after, pct), showValue(a.gain, n => '+' + n.toFixed(1) + ' pp'),
      showValue(a.factor, factor), showValue(a.drawdown, n => n.toFixed(2) + '%')].join('</td><td>') + '</td></tr>').join('');
  $('sources').innerHTML = evaluation.documents.map(document => '<li><bdi>' + esc(document) + '</bdi></li>').join('');
  $('gate-status').className = 'chip ' + (paused ? 'amber' : 'green');
  $('gate-status').textContent = governor;
  $('limits').innerHTML = [
    metric('autoPause', limits.drawdown.toFixed(2) + '%', '', true),
    metric('weekendCap', '1:' + limits.weekendLeverage),
    metric('rewardBand', '1:' + limits.minRewardRisk + ' – 1:' + limits.maxRewardRisk),
  ].join('');
  const viewer = session.role !== 'owner';
  $('risk-fields').disabled = viewer;
  $('resume').hidden = !paused || viewer;
  if (viewer) {
    $('risk-result').hidden = false;
    $('risk-result').textContent = t('viewer');
  } else if (lastDecision) renderDecision();
  else $('risk-result').hidden = true;
  renderAudit();
  $('bridge-status').className = 'chip ' + (bridgeStatus === 'connected' ? 'green' : bridgeStatus === 'stale' ? 'amber' : 'danger');
  $('bridge-status').textContent = t(bridgeStatus);
  $('bridge-metrics').innerHTML = [
    metric('bridgeState', t(bridgeStatus), 'MT5 DEMO', true),
    metric('lastSeen', bridge ? dateLabel(bridge.observedAt) : '—', 'Beirut'),
    metric('positions', bridgeStatus === 'connected' ? bridge.positions ?? '—' : '—'),
  ].join('');
  $('bridge-explainer').textContent = t(bridgeStatus === 'connected' ? 'accessReadOnly' : bridgeStatus === 'stale' ? 'staleNote' : 'noHeartbeat');
}

function translate() {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(node => { node.textContent = t(node.dataset.i); });
  $('language').textContent = locale === 'ar' ? 'EN' : 'عربي';
  $('language').setAttribute('aria-label', locale === 'ar' ? 'Use English' : 'استخدم اللغة العربية');
  $('audit-filter').setAttribute('aria-label', t('decision'));
  document.querySelectorAll('[data-placeholder]').forEach(node => {
    node.placeholder = t(node.dataset.placeholder);
    node.setAttribute('aria-label', t(node.dataset.placeholder));
  });
  render();
  renderAssistant();
}

function navigate(name) {
  for (const page of document.querySelectorAll('.view')) page.hidden = page.id !== name;
  for (const button of document.querySelectorAll('[data-page]')) {
    const active = button.dataset.page === name;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
  if (name === 'assistant') void loadAssistant();
}

function notice(message) {
  $('status-message').hidden = !message;
  $('status-message').textContent = message ? t(message) : '';
}

async function refresh() {
  if (loading || !session?.authenticated) return;
  loading = true;
  $('refresh').disabled = true;
  try {
    dashboard = await api('/api/dashboard');
    render();
    notice();
  } catch (error) {
    if (error.message === 'login_required') await boot();
    else notice(error.message);
  } finally {
    loading = false;
    $('refresh').disabled = false;
  }
}

async function boot() {
  try {
    session = await api('/api/session');
    $('app').hidden = !session.authenticated;
    $('login-screen').hidden = session.authenticated;
    $('login-form').elements.workspace.value = session.workspace;
    $('email-field').hidden = !session.supabase;
    $('login-form').elements.email.required = session.supabase;
    $('workspace-name').textContent = session.workspace;
    $('demo-badge').hidden = !session.demo;
    $('logout').hidden = session.demo;
    if (session.authenticated) await refresh();
    else {
      dashboard = null;
      assistant = null;
      $('messages').textContent = '';
      $('notes').textContent = '';
      $('followups').textContent = '';
    }
  } catch {
    $('app').hidden = false;
    notice('backend_unavailable');
  }
}

async function saveScenario(resume = false) {
  const fields = $('risk-form').elements;
  const body = { drawdown: Number(fields.drawdown.value) };
  if (!resume) Object.assign(body, {
    symbol: fields.symbol.value, date: fields.date.value, leverage: Number(fields.leverage.value),
    rewardRisk: Number(fields.rewardRisk.value),
  });
  if (resume && !fields.drawdown.value) return;
  $('risk-fields').disabled = true;
  try {
    lastDecision = await api('/api/risk/' + (resume ? 'resume' : 'evaluate'), { method: 'POST', body });
    await refresh();
  } catch (error) { lastDecision = { error: error.message }; }
  finally {
    $('risk-fields').disabled = session.role !== 'owner';
    renderDecision();
  }
}


function renderAssistant() {
  if (!assistant) return;
  const { mode, messages, notes, followups } = assistant;
  $('ai-mode').textContent = t(mode);
  $('ai-privacy').textContent = t(mode === 'claude' ? 'cloudPrivacy' : 'localPrivacy');
  $('messages').innerHTML = messages.length ? messages.map(message => '<article class="message ' +
    (message.role === 'user' ? 'question' : 'answer') + '"><header><strong>' +
    esc(message.role === 'user' ? t('you') : 'ATLAS AI') + '</strong>' +
    (message.source ? '<small>' + esc(t(message.source)) + '</small>' : '') + '</header><p dir="auto">' +
    esc(message.text) + '</p></article>').join('') : '<p class="chat-empty">' + esc(t('emptyChat')) + '</p>';
  $('messages').scrollTop = $('messages').scrollHeight;
  $('clear-chat').hidden = !messages.length;
  $('notes').innerHTML = notes.length ? notes.map(note => '<li><span dir="auto">' + esc(note.text) +
    '</span>' + itemButton('deleteNote', note.id, 'remove') + '</li>').join('') : emptyItems();
  $('followups').innerHTML = followups.length ? followups.map(item => '<li><div><span class="' +
    (item.completed ? 'completed' : '') + '" dir="auto">' + esc(item.title) + '</span>' +
    (item.due ? '<small>' + numeric(item.due) + '</small>' : '') +
    '</div><div class="item-actions">' + itemButton('toggleFollowup', item.id, item.completed ? 'reopen' : 'complete') +
    itemButton('deleteFollowup', item.id, 'remove') + '</div></li>').join('') : emptyItems();
}

const emptyItems = () => '<li class="missing">' + esc(t('emptyList')) + '</li>';
const itemButton = (action, id, label) => '<button class="ghost mini" type="button" data-ai-action="' + esc(action) +
  '" data-item="' + esc(id) + '">' + esc(t(label)) + '</button>';

function showAssistantError(error) {
  $('assistant-error').hidden = !error;
  $('assistant-error').textContent = error ? t(error.message) : '';
}

async function loadAssistant() {
  if (assistantBusy || !session?.authenticated) return;
  try {
    assistant = await api('/api/assistant');
    renderAssistant();
  } catch (error) { showAssistantError(error); }
}

async function assistantAction(action, values = {}) {
  if (assistantBusy) return false;
  assistantBusy = true;
  $('assistant').setAttribute('aria-busy', 'true');
  const buttons = [...$('assistant').querySelectorAll('button')];
  buttons.forEach(button => { button.disabled = true; });
  showAssistantError();
  try {
    assistant = await api('/api/assistant', { method: 'POST', body: { action, locale, ...values } });
    renderAssistant();
    return true;
  } catch (error) { showAssistantError(error); return false; }
  finally {
    assistantBusy = false;
    $('assistant').setAttribute('aria-busy', 'false');
    buttons.forEach(button => { button.disabled = false; });
  }
}

$('assistant').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.dataset.topic) void assistantAction('ask', { topic: button.dataset.topic });
  if (button?.dataset.aiAction) void assistantAction(button.dataset.aiAction, { id: button.dataset.item });
  if (button?.id === 'clear-chat' && window.confirm(t('clearConfirm'))) void assistantAction('clearChat');
});
for (const [id, action] of [['ask-form', 'ask'], ['note-form', 'remember'], ['followup-form', 'followup']]) {
  $(id).addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await assistantAction(action, Object.fromEntries(new FormData(form)))) form.reset();
  });
}

$('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  $('login-error').textContent = '';
  try {
    await api('/api/session', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
    form.elements.password.value = '';
    await boot();
  } catch (error) { $('login-error').textContent = t(error.message); }
  finally { submit.disabled = false; }
});
$('logout').addEventListener('click', async () => {
  try {
    await api('/api/session', { method: 'DELETE' });
    lastDecision = null;
    trainingFeedback = '';
    $('training-import').reset();
    navigate('overview');
    await boot();
  } catch (error) { notice(error.message); }
});
document.querySelectorAll('[data-page], [data-go]').forEach(button => button.addEventListener('click', () =>
  navigate(button.dataset.page ?? button.dataset.go)));
$('language').addEventListener('click', () => {
  locale = locale === 'ar' ? 'en' : 'ar';
  localStorage.setItem('atlas-language', locale);
  translate();
});
$('core-provider').addEventListener('change', event => {event.target.dataset.dirty = 'true';});
$('core-provider-form').addEventListener('submit', async event => {
  event.preventDefault();
  const select = $('core-provider');
  const submit = $('core-provider-save');
  if (submit.disabled || select.disabled) return;
  submit.disabled = true;
  select.disabled = true;
  try {
    await api('/api/core/demo-provider',{method:'POST',body:{provider:select.value}});
    delete select.dataset.dirty;
    await refresh();
    $('core-provider-feedback').textContent = t('coreProviderSaved');
  } catch (error) { $('core-provider-feedback').textContent = t(error.message); }
  finally { submit.disabled=false; select.disabled=session.role!=='owner'; }
});
$('core-replay').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const file = form.elements.replay.files[0];
    if (!file || file.size>32*1024) throw new Error('invalid replay');
    const body = JSON.parse(await file.text());
    await api('/api/core/replay',{method:'POST',body});
    dashboard = await api('/api/dashboard');
    render();
    form.reset();
    $('core-feedback').textContent = t('coreRunSaved');
  } catch { $('core-feedback').textContent = t('coreRunError'); }
  finally { button.disabled = false; }
});
$('training-import').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const file = form.elements.report.files[0];
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    if (!file || file.size > 12 * 1024) throw new Error('invalid_training_report');
    let body;
    try { body = JSON.parse(await file.text()); }
    catch { throw new Error('invalid_training_report'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid_training_report');
    const result = await api('/api/council/training', { method: 'POST', body });
    trainingFeedback = result.duplicate ? 'trainingDuplicate' : 'trainingSaved';
    form.reset();
    await refresh();
  } catch (error) {
    trainingFeedback = error.message;
  } finally {
    $('training-feedback').textContent = t(trainingFeedback);
    submit.disabled = false;
  }
});
$('risk-form').addEventListener('submit', event => { event.preventDefault(); void saveScenario(); });
$('resume').addEventListener('click', () => {
  const drawdown = $('risk-form').elements.drawdown;
  if (drawdown.reportValidity()) void saveScenario(true);
});
$('refresh').addEventListener('click', () => void refresh());
$('audit-filter').addEventListener('change', renderAudit);
$('risk-form').elements.date.value = new Date().toISOString().slice(0, 10);
translate();
void boot();
setInterval(() => { if (!document.hidden) void refresh(); }, 15_000);
