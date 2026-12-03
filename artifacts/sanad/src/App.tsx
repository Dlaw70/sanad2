import { useEffect, useState } from 'react';
import { AlertTriangle, Battery, Bell, BookOpen, CarFront, Check, Clock3, Gauge, MapPin, MessageCircle, Thermometer, Watch, Wrench, X } from 'lucide-react';
import { BottomNav, Card, Header, Sheet, Source, SwitchRow, Tech, Toast, type Tab } from './components/SanadUI';
import { t, type Language } from './i18n';

type Scenario = 'none' | 'oil' | 'drive' | 'red' | 'parked';
type OilStep = 'notification' | 'suggestion' | 'options' | 'time' | 'confirm' | 'sending' | 'success';
type Settings = { dark: boolean; language: Language; large: boolean; hearing: boolean; calendar: boolean; location: boolean; carData: boolean; oilEstimate: boolean; passenger: boolean; offline: boolean; disconnected: boolean; shared: boolean };
const defaults: Settings = { dark: false, language: 'ar', large: false, hearing: false, calendar: true, location: true, carData: true, oilEstimate: false, passenger: false, offline: false, disconnected: false, shared: false };
const STORAGE = 'sanad-prototype-v1';

function readSaved(): { settings: Settings; onboarded: boolean; learned: boolean } {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE) || '{}');
    return { settings: { ...defaults, ...parsed.settings }, onboarded: !!parsed.onboarded, learned: !!parsed.learned };
  } catch { return { settings: defaults, onboarded: false, learned: false }; }
}

function App() {
  const saved = readSaved();
  const [settings, setSettings] = useState<Settings>(saved.settings);
  const [onboarded, setOnboarded] = useState(saved.onboarded);
  const [learned, setLearned] = useState(saved.learned);
  const [onboardStep, setOnboardStep] = useState(0);
  const [camera, setCamera] = useState(false);
  const [cameraDone, setCameraDone] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [scenario, setScenario] = useState<Scenario>('none');
  const [oilStep, setOilStep] = useState<OilStep>('notification');
  const [selectedWorkshop, setSelectedWorkshop] = useState(0);
  const [selectedTime, setSelectedTime] = useState('');
  const [bookingSeconds, setBookingSeconds] = useState(1800);
  const [sheet, setSheet] = useState<'helper' | 'demo' | 'tow' | 'tow-confirm' | 'share' | 'delete' | 'saved' | 'oil' | 'none'>('none');
  const [toast, setToast] = useState('');
  const [answer, setAnswer] = useState('');
  const [redAlert, setRedAlert] = useState(false);
  const [eventOverheat, setEventOverheat] = useState(false);
  const [shareSeconds, setShareSeconds] = useState(3600);
  const [eventBattery, setEventBattery] = useState(false);
  const [eventTyre, setEventTyre] = useState(false);
  const [toastTimer, setToastTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const language = settings.language;

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.classList.toggle('dark', settings.dark);
    document.documentElement.classList.toggle('text-large', settings.large);
    localStorage.setItem(STORAGE, JSON.stringify({ settings, onboarded, learned }));
  }, [settings, onboarded, learned, language]);
  useEffect(() => {
    if (!settings.shared) return;
    const interval = window.setInterval(() => setShareSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [settings.shared]);
  useEffect(() => {
    if (settings.shared) setShareSeconds(3600);
  }, [settings.shared]);
  useEffect(() => {
    if (shareSeconds === 0 && settings.shared) update('shared', false);
  }, [shareSeconds, settings.shared]);
  useEffect(() => {
    if (oilStep !== 'success') return;
    const interval = window.setInterval(() => setBookingSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [oilStep]);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimer) clearTimeout(toastTimer);
    const timer = setTimeout(() => setToast(''), 3000);
    setToastTimer(timer);
  };
  const update = (key: keyof Settings, value: boolean) => {
    setSettings((current) => ({ ...current, [key]: value }));
    notify(key === 'calendar' || key === 'location' || key === 'carData' ? t(language, 'consentChanged') : t(language, 'toastSaved'));
  };
  const startOil = () => {
    if (scenario === 'drive' || scenario === 'red') { notify(t(language, 'workshopLock')); return; }
    setScenario('oil'); setOilStep('notification'); setBookingSeconds(1800); setSheet('oil');
    window.setTimeout(() => setOilStep('suggestion'), 900);
  };
  const startDrive = () => { setScenario('drive'); setTab('home'); setSheet('none'); setRedAlert(false); notify(t(language, 'drivingQuiet')); };
  const batteryEvent = () => {
    setEventBattery(true);
    if (scenario !== 'drive' && scenario !== 'red') notify(t(language, 'batterySilent'));
  };
  const tyreEvent = () => { setEventTyre(true); notify(t(language, 'tyreShort')); if (!settings.hearing && !settings.passenger && 'vibrate' in navigator) navigator.vibrate?.([35]); };
  const startRedAlert = () => {
    setScenario('red'); setRedAlert(true); setEventOverheat(true); setSheet('none');
    if ('vibrate' in navigator) navigator.vibrate?.(settings.hearing ? [180, 90, 180, 90, 280] : [100, 60, 100]);
    if (!settings.hearing && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(t(language, 'urgentCaption')); utterance.lang = 'ar-SA'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
    }
  };
  const parkCar = () => { setRedAlert(false); setScenario('parked'); setSheet('none'); notify(t(language, 'parked')); };
  const acceptEmergencyHelp = () => { setRedAlert(false); setScenario('parked'); setSheet('tow'); notify(t(language, 'parked')); };
  const handleDemo = (key: string) => {
    setSheet('none');
    if (key === '0') { localStorage.removeItem(STORAGE); setOnboarded(false); setOnboardStep(0); setCamera(false); setCameraDone(false); setScenario('none'); setTab('home'); setRedAlert(false); setSettings(defaults); setLearned(false); setEventBattery(false); setEventTyre(false); setEventOverheat(false); notify(t(language, 'resetDemo')); }
    if (key === '1') startOil();
    if (key === '2') startDrive();
    if (key === '3') batteryEvent();
    if (key === '4') tyreEvent();
    if (key === '5') startRedAlert();
    if (key === '6') parkCar();
    if (key === '7') update('disconnected', !settings.disconnected);
    if (key === 'P' || key === 'p') update('passenger', !settings.passenger);
    if (key === 'O' || key === 'o') update('offline', !settings.offline);
    if (key === 'H' || key === 'h') update('hearing', !settings.hearing);
    if (key === 'L' || key === 'l') setSettings((current) => ({ ...current, language: current.language === 'ar' ? 'en' : 'ar' }));
  };
  const [logoTaps, setLogoTaps] = useState(0);
  const logoTap = () => {
    const count = logoTaps + 1; setLogoTaps(count);
    if (count >= 5) { setLogoTaps(0); setSheet('demo'); }
    window.setTimeout(() => setLogoTaps(0), 1800);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (/^[0-7]$/.test(event.key) || ['p', 'P', 'o', 'O', 'h', 'H', 'l', 'L'].includes(event.key)) handleDemo(event.key);
      if (event.key === 'Escape') { setSheet('none'); setRedAlert(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finishOil = () => {
    if (settings.offline) { notify(t(language, 'needInternet')); return; }
    setOilStep('sending');
    window.setTimeout(() => { setOilStep('success'); setLearned(selectedWorkshop === 1 || learned); notify(t(language, 'bookingSent')); }, 1500);
  };

  const renderOnboarding = () => <main className="screen" style={{ minHeight: 'calc(100dvh - 68px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
    <div style={{ margin: '0 auto 22px', width: 74, height: 74, borderRadius: 25, display: 'grid', placeItems: 'center', color: 'white', fontSize: 36, fontWeight: 700, background: 'linear-gradient(145deg,#0e3b30,#136b55)', boxShadow: '0 12px 24px #0e49382b' }}>س</div>
    <p style={{ textAlign: 'center', color: '#4a7e68', fontSize: 12, fontWeight: 700, letterSpacing: '.04em' }}>{t(language, 'brand')} · {onboardStep + 1}/4</p>
    <h1 style={{ textAlign: 'center', fontSize: 27, lineHeight: 1.35, margin: '5px 0 10px' }}>{[t(language, 'welcomeTitle'), t(language, 'connectTitle'), t(language, 'consentTitle'), t(language, 'accessTitle')][onboardStep]}</h1>
    {onboardStep === 0 && <Card className="p-5" testId="card-onboarding-welcome"><p style={{ textAlign: 'center', lineHeight: 1.9, fontSize: 16 }}>{t(language, 'welcomeText')}</p><div style={{ height: 86, display: 'grid', placeItems: 'center', color: '#25785a' }}><CarFront size={54} strokeWidth={1.3} /></div></Card>}
    {onboardStep === 1 && <Card className="p-5" testId="card-onboarding-connection">
      {!camera ? <><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span style={{ width: 46, height: 46, borderRadius: 16, background: '#e8f4ed', display: 'grid', placeItems: 'center', color: '#0b7a57' }}><CarFront /></span><div><strong>{t(language, 'connectText')}</strong><p style={{ color: '#678074', fontSize: 12, margin: '3px 0' }}>{t(language, 'connectionDetail')}</p></div></div><button onClick={() => setCamera(true)} data-testid="button-camera-fallback" style={{ border: 0, background: 'none', color: '#0b7a57', textDecoration: 'underline', marginTop: 20, padding: 0 }}>{t(language, 'cameraLink')}</button></> :
      <div style={{ textAlign: 'center' }}><div style={{ height: 220, background: 'linear-gradient(#25332f,#111b19)', borderRadius: 20, padding: 18, display: 'grid', placeItems: 'center', color: 'white', position: 'relative' }}><div style={{ border: '1px solid #d5f7e6', width: 180, height: 100, borderRadius: 18, display: 'grid', placeItems: 'center' }}><AlertTriangle size={34} color="#e8a400" /></div><span style={{ position: 'absolute', bottom: 13, fontSize: 11, opacity: .8 }}>{t(language, 'cameraText')}</span></div>{cameraDone ? <p style={{ color: '#0b7a57', fontWeight: 600 }}>{t(language, 'cameraRecognized')} <Source tone="camera">{t(language, 'cameraBadge')}</Source></p> : <button className="primary-btn" style={{ width: '100%', marginTop: 12 }} onClick={() => { setCameraDone(true); notify(t(language, 'cameraDone')); }} data-testid="button-camera-simulate">{t(language, 'cameraStart')}</button>}</div>}
    </Card>}
    {onboardStep === 2 && <Card className="p-5" testId="card-onboarding-consents">
      <SwitchRow language={language} label={t(language, 'consentCar')} help={t(language, 'carConsentHelp')} checked={true} onChange={() => {}} testId="toggle-consent-car" locked />
      <SwitchRow language={language} label={t(language, 'consentLocation')} help={t(language, 'consentLocationHelp')} checked={settings.location} onChange={(v) => update('location', v)} testId="toggle-consent-location" />
      <SwitchRow language={language} label={t(language, 'consentCalendar')} help={t(language, 'calendarHelp')} checked={settings.calendar} onChange={(v) => update('calendar', v)} testId="toggle-consent-calendar" />
      <p style={{ fontSize: 12, color: '#597267', lineHeight: 1.7, background: '#f0f6f2', borderRadius: 14, padding: 12, marginBottom: 0 }}>{t(language, 'privacyNote')}</p>
    </Card>}
    {onboardStep === 3 && <Card className="p-5" testId="card-onboarding-accessibility">
      <SettingChoice label={t(language, 'language')} options={[[t(language, 'arabic'), 'ar'], [t(language, 'english'), 'en']]} selected={language} onSelect={(value) => setSettings((s) => ({ ...s, language: value as Language }))} testId="onboard-language" />
      <SettingChoice label={t(language, 'textSize')} options={[[t(language, 'normal'), 'normal'], [t(language, 'large'), 'large']]} selected={settings.large ? 'large' : 'normal'} onSelect={(v) => update('large', v === 'large')} testId="onboard-size" />
      <SettingChoice label={t(language, 'alertMode')} options={[[t(language, 'audioMode'), 'audio'], [t(language, 'hearingMode'), 'hearing']]} selected={settings.hearing ? 'hearing' : 'audio'} onSelect={(v) => update('hearing', v === 'hearing')} testId="onboard-alert" />
    </Card>}
    <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
      {onboardStep > 0 && <button className="ghost-btn" onClick={() => { setOnboardStep((s) => s - 1); setCamera(false); setCameraDone(false); }} data-testid="button-onboarding-back">{t(language, 'back')}</button>}
      <button className="primary-btn" style={{ flex: 1 }} onClick={() => {
        if (onboardStep < 3) { setOnboardStep((s) => s + 1); setCamera(false); }
        else { setOnboarded(true); notify(t(language, 'actionDone')); }
      }} data-testid="button-onboarding-next">{onboardStep === 0 ? t(language, 'welcomeCta') : onboardStep === 3 ? t(language, 'finish') : t(language, 'next')}</button>
    </div>
    <footer style={{ textAlign: 'center', fontSize: 10, color: '#81928a', marginTop: 28 }}>{t(language, 'footer')}</footer>
  </main>;

  const healthCard = (title: string, value: string, source: string, tone: 'measured' | 'estimate' | 'entered', Icon: typeof Thermometer, detail?: string, bar?: boolean, tech?: string) =>
    <Card key={title} className="p-4" testId={`card-health-${title.replace(/\s/g, '-')}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#49735f' }}><Icon size={17} /><span style={{ fontSize: 12 }}>{title}</span></div>
      <div data-testid={`value-health-${title.replace(/\s/g, '-')}`} style={{ fontSize: 23, fontWeight: 700, margin: '8px 0 3px', letterSpacing: '-.03em' }}>{value}</div>
      {bar && <div className="progress-track"><div className="progress-fill" style={{ width: '18%' }} /></div>}
      {detail && <div style={{ fontSize: 11, color: '#75867e', margin: '4px 0 7px' }}>{detail}</div>}
      <Source tone={tone}>{source}</Source>
      {tech && <Tech language={language}>{tech}</Tech>}
    </Card>;

  const renderHome = () => <>
    <div className="screen" data-testid="screen-home">
      {settings.disconnected && <Card className="p-3" testId="status-adapter-disconnected" style={{ borderColor: '#e7bcbc', background: '#fff1ef', marginBottom: 12 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#9b302b', fontWeight: 600 }}><AlertTriangle size={18} />{t(language, 'adapterOff')}</div><div style={{ fontSize: 12, color: '#7d514c', marginTop: 4 }}>{t(language, 'unavailableExplanation')}</div></Card>}
      {settings.offline && <div className="pill" data-testid="status-offline" style={{ background: '#fff3d9', color: '#815f0c', marginBottom: 12 }}>{t(language, 'offline')}</div>}
      {scenario === 'drive' && <div className="driver-screen" data-testid="screen-driving">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span className="pill" style={{ background: '#29443d', color: '#d8e9df' }}><span className="status-dot" style={{ background: '#71bb8d' }} />{t(language, 'drivingQuiet')}</span><span style={{ fontSize: 12, color: '#c3d2ca' }}>{t(language, 'drivingTime')}</span></div>
        <div style={{ textAlign: 'center', margin: '28px 0 26px' }}><div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1 }}>{t(language, 'speedValue')}</div><div style={{ color: '#c3d2ca', fontSize: 13 }}>{t(language, 'speed')}</div><div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 8 }}><MapPin size={17} /><span>{t(language, 'route')}</span></div><div style={{ fontSize: 12, color: '#c3d2ca', marginTop: 8 }}>{t(language, 'outsideValue')}</div></div>
        {settings.passenger && <div className="pill" style={{ background: '#3d514a', color: '#e2eee7' }}>{t(language, 'passenger')}</div>}
        {eventTyre && <div style={{ marginTop: 15, background: '#f4e6c2', color: '#664c13', padding: '10px 13px', borderRadius: 16, fontSize: settings.passenger ? 16 : 13, fontWeight: 700 }} data-testid="status-ambient-tire">{t(language, 'tyreShort')}<Tech language={language}>{t(language, 'technicalTyre')}</Tech></div>}
        <div style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          <button className="ghost-btn" style={{ color: 'white', borderColor: '#4d625a' }} onClick={() => { setScenario('parked'); notify(t(language, 'parked')); }} data-testid="button-park-car">{t(language, 'demoPark')}</button>
          <button className="ghost-btn" style={{ color: 'white', borderColor: '#4d625a' }} onClick={() => { setScenario('none'); notify(t(language, 'actionDone')); }} data-testid="button-end-driving">{t(language, 'stop')}</button>
        </div>
      </div>}
      {scenario !== 'drive' && <>
        <Card className="p-5" testId="card-car-hero" style={{ background: 'linear-gradient(130deg,#0e3b30,#136b55)', color: 'white', border: 0, position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}><div><div style={{ opacity: .8, fontSize: 12 }}>{t(language, 'hello')}</div><h1 style={{ margin: '4px 0 2px', fontSize: 21 }}>{t(language, 'carName')}</h1><div style={{ fontSize: 13, opacity: .84 }}>{t(language, 'carModel')} · {t(language, 'carMileageValue')}</div></div><span className="pill" style={{ background: '#ffffff24', color: 'white' }}><span className="status-dot" style={{ background: settings.disconnected ? '#f5bd5b' : '#79d6a0' }} />{settings.disconnected ? t(language, 'carDisconnected') : t(language, 'connected')}</span></div>
          <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', marginTop: 19 }}><div><div style={{ fontSize: 11, opacity: .74 }}>{t(language, 'healthTitle')}</div><strong style={{ fontSize: 20 }}>{settings.disconnected ? t(language, 'unavailable') : t(language, 'normalState')}</strong></div><div style={{ opacity: .3 }}><CarFront size={72} strokeWidth={1.1} /></div></div>
        </Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', margin: '23px 2px 11px' }}><h2 style={{ fontSize: 17, margin: 0 }}>{t(language, 'healthTitle')}</h2><span style={{ color: '#809088', fontSize: 11 }}>{t(language, 'sourceBadge')}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {healthCard(t(language, 'temperature'), settings.disconnected ? t(language, 'unavailable') : t(language, 'temperatureValue'), t(language, 'measured'), 'measured', Thermometer, undefined, false, t(language, 'technicalTemp'))}
          {healthCard(t(language, 'oilAge'), settings.disconnected ? t(language, 'unavailable') : settings.oilEstimate ? t(language, 'oilDistanceValue') : t(language, 'oilValue'), settings.oilEstimate ? t(language, 'estimated') : t(language, 'measured'), settings.oilEstimate ? 'estimate' : 'measured', Gauge, undefined, !settings.oilEstimate, t(language, 'technicalOil'))}
          {healthCard(t(language, 'battery'), settings.disconnected ? t(language, 'unavailable') : t(language, 'batteryValue'), t(language, 'estimated'), 'estimate', Battery, t(language, 'likelyGood'), false, t(language, 'technicalBattery'))}
          {healthCard(t(language, 'lastService'), t(language, 'serviceMileageValue'), t(language, 'enteredByYou'), 'entered', Wrench, undefined, false, t(language, 'technicalHistory'))}
        </div>
        <Card className="p-4" testId="card-oil-estimation-setting" style={{ marginTop: 11 }}>
          <SwitchRow language={language} label={t(language, 'oilSetting')} checked={settings.oilEstimate} onChange={(v) => update('oilEstimate', v)} testId="toggle-oil-estimate" />
          {settings.oilEstimate && <p style={{ margin: '4px 0 0', lineHeight: 1.7, fontSize: 12, color: '#62776d' }}>{t(language, 'oilWhy')} <Tech language={language}>{t(language, 'estimatedDistance')}</Tech></p>}
        </Card>
        <Card className="p-4" testId="card-simulated-devices" style={{ marginTop: 17 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>{t(language, 'devices')}</div><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}><div className={(eventTyre || eventOverheat) ? 'watch-pulse' : ''} style={{ width: 48, height: 48, borderRadius: 16, background: '#eff5f1', display: 'grid', placeItems: 'center', color: '#31775a' }}><Watch /></div><div><strong style={{ fontSize: 13 }}>{t(language, 'watch')}</strong><div style={{ color: '#70837a', fontSize: 11 }}>{eventOverheat ? t(language, 'levelUrgent') : eventTyre ? t(language, 'levelAmbient') : t(language, 'normalState')}</div></div></div>
            <div className={`ring ${eventOverheat ? 'red vibrate' : eventTyre ? 'amber vibrate' : ''}`} data-testid="status-light-ring">{eventOverheat ? t(language, 'levelUrgent') : eventTyre ? t(language, 'levelAmbient') : t(language, 'normalState')}</div>
          </div><div style={{ color: '#73847b', fontSize: 11, marginTop: 10 }}>{t(language, 'watch')} · {t(language, 'lightRing')}</div>
        </Card>
         <Card className="p-4" testId="card-intervention-level" style={{ marginTop: 17 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>{t(language, 'intervention')}</div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 4 }}>{(['silent','ambient','notice','interruptive'] as const).map((item, i) => {
            const activeLevel = eventOverheat ? 3 : eventTyre ? 1 : scenario === 'oil' ? 2 : 0;
            return <div key={item} style={{ textAlign: 'center' }}><div style={{ height: 5, borderRadius: 9, background: i === activeLevel ? (i === 3 ? '#c62828' : i === 1 ? '#e8a400' : '#0b7a57') : '#e5ece8', marginBottom: 7 }} /><small style={{ color: i === activeLevel ? (i === 3 ? '#c62828' : i === 1 ? '#9b6d00' : '#0b7a57') : '#75867d', fontSize: 9 }}>{t(language, item)}</small></div>;
          })}</div>
        </Card>
        <div style={{ margin: '23px 2px 10px' }}><h2 style={{ fontSize: 17, margin: 0 }}>{t(language, 'workForYou')}</h2><p style={{ fontSize: 11, color: '#72847a', margin: '4px 0' }}>{t(language, 'workRule')}</p></div>
        <Card className="p-4" testId="card-agent-task-oil">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><div><div style={{ fontWeight: 600 }}>{t(language, 'oilTask')}</div><div style={{ fontSize: 12, color: '#71847a', marginTop: 3 }}>{t(language, 'oilTaskBody')}</div></div><span className="pill" style={{ color: '#805f12', background: '#fff1d2', height: 27 }}>{t(language, 'waiting')}</span></div>
          <Tech language={language}>{t(language, 'technicalOil')}</Tech>
          <button className="primary-btn" onClick={startOil} data-testid="button-oil-suggestion" style={{ width: '100%', marginTop: 14 }}>{t(language, 'seeSuggestion')}</button>
        </Card>
        {scenario === 'parked' && <Card className="p-4" testId="card-parked-assistance" style={{ marginTop: 13, borderColor: '#e9caca' }}><div style={{ fontWeight: 700, color: '#a32d2d' }}>{t(language, 'uncertaintyTitle')}</div><p style={{ margin: '7px 0', fontSize: 13 }}>{t(language, 'safetyWarning')}</p><button className="primary-btn" style={{ width: '100%' }} onClick={() => setSheet('tow')} data-testid="button-request-tow">{t(language, 'towTitle')}</button></Card>}
        {(eventBattery || eventTyre) && <Card className="p-4" testId="card-recent-alert" style={{ marginTop: 13 }}><strong>{eventBattery ? t(language, 'eventBattery') : t(language, 'eventTyre')}</strong><p style={{ fontSize: 12, color: '#71847a' }}>{eventBattery ? t(language, 'batterySilent') : t(language, 'tyreShort')}</p></Card>}
      </>}
    </div>
  </>;

  const renderMaintenance = () => <main className="screen" data-testid="screen-maintenance">
    <h1 style={{ fontSize: 24, margin: '8px 0 17px' }}>{t(language, 'maintenance')}</h1>
    <Card className="p-5" testId="card-maintenance-upcoming">
      <div className="pill" style={{ color: '#785d13', background: '#fff1d2' }}>{t(language, 'preparing')}</div>
      <h2 style={{ fontSize: 21, margin: '13px 0 4px' }}>{t(language, 'maintenanceTitle')}</h2>
      <p style={{ color: '#6d8076', fontSize: 13, lineHeight: 1.8 }}>{t(language, 'maintenanceBody')}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#587b68', fontSize: 13 }}><Clock3 size={16} />{t(language, 'maintenanceDate')}</div>
      <Tech language={language}>{t(language, 'technicalOil')}</Tech>
      <button className="primary-btn" style={{ width: '100%', marginTop: 17 }} onClick={startOil} data-testid="button-maintenance-oil">{t(language, 'seeOil')}</button>
    </Card>
    <h2 style={{ fontSize: 17, margin: '24px 2px 12px' }}>{t(language, 'serviceLog')}</h2>
    <Card className="p-4" testId="card-service-history"><div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="icon-btn" style={{ color: '#31775a' }}><Wrench size={18} /></span><div><strong>{t(language, 'lastService')}</strong><div style={{ color: '#76877e', fontSize: 12 }}>{t(language, 'serviceMileageValue')}</div></div></div><Tech language={language}>{t(language, 'technicalHistory')}</Tech></Card>
    <button className="ghost-btn" onClick={() => notify(t(language, 'actionDone'))} data-testid="button-add-service" style={{ width: '100%', marginTop: 12 }}>+ {t(language, 'addService')}</button>
  </main>;

  const renderHistory = () => <main className="screen" data-testid="screen-history">
    <h1 style={{ fontSize: 24, margin: '8px 0 16px' }}>{t(language, 'historyTitle')}</h1>
    <Card className="p-4" testId="card-history-list">
      {[
        { title: t(language, 'eventOil'), time: t(language, 'today'), level: t(language, 'notice'), color: '#1a8059', technical: 'OIL_LIFE 18% → 12% · OBD-II' },
        ...(eventTyre ? [{ title: t(language, 'eventTyre'), time: t(language, 'yesterday'), level: t(language, 'levelAmbient'), color: '#a87800', technical: t(language, 'technicalTyre') }] : []),
        ...(eventBattery ? [{ title: t(language, 'eventBattery'), time: t(language, 'fiveDays'), level: t(language, 'levelSilent'), color: '#60766c', technical: t(language, 'technicalBattery') }] : []),
        { title: t(language, 'eventOverheat'), time: scenario === 'parked' ? t(language, 'today') : t(language, 'fiveDays'), level: t(language, 'levelUrgent'), color: '#b63030', technical: t(language, 'technicalTemp') },
      ].map((item, i) => <div key={`${item.title}-${i}`} data-testid={`row-history-event-${i}`} style={{ display: 'grid', gridTemplateColumns: '16px 1fr', gap: 12, padding: '13px 0', borderBottom: i === 3 ? 0 : '1px solid #edf1ef' }}>
        <div style={{ width: 11, height: 11, borderRadius: 20, background: item.color, marginTop: 6, boxShadow: '0 0 0 4px #f1f5f2' }} />
        <div><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong style={{ fontSize: 14 }}>{item.title}</strong><span style={{ color: '#829188', fontSize: 10 }}>{item.time}</span></div><div style={{ display: 'flex', gap: 7, alignItems: 'center', marginTop: 5 }}><span className="pill" style={{ background: `${item.color}18`, color: item.color, padding: '3px 8px', fontSize: 10 }}>{t(language, 'level')} · {item.level}</span></div>
          <Tech language={language}>{item.technical}</Tech>{item.level === t(language, 'levelUrgent') && <button onClick={() => notify(t(language, 'copied'))} data-testid="button-history-wrong-alert" style={{ border: 0, background: 'none', color: '#a5403b', padding: '7px 0 0', fontSize: 11 }}>{t(language, 'wrongAlert')}</button>}</div>
      </div>)}
    </Card>
  </main>;

  const renderPrivacy = () => <main className="screen" data-testid="screen-privacy">
    <h1 style={{ fontSize: 24, margin: '8px 0 17px' }}>{t(language, 'privacyTitle')}</h1>
    <Card className="p-4" testId="card-settings">
      <h2 style={{ fontSize: 16, margin: '3px 0 5px' }}>{t(language, 'settings')}</h2>
      <SettingChoice label={t(language, 'appearance')} options={[[t(language, 'light'), 'light'], [t(language, 'dark'), 'dark']]} selected={settings.dark ? 'dark' : 'light'} onSelect={(v) => update('dark', v === 'dark')} testId="settings-theme" />
      <SettingChoice label={t(language, 'language')} options={[[t(language, 'arabic'), 'ar'], [t(language, 'english'), 'en']]} selected={language} onSelect={(v) => setSettings((s) => ({ ...s, language: v as Language }))} testId="settings-language" />
      <SettingChoice label={t(language, 'textSize')} options={[[t(language, 'normal'), 'normal'], [t(language, 'large'), 'large']]} selected={settings.large ? 'large' : 'normal'} onSelect={(v) => update('large', v === 'large')} testId="settings-size" />
      <SettingChoice label={t(language, 'alertSettings')} options={[[t(language, 'audioMode'), 'audio'], [t(language, 'hearingMode'), 'hearing']]} selected={settings.hearing ? 'hearing' : 'audio'} onSelect={(v) => update('hearing', v === 'hearing')} testId="settings-alert-mode" />
    </Card>
    <Card className="p-4" testId="card-consent-settings" style={{ marginTop: 13 }}>
      <h2 style={{ fontSize: 16, margin: '3px 0 4px' }}>{t(language, 'consents')}</h2>
      <SwitchRow language={language} label={t(language, 'consentCar')} help={t(language, 'carConsentHelp')} checked={true} onChange={() => {}} testId="toggle-settings-car" locked />
      <SwitchRow language={language} label={t(language, 'consentLocation')} checked={settings.location} onChange={(v) => update('location', v)} testId="toggle-settings-location" />
      <SwitchRow language={language} label={t(language, 'consentCalendar')} help={t(language, 'calendarHelp')} checked={settings.calendar} onChange={(v) => update('calendar', v)} testId="toggle-settings-calendar" />
      <SwitchRow language={language} label={t(language, 'passengerToggle')} checked={settings.passenger} onChange={(v) => update('passenger', v)} testId="toggle-passenger" />
      <SwitchRow language={language} label={t(language, 'offlineToggle')} checked={settings.offline} onChange={(v) => update('offline', v)} testId="toggle-offline" />
      <SwitchRow language={language} label={t(language, 'adapterOff')} checked={settings.disconnected} onChange={(v) => update('disconnected', v)} testId="toggle-adapter" />
    </Card>
    <Card className="p-4" testId="card-learned-preferences" style={{ marginTop: 13 }}>
      <h2 style={{ fontSize: 16, margin: '3px 0 9px' }}>{t(language, 'whatKnows')}</h2>
      {learned ? <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><span>{t(language, 'workshopPreference')}</span><button className="ghost-btn" onClick={() => { setLearned(false); notify(t(language, 'savedPreferenceDeleted')); }} data-testid="button-delete-preference">{t(language, 'delete')}</button></div> : <p style={{ color: '#77877f', fontSize: 13 }}>{t(language, 'noLearned')}</p>}
    </Card>
    {settings.shared && <Card className="p-4" testId="card-location-sharing" style={{ marginTop: 13 }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><strong>{t(language, 'shared')}</strong><div data-testid="status-share-countdown" style={{ fontSize: 12, color: '#73847b' }}>{`${String(Math.floor(shareSeconds / 60)).padStart(2, '0')}:${String(shareSeconds % 60).padStart(2, '0')}`}</div></div><button className="ghost-btn" data-testid="button-stop-share" onClick={() => update('shared', false)}>{t(language, 'stopShare')}</button></div></Card>}
    <button className="ghost-btn" onClick={() => setSheet('saved')} data-testid="button-view-saved-data" style={{ width: '100%', marginTop: 13 }}>{t(language, 'viewSaved')}</button>
    <button onClick={() => setSheet('delete')} data-testid="button-delete-all" style={{ background: 'transparent', color: '#aa3832', border: '1px solid #e7c9c7', width: '100%', minHeight: 48, borderRadius: 16, marginTop: 10 }}>{t(language, 'deleteAll')}</button>
    <footer style={{ textAlign: 'center', color: '#81928a', fontSize: 10, marginTop: 26 }}>{t(language, 'footer')}</footer>
  </main>;

  const renderOilSheet = () => <Sheet language={language} onClose={() => { setSheet('none'); setScenario('none'); }} testId="sheet-oil-flow">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><div className="pill" style={{ background: '#fff1d5', color: '#805f12' }}><Bell size={13} />{t(language, 'notice')}</div><h2 style={{ margin: '10px 0 3px', fontSize: 20 }}>{oilStep === 'notification' ? t(language, 'oilNotice') : oilStep === 'success' ? t(language, 'bookingSent') : t(language, 'agentProgress')}</h2></div><button className="icon-btn" onClick={() => { setSheet('none'); setScenario('none'); }} data-testid="button-close-oil"><X size={18} /></button></div>
    {oilStep === 'notification' && <p style={{ color: '#71837a' }}>{t(language, 'oilNotice')}</p>}
    {['suggestion','options','time','confirm','sending','success'].includes(oilStep) && <>
      <Card className="p-4" testId="card-oil-evidence" style={{ marginTop: 12 }}>
        <div style={{ fontSize: 12, color: '#75867d' }}>{t(language, 'oilAge')}</div><div style={{ fontSize: 36, fontWeight: 700, color: '#976d0a' }}>12٪</div>
        <details style={{ marginTop: 9 }}><summary style={{ cursor: 'pointer', color: '#176c4c', fontWeight: 600 }}>{t(language, 'whySuggestion')}</summary>
          <div style={{ paddingTop: 10, display: 'grid', gap: 9 }}>
            {[[t(language, 'evidenceOil'), t(language, 'measured'), 'measured', 'measured'], [t(language, 'evidenceService'), t(language, 'serviceMileageValue'), t(language, 'enteredByYou'), 'entered'], [t(language, 'evidenceDays'), t(language, 'estimated'), t(language, 'estimated'), 'estimate'], [t(language, 'evidenceCalendar'), t(language, 'thursday3'), t(language, 'sourceCalendar'), 'entered']].map(([a,b,c,d]) => <div key={a} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', fontSize: 12 }}><span>{a}<small style={{ display: 'block', color: '#7c8b84', marginTop: 2 }}>{b}</small></span><Source tone={d as 'measured'|'entered'|'estimate'}>{c}</Source></div>)}
            <button onClick={() => notify(t(language, 'callText'))} data-testid="button-oil-manual" style={{ border: 0, background: 'none', color: '#0b7a57', textAlign: 'start', padding: '3px 0' }}><BookOpen size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 5 }} />{t(language, 'manual')}</button>
          </div>
        </details><Tech language={language}>{t(language, 'technicalOil')}</Tech>
      </Card>
      {oilStep === 'suggestion' && <><AgentSteps language={language} type="oil" /><button className="primary-btn" onClick={() => setOilStep('options')} data-testid="button-oil-choose" style={{ width: '100%', marginTop: 14 }}>{t(language, 'chooseWorkshop')}</button></>}
      {oilStep === 'options' && <><p style={{ fontSize: 14, fontWeight: 600, margin: '16px 2px 9px' }}>{settings.calendar ? t(language, 'chooseWorkshop') : t(language, 'noCalendar')}</p>
        {workshops(language).map((w, i) => <button key={w.name} className="card" onClick={() => { setSelectedWorkshop(i); setSelectedTime(settings.calendar ? w.time : ''); setOilStep(settings.calendar ? 'confirm' : 'time'); }} data-testid={`button-workshop-${i}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', textAlign: 'start', padding: 14, marginTop: 8, color: 'inherit' }}><span><strong>{w.name}</strong><span style={{ display: 'block', color: '#75867d', fontSize: 11, marginTop: 3 }}>{w.distance} · {settings.calendar ? w.time : t(language, 'chooseTimeTitle')}</span></span><span className="pill" style={{ color: '#18724f', background: '#eaf4ed' }}>{w.detail}</span></button>)}
        {settings.calendar && <button className="ghost-btn" onClick={() => { setSelectedWorkshop(0); setSelectedTime(''); setOilStep('time'); }} data-testid="button-oil-change-time" style={{ width: '100%', marginTop: 11 }}>{t(language, 'changeTime')}</button>}
        <button className="ghost-btn" onClick={() => { setSheet('none'); setScenario('none'); notify(t(language, 'cancelled')); }} data-testid="button-oil-later" style={{ width: '100%', marginTop: 12 }}>{t(language, 'later')}</button></>}
       {oilStep === 'time' && <Card className="p-4" testId="card-oil-time-picker" style={{ marginTop: 13 }}><div style={{ fontWeight: 600, marginBottom: 10 }}>{t(language, 'chooseTime')}</div>{[t(language, 'thursday3'), t(language, 'thursday430'), t(language, 'appointmentOption')].map((time) => <button key={time} className="ghost-btn" onClick={() => setSelectedTime(time)} data-testid={`button-time-choice-${time}`} style={{ width: '100%', marginBottom: 8, background: selectedTime === time ? '#e9f4ed' : undefined, borderColor: selectedTime === time ? '#0b7a57' : undefined }}>{time}</button>)}<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><button className="ghost-btn" onClick={() => setOilStep('options')} data-testid="button-time-back">{t(language, 'back')}</button><button className="primary-btn" disabled={!selectedTime} onClick={() => setOilStep('confirm')} data-testid="button-time-confirm" style={{ opacity: selectedTime ? 1 : .5 }}>{t(language, 'next')}</button></div></Card>}
      {oilStep === 'confirm' && <Card className="p-4" testId="card-oil-confirm" style={{ marginTop: 13 }}><div style={{ fontWeight: 600 }}>{t(language, 'sendQuestion')} {workshops(language)[selectedWorkshop].name} · {selectedTime}؟</div><p style={{ fontSize: 12, color: '#6e8077', lineHeight: 1.7, background: '#f1f6f3', padding: 10, borderRadius: 12, margin: '12px 0' }}>{t(language, 'cancellationTerms')}</p>{settings.offline && <p style={{ color: '#946c0b', fontSize: 12 }}>{t(language, 'needInternet')}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><button className="ghost-btn" onClick={() => setOilStep('options')} data-testid="button-oil-back">{t(language, 'back')}</button><button className="primary-btn" disabled={settings.offline} onClick={finishOil} data-testid="button-oil-send" style={{ opacity: settings.offline ? .5 : 1 }}>{t(language, 'send')}</button></div></Card>}
      {oilStep === 'sending' && <div style={{ textAlign: 'center', padding: 28 }}><div className="pill" style={{ background: '#e8f3ed', color: '#176c4c' }}><span className="status-dot" style={{ background: '#0b7a57' }} />{t(language, 'sending')}</div><p style={{ color: '#71837a' }}>{t(language, 'selected')}</p></div>}
      {oilStep === 'success' && <Card className="p-4" testId="status-oil-success" style={{ marginTop: 12, borderColor: '#b8ddc8' }}><div style={{ color: '#0b7a57', fontWeight: 700, display: 'flex', gap: 7, alignItems: 'center' }}><Check size={18} />{t(language, 'bookingSent')}</div><p style={{ fontSize: 13 }}>{workshops(language)[selectedWorkshop].name} · {selectedTime}</p><div className="pill" style={{ background: '#e8f3ed', color: '#176c4c' }}>{t(language, 'minutesLeft')} · {`${String(Math.floor(bookingSeconds / 60)).padStart(2, '0')}:${String(bookingSeconds % 60).padStart(2, '0')}`}</div><p style={{ fontSize: 11, color: '#75867d', marginBottom: 0 }}>{t(language, 'demoNoBooking')}</p>{selectedWorkshop === 1 && <p style={{ fontSize: 12, color: '#176c4c' }}>{t(language, 'learnedNoor')}</p>}<button className="ghost-btn" style={{ width: '100%', marginTop: 12 }} onClick={() => { setSheet('none'); setScenario('none'); notify(t(language, 'cancelled')); }} data-testid="button-cancel-booking">{t(language, 'cancelRequest')}</button></Card>}
    </>}
  </Sheet>;

  const renderTowSheet = () => <Sheet language={language} onClose={() => setSheet('none')} testId="sheet-tow">
    <h2 style={{ fontSize: 22, marginTop: 0 }}>{t(language, 'towTitle')}</h2><AgentSteps language={language} type="tow" />
    {settings.offline && <Card className="p-3" testId="status-tow-offline" style={{ background: '#fff5dd', color: '#805f12', fontSize: 13 }}>{t(language, 'needInternet')}</Card>}
    <p style={{ color: '#71837a', fontSize: 12 }}>{t(language, 'consentLocation')} · {t(language, 'route')}</p>
    {[['nearest', 'towEtaCostOne', 'compactTowOne'], ['towDealer', 'towEtaCostTwo', 'compactTowTwo']].map(([name, eta, cost], i) => <button key={name} className="card" onClick={() => { setSelectedWorkshop(i); setSheet('tow-confirm'); }} data-testid={`button-tow-provider-${i}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, width: '100%', marginTop: 9, color: 'inherit', textAlign: 'start' }}><span><strong>{t(language, name as 'nearest'|'towDealer')}</strong><small style={{ display: 'block', color: '#73847b', marginTop: 4 }}>{t(language, eta as 'towEtaCostOne'|'towEtaCostTwo')}</small></span><span style={{ color: '#176c4c', fontSize: 12 }}>{t(language, cost as 'compactTowOne'|'compactTowTwo')}</span></button>)}
    <button className="ghost-btn" onClick={() => { setSheet('none'); setScenario('parked'); notify(t(language, 'noRequest')); setTimeout(() => setSheet('share'), 300); }} data-testid="button-self-help" style={{ width: '100%', marginTop: 12 }}>{t(language, 'selfHelp')}</button>
  </Sheet>;

  const renderTowConfirm = () => <Sheet language={language} onClose={() => setSheet('tow')} testId="sheet-tow-confirm">
    <h2 style={{ fontSize: 21, marginTop: 0 }}>{t(language, 'confirmBooking')}</h2>
    <Card className="p-4" testId="card-tow-terms"><strong>{t(language, selectedWorkshop === 0 ? 'nearest' : 'towDealer')}</strong><p style={{ fontSize: 13, margin: '8px 0' }}>{t(language, 'towCost')}: {t(language, selectedWorkshop === 0 ? 'compactTowOne' : 'compactTowTwo')}</p><p style={{ fontSize: 12, color: '#6d8076', lineHeight: 1.7 }}>{t(language, 'towTerms')}</p></Card>
    {settings.offline && <p style={{ color: '#8b6500', fontSize: 12 }}>{t(language, 'needInternet')}</p>}
    <button className="primary-btn" disabled={settings.offline} onClick={() => { setSheet('none'); notify(t(language, 'sending')); window.setTimeout(() => notify(`${t(language, 'bookingSent')} · ${t(language, 'demoNoBooking')}`), 1500); }} data-testid="button-tow-send" style={{ width: '100%', marginTop: 13, opacity: settings.offline ? .5 : 1 }}>{t(language, 'send')}</button>
    <button className="ghost-btn" onClick={() => setSheet('tow')} data-testid="button-tow-confirm-back" style={{ width: '100%', marginTop: 8 }}>{t(language, 'back')}</button>
  </Sheet>;

  const renderShareSheet = () => <Sheet onClose={() => setSheet('none')} testId="sheet-share-location"><h2 style={{ marginTop: 0 }}>{t(language, 'shareTitle')}</h2><p style={{ fontWeight: 600 }}>{t(language, 'shareAsk')}</p><p style={{ lineHeight: 1.8, color: '#6c8076' }}>{t(language, 'shareText')}</p><div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#547966', fontSize: 12, marginBottom: 17 }}><MapPin size={17} />{t(language, 'route')}</div><button className="primary-btn" style={{ width: '100%' }} onClick={() => { update('shared', true); setSheet('none'); notify(t(language, 'shared')); }} data-testid="button-approve-share">{t(language, 'shareNow')}</button><button className="ghost-btn" style={{ width: '100%', marginTop: 9 }} onClick={() => { setSheet('none'); notify(t(language, 'noRequest')); }} data-testid="button-reject-share">{t(language, 'back')}</button></Sheet>;

  const renderSheet = () => {
    if (sheet === 'oil') return renderOilSheet();
    if (sheet === 'tow') return renderTowSheet();
    if (sheet === 'tow-confirm') return renderTowConfirm();
    if (sheet === 'share') return renderShareSheet();
    if (sheet === 'helper') return <Sheet onClose={() => setSheet('none')} testId="sheet-helper"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0 }}>{t(language, 'helper')}</h2><button className="icon-btn" onClick={() => setSheet('none')} data-testid="button-close-helper"><X size={17} /></button></div><p style={{ color: '#70837a', fontSize: 13 }}>{t(language, 'askQuestion')}</p><div style={{ display: 'grid', gap: 8 }}>{(['questionOil','questionMaintenance','questionPrivacy'] as const).map((key) => <button className="ghost-btn" style={{ textAlign: 'start' }} key={key} onClick={() => setAnswer(key === 'questionOil' ? 'answerOil' : key === 'questionMaintenance' ? 'answerMaintenance' : 'answerPrivacy')} data-testid={`button-helper-${key}`}>{t(language, key)}</button>)}</div>{answer && <Card className="p-4" testId="text-helper-answer" style={{ marginTop: 13, lineHeight: 1.8, fontSize: 13 }}>{t(language, answer as 'answerOil'|'answerMaintenance'|'answerPrivacy')}<Tech language={language}>{answer === 'answerOil' ? t(language, 'technicalTemp') : t(language, 'technicalHistory')}</Tech></Card>}</Sheet>;
    if (sheet === 'demo') return <Sheet language={language} onClose={() => setSheet('none')} testId="sheet-demo-controls"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0 }}>{t(language, 'demo')}</h2><button className="icon-btn" onClick={() => setSheet('none')} data-testid="button-close-demo"><X size={17} /></button></div><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 15 }}>{[['0','reset'],['1','demoOil'],['2','demoDrive'],['3','demoBattery'],['4','demoTyre'],['5','demoRed'],['6','demoPark'],['7','demoAdapter']].map(([k,v]) => <button key={k} className="ghost-btn" data-testid={`button-demo-${k}`} onClick={() => handleDemo(k)}><small>{k}</small> · {t(language, v as 'reset'|'demoOil'|'demoDrive'|'demoBattery'|'demoTyre'|'demoRed'|'demoPark'|'demoAdapter')}</button>)}</div><p style={{ fontSize: 11, color: '#788980', marginBottom: 0 }}>{t(language, 'presenterKeys')}</p></Sheet>;
    if (sheet === 'saved') return <Sheet onClose={() => setSheet('none')} testId="sheet-saved-data"><h2 style={{ marginTop: 0 }}>{t(language, 'savedData')}</h2><Card className="p-4" testId="text-saved-data">{t(language, 'savedLocal')}<ul style={{ paddingInlineStart: 20, fontSize: 13, lineHeight: 1.9 }}><li>{t(language, 'consents')}</li><li>{t(language, 'settings')}</li><li>{t(language, 'history')}</li></ul></Card><button className="primary-btn" onClick={() => setSheet('none')} data-testid="button-close-saved" style={{ width: '100%', marginTop: 13 }}>{t(language, 'close')}</button></Sheet>;
    if (sheet === 'delete') return <Sheet onClose={() => setSheet('none')} testId="dialog-delete-confirm"><h2 style={{ marginTop: 0 }}>{t(language, 'deleteAll')}</h2><p style={{ color: '#6f8078', lineHeight: 1.8 }}>{t(language, 'deleteConfirm')}</p><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}><button className="ghost-btn" onClick={() => setSheet('none')} data-testid="button-delete-cancel">{t(language, 'keep')}</button><button className="primary-btn" style={{ background: '#b3322d' }} onClick={() => { localStorage.removeItem(STORAGE); setSettings(defaults); setLearned(false); setOnboarded(false); setSheet('none'); setOnboardStep(0); setCamera(false); setCameraDone(false); setScenario('none'); setRedAlert(false); setEventBattery(false); setEventTyre(false); setEventOverheat(false); setShareSeconds(3600); notify(t(language, 'deleted')); }} data-testid="button-delete-confirm">{t(language, 'delete')}</button></div></Sheet>;
    return null;
  };

  return <div className="app-shell" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <Header language={language} setLanguage={(value) => setSettings((s) => ({ ...s, language: value }))} dark={settings.dark} setDark={(value) => update('dark', value)} logoTap={logoTap} />
    {!onboarded ? renderOnboarding() : <>
      {tab === 'home' && renderHome()}
      {tab === 'maintenance' && renderMaintenance()}
      {tab === 'history' && renderHistory()}
      {tab === 'privacy' && renderPrivacy()}
      <button className="helper-fab" onClick={() => { setAnswer(''); setSheet('helper'); }} data-testid="button-open-helper"><MessageCircle size={16} style={{ verticalAlign: 'middle', marginInlineEnd: 6 }} />{t(language, 'helper')} ✦</button>
      <BottomNav language={language} tab={tab} onChange={setTab} />
    {scenario === 'parked' && <Card className="p-3" testId="status-uncertainty-explanation" style={{ position: 'fixed', bottom: 150, left: '50%', transform: 'translateX(-50%)', width: 'min(calc(100% - 36px),390px)', zIndex: 18, borderColor: '#e8cbaf' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}><strong style={{ color: '#96443d', fontSize: 13 }}>{t(language, 'uncertaintyTitle')}</strong><button className="icon-btn" aria-label={t(language, 'close')} onClick={() => setScenario('none')} data-testid="button-close-uncertainty" style={{ width: 28, height: 28 }}><X size={15} /></button></div><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8, fontSize: 11 }}><span><b>{t(language, 'known')}:</b> {t(language, 'temp118')}<small style={{ display: 'block', marginTop: 3 }}>{t(language, 'faultOverheat')}</small></span><span><b>{t(language, 'unknown')}:</b> {t(language, 'causeUnknown')}<small style={{ display: 'block', marginTop: 3 }}>{t(language, 'possibleCauses')}</small></span></div><p style={{ fontSize: 11, color: '#9b342f', margin: '7px 0' }}>{t(language, 'safetyWarning')}</p><Tech language={language}>{t(language, 'technicalTemp')}</Tech><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginTop: 7 }}><button className="ghost-btn" onClick={() => notify(t(language, 'callText'))} data-testid="button-verify-manual" style={{ minHeight: 35, fontSize: 10 }}>{t(language, 'manual')}</button><button className="ghost-btn" onClick={() => notify(t(language, 'technicalTemp'))} data-testid="button-verify-code" style={{ minHeight: 35, fontSize: 10 }}>{t(language, 'faultCode')}</button><button className="ghost-btn" onClick={() => notify(t(language, 'callMechanic'))} data-testid="button-call-mechanic" style={{ minHeight: 35, fontSize: 10 }}>{t(language, 'callMechanic')}</button><button className="ghost-btn" onClick={() => notify(t(language, 'copied'))} data-testid="button-report-alert" style={{ minHeight: 35, fontSize: 10 }}>{t(language, 'wrongAlert')}</button></div><button className="primary-btn" style={{ width: '100%', minHeight: 40, marginTop: 7 }} onClick={() => setSheet('tow')} data-testid="button-uncertainty-tow">{t(language, 'towTitle')}</button></Card>}
    </>}
    {renderSheet()}
    {redAlert && <div className="alert-screen" data-testid="screen-emergency-alert"><div className="pill" style={{ alignSelf: 'center', background: '#ffffff24', color: '#fff' }}><AlertTriangle size={15} />{t(language, 'levelUrgent')}</div><div style={{ textAlign: 'center', margin: '32px auto', maxWidth: 360 }}><Thermometer size={58} /><h1 style={{ fontSize: 28, lineHeight: 1.45 }}>{t(language, 'urgentCaption')}</h1><p style={{ fontSize: 14, opacity: .85 }}>{t(language, 'sayYes')}</p></div><button onClick={acceptEmergencyHelp} data-testid="button-emergency-yes" style={{ minHeight: 58, borderRadius: 18, background: '#fff', color: '#8d2424', border: 0, fontSize: 18, fontWeight: 700 }}>{t(language, 'yes')}</button><button onClick={parkCar} data-testid="button-emergency-not-now" style={{ minHeight: 48, borderRadius: 18, marginTop: 10, background: 'transparent', color: 'white', border: '1px solid #ffffff80' }}>{t(language, 'notNow')}</button><div style={{ textAlign: 'center', fontSize: 11, marginTop: 14 }}>{t(language, 'watchVibration')} · {t(language, 'lightRing')}</div></div>}
    {toast && <Toast message={toast} />}
  </div>;
}

function SettingChoice({ label, options, selected, onSelect, testId }: { label: string; options: [string,string][]; selected: string; onSelect: (value: string) => void; testId: string }) {
  return <div style={{ padding: '11px 0' }}><div style={{ fontSize: 12, color: '#71837a', marginBottom: 7 }}>{label}</div><div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>{options.map(([title, value]) => <button key={value} data-testid={`${testId}-${value}`} className="ghost-btn" onClick={() => onSelect(value)} style={{ minHeight: 38, fontSize: 12, background: selected === value ? '#e8f3ed' : undefined, borderColor: selected === value ? '#0b7a57' : undefined, color: selected === value ? '#0b694a' : undefined }}>{title}</button>)}</div></div>;
}

function AgentSteps({ language, type }: { language: Language; type: 'oil'|'tow' }) {
  const steps = type === 'oil' ? ['readOil','checkedCalendar','compared','waitingChoice'] as const : ['towProgress','towFind','waitingDecision'] as const;
  const [visibleSteps, setVisibleSteps] = useState(0);
  useEffect(() => setVisibleSteps(0), [type]);
  useEffect(() => {
    if (visibleSteps >= steps.length) return;
    const timer = window.setTimeout(() => setVisibleSteps((visible) => visible + 1), 600);
    return () => window.clearTimeout(timer);
  }, [visibleSteps, steps.length]);
  return <div data-testid={`list-agent-progress-${type}`} style={{ display: 'grid', gap: 9, padding: 13, background: '#f2f7f4', borderRadius: 17, marginTop: 13 }}>
    {steps.slice(0, visibleSteps).map((step, index) => {
      const waiting = index === steps.length - 1;
      return <div key={step} data-testid={`status-agent-step-${type}-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12, color: waiting ? '#8b6911' : '#47725d', animation: 'enter .2s ease both' }}><span style={{ width: 20, height: 20, borderRadius: 50, background: waiting ? '#fff0cc' : '#dceee3', display: 'grid', placeItems: 'center' }}>{waiting ? '…' : <Check size={12} />}</span>{t(language, step)}</div>;
    })}
  </div>;
}

function workshops(language: Language) {
  return [
    { name: t(language, 'dealer'), distance: t(language, 'distance6'), time: t(language, 'thursday3'), detail: t(language, 'usualPrice') },
    { name: t(language, 'workshopAlNoor'), distance: t(language, 'distance3'), time: t(language, 'thursday430'), detail: t(language, 'cheaper') },
    { name: t(language, 'quickOil'), distance: t(language, 'distance9'), time: t(language, 'noAppointment'), detail: t(language, 'noAppointment') },
  ];
}

export default App;
