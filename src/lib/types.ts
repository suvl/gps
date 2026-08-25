export type VehicleState = 'driving' | 'charging' | 'parked' | 'asleep' | 'suspended' | 'online' | 'offline';

export interface CarTelemetry {
  id: number;
  name: string;
  model: string;
  vin?: string;
  state: VehicleState;
  latitude: number;
  longitude: number;
  heading: number;
  speed: number; // km/h
  batteryLevel: number; // %
  usableBatteryLevel: number; // %
  estBatteryRangeKm: number; // km
  ratedBatteryRangeKm: number; // km
  idealBatteryRangeKm: number; // km
  power: number; // kW
  odometer: number; // km
  insideTemp: number | null; // °C
  outsideTemp: number | null; // °C
  isClimateOn: boolean;
  locked: boolean;
  sentryMode: boolean;
  doorsOpen: boolean;
  trunkOpen: boolean;
  frunkOpen: boolean;
  windowsOpen: boolean;
  isUserPresent: boolean;
  shiftState: string | null;
  elevation: number | null;
  
  // Charging telemetry
  chargingState: string | null;
  chargerPower: number; // kW
  chargerVoltage: number; // V
  chargerActualCurrent: number; // A
  chargerPhases: number | null;
  chargeEnergyAdded: number; // kWh
  timeToFullCharge: number | null; // hours

  // Navigation telemetry
  activeRouteDestination: string | null;
  activeRouteMinutesToArrival: number | null;
  activeRouteEnergyAtArrival: number | null;
  activeRouteTrafficMinutesDelay: number | null;

  // Geocoding
  address: string | null;
  geofence: string | null;
  since: string | null;
  updatedAt: string;
  activeViewers?: number;
  portalLocked?: boolean;
}

export interface DriveSummary {
  id: number;
  startDate: string;
  endDate: string | null;
  durationMin: number;
  distanceKm: number;
  speedMax: number;
  speedAvg: number | null;
  powerMax: number;
  powerMin: number;
  startAddress: string;
  endAddress: string;
  startRangeKm: number;
  endRangeKm: number;
  insideTempAvg: number | null;
  outsideTempAvg: number | null;
  efficiencyWhPerKm: number | null;
}

export interface ChargeSummary {
  id: number;
  startDate: string;
  endDate: string | null;
  durationMin: number;
  energyAddedKwh: number;
  energyUsedKwh: number | null;
  startBatteryLevel: number;
  endBatteryLevel: number;
  startRangeKm: number;
  endRangeKm: number;
  address: string;
  cost: number | null;
  outsideTempAvg: number | null;
}

export interface DriveRoutePoint {
  latitude: number;
  longitude: number;
  speed: number;
  power: number;
  batteryLevel: number;
  elevation: number | null;
  date: string;
}

export interface AuthSession {
  authenticated: boolean;
  role?: 'master' | 'normal' | null;
  portalLocked?: boolean;
  pinId?: string;
  expiresAt?: number;
}

export type OrientationMode = 'north' | 'car';

