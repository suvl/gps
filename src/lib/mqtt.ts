import mqtt, { MqttClient } from 'mqtt';
import { CarTelemetry, VehicleState } from './types';
import { getLatestCarSnapshot } from './db';

// In-memory cache for live car states
const liveCarStates = new Map<number, CarTelemetry>();
type StateListener = (carId: number, data: CarTelemetry) => void;
const listeners = new Set<StateListener>();

let mqttClient: MqttClient | null = null;

export function getMqttClient(): MqttClient {
  if (!mqttClient) {
    const host = process.env.MQTT_HOST || 'mqtt';
    const port = process.env.MQTT_PORT || '1883';
    const username = process.env.MQTT_USERNAME || 'mqtt';
    const password = process.env.MQTT_PASSWORD || 'Pa$$w0rd';
    const topicPrefix = process.env.MQTT_TOPIC_PREFIX || 'teslamate';

    const url = `mqtt://${host}:${port}`;
    console.log(`[MQTT] Connecting to ${url}...`);

    mqttClient = mqtt.connect(url, {
      username,
      password,
      reconnectPeriod: 5000,
      connectTimeout: 10000,
      clientId: `car-tracker-${Math.random().toString(16).substring(2, 8)}`,
    });

    mqttClient.on('connect', () => {
      console.log('[MQTT] Connected successfully to broker.');
      mqttClient?.subscribe(`${topicPrefix}/cars/#`, (err) => {
        if (err) {
          console.error('[MQTT] Subscription error:', err);
        } else {
          console.log(`[MQTT] Subscribed to ${topicPrefix}/cars/#`);
        }
      });
    });

    mqttClient.on('message', (topic, payload) => {
      handleIncomingMqttMessage(topicPrefix, topic, payload.toString());
    });

    mqttClient.on('error', (err) => {
      console.error('[MQTT] Error:', err.message);
    });

    mqttClient.on('close', () => {
      console.log('[MQTT] Connection closed.');
    });
  }

  return mqttClient;
}

function getOrCreateCarState(carId: number): CarTelemetry {
  let state = liveCarStates.get(carId);
  if (!state) {
    state = {
      id: carId,
      name: 'Tesla',
      model: 'Model 3',
      state: 'parked',
      latitude: 0,
      longitude: 0,
      heading: 0,
      speed: 0,
      batteryLevel: 0,
      usableBatteryLevel: 0,
      estBatteryRangeKm: 0,
      ratedBatteryRangeKm: 0,
      idealBatteryRangeKm: 0,
      power: 0,
      odometer: 0,
      insideTemp: null,
      outsideTemp: null,
      isClimateOn: false,
      locked: true,
      sentryMode: false,
      doorsOpen: false,
      trunkOpen: false,
      frunkOpen: false,
      windowsOpen: false,
      isUserPresent: false,
      shiftState: null,
      elevation: null,
      chargingState: null,
      chargerPower: 0,
      chargerVoltage: 0,
      chargerActualCurrent: 0,
      chargerPhases: null,
      chargeEnergyAdded: 0,
      timeToFullCharge: null,
      activeRouteDestination: null,
      activeRouteMinutesToArrival: null,
      activeRouteEnergyAtArrival: null,
      activeRouteTrafficMinutesDelay: null,
      address: null,
      geofence: null,
      since: null,
      updatedAt: new Date().toISOString(),
    };
    liveCarStates.set(carId, state);
  }
  return state;
}

function handleIncomingMqttMessage(prefix: string, topic: string, value: string) {
  // Topic format: <prefix>/cars/<car_id>/<field>
  // e.g. teslamate/cars/1/battery_level
  const parts = topic.split('/');
  if (parts.length < 4) return;

  const carId = parseInt(parts[2], 10);
  if (isNaN(carId)) return;

  const field = parts.slice(3).join('/');
  const car = getOrCreateCarState(carId);
  car.updatedAt = new Date().toISOString();

  switch (field) {
    case 'display_name':
      car.name = value;
      break;
    case 'state':
      car.state = (value.toLowerCase() as VehicleState) || 'parked';
      break;
    case 'latitude':
      car.latitude = parseFloat(value) || car.latitude;
      break;
    case 'longitude':
      car.longitude = parseFloat(value) || car.longitude;
      break;
    case 'heading':
      car.heading = parseFloat(value) || 0;
      break;
    case 'speed':
      car.speed = Math.round(parseFloat(value) || 0);
      break;
    case 'battery_level':
      car.batteryLevel = parseInt(value, 10) || 0;
      break;
    case 'usable_battery_level':
      car.usableBatteryLevel = parseInt(value, 10) || car.batteryLevel;
      break;
    case 'est_battery_range_km':
      car.estBatteryRangeKm = Math.round(parseFloat(value) || 0);
      break;
    case 'rated_battery_range_km':
      car.ratedBatteryRangeKm = Math.round(parseFloat(value) || 0);
      break;
    case 'ideal_battery_range_km':
      car.idealBatteryRangeKm = Math.round(parseFloat(value) || 0);
      break;
    case 'power':
      car.power = parseFloat(value) || 0;
      break;
    case 'odometer':
      car.odometer = Math.round(parseFloat(value) || 0);
      break;
    case 'inside_temp':
      car.insideTemp = value ? parseFloat(value) : null;
      break;
    case 'outside_temp':
      car.outsideTemp = value ? parseFloat(value) : null;
      break;
    case 'is_climate_on':
      car.isClimateOn = value === 'true';
      break;
    case 'locked':
      car.locked = value === 'true';
      break;
    case 'sentry_mode':
      car.sentryMode = value === 'true';
      break;
    case 'doors_open':
      car.doorsOpen = value === 'true';
      break;
    case 'trunk_open':
      car.trunkOpen = value === 'true';
      break;
    case 'frunk_open':
      car.frunkOpen = value === 'true';
      break;
    case 'windows_open':
      car.windowsOpen = value === 'true';
      break;
    case 'is_user_present':
      car.isUserPresent = value === 'true';
      break;
    case 'shift_state':
      car.shiftState = value || null;
      break;
    case 'elevation':
      car.elevation = value ? Math.round(parseFloat(value)) : null;
      break;
    case 'geofence':
      car.geofence = value || null;
      break;
    case 'since':
      car.since = value || null;
      break;

    // Charging
    case 'charging_state':
      car.chargingState = value || null;
      break;
    case 'charger_power':
      car.chargerPower = parseFloat(value) || 0;
      break;
    case 'charger_voltage':
      car.chargerVoltage = parseFloat(value) || 0;
      break;
    case 'charger_actual_current':
      car.chargerActualCurrent = parseFloat(value) || 0;
      break;
    case 'charger_phases':
      car.chargerPhases = parseInt(value, 10) || null;
      break;
    case 'charge_energy_added':
      car.chargeEnergyAdded = parseFloat(value) || 0;
      break;
    case 'time_to_full_charge':
      car.timeToFullCharge = value ? parseFloat(value) : null;
      break;

    // Navigation
    case 'active_route_destination':
      car.activeRouteDestination = value || null;
      break;
    case 'active_route_minutes_to_arrival':
      car.activeRouteMinutesToArrival = value ? Math.round(parseFloat(value)) : null;
      break;
    case 'active_route_energy_at_arrival':
      car.activeRouteEnergyAtArrival = value ? Math.round(parseFloat(value)) : null;
      break;
    case 'active_route_traffic_minutes_delay':
      car.activeRouteTrafficMinutesDelay = value ? Math.round(parseFloat(value)) : null;
      break;

    default:
      break;
  }

  car.activeViewers = listeners.size;

  // Notify listeners
  for (const listener of listeners) {
    try {
      listener(carId, car);
    } catch (e) {
      console.error('Error in state listener:', e);
    }
  }
}

export function getActiveViewersCount(): number {
  return listeners.size;
}

export function broadcastCurrentTelemetry(carId = 1) {
  const car = liveCarStates.get(carId);
  if (!car) return;
  car.activeViewers = listeners.size;
  for (const listener of listeners) {
    try {
      listener(carId, car);
    } catch (e) {
      console.error('Error in state listener:', e);
    }
  }
}

export function subscribeToCarTelemetry(listener: StateListener): () => void {
  // Ensure MQTT client initialized
  getMqttClient();
  listeners.add(listener);
  // Broadcast updated viewer count to all listeners
  broadcastCurrentTelemetry(1);

  return () => {
    listeners.delete(listener);
    // Broadcast updated viewer count to remaining listeners
    broadcastCurrentTelemetry(1);
  };
}

export async function getLiveCarTelemetry(carId = 1): Promise<CarTelemetry> {
  getMqttClient();
  let state = liveCarStates.get(carId);

  // If state is missing or coordinates not yet received from MQTT, hydrate from DB snapshot
  if (!state || (state.latitude === 0 && state.longitude === 0)) {
    const dbSnapshot = await getLatestCarSnapshot(carId);
    if (dbSnapshot) {
      const merged = getOrCreateCarState(carId);
      Object.assign(merged, dbSnapshot);
      state = merged;
    }
  }

  const result = state || getOrCreateCarState(carId);
  result.activeViewers = listeners.size;
  return result;
}
