export type Language = 'pt' | 'en';

export interface Translations {
  // Auth
  vehicleSecurity: string;
  securityCheckRequired: string;
  enterPin: string;
  securityVerification: string;
  refresh: string;
  enterCaptcha: string;
  clear: string;
  unlockVehicle: string;
  verifying: string;
  pinLengthError: string;
  captchaRequiredError: string;
  incorrectPin: string;
  connectionError: string;

  // States
  driving: string;
  charging: string;
  parked: string;
  asleep: string;
  suspended: string;
  online: string;
  offline: string;
  standby: string;

  // Map & Controls
  followCar: string;
  recenter: string;
  orientNorth: string;
  orientVehicle: string;
  orientationMode: string;
  mapStyle: string;
  themeAuto: string;
  themeDark: string;
  themeLight: string;
  themeSatellite: string;
  exitRoute: string;
  logout: string;
  language: string;

  // Navigation
  activeNavigation: string;
  eta: string;
  batteryOnArrival: string;
  trafficDelay: string;

  // Telemetry Card
  locationAcquired: string;
  stateOfCharge: string;
  usable: string;
  estimatedRange: string;
  rated: string;
  chargingActive: string;
  regen: string;
  chargingTelemetry: string;
  power: string;
  added: string;
  fullIn: string;
  voltage: string;
  current: string;
  climate: string;
  climateOn: string;
  climateOff: string;
  inside: string;
  outside: string;
  security: string;
  sentryOn: string;
  sentryOff: string;
  locked: string;
  unlocked: string;
  driverPresent: string;
  closures: string;
  openDetected: string;
  allClosed: string;
  frunk: string;
  doors: string;
  trunk: string;
  windows: string;
  open: string;
  closed: string;
  vented: string;
  odometer: string;
  since: string;

  // Live Viewers Widget
  live: string;
  watching: string;
  watchingNow: string;
  liveViewers: string;
  activeConnections: string;
  liveStreamingExplanation: string;

  // Master & Portal Lock
  siteLockedMessage: string;
  portalLockedTooltip: string;
  portalUnlockedTooltip: string;
  lockPortal: string;
  unlockPortal: string;

  // Tabs & Lists
  cockpit: string;
  drives: string;
  charges: string;
  noDrives: string;
  noCharges: string;
  mins: string;
  max: string;
  avg: string;
  addedKwh: string;
  addedKm: string;
  loadingHistory: string;
  connectingTelemetry: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  pt: {
    // Auth
    vehicleSecurity: 'Segurança do Veículo',
    securityCheckRequired: 'Verificação necessária após várias tentativas falhadas',
    enterPin: 'Introduza o PIN de acesso (mínimo 4 dígitos)',
    securityVerification: 'Verificação de Segurança',
    refresh: 'Atualizar',
    enterCaptcha: 'Introduza o código da imagem',
    clear: 'LIMPAR',
    unlockVehicle: 'Desbloquear Veículo',
    verifying: 'A verificar...',
    pinLengthError: 'Por favor introduza um PIN com pelo menos 4 dígitos.',
    captchaRequiredError: 'Por favor preencha a verificação de segurança.',
    incorrectPin: 'Código PIN incorreto.',
    connectionError: 'Erro de ligação ao servidor.',

    // Master & Portal Lock
    siteLockedMessage: 'O site está bloqueado, peça para desbloquear.',
    portalLockedTooltip: 'Portal bloqueado para utilizadores normais. Clique para desbloquear.',
    portalUnlockedTooltip: 'Portal desbloqueado. Clique para bloquear.',
    lockPortal: 'Bloquear Portal',
    unlockPortal: 'Desbloquear Portal',

    // States
    driving: 'A Conduzir',
    charging: 'A Carregar',
    parked: 'Estacionado',
    asleep: 'A Dormir',
    suspended: 'Suspenso',
    online: 'Online',
    offline: 'Offline',
    standby: 'Em Espera',

    // Map & Controls
    followCar: 'Seguir Carro',
    recenter: 'Recentrar',
    orientNorth: 'Orientar a Norte',
    orientVehicle: 'Orientar ao Veículo',
    orientationMode: 'Orientação do Mapa',
    mapStyle: 'Estilo do Mapa',
    themeAuto: 'Auto (Sistema)',
    themeDark: 'Tema Escuro',
    themeLight: 'Tema Claro',
    themeSatellite: 'Satélite',
    exitRoute: 'Fechar Rota',
    logout: 'Trancar & Sair',
    language: 'Idioma',

    // Navigation
    activeNavigation: 'Navegação Ativa',
    eta: 'Chegada em',
    batteryOnArrival: 'Bateria à chegada',
    trafficDelay: 'atraso de trânsito',

    // Telemetry Card
    locationAcquired: 'Localização obtida',
    stateOfCharge: 'Estado da Carga',
    usable: 'utilizável',
    estimatedRange: 'Autonomia Estimada',
    rated: 'Nominal',
    chargingActive: 'Carregamento Ativo',
    regen: 'regeneração',
    chargingTelemetry: 'Telemetria de Carregamento',
    power: 'POTÊNCIA',
    added: 'ADICIONADO',
    fullIn: 'COMPLETO EM',
    voltage: 'Tensão',
    current: 'Corrente',
    climate: 'Clima',
    climateOn: 'Ligado',
    climateOff: 'Desligado',
    inside: 'INTERIOR',
    outside: 'EXTERIOR',
    security: 'Segurança',
    sentryOn: 'Sentinela',
    sentryOff: 'Desativado',
    locked: 'Trancado',
    unlocked: 'Destrancado',
    driverPresent: 'Condutor Presente',
    closures: 'Aberturas do Veículo',
    openDetected: 'Abertura Detetada',
    allClosed: 'Tudo Fechado',
    frunk: 'Capô (Frunk)',
    doors: 'Portas',
    trunk: 'Mala',
    windows: 'Vidros',
    open: 'Aberto',
    closed: 'Fechado',
    vented: 'Aberto (Arejar)',
    odometer: 'Odómetro',
    since: 'Desde',

    // Live Viewers Widget
    live: 'DIRETO',
    watching: 'a ver',
    watchingNow: 'a ver agora',
    liveViewers: 'Espetadores em Direto',
    activeConnections: 'ligações ativas',
    liveStreamingExplanation: 'Transmissão em tempo real ligada a esta viatura.',

    // Tabs & Lists
    cockpit: 'Painel',
    drives: 'Viagens',
    charges: 'Cargas',
    noDrives: 'Nenhuma viagem recente registada.',
    noCharges: 'Nenhum carregamento recente registado.',
    mins: 'min',
    max: 'máx',
    avg: 'méd',
    addedKwh: 'adicionados',
    addedKm: 'km adicionados',
    loadingHistory: 'A carregar histórico...',
    connectingTelemetry: 'A ligar à telemetria do veículo...',
  },

  en: {
    // Auth
    vehicleSecurity: 'Vehicle Security',
    securityCheckRequired: 'Security verification required after failed attempts',
    enterPin: 'Enter PIN to access live tracking (min 4 digits)',
    securityVerification: 'Security Verification',
    refresh: 'Refresh',
    enterCaptcha: 'Enter CAPTCHA text',
    clear: 'CLEAR',
    unlockVehicle: 'Unlock Vehicle',
    verifying: 'Verifying...',
    pinLengthError: 'Please enter a PIN with at least 4 digits.',
    captchaRequiredError: 'Please enter the CAPTCHA code.',
    incorrectPin: 'Incorrect PIN code.',
    connectionError: 'Connection error. Please try again.',

    // Master & Portal Lock
    siteLockedMessage: 'Site is locked, ask to unlock.',
    portalLockedTooltip: 'Portal is locked for normal users. Click to unlock.',
    portalUnlockedTooltip: 'Portal is unlocked. Click to lock.',
    lockPortal: 'Lock Portal',
    unlockPortal: 'Unlock Portal',

    // States
    driving: 'Driving',
    charging: 'Charging',
    parked: 'Parked',
    asleep: 'Asleep',
    suspended: 'Suspended',
    online: 'Online',
    offline: 'Offline',
    standby: 'Standby',

    // Map & Controls
    followCar: 'Follow Car',
    recenter: 'Recenter',
    orientNorth: 'Orient North (North-Up)',
    orientVehicle: 'Orient to Vehicle (Heading-Up)',
    orientationMode: 'Map Orientation',
    mapStyle: 'Map Style',
    themeAuto: 'Auto (System)',
    themeDark: 'Dark Theme',
    themeLight: 'Light Theme',
    themeSatellite: 'Satellite',
    exitRoute: 'Exit Route',
    logout: 'Lock & Logout',
    language: 'Language',

    // Navigation
    activeNavigation: 'Active Navigation',
    eta: 'ETA',
    batteryOnArrival: 'Battery on arrival',
    trafficDelay: 'traffic delay',

    // Telemetry Card
    locationAcquired: 'Location acquired',
    stateOfCharge: 'State of Charge',
    usable: 'usable',
    estimatedRange: 'Estimated Range',
    rated: 'Rated',
    chargingActive: 'Charging Active',
    regen: 'regen',
    chargingTelemetry: 'Charging Telemetry',
    power: 'POWER',
    added: 'ADDED',
    fullIn: 'FULL IN',
    voltage: 'Voltage',
    current: 'Current',
    climate: 'Climate',
    climateOn: 'On',
    climateOff: 'Off',
    inside: 'INSIDE',
    outside: 'OUTSIDE',
    security: 'Security',
    sentryOn: 'Sentry',
    sentryOff: 'Off',
    locked: 'Locked',
    unlocked: 'Unlocked',
    driverPresent: 'Driver Present',
    closures: 'Vehicle Closures',
    openDetected: 'Open Detected',
    allClosed: 'All Closed',
    frunk: 'Frunk',
    doors: 'Doors',
    trunk: 'Trunk',
    windows: 'Windows',
    open: 'Open',
    closed: 'Closed',
    vented: 'Vented',
    odometer: 'Odometer',
    since: 'Since',

    // Live Viewers Widget
    live: 'LIVE',
    watching: 'watching',
    watchingNow: 'watching now',
    liveViewers: 'Live Viewers',
    activeConnections: 'active connections',
    liveStreamingExplanation: 'Real-time telemetry stream connected to this vehicle.',

    // Tabs & Lists
    cockpit: 'Cockpit',
    drives: 'Drives',
    charges: 'Charges',
    noDrives: 'No recent drives recorded yet.',
    noCharges: 'No recent charging sessions found.',
    mins: 'mins',
    max: 'max',
    avg: 'avg',
    addedKwh: 'added',
    addedKm: 'km added',
    loadingHistory: 'Loading history...',
    connectingTelemetry: 'Connecting to vehicle telemetry...',
  },
};
