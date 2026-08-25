import { Pool } from 'pg';
import { CarTelemetry, DriveSummary, ChargeSummary, DriveRoutePoint } from './types';

let pool: Pool | null = null;

export function getDbPool(): Pool {
  if (!pool) {
    const host = process.env.DATABASE_HOST || 'postgresql';
    const port = parseInt(process.env.DATABASE_PORT || '5432', 10);
    const database = process.env.DATABASE_NAME || 'teslamate';
    const user = process.env.DATABASE_USER || 'teslamate';
    const password = process.env.DATABASE_PASS || 'c5rWsmhkPssetv3VsMB3Ynaex4VUx5JGv8gknd+j3EM=';

    pool = new Pool({
      host,
      port,
      database,
      user,
      password,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client', err);
    });
  }
  return pool;
}

export async function getCarInfo(carId?: number) {
  const db = getDbPool();
  try {
    const query = carId 
      ? `SELECT id, name, model, vin, trim_badging FROM cars WHERE id = $1 LIMIT 1`
      : `SELECT id, name, model, vin, trim_badging FROM cars ORDER BY id ASC LIMIT 1`;
    const params = carId ? [carId] : [];
    const res = await db.query(query, params);
    return res.rows[0] || null;
  } catch (err) {
    console.error('Error fetching car info from DB:', err);
    return null;
  }
}

export async function getLatestCarSnapshot(carId = 1): Promise<Partial<CarTelemetry> | null> {
  const db = getDbPool();
  try {
    const car = await getCarInfo(carId);
    if (!car) return null;

    const query = `
      SELECT 
        p.id,
        p.date,
        p.latitude,
        p.longitude,
        p.speed,
        p.power,
        p.odometer,
        p.ideal_battery_range_km,
        p.est_battery_range_km,
        p.rated_battery_range_km,
        p.battery_level,
        p.usable_battery_level,
        p.inside_temp,
        p.outside_temp,
        p.elevation,
        p.is_climate_on,
        s.state as car_state
      FROM positions p
      LEFT JOIN states s ON s.car_id = p.car_id AND s.end_date IS NULL
      WHERE p.car_id = $1
      ORDER BY p.date DESC
      LIMIT 1;
    `;

    const res = await db.query(query, [car.id]);
    if (res.rows.length === 0) {
      return {
        id: car.id,
        name: car.name || 'Tesla',
        model: car.model || 'Model 3',
        vin: car.vin,
      };
    }

    const row = res.rows[0];
    const lat = parseFloat(row.latitude) || 0;
    const lon = parseFloat(row.longitude) || 0;

    // Look for nearby geofence or most recent address
    let geofenceName: string | null = null;
    let addressStr: string | null = null;

    try {
      const geoQuery = `
        SELECT name FROM geofences 
        WHERE sqrt(power(latitude - $1, 2) + power(longitude - $2, 2)) < 0.005
        LIMIT 1;
      `;
      const geoRes = await db.query(geoQuery, [lat, lon]);
      if (geoRes.rows.length > 0) {
        geofenceName = geoRes.rows[0].name;
      }

      // If no address yet, get the latest known address from latest drive
      const addrQuery = `
        SELECT a.road, a.city, a.name, a.display_name
        FROM drives d
        LEFT JOIN addresses a ON a.id = d.end_address_id
        WHERE d.car_id = $1 AND d.end_address_id IS NOT NULL
        ORDER BY d.start_date DESC
        LIMIT 1;
      `;
      const addrRes = await db.query(addrQuery, [car.id]);
      if (addrRes.rows.length > 0) {
        const a = addrRes.rows[0];
        addressStr = a.road && a.city ? `${a.road}, ${a.city}` : (a.display_name || a.name || null);
      }
    } catch {
      // Ignore non-critical geocoding query error
    }

    return {
      id: car.id,
      name: car.name || 'Tesla',
      model: car.model || 'Model 3',
      vin: car.vin,
      state: row.car_state || 'parked',
      latitude: lat,
      longitude: lon,
      heading: 0,
      speed: row.speed ? Math.round(parseFloat(row.speed)) : 0,
      batteryLevel: row.battery_level || 0,
      usableBatteryLevel: row.usable_battery_level || row.battery_level || 0,
      estBatteryRangeKm: row.est_battery_range_km ? Math.round(parseFloat(row.est_battery_range_km)) : 0,
      ratedBatteryRangeKm: row.rated_battery_range_km ? Math.round(parseFloat(row.rated_battery_range_km)) : 0,
      idealBatteryRangeKm: row.ideal_battery_range_km ? Math.round(parseFloat(row.ideal_battery_range_km)) : 0,
      power: row.power ? parseFloat(row.power) : 0,
      odometer: row.odometer ? Math.round(parseFloat(row.odometer)) : 0,
      insideTemp: row.inside_temp ? parseFloat(row.inside_temp) : null,
      outsideTemp: row.outside_temp ? parseFloat(row.outside_temp) : null,
      isClimateOn: !!row.is_climate_on,
      address: addressStr,
      geofence: geofenceName,
      elevation: row.elevation ? Math.round(parseFloat(row.elevation)) : null,
      updatedAt: row.date ? new Date(row.date).toISOString() : new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error fetching latest snapshot:', err);
    return null;
  }
}

export async function getRecentDrives(carId?: number, limit = 20): Promise<DriveSummary[]> {
  const db = getDbPool();
  try {
    const car = await getCarInfo(carId);
    if (!car) return [];

    const query = `
      SELECT 
        d.id,
        d.start_date,
        d.end_date,
        d.duration_min,
        d.distance,
        d.speed_max,
        d.power_max,
        d.power_min,
        d.start_ideal_range_km,
        d.end_ideal_range_km,
        d.inside_temp_avg,
        d.outside_temp_avg,
        sa.road as start_road,
        sa.city as start_city,
        sa.display_name as start_full_address,
        ea.road as end_road,
        ea.city as end_city,
        ea.display_name as end_full_address
      FROM drives d
      LEFT JOIN addresses sa ON sa.id = d.start_address_id
      LEFT JOIN addresses ea ON ea.id = d.end_address_id
      WHERE d.car_id = $1 AND d.distance > 0.05
      ORDER BY d.start_date DESC
      LIMIT $2;
    `;

    const res = await db.query(query, [car.id, limit]);
    return res.rows.map((r) => {
      const startAddr = r.start_road && r.start_city ? `${r.start_road}, ${r.start_city}` : (r.start_full_address || 'Unknown Origin');
      const endAddr = r.end_road && r.end_city ? `${r.end_road}, ${r.end_city}` : (r.end_full_address || 'In Progress / Unknown');
      
      const distance = parseFloat(r.distance) || 0;
      const duration = r.duration_min || 0;
      const speedMax = r.speed_max ? Math.round(r.speed_max) : 0;
      const calculatedAvg = (distance > 0 && duration > 0) ? Math.round((distance / duration) * 60) : null;
      const speedAvg = calculatedAvg !== null && speedMax > 0 ? Math.min(speedMax, calculatedAvg) : calculatedAvg;
      const startRange = parseFloat(r.start_ideal_range_km) || 0;
      const endRange = parseFloat(r.end_ideal_range_km) || 0;
      const rangeUsed = Math.max(0, startRange - endRange);
      const efficiency = distance > 0 && rangeUsed > 0 ? Math.round((rangeUsed / distance) * 150) : null;

      return {
        id: r.id,
        startDate: new Date(r.start_date).toISOString(),
        endDate: r.end_date ? new Date(r.end_date).toISOString() : null,
        durationMin: duration,
        distanceKm: Math.round(distance * 10) / 10,
        speedMax: speedMax,
        speedAvg: speedAvg,
        powerMax: r.power_max ? Math.round(r.power_max) : 0,
        powerMin: r.power_min ? Math.round(r.power_min) : 0,
        startAddress: startAddr,
        endAddress: endAddr,
        startRangeKm: Math.round(startRange),
        endRangeKm: Math.round(endRange),
        insideTempAvg: r.inside_temp_avg ? Math.round(r.inside_temp_avg) : null,
        outsideTempAvg: r.outside_temp_avg ? Math.round(r.outside_temp_avg) : null,
        efficiencyWhPerKm: efficiency,
      };
    });
  } catch (err) {
    console.error('Error querying recent drives:', err);
    return [];
  }
}

export async function getDriveRoute(driveId: number): Promise<DriveRoutePoint[]> {
  const db = getDbPool();
  try {
    const query = `
      SELECT 
        latitude,
        longitude,
        speed,
        power,
        battery_level,
        elevation,
        date
      FROM positions
      WHERE (drive_id = $1 OR (
        date >= (SELECT start_date FROM drives WHERE id = $1) 
        AND date <= (SELECT COALESCE(end_date, NOW()) FROM drives WHERE id = $1)
      ))
      AND latitude IS NOT NULL 
      AND longitude IS NOT NULL
      ORDER BY date ASC;
    `;
    const res = await db.query(query, [driveId]);
    const rawRows = res.rows;
    if (rawRows.length === 0) return [];

    // Optimize route points: If there are thousands of points, subsample smoothly
    const maxPoints = 600;
    const step = rawRows.length > maxPoints ? Math.ceil(rawRows.length / maxPoints) : 1;

    const filteredRows = [];
    for (let i = 0; i < rawRows.length; i++) {
      // Always include first, last, or every N-th step
      if (i === 0 || i === rawRows.length - 1 || i % step === 0) {
        filteredRows.push(rawRows[i]);
      }
    }

    return filteredRows.map((r) => ({
      latitude: parseFloat(r.latitude),
      longitude: parseFloat(r.longitude),
      speed: r.speed ? Math.round(parseFloat(r.speed)) : 0,
      power: r.power ? Math.round(parseFloat(r.power)) : 0,
      batteryLevel: r.battery_level || 0,
      elevation: r.elevation ? Math.round(parseFloat(r.elevation)) : null,
      date: new Date(r.date).toISOString(),
    }));
  } catch (err) {
    console.error('Error fetching drive route:', err);
    return [];
  }
}

export async function getRecentCharges(carId?: number, limit = 20): Promise<ChargeSummary[]> {
  const db = getDbPool();
  try {
    const car = await getCarInfo(carId);
    if (!car) return [];

    const query = `
      SELECT 
        cp.id,
        cp.start_date,
        cp.end_date,
        cp.duration_min,
        cp.charge_energy_added,
        cp.charge_energy_used,
        cp.start_battery_level,
        cp.end_battery_level,
        cp.start_ideal_range_km,
        cp.end_ideal_range_km,
        cp.outside_temp_avg,
        cp.cost,
        a.road,
        a.city,
        a.display_name as full_address,
        g.name as geofence_name
      FROM charging_processes cp
      LEFT JOIN addresses a ON a.id = cp.address_id
      LEFT JOIN geofences g ON g.id = cp.geofence_id
      WHERE cp.car_id = $1
      ORDER BY cp.start_date DESC
      LIMIT $2;
    `;

    const res = await db.query(query, [car.id, limit]);
    return res.rows.map((r) => {
      let addr = r.geofence_name || '';
      if (!addr) {
        addr = r.road && r.city ? `${r.road}, ${r.city}` : (r.full_address || 'Unknown Location');
      }

      return {
        id: r.id,
        startDate: new Date(r.start_date).toISOString(),
        endDate: r.end_date ? new Date(r.end_date).toISOString() : null,
        durationMin: r.duration_min || 0,
        energyAddedKwh: r.charge_energy_added ? Math.round(parseFloat(r.charge_energy_added) * 10) / 10 : 0,
        energyUsedKwh: r.charge_energy_used ? Math.round(parseFloat(r.charge_energy_used) * 10) / 10 : null,
        startBatteryLevel: r.start_battery_level || 0,
        endBatteryLevel: r.end_battery_level || 0,
        startRangeKm: r.start_ideal_range_km ? Math.round(r.start_ideal_range_km) : 0,
        endRangeKm: r.end_ideal_range_km ? Math.round(r.end_ideal_range_km) : 0,
        address: addr,
        cost: r.cost ? parseFloat(r.cost) : null,
        outsideTempAvg: r.outside_temp_avg ? Math.round(r.outside_temp_avg) : null,
      };
    });
  } catch (err) {
    console.error('Error fetching recent charges:', err);
    return [];
  }
}
