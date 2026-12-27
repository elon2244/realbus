/**
 * RealBus — Avtobus Marşrut & Real-Time Tıxac İzləmə
 * Google Maps Routes API (computeRoutes) + Dinamik Pik Saat Simulyasiyası
 */

const STORAGE_KEYS = {
  API_KEY: 'realbus_google_maps_api_key',
  THEME: 'realbus_theme',
  SIM_MODE: 'realbus_sim_time_mode',
  LAST_ROUTE: 'realbus_active_route_id',
};

const GOOGLE_ROUTES_ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';
// Pulsuz (API açarsız) açıq xidmətlər:
// 1) OSRM Public Routing API — Bakı küçələri üzrə real avtomobil yolu cizgisi, məsafə və baza müddət
const FREE_OSRM_ENDPOINT = 'https://router.project-osrm.org/route/v1/driving';
// 2) Open-Meteo API — Bakı üçün canlı yağış/külək/hava faktoru (yağışda tıxac gecikməsini avtomatik tənzimləyir)
const FREE_OPEN_METEO_ENDPOINT = 'https://api.open-meteo.com/v1/forecast?latitude=40.4093&longitude=49.8671&current=temperature_2m,precipitation,rain,wind_speed_10m,weather_code&timezone=auto';

// Bakı üzrə populyar avtobus marşrutları və dayanacaqları
const BUS_ROUTES = [
  {
    id: 'B1',
    number: 'B1',
    name: '28 May m/st — Koroğlu m/st',
    normalIntervalMin: 7,
    congestionFactor: 1.16,
    stops: [
      { id: 'b1_1', name: '28 May m/st', lat: 40.3798, lng: 49.8486 },
      { id: 'b1_2', name: 'Gənclik m/st', lat: 40.4001, lng: 49.8518 },
      { id: 'b1_3', name: 'Nərimanov m/st', lat: 40.4028, lng: 49.8706 },
      { id: 'b1_4', name: 'Heydər Əliyev Mərkəzi', lat: 40.3959, lng: 49.8678 },
      { id: 'b1_5', name: 'ASAN Xidmət №1 / Ulduz', lat: 40.4117, lng: 49.8951 },
      { id: 'b1_6', name: 'Koroğlu m/st', lat: 40.4209, lng: 49.9182 },
    ],
  },
  {
    id: 'B2',
    number: 'B2',
    name: '28 May m/st — Yeni Yasamal',
    normalIntervalMin: 8,
    congestionFactor: 1.26,
    stops: [
      { id: 'b2_1', name: '28 May m/st', lat: 40.3798, lng: 49.8486 },
      { id: 'b2_2', name: 'Qış Parkı / Füzuli küç.', lat: 40.3775, lng: 49.8364 },
      { id: 'b2_3', name: 'Nizami m/st', lat: 40.3793, lng: 49.8300 },
      { id: 'b2_4', name: 'İnşaatçılar m/st', lat: 40.3894, lng: 49.8027 },
      { id: 'b2_5', name: 'Yeni Yasamal', lat: 40.3926, lng: 49.7824 },
    ],
  },
  {
    id: '5',
    number: '5',
    name: 'Nərimanov m/st — 20 Yanvar m/st',
    normalIntervalMin: 8,
    congestionFactor: 1.32,
    stops: [
      { id: 'r5_1', name: 'Nərimanov m/st', lat: 40.4028, lng: 49.8706 },
      { id: 'r5_2', name: 'Gənclik Mall', lat: 40.4004, lng: 49.8525 },
      { id: 'r5_3', name: 'İnqilab (Ak. Həsən Əliyev)', lat: 40.3992, lng: 49.8322 },
      { id: 'r5_4', name: 'Tbilisi prospekti', lat: 40.3968, lng: 49.8180 },
      { id: 'r5_5', name: '20 Yanvar m/st', lat: 40.4042, lng: 49.8074 },
    ],
  },
  {
    id: '6',
    number: '6',
    name: 'Azadlıq pr. m/st — 20-ci Sahə (Bayıl)',
    normalIntervalMin: 8,
    congestionFactor: 1.24,
    stops: [
      { id: 'r6_1', name: 'Azadlıq pr. m/st', lat: 40.4261, lng: 49.8419 },
      { id: 'r6_2', name: 'Gənclik m/st', lat: 40.4001, lng: 49.8518 },
      { id: 'r6_3', name: 'Elmlər Akademiyası m/st', lat: 40.3753, lng: 49.8154 },
      { id: 'r6_4', name: 'İçərişəhər m/st', lat: 40.3661, lng: 49.8316 },
      { id: 'r6_5', name: 'Bayıl / 20-ci Sahə', lat: 40.3352, lng: 49.8318 },
    ],
  },
  {
    id: '13',
    number: '13',
    name: '28 May m/st — Bakıxanov (Razin)',
    normalIntervalMin: 9,
    congestionFactor: 1.28,
    stops: [
      { id: 'r13_1', name: '28 May m/st', lat: 40.3798, lng: 49.8486 },
      { id: 'r13_2', name: 'Xətai m/st', lat: 40.3829, lng: 49.8722 },
      { id: 'r13_3', name: 'Qara Qarayev m/st', lat: 40.4177, lng: 49.9346 },
      { id: 'r13_4', name: 'Neftçilər m/st', lat: 40.4114, lng: 49.9425 },
      { id: 'r13_5', name: 'Bakıxanov qəs.', lat: 40.4216, lng: 49.9648 },
    ],
  },
  {
    id: '18',
    number: '18',
    name: 'Nərimanov m/st — Əhmədli m/st',
    normalIntervalMin: 9,
    congestionFactor: 1.27,
    stops: [
      { id: 'r18_1', name: 'Nərimanov m/st', lat: 40.4028, lng: 49.8706 },
      { id: 'r18_2', name: '8-ci km Bazarı', lat: 40.4046, lng: 49.9491 },
      { id: 'r18_3', name: 'Xalqlar Dostluğu m/st', lat: 40.3972, lng: 49.9529 },
      { id: 'r18_4', name: 'Əhmədli m/st', lat: 40.3856, lng: 49.9539 },
    ],
  },
  {
    id: '65',
    number: '65',
    name: 'İçərişəhər m/st — Memar Əcəmi m/st',
    normalIntervalMin: 9,
    congestionFactor: 1.22,
    stops: [
      { id: 'r65_1', name: 'İçərişəhər m/st', lat: 40.3661, lng: 49.8316 },
      { id: 'r65_2', name: 'Nizami m/st', lat: 40.3793, lng: 49.8300 },
      { id: 'r65_3', name: 'Elmlər Akademiyası m/st', lat: 40.3753, lng: 49.8154 },
      { id: 'r65_4', name: 'İnşaatçılar m/st', lat: 40.3894, lng: 49.8027 },
      { id: 'r65_5', name: 'Memar Əcəmi m/st', lat: 40.4109, lng: 49.8141 },
    ],
  },
  {
    id: '77',
    number: '77',
    name: 'Yeni Yasamal — Sahil m/st',
    normalIntervalMin: 7,
    congestionFactor: 1.29,
    stops: [
      { id: 'r77_1', name: 'Yeni Yasamal', lat: 40.3926, lng: 49.7824 },
      { id: 'r77_2', name: 'İnşaatçılar m/st', lat: 40.3894, lng: 49.8027 },
      { id: 'r77_3', name: 'Statistika dairəsi', lat: 40.3772, lng: 49.8256 },
      { id: 'r77_4', name: 'Sahil m/st', lat: 40.3718, lng: 49.8442 },
    ],
  },
  {
    id: '88',
    number: '88',
    name: '28 May m/st — Azadlıq pr. m/st',
    normalIntervalMin: 6,
    congestionFactor: 1.25,
    stops: [
      { id: 'r88_1', name: '28 May m/st', lat: 40.3798, lng: 49.8486 },
      { id: 'r88_2', name: 'Tibb Universiteti', lat: 40.3935, lng: 49.8384 },
      { id: 'r88_3', name: 'Azadlıq prospekti (Koala Park)', lat: 40.3976, lng: 49.8442 },
      { id: 'r88_4', name: 'Karl Marks dairəsi', lat: 40.4152, lng: 49.8457 },
      { id: 'r88_5', name: 'Azadlıq pr. m/st', lat: 40.4261, lng: 49.8419 },
    ],
  },
  {
    id: '125',
    number: '125',
    name: '28 May m/st — Lökbatan Dairəsi',
    normalIntervalMin: 10,
    congestionFactor: 1.18,
    stops: [
      { id: 'r125_1', name: '28 May m/st', lat: 40.3798, lng: 49.8486 },
      { id: 'r125_2', name: 'Azneft meydanı', lat: 40.3646, lng: 49.8355 },
      { id: 'r125_3', name: 'Bayıl (Dövlət Bayrağı Meydanı)', lat: 40.3446, lng: 49.8396 },
      { id: 'r125_4', name: 'Bibiheybət', lat: 40.3119, lng: 49.8211 },
      { id: 'r125_5', name: 'Lökbatan Dairəsi', lat: 40.3277, lng: 49.7478 },
    ],
  },
  {
    id: '165',
    number: '165',
    name: 'Memar Əcəmi m/st — Binəqədi qəs.',
    normalIntervalMin: 10,
    congestionFactor: 1.30,
    stops: [
      { id: 'r165_1', name: 'Memar Əcəmi m/st', lat: 40.4109, lng: 49.8141 },
      { id: 'r165_2', name: 'Azadlıq pr. m/st', lat: 40.4261, lng: 49.8419 },
      { id: 'r165_3', name: 'Binəqədi şosesi', lat: 40.4451, lng: 49.8370 },
      { id: 'r165_4', name: 'Binəqədi Mərkəz', lat: 40.4658, lng: 49.8387 },
    ],
  },
  {
    id: '205',
    number: '205',
    name: 'Koroğlu m/st — Hava Limanı (Aeroport)',
    normalIntervalMin: 15,
    congestionFactor: 1.08,
    stops: [
      { id: 'r205_1', name: 'Koroğlu m/st', lat: 40.4209, lng: 49.9182 },
      { id: 'r205_2', name: 'Sabunçu dairəsi', lat: 40.4352, lng: 49.9481 },
      { id: 'r205_3', name: 'Mərdəkan şosesi / Bina', lat: 40.4494, lng: 50.0258 },
      { id: 'r205_4', name: 'Heydər Əliyev Beynəlxalq Aeroportu', lat: 40.4675, lng: 50.0467 },
    ],
  },
];

// Tətbiq vəziyyəti (State)
const state = {
  theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'dark',
  apiKey: (localStorage.getItem(STORAGE_KEYS.API_KEY) || '').trim(),
  simTimeMode: localStorage.getItem(STORAGE_KEYS.SIM_MODE) || 'auto',
  activeRouteId: localStorage.getItem(STORAGE_KEYS.LAST_ROUTE) || BUS_ROUTES[0].id,
  selectedStopId: null,
  searchQuery: '',
  isDropdownOpen: false,
  trafficCache: {},
  osrmGeometryCache: {}, // routeId -> { coords, durationSec, distanceKm }
  weatherPenaltyRatio: 1.0, // Yağış/güclü küləkdə tıxac əmsalını artırır
  map: null,
  polylineLayer: null,
  stopMarkers: [],
  busMarkers: [],
  busAnimTimer: null,
};

/* =========================================================================
   1. GOOGLE ROUTES API & DİNAMİK PİK SAAT SİMULYASİYASI
   ========================================================================= */

function parseGoogleDurationSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 0;
  const cleaned = durationStr.replace('s', '');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

function decodePolyline(encoded) {
  if (!encoded) return [];
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
    lng += dlng;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

async function fetchGoogleRouteTraffic(route, apiKey) {
  const stops = route.stops;
  const origin = stops[0];
  const destination = stops[stops.length - 1];
  const intermediates = stops.slice(1, -1).map((s) => ({
    location: {
      latLng: { latitude: s.lat, longitude: s.lng },
    },
  }));

  const body = {
    origin: {
      location: {
        latLng: { latitude: origin.lat, longitude: origin.lng },
      },
    },
    destination: {
      location: {
        latLng: { latitude: destination.lat, longitude: destination.lng },
      },
    },
    intermediates,
    travelMode: 'DRIVE',
    routingPreference: 'TRAFFIC_AWARE',
    computeAlternativeRoutes: false,
  };

  const response = await fetch(GOOGLE_ROUTES_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'routes.duration,routes.staticDuration,routes.distanceMeters,routes.polyline.encodedPolyline',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Routes API HTTP ${response.status}`);
  }

  const data = await response.json();
  const routeObj = data?.routes?.[0];
  if (!routeObj) {
    throw new Error('Routes API boş cavab qaytardı');
  }

  const durationSec = parseGoogleDurationSeconds(routeObj.duration);
  const staticDurationSec = parseGoogleDurationSeconds(routeObj.staticDuration) || durationSec;

  const diffSec = Math.max(0, durationSec - staticDurationSec);
  const delayMin = Math.round(diffSec / 60);
  const ratio = staticDurationSec > 0 ? durationSec / staticDurationSec : 1;

  const decodedCoords = routeObj.polyline?.encodedPolyline
    ? decodePolyline(routeObj.polyline.encodedPolyline)
    : null;

  return buildTrafficMetrics({
    route,
    delayMin,
    ratio,
    source: 'live',
    roadCoords: decodedCoords,
  });
}

function simulateTrafficForRoute(route, osrmData = null) {
  const now = new Date();
  let totalMinutes = now.getHours() * 60 + now.getMinutes();

  if (state.simTimeMode === 'morning_peak') totalMinutes = 8 * 60 + 45;
  if (state.simTimeMode === 'day_normal') totalMinutes = 13 * 60 + 30;
  if (state.simTimeMode === 'evening_peak') totalMinutes = 18 * 60 + 30;
  if (state.simTimeMode === 'night_open') totalMinutes = 23 * 60 + 15;

  const isMorningPeak = totalMinutes >= 480 && totalMinutes <= 600;
  const isEveningPeak = totalMinutes >= 1050 && totalMinutes <= 1200;
  const isShoulderHour =
    (totalMinutes >= 450 && totalMinutes < 480) ||
    (totalMinutes > 600 && totalMinutes <= 660) ||
    (totalMinutes >= 990 && totalMinutes < 1050) ||
    (totalMinutes > 1200 && totalMinutes <= 1260);
  const isNightOpen = totalMinutes >= 1320 || totalMinutes <= 405;

  const routeSeed = route.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const minuteWave = Math.sin((now.getMinutes() + routeSeed) * 0.45);

  let baseRatio = 1.05;

  if (isMorningPeak) {
    const distFromCenter = Math.abs(totalMinutes - 540) / 60;
    baseRatio = 1.42 + (1 - distFromCenter) * 0.28;
  } else if (isEveningPeak) {
    const distFromCenter = Math.abs(totalMinutes - 1125) / 75;
    baseRatio = 1.48 + (1 - distFromCenter) * 0.34;
  } else if (isShoulderHour) {
    baseRatio = 1.22 + minuteWave * 0.06;
  } else if (isNightOpen) {
    baseRatio = 1.0 + Math.max(0, minuteWave * 0.03);
  } else {
    baseRatio = 1.12 + minuteWave * 0.07;
  }

  // Canlı Open-Meteo hava əmsalı (yağış və güclü Bakı küləyində real sıxlıq artır)
  const effectiveRatio = Math.max(
    1.0,
    baseRatio * (0.85 + (route.congestionFactor - 1)) * state.weatherPenaltyRatio
  );

  // OSRM pulsuz API-dən real yol müddəti gəlibsə onu istifadə et, yoxsa ehtiyat hesablama
  const staticTripMin = osrmData?.durationSec
    ? Math.max(8, osrmData.durationSec / 60)
    : route.stops.length * 4.2;

  const liveTripMin = staticTripMin * effectiveRatio;
  const delayMin = Math.max(0, Math.round(liveTripMin - staticTripMin));

  return buildTrafficMetrics({
    route,
    delayMin,
    ratio: effectiveRatio,
    source: osrmData ? 'free_osrm' : 'sim',
    roadCoords: osrmData?.coords || null,
    distanceKm: osrmData?.distanceKm || null,
  });
}

/**
 * Pulsuz OSRM API vasitəsilə real küçə trayektoriyası, məsafə (km) və tıxacsız yol vaxtı
 */
async function fetchFreeOsrmRoute(route) {
  if (state.osrmGeometryCache[route.id]) {
    return state.osrmGeometryCache[route.id];
  }

  const coordsQuery = route.stops.map((s) => `${s.lng},${s.lat}`).join(';');
  const url = `${FREE_OSRM_ENDPOINT}/${coordsQuery}?overview=full&geometries=geojson`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const data = await res.json();
  const osrmRoute = data?.routes?.[0];
  if (!osrmRoute?.geometry?.coordinates) throw new Error('OSRM marşrut tapılmadı');

  // GeoJSON [lng, lat] -> Leaflet [lat, lng]
  const leafletCoords = osrmRoute.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  const result = {
    coords: leafletCoords,
    durationSec: osrmRoute.duration || 0,
    distanceKm: osrmRoute.distance ? (osrmRoute.distance / 1000).toFixed(1) : null,
  };

  state.osrmGeometryCache[route.id] = result;
  return result;
}

/**
 * Pulsuz Open-Meteo API vasitəsilə Bakı canlı hava və yağış/külək tıxac təsiri
 */
async function fetchFreeBakuWeather() {
  try {
    const res = await fetch(FREE_OPEN_METEO_ENDPOINT);
    if (!res.ok) return;
    const data = await res.json();
    const cur = data?.current;
    if (!cur) return;

    const temp = Math.round(cur.temperature_2m);
    const rain = cur.precipitation || cur.rain || 0;
    const wind = cur.wind_speed_10m || 0;

    let penalty = 1.0;
    let icon = '☀️';
    if (rain > 0.5) {
      penalty = 1.18; // Yağışlı havada Bakıda tıxac ~18% artır
      icon = '🌧️';
    } else if (wind >= 32) {
      penalty = 1.08; // Güclü külək
      icon = '💨';
    } else if (cur.weather_code >= 2) {
      icon = '⛅';
    }

    state.weatherPenaltyRatio = penalty;

    const badge = document.getElementById('weatherBadge');
    if (badge) {
      badge.textContent = `${icon} ${temp}°C`;
      badge.classList.remove('hidden');
    }
  } catch (_) {
    // İnternet yoxdursa səssizcə davam et
  }
}

function buildTrafficMetrics({ route, delayMin, ratio, source, roadCoords, distanceKm = null }) {
  let level = 'open';
  let label = 'Açıq';

  if (delayMin >= 7 || ratio >= 1.42) {
    level = 'heavy';
    label = 'Sıx';
  } else if (delayMin >= 3 || ratio >= 1.17) {
    level = 'medium';
    label = 'Orta';
  }

  const normalInterval = route.normalIntervalMin;
  const updatedInterval = normalInterval + delayMin;

  return {
    level,
    label,
    delayMin,
    normalInterval,
    updatedInterval,
    source,
    roadCoords,
    distanceKm,
    updatedAt: Date.now(),
  };
}

async function resolveRouteTraffic(route, forceRefresh = false) {
  const cached = state.trafficCache[route.id];
  if (!forceRefresh && cached && Date.now() - cached.updatedAt < 45000) {
    return cached;
  }

  // 1) İstifadəçi Google Maps API Key daxil edibsə -> Google Routes API
  if (state.apiKey) {
    try {
      const liveMetrics = await fetchGoogleRouteTraffic(route, state.apiKey);
      state.trafficCache[route.id] = liveMetrics;
      return liveMetrics;
    } catch (err) {
      console.warn('[RealBus] Google Routes API xətası, pulsuz OSRM API-yə keçilir:', err.message);
      showToast('Google API xətası — Pulsuz OSRM aktivdir');
    }
  }

  // 2) API açarı yoxdursa -> Pulsuz OSRM Real Yol API + Open-Meteo Hava + Dinamik Pik Saat Hesablaması
  let osrmData = null;
  try {
    osrmData = await fetchFreeOsrmRoute(route);
  } catch (_) {
    // Oflayn olduqda daxili koordinatlarla işlə
  }

  const freeMetrics = simulateTrafficForRoute(route, osrmData);
  state.trafficCache[route.id] = freeMetrics;
  return freeMetrics;
}

/* =========================================================================
   2. XƏRİTƏ (LEAFLET) VƏ AVTOBUS HƏRƏKƏTİ
   ========================================================================= */

function initMap() {
  state.map = L.map('map', {
    center: [40.3953, 49.8517],
    zoom: 13,
    zoomControl: false,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
  }).addTo(state.map);

  // Xəritəyə kliklədikdə axtarış dropdown-u bağla
  state.map.on('click', () => {
    closeSearchDropdown();
  });
}

function getTrafficStrokeColor(level) {
  const style = getComputedStyle(document.documentElement);
  if (level === 'heavy') return style.getPropertyValue('--status-red').trim() || '#ef4444';
  if (level === 'medium') return style.getPropertyValue('--status-yellow').trim() || '#eab308';
  return style.getPropertyValue('--status-green').trim() || '#22c55e';
}

function renderRouteOnMap(route, traffic, fitView = true) {
  if (!state.map) return;

  if (state.polylineLayer) {
    state.map.removeLayer(state.polylineLayer);
  }
  state.stopMarkers.forEach((m) => state.map.removeLayer(m));
  state.stopMarkers = [];

  const pathCoords =
    traffic.roadCoords && traffic.roadCoords.length > 1
      ? traffic.roadCoords
      : route.stops.map((s) => [s.lat, s.lng]);

  const strokeColor = getTrafficStrokeColor(traffic.level);

  state.polylineLayer = L.polyline(pathCoords, {
    color: strokeColor,
    weight: 5.5,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(state.map);

  route.stops.forEach((stop) => {
    const isSelected = state.selectedStopId === stop.id;
    const icon = L.divIcon({
      className: '',
      html: `<div class="stop-pin ${isSelected ? 'selected' : ''}" title="${stop.name}"></div>`,
      iconSize: isSelected ? [18, 18] : [14, 14],
      iconAnchor: isSelected ? [9, 9] : [7, 7],
    });

    const marker = L.marker([stop.lat, stop.lng], { icon }).addTo(state.map);
    marker.on('click', () => {
      selectStop(stop.id);
    });
    state.stopMarkers.push(marker);
  });

  renderSimulatedLiveBuses(route, pathCoords);

  if (fitView && state.polylineLayer) {
    state.map.fitBounds(state.polylineLayer.getBounds(), {
      paddingTopLeft: [30, 175],
      paddingBottomRight: [30, 310],
    });
  }
}

function renderSimulatedLiveBuses(route, coords) {
  state.busMarkers.forEach((m) => state.map.removeLayer(m));
  state.busMarkers = [];
  if (state.busAnimTimer) clearInterval(state.busAnimTimer);

  if (!coords || coords.length < 2) return;

  const busStates = [
    { progress: 0.22, dir: 1 },
    { progress: 0.68, dir: -1 },
  ];

  busStates.forEach((bs) => {
    const pos = interpolateAlongPath(coords, bs.progress);
    const icon = L.divIcon({
      className: '',
      html: `<div class="bus-live-marker">${route.number}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    const marker = L.marker(pos, { icon, interactive: false }).addTo(state.map);
    bs.marker = marker;
    state.busMarkers.push(marker);
  });

  state.busAnimTimer = setInterval(() => {
    busStates.forEach((bs) => {
      bs.progress += bs.dir * 0.008;
      if (bs.progress >= 0.98) {
        bs.progress = 0.98;
        bs.dir = -1;
      } else if (bs.progress <= 0.02) {
        bs.progress = 0.02;
        bs.dir = 1;
      }
      const nextPos = interpolateAlongPath(coords, bs.progress);
      bs.marker.setLatLng(nextPos);
    });
  }, 900);
}

function interpolateAlongPath(coords, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const totalSegments = coords.length - 1;
  const exactIdx = clamped * totalSegments;
  const idx = Math.min(totalSegments - 1, Math.floor(exactIdx));
  const frac = exactIdx - idx;

  const [lat1, lng1] = coords[idx];
  const [lat2, lng2] = coords[idx + 1];
  return [lat1 + (lat2 - lat1) * frac, lng1 + (lng2 - lng1) * frac];
}

/* =========================================================================
   3. GOOGLE MAPS & WAZE KEÇİD DÜYMƏLƏRİ
   ========================================================================= */

function updateExternalNavLinks(route) {
  const gmapsBtn = document.getElementById('openGoogleMapsBtn');
  const wazeBtn = document.getElementById('openWazeBtn');

  const selectedStop = route.stops.find((s) => s.id === state.selectedStopId);

  if (selectedStop) {
    const { lat, lng } = selectedStop;
    gmapsBtn.href = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    wazeBtn.href = `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
  } else {
    const origin = route.stops[0];
    const dest = route.stops[route.stops.length - 1];
    const waypoints = route.stops
      .slice(1, -1)
      .map((s) => `${s.lat},${s.lng}`)
      .join('|');

    const gmapsUrl = new URL('https://www.google.com/maps/dir/');
    gmapsUrl.searchParams.set('api', '1');
    gmapsUrl.searchParams.set('origin', `${origin.lat},${origin.lng}`);
    gmapsUrl.searchParams.set('destination', `${dest.lat},${dest.lng}`);
    if (waypoints) gmapsUrl.searchParams.set('waypoints', waypoints);
    gmapsUrl.searchParams.set('travelmode', 'driving');

    gmapsBtn.href = gmapsUrl.toString();
    wazeBtn.href = `https://waze.com/ul?ll=${dest.lat},${dest.lng}&navigate=yes`;
  }
}

/* =========================================================================
   4. AVTOBUS AXTARIŞI VƏ AÇILAN SEÇİM SİYAHISI (DROPDOWN)
   ========================================================================= */

function filterRoutesByQuery(rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) return BUS_ROUTES;

  // Əvvəlcə nömrəsi birbaşa uyğun gələnləri önə çıxar
  const exactOrPrefix = [];
  const otherMatches = [];

  BUS_ROUTES.forEach((route) => {
    const numLower = route.number.toLowerCase();
    const nameLower = route.name.toLowerCase();
    const matchedStop = route.stops.find((s) => s.name.toLowerCase().includes(q));

    if (numLower === q || numLower.startsWith(q)) {
      exactOrPrefix.push({ route, matchedStop });
    } else if (numLower.includes(q) || nameLower.includes(q) || matchedStop) {
      otherMatches.push({ route, matchedStop });
    }
  });

  return [...exactOrPrefix, ...otherMatches].map((item) => item.route);
}

function renderSearchDropdown() {
  const dropdown = document.getElementById('searchDropdown');
  const clearBtn = document.getElementById('clearSearchBtn');
  const q = state.searchQuery.trim();

  clearBtn.classList.toggle('hidden', q.length === 0);

  if (!state.isDropdownOpen) {
    dropdown.classList.add('hidden');
    return;
  }

  const matches = filterRoutesByQuery(q);
  dropdown.innerHTML = '';

  if (matches.length === 0) {
    dropdown.innerHTML = `<div class="dropdown-empty">"${q}" üzrə avtobus xətti tapılmadı</div>`;
    dropdown.classList.remove('hidden');
    return;
  }

  matches.forEach((route) => {
    const cached = state.trafficCache[route.id] || simulateTrafficForRoute(route);
    state.trafficCache[route.id] = cached;

    const item = document.createElement('button');
    item.type = 'button';
    item.className = `dropdown-item ${route.id === state.activeRouteId ? 'selected' : ''}`;

    const stopNames = route.stops.map((s) => s.name).join(' • ');

    item.innerHTML = `
      <div class="dropdown-left">
        <span class="dropdown-bus-num">${route.number}</span>
        <div class="dropdown-info">
          <div class="dropdown-title">${route.name}</div>
          <div class="dropdown-stops">${stopNames}</div>
        </div>
      </div>
      <div class="dropdown-right">
        <span class="dropdown-pill ${cached.level}">${cached.label}</span>
        <span class="dropdown-interval">~${cached.updatedInterval} dəq</span>
      </div>
    `;

    item.addEventListener('click', () => {
      const searchInput = document.getElementById('routeSearch');
      searchInput.value = '';
      state.searchQuery = '';
      closeSearchDropdown();
      searchInput.blur();
      selectRoute(route.id);
    });

    dropdown.appendChild(item);
  });

  dropdown.classList.remove('hidden');
}

function openSearchDropdown() {
  state.isDropdownOpen = true;
  renderSearchDropdown();
}

function closeSearchDropdown() {
  state.isDropdownOpen = false;
  const dropdown = document.getElementById('searchDropdown');
  if (dropdown) dropdown.classList.add('hidden');
}

/* =========================================================================
   5. UI YENİLƏNMƏSİ VƏ İNTERAKSİYALAR
   ========================================================================= */

function getActiveRoute() {
  return BUS_ROUTES.find((r) => r.id === state.activeRouteId) || BUS_ROUTES[0];
}

function renderRouteChips() {
  const bar = document.getElementById('routeChipsBar');
  const filtered = filterRoutesByQuery(state.searchQuery);

  bar.innerHTML = '';

  filtered.forEach((route) => {
    const cached = state.trafficCache[route.id] || simulateTrafficForRoute(route);
    state.trafficCache[route.id] = cached;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `route-chip ${route.id === state.activeRouteId ? 'active' : ''}`;

    const dotColor =
      cached.level === 'heavy'
        ? 'var(--status-red)'
        : cached.level === 'medium'
        ? 'var(--status-yellow)'
        : 'var(--status-green)';

    btn.innerHTML = `
      <span class="chip-dot" style="background:${dotColor}"></span>
      <span>${route.number}</span>
      <span class="chip-sub">~${cached.updatedInterval} dəq</span>
    `;

    btn.addEventListener('click', () => {
      closeSearchDropdown();
      selectRoute(route.id);
    });

    bar.appendChild(btn);
  });
}

function renderBottomSheet(route, traffic) {
  document.getElementById('sheetRouteNumber').textContent = route.number;
  document.getElementById('sheetRouteName').textContent = route.name;

  const selectedStop = route.stops.find((s) => s.id === state.selectedStopId);
  const distInfo = traffic.distanceKm ? ` • ${traffic.distanceKm} km` : '';
  document.getElementById('sheetActiveTarget').textContent = selectedStop
    ? `Dayanacaq: ${selectedStop.name}`
    : `${route.stops.length} dayanacaq${distInfo}`;

  const sourcePill = document.getElementById('dataSourcePill');
  if (traffic.source === 'live') {
    sourcePill.textContent = 'Google API';
    sourcePill.className = 'source-pill live';
  } else if (traffic.source === 'free_osrm') {
    sourcePill.textContent = 'OSRM Pulsuz';
    sourcePill.className = 'source-pill free';
  } else {
    sourcePill.textContent = 'Oflayn';
    sourcePill.className = 'source-pill sim';
  }

  const badge = document.getElementById('trafficStatusBadge');
  badge.className = `traffic-badge ${traffic.level}`;
  document.getElementById('trafficStatusText').textContent = traffic.label;

  const delayEl = document.getElementById('delayValueText');
  if (traffic.delayMin <= 0) {
    delayEl.textContent = 'Vaxtında (0 dəq)';
  } else {
    delayEl.textContent = `+${traffic.delayMin} dəq gecikmə`;
  }
  delayEl.className = `metric-value delay-${traffic.level}`;

  const intervalEl = document.getElementById('intervalFlowText');
  intervalEl.innerHTML = `
    <span class="normal-part">Normal: ${traffic.normalInterval} dəq</span>
    <span class="arrow-part">→</span>
    <span class="now-part">İndi: ~${traffic.updatedInterval} dəq</span>
  `;

  const stopsStrip = document.getElementById('stopsStrip');
  stopsStrip.innerHTML = '';

  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = `stop-chip ${state.selectedStopId === null ? 'active' : ''}`;
  allChip.textContent = 'Tam marşrut';
  allChip.addEventListener('click', () => selectStop(null));
  stopsStrip.appendChild(allChip);

  route.stops.forEach((stop) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `stop-chip ${state.selectedStopId === stop.id ? 'active' : ''}`;
    chip.textContent = stop.name;
    chip.addEventListener('click', () => selectStop(stop.id));
    stopsStrip.appendChild(chip);
  });

  updateExternalNavLinks(route);
}

async function selectRoute(routeId, forceRefresh = false) {
  state.activeRouteId = routeId;
  state.selectedStopId = null;
  localStorage.setItem(STORAGE_KEYS.LAST_ROUTE, routeId);

  // Seçiləndə aşağı panel bağlıdırsa aç
  document.getElementById('bottomSheet').classList.remove('collapsed');

  const route = getActiveRoute();
  const refreshBtn = document.getElementById('refreshTrafficBtn');
  refreshBtn.classList.add('spinning');

  const traffic = await resolveRouteTraffic(route, forceRefresh);

  refreshBtn.classList.remove('spinning');
  renderRouteChips();
  renderBottomSheet(route, traffic);
  renderRouteOnMap(route, traffic, true);
}

function selectStop(stopId) {
  state.selectedStopId = stopId;
  const route = getActiveRoute();
  const traffic = state.trafficCache[route.id] || simulateTrafficForRoute(route);

  renderBottomSheet(route, traffic);
  renderRouteOnMap(route, traffic, false);

  if (stopId) {
    const stop = route.stops.find((s) => s.id === stopId);
    if (stop && state.map) {
      state.map.flyTo([stop.lat, stop.lng], 15, { duration: 0.45 });
    }
  } else if (state.polylineLayer && state.map) {
    state.map.fitBounds(state.polylineLayer.getBounds(), {
      paddingTopLeft: [30, 175],
      paddingBottomRight: [30, 310],
    });
  }
}

/* =========================================================================
   6. TEMA (DARK / LIGHT / WARM) VƏ AYARLAR
   ========================================================================= */

function applyTheme(theme) {
  const validThemes = ['dark', 'light', 'warm'];
  const nextTheme = validThemes.includes(theme) ? theme : 'dark';
  state.theme = nextTheme;
  document.documentElement.setAttribute('data-theme', nextTheme);
  localStorage.setItem(STORAGE_KEYS.THEME, nextTheme);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      nextTheme === 'dark' ? '#0d1117' : nextTheme === 'warm' ? '#f6efe4' : '#f4f6f9'
    );
  }

  document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-theme-opt') === nextTheme);
  });

  const route = getActiveRoute();
  const cached = state.trafficCache[route.id];
  if (cached && state.polylineLayer) {
    state.polylineLayer.setStyle({ color: getTrafficStrokeColor(cached.level) });
  }
}

function cycleTheme() {
  const order = ['dark', 'light', 'warm'];
  const next = order[(order.indexOf(state.theme) + 1) % order.length];
  applyTheme(next);
  const names = { dark: 'Dark', light: 'Light', warm: 'Warm' };
  showToast(`Tema: ${names[next]}`);
}

function updateApiKeyStatusBadge() {
  const tag = document.getElementById('apiKeyStatusTag');
  if (state.apiKey) {
    tag.textContent = 'Aktivdir';
    tag.className = 'mini-tag ok';
  } else {
    tag.textContent = 'Simulyasiya rejimi';
    tag.className = 'mini-tag';
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, 2300);
}

function bindEvents() {
  document.getElementById('themeCycleBtn').addEventListener('click', cycleTheme);

  // Avtobus Axtarışı & Açılan Siyahı (Dropdown)
  const searchInput = document.getElementById('routeSearch');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchContainer = document.getElementById('searchContainer');

  searchInput.addEventListener('focus', () => {
    openSearchDropdown();
  });

  searchInput.addEventListener('click', () => {
    openSearchDropdown();
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.isDropdownOpen = true;
    renderSearchDropdown();
    renderRouteChips();
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const matches = filterRoutesByQuery(state.searchQuery);
      if (matches.length > 0) {
        searchInput.value = '';
        state.searchQuery = '';
        closeSearchDropdown();
        searchInput.blur();
        selectRoute(matches[0].id);
      }
    } else if (e.key === 'Escape') {
      closeSearchDropdown();
      searchInput.blur();
    }
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    renderSearchDropdown();
    renderRouteChips();
    searchInput.focus();
  });

  // Kənara toxunduqda axtarış siyahısını bağla
  document.addEventListener('click', (e) => {
    if (!searchContainer.contains(e.target)) {
      closeSearchDropdown();
    }
  });

  // Yenilə & Mərkəzlə düymələri
  document.getElementById('refreshTrafficBtn').addEventListener('click', async () => {
    await selectRoute(state.activeRouteId, true);
    showToast('Tıxac məlumatı yeniləndi');
  });

  document.getElementById('centerRouteBtn').addEventListener('click', () => {
    if (state.polylineLayer && state.map) {
      state.map.fitBounds(state.polylineLayer.getBounds(), {
        paddingTopLeft: [30, 175],
        paddingBottomRight: [30, 310],
      });
    }
  });

  // Bottom sheet yığılıb-açılması
  document.getElementById('sheetToggleArea').addEventListener('click', () => {
    document.getElementById('bottomSheet').classList.toggle('collapsed');
  });

  // Ayarlar modalı
  const modal = document.getElementById('settingsModal');
  const apiInput = document.getElementById('apiKeyInput');
  const simSelect = document.getElementById('simTimeMode');

  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    closeSearchDropdown();
    apiInput.value = state.apiKey;
    simSelect.value = state.simTimeMode;
    updateApiKeyStatusBadge();
    modal.classList.remove('hidden');
  });

  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.getAttribute('data-theme-opt'));
    });
  });

  document.getElementById('toggleKeyVisBtn').addEventListener('click', () => {
    apiInput.type = apiInput.type === 'password' ? 'text' : 'password';
  });

  document.getElementById('clearApiKeyBtn').addEventListener('click', async () => {
    apiInput.value = '';
    state.apiKey = '';
    localStorage.removeItem(STORAGE_KEYS.API_KEY);
    state.trafficCache = {};
    updateApiKeyStatusBadge();
    await selectRoute(state.activeRouteId, true);
    showToast('API açarı silindi — Simulyasiya aktivdir');
  });

  document.getElementById('saveSettingsBtn').addEventListener('click', async () => {
    state.apiKey = apiInput.value.trim();
    state.simTimeMode = simSelect.value;

    if (state.apiKey) {
      localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
    } else {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
    }
    localStorage.setItem(STORAGE_KEYS.SIM_MODE, state.simTimeMode);

    state.trafficCache = {};
    updateApiKeyStatusBadge();
    modal.classList.add('hidden');

    await selectRoute(state.activeRouteId, true);
    showToast('Ayarlar yadda saxlanıldı');
  });
}

/* =========================================================================
   BAŞLATMA
   ========================================================================= */

document.addEventListener('DOMContentLoaded', async () => {
  applyTheme(state.theme);
  initMap();
  bindEvents();
  fetchFreeBakuWeather();
  await selectRoute(state.activeRouteId, true);

  setInterval(() => {
    selectRoute(state.activeRouteId, true);
  }, 60000);
});
