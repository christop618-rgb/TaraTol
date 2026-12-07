// Extra places for Tara and the navigation list: churches, hospitals, rivers, campsites and extra hotels.
// "tags" is what Tara matches ("nearest hospital", "list the churches"). Allowed tags: Beach, Resort, Hotel, River, Church, Hospital, Campsite, School, College.
// approx: true means the pin is only the TOWN CENTER, not the exact building. Replace lat/lon with the real coordinates
// (right-click the place in Google Maps and copy the numbers) and delete "approx": true. Add your own places the same way.
// Plain script, no rebuild needed.
window.TT_EXTRA = [
  { name: "Basud Church", town: "Basud", kind: "Church", tags: ["Church"], lat: 14.0647, lon: 122.9647, approx: true },
  { name: "Paracale Church", town: "Paracale", kind: "Church", tags: ["Church"], lat: 14.2819, lon: 122.7889, approx: true },
  { name: "San Vicente Church", town: "San Vicente", kind: "Church", tags: ["Church"], lat: 14.1, lon: 122.8667, approx: true },
  { name: "Vinzons Church", town: "Vinzons", kind: "Church", tags: ["Church"], lat: 14.1806, lon: 122.9097, approx: true },
  { name: "Capalonga Shrine", town: "Capalonga", kind: "Church", tags: ["Church"], lat: 14.3167, lon: 122.5, approx: true },
  { name: "Banao River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.175, lon: 122.3833, approx: true },
  { name: "Camarines Norte Provincial Hospital", town: "Daet", kind: "Hospital", tags: ["Hospital"], lat: 14.1137, lon: 122.955, approx: true },
  // --- added: rivers (PhilAtlas list of Bicol rivers, Wikipedia), campsites and hotels named by travel sources; pins at town center until refined ---
  { name: "Alasin River", town: "Jose Panganiban", kind: "River", tags: ["River"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Tigbi River", town: "Jose Panganiban", kind: "River", tags: ["River"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Alayao River", town: "Capalonga", kind: "River", tags: ["River"], lat: 14.2769, lon: 122.4843, approx: true },
  { name: "Bonot River", town: "Capalonga", kind: "River", tags: ["River"], lat: 14.2769, lon: 122.4843, approx: true },
  { name: "Calaboca River", town: "Capalonga", kind: "River", tags: ["River"], lat: 14.2769, lon: 122.4843, approx: true },
  { name: "Camagsaan River", town: "Capalonga", kind: "River", tags: ["River"], lat: 14.2769, lon: 122.4843, approx: true },
  { name: "Del Pilar River", town: "Capalonga", kind: "River", tags: ["River"], lat: 14.2769, lon: 122.4843, approx: true },
  { name: "Angas River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Basiad River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Bulala-Samat River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Cagtalaba River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Makahadak River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Maulawin River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Minasay River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Simbobaan-Cambotong River", town: "Santa Elena", kind: "River", tags: ["River"], lat: 14.1523, lon: 122.3958, approx: true },
  { name: "Basud River", town: "Basud", kind: "River", tags: ["River"], lat: 13.9844, lon: 122.9592, approx: true },
  { name: "Daet River", town: "Daet", kind: "River", tags: ["River"], lat: 14.1062, lon: 122.9426, approx: true },
  { name: "Culasi River", town: "Mercedes", kind: "River", tags: ["River"], lat: 13.9314, lon: 123.0681, approx: true },
  { name: "Mataogtoag River", town: "Mercedes", kind: "River", tags: ["River"], lat: 13.9314, lon: 123.0681, approx: true },
  { name: "Madsimalo River", town: "Paracale", kind: "River", tags: ["River"], lat: 14.2585, lon: 122.7933, approx: true },
  { name: "Tabas River", town: "Paracale", kind: "River", tags: ["River"], lat: 14.2585, lon: 122.7933, approx: true },
  { name: "Malaguit River", town: "Paracale", kind: "River", tags: ["River"], lat: 14.2585, lon: 122.7933, approx: true },
  { name: "Talisay River", town: "Talisay", kind: "River", tags: ["River"], lat: 14.1441, lon: 122.93, approx: true },
  { name: "Busig-on River", town: "Labo", kind: "River", tags: ["River"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Labo River", town: "Labo", kind: "River", tags: ["River"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Matogdon River", town: "Labo", kind: "River", tags: ["River"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Abasig River", town: "Labo", kind: "River", tags: ["River"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Hotel Formosa", town: "Daet", kind: "Hotel", tags: ["Hotel"], lat: 14.1062, lon: 122.9426, approx: true },
  { name: "Asia Novo Boutique Hotel", town: "Daet", kind: "Hotel", tags: ["Hotel"], lat: 14.1062, lon: 122.9426, approx: true },
  { name: "Papatantan Apartelle (Daet Branch)", town: "Daet", kind: "Hotel", tags: ["Hotel"], lat: 14.1062, lon: 122.9426, approx: true },
  { name: "Hotel Bienvenido", town: "Jose Panganiban", kind: "Hotel", tags: ["Hotel"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Victor Hotel", town: "Jose Panganiban", kind: "Hotel", tags: ["Hotel"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Mambulao Pacific Resort", town: "Jose Panganiban", kind: "Resort", tags: ["Resort","Hotel"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Room-cris Cottage Beach Front", town: "Jose Panganiban", kind: "Hotel", tags: ["Hotel"], lat: 14.2656, lon: 122.6589, approx: true },
  { name: "Donya Eusebia Resort and Restaurant", town: "Labo", kind: "Resort", tags: ["Resort"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Ina's Resort", town: "Labo", kind: "Resort", tags: ["Resort"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Sinagtala Resort", town: "Labo", kind: "Resort", tags: ["Resort"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Nature's Resort", town: "Labo", kind: "Resort", tags: ["Resort"], lat: 14.1185, lon: 122.6965, approx: true },
  { name: "Calaguas Island Campsite", town: "Vinzons", kind: "Campsite", tags: ["Campsite"], lat: 14.4766, lon: 122.9392 },
  { name: "Apuao Grande Island Campsite", town: "Mercedes", kind: "Campsite", tags: ["Campsite"], lat: 13.9314, lon: 123.0681, approx: true },
  { name: "Apuao Pequeña Island Campsite", town: "Mercedes", kind: "Campsite", tags: ["Campsite"], lat: 13.9314, lon: 123.0681, approx: true },
  { name: "Mount Labo (trek and camp)", town: "Labo", kind: "Campsite", tags: ["Campsite"], lat: 14.1185, lon: 122.6965, approx: true },
  // ---- added Nov 2026: San Lorenzo Ruiz river resorts, Labo farms, Daet landmarks and other pasyalan ----
  // Pins sit on the BARANGAY or TOWN anchor (PhilAtlas / OpenStreetMap), not on the exact gate, so they are flagged approx: true.
  // When you are online, TT_refine looks the real place up on OpenStreetMap (radius = how far from the anchor it may be, in km).
  // Replace lat/lon with the numbers from Google Maps (right-click the place > click the numbers) and delete approx to make a pin exact.
  { name: "Mampurog River Resort", town: "San Lorenzo Ruiz", kind: "River", tags: ["River", "Resort"], lat: 14.0459, lon: 122.8851, approx: true, radius: 6 },
  { name: "Mampurog Resort", town: "San Lorenzo Ruiz", kind: "Resort", tags: ["Resort", "River"], lat: 14.0459, lon: 122.8851, approx: true, radius: 6 },
  { name: "La Vista De Mampurog Resort", town: "San Lorenzo Ruiz", kind: "Resort", tags: ["Resort"], lat: 14.0459, lon: 122.8851, approx: true, radius: 6 },
  { name: "Club Noah Eco Resort", town: "San Lorenzo Ruiz", kind: "Resort", tags: ["Resort", "River", "Campsite"], lat: 14.0459, lon: 122.8851, approx: true, radius: 6 },
  { name: "Salog Maisug River Resort", town: "San Lorenzo Ruiz", kind: "River", tags: ["River", "Resort"], lat: 14.0478, lon: 122.8667, approx: true, radius: 6 },
  { name: "Nacali Falls", town: "San Lorenzo Ruiz", kind: "Falls", tags: ["Falls"], lat: 14.0478, lon: 122.8667, approx: true, radius: 8 },
  { name: "Nakawa Falls", town: "San Lorenzo Ruiz", kind: "Falls", tags: ["Falls"], lat: 14.0478, lon: 122.8667, approx: true, radius: 8 },
  { name: "Matacong Zipline (750 m)", town: "San Lorenzo Ruiz", kind: "Attraction", tags: ["Attraction", "Zipline"], lat: 14.0368, lon: 122.8681, approx: true, radius: 6 },
  { name: "Bag-angan Farm and Private Resort", town: "Labo", kind: "Farm", tags: ["Farm", "Resort"], lat: 14.1506, lon: 122.8285, approx: true, radius: 25 },
  { name: "Canapawan Eco-Tourism and Farm", town: "Labo", kind: "Farm", tags: ["Farm", "Attraction"], lat: 14.1506, lon: 122.8285, approx: true, radius: 25 },
  { name: "Canapawan River", town: "Labo", kind: "River", tags: ["River"], lat: 14.1506, lon: 122.8285, approx: true, radius: 25 },
  { name: "Paradiso Verde Organic Farm and Resort", town: "Labo", kind: "Farm", tags: ["Farm", "Resort"], lat: 14.1506, lon: 122.8285, approx: true, radius: 25 },
  { name: "Casanayon Resort", town: "Labo", kind: "Resort", tags: ["Resort", "River"], lat: 14.1506, lon: 122.8285, approx: true, radius: 25 },
  { name: "San Nicolas Mangrove Forest", town: "Talisay", kind: "Attraction", tags: ["Attraction", "Mangrove"], lat: 14.1441, lon: 122.93, approx: true, radius: 10 },
  { name: "Albino Beach", town: "Capalonga", kind: "Beach", tags: ["Beach"], lat: 14.2763, lon: 122.4116, approx: true, radius: 8 },
  { name: "Canimog Lighthouse", town: "Mercedes", kind: "Attraction", tags: ["Attraction", "Lighthouse"], lat: 14.103, lon: 123.002, approx: true, radius: 8 },
  { name: "Museo Bulawan", town: "Daet", kind: "Museum", tags: ["Museum", "Attraction"], lat: 14.1117, lon: 122.9553, approx: true },
  { name: "Rizal Monument (Rizal Park)", town: "Daet", kind: "Attraction", tags: ["Attraction", "Park"], lat: 14.1117, lon: 122.9553, approx: true },
  { name: "Freedom Park Daet", town: "Daet", kind: "Attraction", tags: ["Attraction", "Park"], lat: 14.1117, lon: 122.9553, approx: true },
  { name: "Camarines Norte Provincial Capitol", town: "Daet", kind: "Attraction", tags: ["Attraction"], lat: 14.1117, lon: 122.9553, approx: true },
  { name: "Parroquia de San Pedro Apostol (Daet Church)", town: "Daet", kind: "Church", tags: ["Church", "Attraction"], lat: 14.1062, lon: 122.9426, approx: true },
  { name: "Mike's Kiteboarding Resort (Bagasbas)", town: "Daet", kind: "Resort", tags: ["Resort", "Beach"], lat: 14.137, lon: 122.9828, approx: true, radius: 4 },
  // ---- terminals and places to eat (pin: true = also drawn on the map once its real spot is found online) ----
  // Verified to exist: SM City Daet (Vinzons Ave, Brgy. Lag-on, opened Oct 2021, across from the central bus terminal) and Jollibee Daet Bayan (24 hrs).
  // Camambugan Central Terminal was added by the project owner. None of the three has a checked coordinate yet, so each sits on the Daet anchor until refined.
  { name: "Camambugan Central Terminal", town: "Daet", kind: "Terminal", tags: ["Terminal", "Bus", "Jeepney"], lat: 14.1117, lon: 122.9553, approx: true, radius: 8, pin: true },
  // --- added: more terminals and fish ports. Each one is a real place named in tourism / DILG / press sources; the pin is a town-center anchor
  // (approx: true) and snaps to the real spot via OpenStreetMap when the visitor is online. For TODA / tricycle and jeepney stands, add only
  // checked ones in the same way, with tags: ["Terminal", "TODA", "Tricycle"] (or "Jeepney", "Van"), or enter them in the admin page.
  { name: "Philtranco Daet Terminal (Gov. Panotes Ave)", town: "Daet", kind: "Terminal", tags: ["Terminal", "Bus", "Philtranco"], lat: 14.1117, lon: 122.9553, approx: true, radius: 4, pin: true },
  { name: "Talobatib Junction (Labo)", town: "Labo", kind: "Terminal", tags: ["Terminal", "Bus", "Jeepney", "Van"], lat: 14.1185, lon: 122.6965, approx: true, radius: 6, pin: true },
  { name: "Mercedes Fish Port (Pandawan)", town: "Mercedes", kind: "Port", tags: ["Port", "Fish port", "Boat"], lat: 14.1095, lon: 123.0154, approx: true, radius: 8, pin: true },
  { name: "Vinzons Fish Port (Pandawan)", town: "Vinzons", kind: "Port", tags: ["Port", "Fish port", "Boat", "Calaguas"], lat: 14.1973, lon: 122.8786, approx: true, radius: 8, pin: true },
  { name: "Paracale Fish Port", town: "Paracale", kind: "Port", tags: ["Port", "Fish port", "Boat", "Calaguas"], lat: 14.2585, lon: 122.7933, approx: true, radius: 8, pin: true },
  { name: "SM City Daet", town: "Daet", kind: "Mall", tags: ["Mall", "Restaurant"], lat: 14.1117, lon: 122.9553, approx: true, radius: 8, pin: true },
  { name: "Jollibee Daet Bayan", town: "Daet", kind: "Restaurant", tags: ["Restaurant", "Fast food"], lat: 14.1117, lon: 122.9553, approx: true, radius: 6, pin: true },
  // --- added: schools (K-12) and colleges / universities. Names from DepEd lists and CHED-era college lists; pins sit at the town center (approx) until the real spot is found online, except where exact coordinates are given ---
  {"name": "Camarines Norte State College (Main Campus)", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.109268, "lon": 122.957283, "radius": 8, "pin": true},
  {"name": "CNSC Abaño Campus", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "CNSC Labo Campus (Talobatib)", "town": "Labo", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1185, "lon": 122.6965, "approx": true, "radius": 8, "pin": true},
  {"name": "CNSC Jose Panganiban Campus", "town": "Jose Panganiban", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.2656, "lon": 122.6589, "approx": true, "radius": 8, "pin": true},
  {"name": "CNSC Mercedes Campus", "town": "Mercedes", "kind": "College", "tags": ["College", "University", "School"], "lat": 13.9314, "lon": 123.0681, "approx": true, "radius": 8, "pin": true},
  {"name": "CNSC Entienza Campus", "town": "Santa Elena", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1523, "lon": 122.3958, "approx": true, "radius": 8, "pin": true},
  {"name": "La Consolacion College Daet", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Mabini Colleges, Inc.", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Our Lady of Lourdes College Foundation", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Our Lady of Peñafrancia College", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "ACLC College of Daet", "town": "Daet", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Camarines Norte School of Law", "town": "Talisay", "kind": "College", "tags": ["College", "University", "School"], "lat": 14.1441, "lon": 122.93, "approx": true, "radius": 8, "pin": true},
  {"name": "Camarines Norte High School", "town": "Daet", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Daet Elementary School", "town": "Daet", "kind": "School", "tags": ["School", "K-12", "Elementary"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Moreno Integrated School", "town": "Daet", "kind": "School", "tags": ["School", "K-12", "Integrated"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Camarines Norte Chung Hua High School", "town": "Daet", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1062, "lon": 122.9426, "approx": true, "radius": 8, "pin": true},
  {"name": "Basud National High School", "town": "Basud", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 13.9844, "lon": 122.9592, "approx": true, "radius": 8, "pin": true},
  {"name": "Delia Diezmo National High School", "town": "Capalonga", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.2769, "lon": 122.4843, "approx": true, "radius": 8, "pin": true},
  {"name": "Jose Panganiban National High School", "town": "Jose Panganiban", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.2656, "lon": 122.6589, "approx": true, "radius": 8, "pin": true},
  {"name": "Labo National High School", "town": "Labo", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1185, "lon": 122.6965, "approx": true, "radius": 8, "pin": true},
  {"name": "Labo Science and Technology High School", "town": "Labo", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1185, "lon": 122.6965, "approx": true, "radius": 8, "pin": true},
  {"name": "Tulay Na Lupa Elementary School", "town": "Labo", "kind": "School", "tags": ["School", "K-12", "Elementary"], "lat": 14.1185, "lon": 122.6965, "approx": true, "radius": 8, "pin": true},
  {"name": "San Roque National High School", "town": "Mercedes", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 13.9314, "lon": 123.0681, "approx": true, "radius": 8, "pin": true},
  {"name": "Lalawigan National High School", "town": "Mercedes", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 13.9314, "lon": 123.0681, "approx": true, "radius": 8, "pin": true},
  {"name": "Paracale National High School", "town": "Paracale", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.2585, "lon": 122.7933, "approx": true, "radius": 8, "pin": true},
  {"name": "Paracale Central School", "town": "Paracale", "kind": "School", "tags": ["School", "K-12", "Elementary"], "lat": 14.2585, "lon": 122.7933, "approx": true, "radius": 8, "pin": true},
  {"name": "San Lorenzo Ruiz National High School", "town": "San Lorenzo Ruiz", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.0155, "lon": 122.8353, "approx": true, "radius": 8, "pin": true},
  {"name": "Froilan Lopez High School", "town": "San Vicente", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.0736, "lon": 122.8645, "approx": true, "radius": 8, "pin": true},
  {"name": "E.P. Borja High School", "town": "Santa Elena", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1523, "lon": 122.3958, "approx": true, "radius": 8, "pin": true},
  {"name": "San Francisco National High School", "town": "Talisay", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1441, "lon": 122.93, "approx": true, "radius": 8, "pin": true},
  {"name": "Gonzalez Ascutia High School", "town": "Talisay", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1441, "lon": 122.93, "approx": true, "radius": 8, "pin": true},
  {"name": "Vinzons Pilot Elementary School", "town": "Vinzons", "kind": "School", "tags": ["School", "K-12", "Elementary"], "lat": 14.1973, "lon": 122.8786, "approx": true, "radius": 8, "pin": true},
  {"name": "Vinzons Pilot High School", "town": "Vinzons", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1973, "lon": 122.8786, "approx": true, "radius": 8, "pin": true},
  {"name": "D. Q. Liwag National High School", "town": "Vinzons", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1973, "lon": 122.8786, "approx": true, "radius": 8, "pin": true},
  {"name": "Sabang National High School", "town": "Vinzons", "kind": "School", "tags": ["School", "K-12", "High School"], "lat": 14.1973, "lon": 122.8786, "approx": true, "radius": 8, "pin": true}
];

// Places flagged approx: true only have the TOWN CENTER (or barangay), so a route to them can end in the wrong street. TT_refine(place) asks
// OpenStreetMap once (needs internet) for the real building, accepts a result only if it is within p.radius km (default 8) of the pin,
// and remembers it on this device so it also works offline next time. With no internet or no match it returns the place as it was.
window.TT_refine = async function (p) {
  if (!p || !p.approx || !isFinite(p.lat) || !isFinite(p.lon)) return p;
  const KEY = 'taratol_refined_v1'; let c = {};
  try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { c = {}; }
  const done = h => Object.assign({}, p, { lat: h.lat, lon: h.lon, approx: false, refined: true });
  if (c[p.name]) return done(c[p.name]);
  if (navigator.onLine === false || typeof fetch !== 'function') return p;
  const km = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon);
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=ph&q=' + encodeURIComponent(p.name + ', ' + p.town + ', Camarines Norte'), { signal: ctl.signal, headers: { Accept: 'application/json' } });
    clearTimeout(t);
    const hit = ((await r.json()) || []).map(x => ({ lat: +x.lat, lon: +x.lon })).find(x => isFinite(x.lat) && isFinite(x.lon) && km(x, p) <= (p.radius || 8));
    if (hit) { c[p.name] = hit; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } return done(hit); }
  } catch (e) { /* offline or blocked: keep the town pin */ }
  return p;
};
