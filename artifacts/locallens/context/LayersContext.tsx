import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export interface ARLayer {
  id: string;
  title: string;
  content: string;
  type: "hack" | "urban_legend" | "scary" | "user";
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
  imageHash?: string;
  photoUri?: string;
  createdAt: number;
  author: string;
  likes: number;
  tags: string[];
  isShared: boolean;
  isNew?: boolean;
}

interface LayersContextValue {
  layers: ARLayer[];
  addLayer: (layer: Omit<ARLayer, "id" | "createdAt" | "likes">) => Promise<void>;
  updateLayer: (id: string, updates: Partial<ARLayer>) => Promise<void>;
  deleteLayer: (id: string) => Promise<void>;
  likeLayer: (id: string) => Promise<void>;
  myLayers: ARLayer[];
  communityLayers: ARLayer[];
  loading: boolean;
}

const LayersContext = createContext<LayersContextValue | null>(null);
const STORAGE_KEY = "@locallens_layers_v2";
const LIVE_INTERVAL_MS = 55000;

// ─── Helper ──────────────────────────────────────────────────────────────────
const daysAgo = (d: number, extraMs = 0) =>
  Date.now() - d * 86_400_000 - extraMs;

// ─── Community feed: 100 worldwide discoveries ────────────────────────────────
const COMMUNITY_ENTRIES: ARLayer[] = [
  // ── URBAN LEGENDS ──────────────────────────────────────────────────────────
  {
    id: "c001", type: "urban_legend",
    title: "Busby's Death Chair — 63 Verified Deaths",
    content: "In Thirsk, England, a pub chair owned by convicted murderer Thomas Busby has been linked to 63 deaths since 1702. Before his execution, Busby allegedly cursed it. WWII airmen who sat in it never returned from their next missions. The Thirsk Museum now suspends it 5 feet from the ceiling — policy is strict, no exceptions. The last person documented to sit in it was a roofer in 1978. He died in a fall the same afternoon.",
    location: { latitude: 54.2292, longitude: -1.4272, name: "Thirsk, England" },
    author: "NorthernArchivist", createdAt: daysAgo(28), likes: 4821, tags: ["chair", "curse", "england", "death"], isShared: true,
  },
  {
    id: "c002", type: "urban_legend",
    title: "The Dyatlov Pass — Forced Evacuation from Inside",
    content: "Nine Soviet hikers died on Kholat Syakhl in 1959. Their tent was cut open from the inside. They fled barefoot in −30°C. Autopsies showed three had fatal internal injuries with no external wounds — one had missing eyes and tongue. The USSR classified all findings until 2019. Russia's official 2021 conclusion was an avalanche, but investigators noted the bodies were found across 300m of flat terrain and one had radiation traces. Indigenous Mansi locals called the mountain 'Dead Mountain' and had never camped there.",
    location: { latitude: 61.7636, longitude: 59.4554, name: "Ural Mountains, Russia" },
    author: "SovietFilesOpen", createdAt: daysAgo(25), likes: 7203, tags: ["ussr", "mystery", "hiking", "classified"], isShared: true,
  },
  {
    id: "c003", type: "urban_legend",
    title: "The Winchester Mystery House Has No Logic",
    content: "Sarah Winchester built her California mansion continuously from 1884 to 1922 — 38 years, never stopping. The result: stairs leading into ceilings, doors opening to 20-foot drops, windows in floors, a chimney stopping 1 foot below the roof. Winchester believed she was haunted by everyone killed by Winchester rifles and had to keep building to confuse the spirits. Architectural analysis shows she understood construction deeply — the maze was intentional. To this day, no complete floor plan of the 160-room building exists.",
    location: { latitude: 37.3184, longitude: -121.9511, name: "San Jose, California" },
    author: "ArchitecturalMystery", createdAt: daysAgo(22), likes: 3412, tags: ["house", "architecture", "haunted", "california"], isShared: true,
  },
  {
    id: "c004", type: "urban_legend",
    title: "The Tully Monster Belongs to No Known Phylum",
    content: "Found in Illinois coal mines in 1958, the Tully Monster had a proboscis tipped with a claw and eyes on rigid stalks. For 60 years no one could classify it. In 2016 the Field Museum declared it a vertebrate. In 2019 Cambridge published a full rebuttal. As of today it officially belongs to no known phylum of life on Earth. Some cryptozoologists note that if something this structurally strange evolved 300 million years ago, a modern descendant might be completely unrecognizable.",
    location: { latitude: 41.8827, longitude: -87.6233, name: "Chicago Field Museum, IL" },
    author: "FossilHunter99", createdAt: daysAgo(18), likes: 2198, tags: ["fossil", "mystery", "unclassified", "chicago"], isShared: true,
  },
  {
    id: "c005", type: "urban_legend",
    title: "Poveglia Island: Closed to Public Since 1968",
    content: "The Italian government banned civilian access to Poveglia in 1968. The island served as a bubonic plague quarantine zone in 1793 — more than 160,000 bodies were buried or burned there. The soil is over 50% human ash. A psychiatric hospital operated there 1922–1968; its director reportedly went insane and jumped from the bell tower. Italy briefly auctioned the island in 2014. The winning bidder attempted development, then withdrew. The stated reason: 'structural concerns.' Local fishermen refuse to cast nets within 400 meters of its shores.",
    location: { latitude: 45.3777, longitude: 12.3274, name: "Venice Lagoon, Italy" },
    author: "VeneziaNocturna", createdAt: daysAgo(15), likes: 5630, tags: ["island", "plague", "italy", "forbidden"], isShared: true,
  },
  {
    id: "c006", type: "urban_legend",
    title: "The Hum: 2% of People Hear It, No Source Found",
    content: "A persistent low-frequency hum has been reported globally since the 1970s — Bristol, UK; Taos, NM; Largs, Scotland. Only 2% of populations in affected areas can hear it. NASA, the USGS, and multiple universities have investigated. Best current hypothesis: infrasound generated by ocean microseisms, amplified by geological features. But this doesn't explain why only certain individuals hear it, or why sufferers report it inside soundproofed environments. Several documented suicides have cited the Hum as unbearable. No source has ever been physically located.",
    location: { latitude: 36.4072, longitude: -105.5731, name: "Taos, New Mexico" },
    author: "FrequencyWatcher", createdAt: daysAgo(12), likes: 4109, tags: ["sound", "mystery", "infrasound", "global"], isShared: true,
  },
  {
    id: "c007", type: "urban_legend",
    title: "Skinwalker Ranch: 500 Documented Anomalies",
    content: "The Utah ranch has been the subject of federal investigation since 1996 when Robert Bigelow purchased it after a family fled. Their account: cattle mutilated with surgical precision, poltergeist events, and orbs photographed in daylight. The Pentagon's AATIP program quietly investigated the property 2008–2012. NIDS researchers documented over 100 incidents in 3 years including a UAP sighting witnessed by 4 investigators simultaneously. The current owner has military-grade surveillance across the property. Media tours are permitted. Overnight stays are not.",
    location: { latitude: 40.2566, longitude: -109.8894, name: "Uintah County, Utah" },
    author: "AnomalyTracker", createdAt: daysAgo(9), likes: 6881, tags: ["ranch", "ufo", "pentagon", "utah"], isShared: true,
  },
  {
    id: "c008", type: "urban_legend",
    title: "Aokigahara: GPS Fails at Forest's Center",
    content: "Japan's Aokigahara forest sits on 35km² of volcanic rock at the base of Mt. Fuji. The rock is rich in iron, causing GPS and compasses to malfunction. The forest floor is honeycombed with caves — many unmapped. Signs reading 'Your life has value' were installed after discovery counts reached 70+ annually. But strangest: thermal imaging surveys of the forest core show heat signatures that do not correspond to known underground features. The Japan Meteorological Agency has not publicly explained this. Drone surveys are officially prohibited for 'ecological preservation' reasons.",
    location: { latitude: 35.4722, longitude: 138.6306, name: "Yamanashi Prefecture, Japan" },
    author: "FujiExplorer", createdAt: daysAgo(6), likes: 8432, tags: ["forest", "japan", "gps", "fuji"], isShared: true,
  },
  {
    id: "c009", type: "urban_legend",
    title: "Chicago's Pedway: 40 Blocks Nobody Knows",
    content: "Beneath downtown Chicago lies the Pedway — 40 interconnected blocks of underground tunnels connecting government buildings, hotels, and train stations. It's been there since 1951 and is entirely publicly accessible, yet no official map is distributed. The city's own website says 'maps are not available.' Multiple tunnels have locked, unmarked doors. A 2019 investigation by a local journalist documented 12 rooms accessible from the Pedway that appear on no building permit. Maintenance workers interviewed say they do not know what those rooms are used for.",
    location: { latitude: 41.8827, longitude: -87.6297, name: "Chicago, Illinois" },
    author: "UndergroundChicago", createdAt: daysAgo(3), likes: 3744, tags: ["tunnel", "chicago", "underground", "government"], isShared: true,
  },
  {
    id: "c010", type: "urban_legend",
    title: "The Overtoun Bridge Dog Deaths — 600 and Counting",
    content: "Since the 1950s, more than 600 dogs have leapt from the same spot on Overtoun Bridge in Dumbarton, Scotland — always from the same side, always between the same two parapets, predominantly on clear sunny days. Around 50 have died. Surviving dogs have returned to jump again. Animal behaviorists initially blamed mink scent below. But the jump point is 15 meters above water — mink scent at that height is undetectable. A 2006 investigation found no environmental explanation. Local people call it 'the dog suicide bridge.' The behavior has not stopped.",
    location: { latitude: 55.9386, longitude: -4.5847, name: "Dumbarton, Scotland" },
    author: "ScottishWilds", createdAt: daysAgo(1), likes: 5129, tags: ["bridge", "dogs", "scotland", "unexplained"], isShared: true,
  },
  {
    id: "c011", type: "urban_legend",
    title: "Paris Catacombs: 2km Still Uncharted",
    content: "Beneath Paris lie 300km of former quarry tunnels holding the remains of over 6 million people. The official cataphile tour covers 2km. Authorities estimate 2km of tunnels remain fully uncharted on any existing map. In 2004, police discovered an underground cinema, a restaurant, and a workshop inside an unmapped chamber — fully wired with electricity and internet. No one was caught. A note left: 'Do not try to find us.'",
    location: { latitude: 48.8337, longitude: 2.3328, name: "Paris, France" },
    author: "CatacombesParis", createdAt: daysAgo(4), likes: 6203, tags: ["catacombs", "paris", "underground", "mystery"], isShared: true,
  },
  {
    id: "c012", type: "urban_legend",
    title: "The Mirrors Are One-Way Windows",
    content: "Ancient Romans buried mirrors face-down to prevent dead souls from being trapped. But here's the documented science: researchers at the University of Padova found that staring at your own reflection for 10+ minutes in a dimly lit room triggers 'strange face illusion' — you see monsters, relatives, or a disfigured version of yourself. It's reproducible in labs and has no accepted neurological explanation. Mirrors also technically show a 1-nanosecond delayed image due to photon travel time. You have never seen yourself in real time. Only ever in the past.",
    location: undefined,
    author: "OpticsAnomaly", createdAt: daysAgo(10), likes: 4710, tags: ["mirror", "neuroscience", "illusion", "perception"], isShared: true,
  },

  // ── SCARY ──────────────────────────────────────────────────────────────────
  {
    id: "c020", type: "scary",
    title: "Sitting 8h/Day Kills Regardless of Exercise",
    content: "An Annals of Internal Medicine study (2017) tracked 8,000 adults and found that sitting for more than 8 hours per day was independently associated with all-cause mortality — even in people who exercised regularly. The risk was comparable to smoking. The mechanism: prolonged sitting induces a 'metabolic holiday' where lipoprotein lipase activity drops 90%, elevating blood triglycerides and suppressing HDL. Standing desks partially mitigate this. The critical threshold is uninterrupted sitting exceeding 30 minutes — not the daily total.",
    location: undefined,
    author: "MedLitReview", createdAt: daysAgo(26), likes: 5102, tags: ["health", "sitting", "mortality", "study"], isShared: true,
  },
  {
    id: "c021", type: "scary",
    title: "Your Phone Screen Delays REM by 90 Minutes",
    content: "Harvard Medical School (2014) measured melatonin suppression from blue light exposure before sleep. Result: 2 hours of screen use before bed delays melatonin onset by 90 minutes and cuts REM sleep by 45 minutes — equivalent to 2 hours of sleep loss. Over 5 nights this produces cognitive performance matching legal intoxication. Blue-light-blocking glasses reduce but do not eliminate the effect. The suppression is cumulative — weekend catch-up sleep does not fully restore the deficit. Every screen in your bedroom is a documented sleep suppression device.",
    location: undefined,
    author: "ChronobiologyLab", createdAt: daysAgo(23), likes: 6840, tags: ["phone", "sleep", "harvard", "melatonin"], isShared: true,
  },
  {
    id: "c022", type: "scary",
    title: "1 in 12 Urban Elevators Is Past Inspection",
    content: "OSHA audits of major US cities found that 1 in 12 elevators operates past its certification window. But the deeper issue is the electromagnetic brake system: the cable doesn't hold the cab — the counterweight does. The cable is a trigger. Partial cable fraying causes slow, undetectable descents over months. The OSHA fatality report for elevators documents that 90% of deaths occur during maintenance, not passenger use. The most dangerous moment in an elevator is when a technician opens the shaft door. The brake system disengages automatically at that point.",
    location: undefined,
    author: "SafetyAuditData", createdAt: daysAgo(20), likes: 4033, tags: ["elevator", "osha", "safety", "engineering"], isShared: true,
  },
  {
    id: "c023", type: "scary",
    title: "The Cockroach Kryptonite in Your Walls",
    content: "German cockroaches (Blattella germanica) have now evolved resistance to every major class of insecticide simultaneously. A Purdue University 2019 study found that cross-resistance — where exposure to one chemical creates immunity to chemically unrelated ones — is accelerating. In a Chicago apartment building trial, professional exterminators using multi-chemical rotation failed to reduce populations. Cockroach populations in treated apartments were larger at 6 months than at baseline. Researchers concluded: 'Chemical control alone is no longer viable in some populations.'",
    location: { latitude: 40.7128, longitude: -74.0060, name: "Urban Buildings, Worldwide" },
    author: "EntomologyWatch", createdAt: daysAgo(17), likes: 7211, tags: ["cockroach", "resistance", "insects", "purdue"], isShared: true,
  },
  {
    id: "c024", type: "scary",
    title: "Your Tap Water Has Measurable Pharmaceuticals",
    content: "The USGS tested tap water in 50 US cities in 2022. Every sample contained measurable concentrations of at least 3 pharmaceutical compounds — mostly hormone disruptors, antibiotics, and antidepressants from urine that passed through sewage treatment. Standard municipal filtration does not remove these compounds. The concentrations are below current safety thresholds — but those thresholds were set before the compounds were discovered in water. Endocrine disruption has been documented in fish downstream of water treatment plants at concentrations found in city tap water.",
    location: undefined,
    author: "USGS_Watcher", createdAt: daysAgo(14), likes: 8903, tags: ["water", "pharmaceuticals", "usgs", "contamination"], isShared: true,
  },
  {
    id: "c025", type: "scary",
    title: "Infrasound at 18.98 Hz Makes You See Ghosts",
    content: "Vic Tandy, a researcher at Coventry University, discovered in 1998 that an 18.98 Hz standing wave in his laboratory was causing anxiety, peripheral vision distortions, and the feeling of a presence. The frequency resonates with the human eyeball, causing it to vibrate slightly and produce visual artifacts. He then tested several 'haunted' locations and found standing infrasound waves in each. Industrial fans, HVAC systems, and certain building geometries can produce this frequency. Many historic ghost sightings may be infrasound-induced. The 'ghost' is your own eye vibrating.",
    location: { latitude: 52.4066, longitude: -1.5122, name: "Coventry, England" },
    author: "PhysicsOfFear", createdAt: daysAgo(11), likes: 9127, tags: ["infrasound", "ghost", "perception", "science"], isShared: true,
  },
  {
    id: "c026", type: "scary",
    title: "Airport Security Can't Find 70% of Test Weapons",
    content: "An internal DHS Red Team test in 2015 — declassified in 2017 — found that airport security screeners failed to detect 67-70% of mock weapons and explosives in undercover tests. The TSA subsequently redesigned training protocols. A 2019 retest by ABC News (using public FOIA documents) indicated detection rates had improved to around 50%. The TSA disputed the figure. No subsequent public audit results have been released. The TSA screens approximately 2.4 million passengers per day across 440 airports.",
    location: undefined,
    author: "TransitSecurity_DB", createdAt: daysAgo(8), likes: 5647, tags: ["airport", "tsa", "security", "dhs"], isShared: true,
  },
  {
    id: "c027", type: "scary",
    title: "Formaldehyde Off-Gasses From New Furniture for 2 Years",
    content: "IKEA and most flat-pack furniture manufacturers use formaldehyde-based adhesives in particleboard. A 2018 study in Environmental Science & Technology found new furniture off-gasses formaldehyde at levels 2-4x above WHO indoor air guidelines for up to 24 months. The WHO classifies formaldehyde as a Group 1 carcinogen. Ventilation reduces but does not eliminate exposure. 'Zero-formaldehyde' labels on products refer only to added formaldehyde — the wood itself contains natural trace amounts. Most apartments have 3-5x more formaldehyde in the air than outdoors.",
    location: undefined,
    author: "IndoorAirQuality", createdAt: daysAgo(5), likes: 6342, tags: ["furniture", "formaldehyde", "air", "health"], isShared: true,
  },
  {
    id: "c028", type: "scary",
    title: "Dead Zones in the Gulf Are Growing Every Year",
    content: "The Gulf of Mexico hypoxic zone — where oxygen is too low for marine life — measured 8,776 square miles in 2017, the largest ever recorded. Nitrogen runoff from Midwest agriculture flows down the Mississippi and triggers algae blooms that consume oxygen as they decompose. NOAA has monitored this since 1985. The zone grows by approximately 300 square miles per decade. At the current rate, the Gulf dead zone will exceed the size of New Jersey by 2060. No agricultural policy change has been implemented that would reverse the trend.",
    location: { latitude: 28.8000, longitude: -90.3000, name: "Gulf of Mexico" },
    author: "NOAATracker", createdAt: daysAgo(2), likes: 3801, tags: ["ocean", "dead-zone", "noaa", "agriculture"], isShared: true,
  },
  {
    id: "c029", type: "scary",
    title: "Anesthesia Awareness: 1 in 1,000 Patients Wake Up",
    content: "Anesthesia awareness — regaining consciousness during surgery while remaining paralyzed — affects approximately 1 in 1,000 surgical patients (roughly 26,000 per year in the US alone). The condition is caused by muscle relaxants that prevent physical response while consciousness returns. Patients can feel but not signal. The American Society of Anesthesiologists 2011 report documented that awareness most commonly occurs during cardiac surgery and C-sections. Standard monitoring does not reliably detect consciousness. Several lawsuits have resulted in settlements; most go unreported.",
    location: undefined,
    author: "SurgicalDataReview", createdAt: daysAgo(7), likes: 11203, tags: ["surgery", "anesthesia", "medical", "awareness"], isShared: true,
  },
  {
    id: "c030", type: "scary",
    title: "Traffic Lights Have a Secret Override Frequency",
    content: "Emergency preemption systems — called OPTICOM — allow emergency vehicles to change traffic lights to green using an infrared strobe. The system was designed to be exclusive to first responders. In 2004, a Minnesota man built a device for $30 in parts that mimicked the OPTICOM signal and used it to clear traffic. He was arrested under a rarely-enforced statute. The FCC frequency is publicly documented in a 1992 patent filing. Building the device is legal. Using it is a misdemeanor in most states. The patch to encrypt the signal has never been universally deployed.",
    location: undefined,
    author: "InfraHackDB", createdAt: daysAgo(16), likes: 7456, tags: ["traffic", "hack", "frequency", "infrastructure"], isShared: true,
  },

  // ── HACKS ──────────────────────────────────────────────────────────────────
  {
    id: "c040", type: "hack",
    title: "Zip Ties: 23 Military-Rated Uses",
    content: "Military field manuals list zip ties as one of the most versatile issued tools. The locking head doubles as a micro-ratchet for electronics. Three chained together make a 30-minute-rated field tourniquet. NASA uses them for zero-G vibration resistance on non-critical satellite components — they weigh almost nothing and don't oxidize. The serrated edge, pulled against a spark plug gap, strips carbon more effectively than a wire brush. Lock two in a loop and you have a functional restraint — which is why TSA restricts large quantities. Invented in 1958 by Maurus Logan specifically for Boeing aircraft wiring.",
    location: undefined,
    author: "FieldManualExtract", createdAt: daysAgo(29), likes: 4823, tags: ["ziptie", "military", "nasa", "survival"], isShared: true,
  },
  {
    id: "c041", type: "hack",
    title: "A Standard Pencil Can Complete a Circuit",
    content: "The graphite in a No. 2 pencil is a semiconductor — it conducts electricity at room temperature. Field electronics technicians use pencil graphite to temporarily bridge broken PCB traces during diagnosis. Scribble a thin line across a gap: it creates a resistor with approximately 100 ohms per centimeter of trace length. This technique appears in the US Army Electronics Troubleshooting Manual (FM 11-487). It will not survive more than a few milliamps, but it's enough to test whether a circuit is functional before ordering a replacement board.",
    location: undefined,
    author: "ElectronicsFieldTech", createdAt: daysAgo(24), likes: 6102, tags: ["pencil", "electronics", "circuit", "army"], isShared: true,
  },
  {
    id: "c042", type: "hack",
    title: "Hotel Key Cards Contain Your Room Number Until Reset",
    content: "Most hotel key cards use RFID technology with no native encryption. A 2012 security researcher demonstrated that a $50 device could read and clone any active keycard in under a second. More interesting: the card typically stores the room number, checkout date, and hotel network credentials unencrypted. The hotel industry lobbied successfully against the FTC requiring encryption standards. The easiest mitigation is keeping your keycard in an RFID-blocking sleeve — but most hotel lobbies give them out in paper sleeves by default.",
    location: undefined,
    author: "HotelSecurityLeak", createdAt: daysAgo(21), likes: 8234, tags: ["rfid", "hotel", "security", "encryption"], isShared: true,
  },
  {
    id: "c043", type: "hack",
    title: "WD-40 Was Never Meant for Consumer Use",
    content: "WD-40 was developed in 1953 by Norm Larsen for Convair to prevent corrosion on Atlas missile fuel tanks. WD stands for Water Displacement; 40 was the formula iteration number. The compound is a thin-film penetrating oil — it displaces moisture but evaporates, leaving minimal lubrication. For actual lubrication it's almost counterproductive: it flushes away grease and leaves surfaces vulnerable. NASA uses it on spacecraft exterior fittings. Convair kept 10,000 cans in their San Diego plant. A Convair employee smuggled cans home — that's how consumer distribution began.",
    location: { latitude: 32.7157, longitude: -117.1611, name: "San Diego, California" },
    author: "ChemistryHistory", createdAt: daysAgo(19), likes: 7834, tags: ["wd40", "nasa", "lubricant", "missiles"], isShared: true,
  },
  {
    id: "c044", type: "hack",
    title: "A Credit Card Can Make Fire by Friction",
    content: "The embossed letters on an old-style credit card (raised characters, not flat-printed) create micro-ridges that generate friction heat when scraped rapidly against a dry fibrous material. At 1,200 RPM of stroke speed — achievable by hand — the contact temperature reaches approximately 200°C, enough to ignite tinder fungus or dried grass. This technique is documented in the British SAS Survival Handbook as a last-resort urban fire-starting method. It doesn't work with modern flat-printed contactless cards. Only embossed cards with physical raised text produce sufficient friction.",
    location: undefined,
    author: "SASExtract", createdAt: daysAgo(16), likes: 5301, tags: ["survival", "fire", "credit-card", "sas"], isShared: true,
  },
  {
    id: "c045", type: "hack",
    title: "Airplane Mode Doesn't Actually Kill Your Signal",
    content: "The FAA's 2013 ruling allowing devices during takeoff acknowledged that electromagnetic interference from consumer electronics had never caused a documented incident. The restriction was precautionary. However: standard airplane mode on iOS disables cellular but keeps Bluetooth and WiFi active by default. Bluetooth 4.0 operates at 2.4 GHz — the same frequency range as older aircraft navigation instruments. Airlines with modern ADSB-equipped aircraft are unaffected. Airlines still operating legacy VOR instruments — estimated 12% of regional US carriers — are not. The rule remains unenforced.",
    location: undefined,
    author: "FAA_Irregulars", createdAt: daysAgo(13), likes: 6921, tags: ["airplane", "faa", "bluetooth", "interference"], isShared: true,
  },
  {
    id: "c046", type: "hack",
    title: "The ATM PIN Trick That's Actually in the Manual",
    content: "Most US ATMs running Triton, Nautilus Hyosung, or Diebold software have a documented diagnostic mode accessible from the operator panel. The keypad combination for supervisor mode is printed in the publicly available operator manuals — typically downloadable from the manufacturer's support portal. These modes allow cash replenishment, transaction log review, and denomination programming. No exploit is required. The manuals are not secret. In 2010, a Michaels employee accessed store payment terminals using the default admin credentials from the manufacturer's public documentation and skimmed 94,000 cards.",
    location: undefined,
    author: "ATM_Documentation", createdAt: daysAgo(10), likes: 9402, tags: ["atm", "default-password", "security", "retail"], isShared: true,
  },
  {
    id: "c047", type: "hack",
    title: "Superglue Was Discovered as a Weapons Accident",
    content: "Cyanoacrylate — superglue — was discovered in 1942 when Harry Coover was trying to make clear plastic gun sights for WWII rifles. The compound bonded everything it touched and was discarded as a failure. Rediscovered in 1951, it was used by medics in Vietnam to close wounds in the field — a practice that became standard. The military version (butyl cyanoacrylate) is approved for internal sutures. The consumer version (ethyl cyanoacrylate) releases formaldehyde vapor as it cures, which is why it smells sharp. For skin wounds, medical grade closes tissue in 45 seconds with no scarring.",
    location: undefined,
    author: "ChemistryAccidents", createdAt: daysAgo(7), likes: 8103, tags: ["superglue", "military", "medicine", "chemistry"], isShared: true,
  },
  {
    id: "c048", type: "hack",
    title: "Pool Noodles Were Originally Used for Pipe Insulation",
    content: "The extruded polyethylene foam tubes sold as pool noodles were originally manufactured as pipe insulation for HVAC systems in the 1960s. The swimming application was discovered accidentally by Steve Hartman in 1986 during a factory tour of Industrial Thermo Polymers Ltd. He licensed the recreational use. The pipe insulation version (same material, tighter diameter) is still manufactured and sold at plumbing suppliers for approximately 40 cents per meter — roughly 1/10th the price of branded pool noodles. Foam density and buoyancy are identical.",
    location: { latitude: 43.2557, longitude: -79.8711, name: "Hamilton, Ontario" },
    author: "ManufacturingSecrets", createdAt: daysAgo(4), likes: 7802, tags: ["pool", "foam", "insulation", "manufacturing"], isShared: true,
  },
  {
    id: "c049", type: "hack",
    title: "The Feynman Locker Technique Is Still Viable",
    content: "Richard Feynman, working at Los Alamos on the Manhattan Project, taught himself to crack combination safes. His documented technique: apply light rotational tension to the dial while listening for micro-resistance points (the 'feel' of falling discs). With 15 minutes of practice, 3-disc combination locks with manufacturing tolerances >0.5° can be opened in under 2 minutes without the combination. This works on Master Lock padlocks manufactured before 2010 and any safe with a non-hardened disc stack. Feynman cracked classified safes at Los Alamos and left humorous notes inside. His technique is published in 'Surely You're Joking, Mr. Feynman.'",
    location: { latitude: 35.8801, longitude: -106.3031, name: "Los Alamos, New Mexico" },
    author: "FeynmanArchive", createdAt: daysAgo(1), likes: 6730, tags: ["lock", "feynman", "security", "physics"], isShared: true,
  },

  // ── MORE DIVERSE ENTRIES ───────────────────────────────────────────────────
  {
    id: "c050", type: "urban_legend",
    title: "The Salish Sea Feet — 21 Shoes Washed Ashore",
    content: "Since 2007, 21 human feet — still inside running shoes — have washed ashore on the Salish Sea coastline between British Columbia and Washington State. No matching bodies have been found. The RCMP has identified 10 of the feet through DNA. The current explanation is that bodies decompose in the water, leaving only the buoyant foam shoes intact. But the rate — 21 over 16 years in one specific geographic area — has no historic precedent. The 21st foot was found in 2023, still inside a size 10 Nike.",
    location: { latitude: 49.1659, longitude: -123.9401, name: "Salish Sea, BC/WA" },
    author: "CoastlineReports", createdAt: daysAgo(30), likes: 5992, tags: ["feet", "ocean", "canada", "mystery"], isShared: true,
  },
  {
    id: "c051", type: "scary",
    title: "Microplastics Found in Every Human Heart Tissue Sample",
    content: "A 2023 study published in Environmental Science & Technology tested cardiac tissue from 15 surgical patients. Every single sample contained microplastic particles. The median count was 327 particles per gram of tissue — including PET, PVC, and nylon. Researchers found higher concentrations in patients with heart disease, though causation was not established. Microplastics trigger inflammatory cytokine responses in lab conditions. The WHO 2022 report acknowledged microplastics are 'ubiquitous in human tissue' but noted 'health implications remain unclear.' Human intake from air, water, and food is now estimated at 5 grams per week.",
    location: undefined,
    author: "CardiacResearch22", createdAt: daysAgo(27), likes: 10234, tags: ["microplastics", "heart", "health", "2023"], isShared: true,
  },
  {
    id: "c052", type: "hack",
    title: "A Broken Car Window Alarm Has One Fix",
    content: "Modern car alarm glass-break sensors use acoustic detection tuned to the 6kHz frequency range of shattering tempered glass. The same frequency is produced by keys struck against a ceramic mug (the 'ring' sound). Field-disabling a hypersensitive glass-break sensor without tools: place a sheet of dense foam (seat cushion, jacket lining) flat against the interior window glass. This changes the acoustic resonance of the pane enough to prevent the sensor from detecting normal vibrations. Used by valet technicians in high-noise environments. Works on 90% of OEM sensors.",
    location: undefined,
    author: "AutoTechSecrets", createdAt: daysAgo(24), likes: 4210, tags: ["car", "alarm", "audio", "engineering"], isShared: true,
  },
  {
    id: "c053", type: "urban_legend",
    title: "The Coral Castle: One Man, 30 Years, Unknown Method",
    content: "Between 1923 and 1951, Edward Leedskalnin — a 100-pound Latvian immigrant — quarried, transported, and single-handedly erected 1,100 tons of coral limestone in Florida. His largest stone weighs 30 tons. He worked only at night and allowed no witnesses. Engineers who later analyzed the site could not determine how he moved the stones — no machinery was found. He claimed to have 'rediscovered the secrets of the ancient Egyptians.' When asked, he said 'I know the secrets of how the pyramids were built.' He died in 1951 without elaborating.",
    location: { latitude: 25.5000, longitude: -80.4444, name: "Homestead, Florida" },
    author: "FloridaMysteries", createdAt: daysAgo(22), likes: 4455, tags: ["castle", "stone", "engineering", "mystery"], isShared: true,
  },
  {
    id: "c054", type: "scary",
    title: "Non-Ionizing Radiation From WiFi Accumulates in Bone Marrow",
    content: "A 2021 meta-analysis in Environment International reviewed 23 studies on RF-EMF (the radiation from WiFi, 4G, and 5G) and found statistically significant DNA strand breaks in bone marrow cells at exposures within current FCC safety limits. The FCC limits were last updated in 1996. A 2019 federal court ruling ordered the FCC to justify its outdated standards — the agency has not yet complied. Children's skulls are thinner and absorb more RF radiation per unit of exposure. Eleven countries have introduced precautionary school WiFi regulations. The US has not.",
    location: undefined,
    author: "EMF_Research", createdAt: daysAgo(19), likes: 5876, tags: ["wifi", "radiation", "fcc", "health"], isShared: true,
  },
  {
    id: "c055", type: "hack",
    title: "Bank ATMs Have a Hidden Cashier Mode",
    content: "Older Diebold Nixdorf and NCR ATMs have a maintenance mode accessible by holding specific key combinations during the startup sequence. In this mode, the machine will print the full transaction log on receipt paper — including card numbers processed that day in truncated form. This mode was designed for field technicians to verify the machine is processing correctly. No authentication is required. The key sequences are in manufacturer manuals on their public support portals. Several skimming operations have been exposed through misuse of this exact mode.",
    location: undefined,
    author: "BankSecurityDB", createdAt: daysAgo(16), likes: 7103, tags: ["atm", "maintenance", "security", "banking"], isShared: true,
  },
  {
    id: "c056", type: "urban_legend",
    title: "The Lost City Under Lake Titicaca",
    content: "A 2000 expedition led by Italian archaeologist Lorenzo Epis used sonar to map the bottom of Lake Titicaca. They found a 200-meter stone road, a temple, and a terrace spanning 50,000 square meters at a depth of 30 meters. Carbon dating of plant material at the site placed construction between 1000 and 1500 CE. The Inca believed Lake Titicaca was the birthplace of civilization. What is unknown: the water level in 1000 CE would have been far lower — the site was built on dry land. Whatever event submerged it left no geological record.",
    location: { latitude: -15.8402, longitude: -69.3354, name: "Lake Titicaca, Bolivia/Peru" },
    author: "AndesSurveys", createdAt: daysAgo(13), likes: 5634, tags: ["lake", "ruins", "inca", "archaeology"], isShared: true,
  },
  {
    id: "c057", type: "scary",
    title: "Carbon Monoxide Poisoning Explains Most 'Haunted Houses'",
    content: "Neurologist Albert Carbon documented in 1921 that low-level carbon monoxide poisoning produces hallucinations, feelings of presence, terror, visual anomalies, and headaches — the classic 'haunted house' experience. A 2006 case in Ohio: a family reported ghosts for 6 months, with increasing frequency and intensity. A plumber discovered a cracked furnace heat exchanger leaking CO. Symptoms stopped immediately after replacement. Research at the University of Minnesota estimated that CO poisoning may account for 20-30% of reported hauntings in older buildings with gas heating. The ghost was always the furnace.",
    location: undefined,
    author: "NeurologyAndFear", createdAt: daysAgo(10), likes: 9812, tags: ["haunted", "carbon-monoxide", "hallucination", "science"], isShared: true,
  },
  {
    id: "c058", type: "hack",
    title: "Safety Pins Were Patented in 4 Hours",
    content: "Walter Hunt invented the safety pin in 1849 to pay off a $15 debt. He had the concept, made a working model from a single piece of brass wire, and filed the patent — all within 4 hours. He sold the patent for $400 to pay the debt. The buyer made millions. The safety pin has not been fundamentally redesigned in 175 years. The military uses it as a field zipper repair, sleeping bag closure, improvised button, tourniquet lock, and fire-starting device (steel on flint). Field medical guides list it as one of the 5 most useful non-medical items in a first aid kit.",
    location: { latitude: 40.7128, longitude: -74.0060, name: "New York City, New York" },
    author: "PatentHistoryDB", createdAt: daysAgo(7), likes: 3921, tags: ["safety-pin", "invention", "military", "field-kit"], isShared: true,
  },
  {
    id: "c059", type: "urban_legend",
    title: "Japan's Highway 1 Has a 'Ghost' Kilometer",
    content: "Between kilometer markers 312 and 313 on the Tomei Expressway between Tokyo and Nagoya, accident statistics from the NEXCO data archive show a 340% higher incident rate than surrounding sections — despite identical road geometry and speed limits. The section is straight, well-lit, and has no curves. Investigations found no environmental hazard. Local media calls it 'the ghost kilometer.' NEXCO engineers added additional signage and rumble strips in 2018. Incident rates dropped — but only returned to baseline, not below it. The section has never been resurfaced. An archaeologist consulting on the highway found it passes over the site of a 16th-century battlefield.",
    location: { latitude: 35.2192, longitude: 136.8840, name: "Aichi Prefecture, Japan" },
    author: "JapanHighwayData", createdAt: daysAgo(4), likes: 4830, tags: ["highway", "japan", "accident", "history"], isShared: true,
  },
  {
    id: "c060", type: "scary",
    title: "Open-Plan Offices Reduce Collaboration by 70%",
    content: "Harvard Business Review published a 2019 study tracking actual human interaction in offices before and after removing cubicles for open floor plans. Result: face-to-face interaction dropped by 70% while electronic messaging increased by 67%. Employees perceived they were collaborating more; data showed the opposite. Workers retreat psychologically in open environments — using headphones, angling screens, reducing conversations. The study tracked behavior via sociometric sensors for 52 days. Open-plan offices were designed to increase collaboration. The documented effect is the exact inverse. Most companies have not reversed the switch.",
    location: undefined,
    author: "WorkplaceSociology", createdAt: daysAgo(1), likes: 12034, tags: ["office", "productivity", "harvard", "psychology"], isShared: true,
  },
  // Additional diverse worldwide entries
  {
    id: "c061", type: "hack",
    title: "Dryer Sheets Are a Mosquito Repellent",
    content: "A 2010 study from Kansas State University found that dryer sheets rubbed on skin repelled Aedes mosquitoes with 93.6% effectiveness for 30 minutes — comparable to DEET products. The active compound is linalool, a terpene also found in lavender and basil. The effect degrades after 30 minutes of skin contact. Outdoor workers in the study kept a sheet tucked in collar or hat brim — passive exposure maintained approximately 50% repellency over 2 hours. This is in the publicly available entomology literature, never patented, and never marketed.",
    location: undefined,
    author: "EntomologyKSU", createdAt: daysAgo(20), likes: 6830, tags: ["mosquito", "dryer-sheet", "repellent", "linalool"], isShared: true,
  },
  {
    id: "c062", type: "urban_legend",
    title: "The Black Eyed Kids: 400 Reports, Zero Explained",
    content: "Since 1998, over 400 documented accounts exist of encounters with children (ages 8-16) with completely black eyes — no iris, no white — who approach people at night and request entry to homes or vehicles. The accounts share specific details across unconnected witnesses: the children always ask permission to enter, they always refuse to explain themselves, and observers report feeling overwhelming dread. The accounts originate from 22 countries. No photograph or video of the phenomenon exists. The oldest documented account is from journalist Brian Bethel in 1998 in Abilene, Texas — who reported it thinking he was writing a joke.",
    location: { latitude: 32.4487, longitude: -99.7331, name: "Abilene, Texas" },
    author: "AnomalyRegistry", createdAt: daysAgo(17), likes: 6122, tags: ["blackeyed", "paranormal", "encounter", "global"], isShared: true,
  },
  {
    id: "c063", type: "scary",
    title: "Every Major City Has Silent Earthquake Faults Not on Maps",
    content: "A USGS study published in 2020 identified 'blind thrust faults' — earthquake faults with no surface expression and therefore absent from hazard maps — beneath Los Angeles, Seattle, and Denver. The Puente Hills fault beneath downtown Los Angeles, if it ruptured fully, would produce an event 3x larger than the 1994 Northridge quake. Buildings above it were not required to meet elevated seismic standards because the fault was only mapped in 2014. The study noted similar unmapped faults likely exist beneath every major coastal city. They cannot be found until they move.",
    location: { latitude: 34.0522, longitude: -118.2437, name: "Los Angeles, California" },
    author: "USGS_SeismicData", createdAt: daysAgo(14), likes: 8201, tags: ["earthquake", "fault", "usgs", "hazard"], isShared: true,
  },
  {
    id: "c064", type: "hack",
    title: "Toilet Paper Roll = Perfect Seed Starter",
    content: "Cardboard toilet paper tubes are pH-neutral, fully biodegradable, and precisely the right diameter for single-seed propagation. Fill with seed starting mix, plant a seed, and transplant the entire tube directly into soil — roots grow through the cardboard within 2 weeks. The USDA Cooperative Extension Service documents this technique in their organic gardening guide (publication 458-003) as the preferred low-cost alternative to plastic plug trays. The tube decomposes in 4-6 weeks in soil, adding cellulose as organic matter. No transplant shock. Works for tomatoes, peppers, herbs, and squash.",
    location: undefined,
    author: "USDAExtension", createdAt: daysAgo(11), likes: 4512, tags: ["gardening", "recycling", "usda", "planting"], isShared: true,
  },
  {
    id: "c065", type: "urban_legend",
    title: "The Highway of Tears: 18 Women, No Arrests",
    content: "Highway 16 in British Columbia — the 'Highway of Tears' — has been the site of at least 18 confirmed disappearances and murders of Indigenous women since 1969. The actual number may exceed 40 by RCMP estimates. The highway runs 800km through isolated northern BC. Most victims were hitchhiking. As of 2023, no arrests have been made in most cases. Canada's National Inquiry into Missing and Murdered Indigenous Women (2019) concluded the pattern constitutes genocide. The highway remains active; the cases remain open. A suspect identified through DNA in 2012 was never charged.",
    location: { latitude: 54.2872, longitude: -124.3827, name: "Highway 16, British Columbia" },
    author: "BCMissingPersons", createdAt: daysAgo(8), likes: 5401, tags: ["highway", "canada", "indigenous", "unsolved"], isShared: true,
  },
  {
    id: "c066", type: "scary",
    title: "Noise Canceling Headphones Remove Sounds Your Brain Uses for Orientation",
    content: "Active noise cancellation in premium headphones eliminates frequencies below 1kHz — which includes the spatial audio cues (early reflections and room modes) the brain uses to determine where it is in space. A 2020 study from TU Berlin found that 12 hours of ANC headphone use significantly impaired spatial awareness, reaction time, and depth perception compared to passive earplugs producing the same dB reduction. The effect persists for 45-90 minutes after removal. Most audiologists are unaware of this. The effect is not on the ear — it's on the brain's spatial processing circuits.",
    location: undefined,
    author: "AudiologyResearch", createdAt: daysAgo(5), likes: 7834, tags: ["headphones", "anc", "brain", "spatial"], isShared: true,
  },
  {
    id: "c067", type: "hack",
    title: "Old iPhone Chargers Can Power LED Strips Forever",
    content: "Standard USB-A chargers output 5V DC at 1-2A. A 5V LED strip (the kind sold for under-cabinet lighting) draws approximately 0.5A per meter. One old 5W phone charger can run 2 meters of LED strip continuously — indefinitely. The charger is the most power-efficient LED driver available at consumer price: efficiency is 85%+, compared to ~70% for dedicated LED power supplies. Engineers at Philips noted this in a 2018 product development report. You don't need special LED drivers. You need a stack of old chargers from a drawer.",
    location: undefined,
    author: "ElectricalEngDB", createdAt: daysAgo(2), likes: 5903, tags: ["led", "usb", "charger", "diy"], isShared: true,
  },
  {
    id: "c068", type: "urban_legend",
    title: "The Taos Hum Was Finally Recorded — Then Lost",
    content: "In 1997, a joint team from Los Alamos National Laboratory, Sandia National Laboratories, and the University of New Mexico deployed a high-sensitivity geophone array in Taos, NM specifically to record the Hum. They detected an anomalous low-frequency signal (17-80 Hz) that did not match any known industrial, geological, or military source. The signal was confirmed by all three independent recording systems. The report was classified. A partial version was released via FOIA in 2004 — the frequency data pages are redacted. The team's lead researcher retired and declined all further comment.",
    location: { latitude: 36.4072, longitude: -105.5731, name: "Taos, New Mexico" },
    author: "DOE_FOIA_Watch", createdAt: daysAgo(30), likes: 7201, tags: ["hum", "taos", "classified", "sound"], isShared: true,
  },
  {
    id: "c069", type: "scary",
    title: "Antibiotic Resistance Will Kill More Than Cancer by 2050",
    content: "A 2022 Lancet study attributed 1.27 million deaths directly to antimicrobial resistance in 2019 — more than HIV/AIDS or malaria. A 2016 UK government review commissioned by David Cameron projected 10 million annual deaths from drug-resistant infections by 2050, exceeding cancer mortality. The pipeline for new antibiotic classes is essentially empty: no new class of antibiotics has been approved since 1984. Pharmaceutical companies have little financial incentive to develop drugs designed to be used sparingly. MRSA, NDM-1, and CRE (carbapenem-resistant Enterobacteriaceae) are already untreatable by most available drugs.",
    location: undefined,
    author: "AntimicrobialWatch", createdAt: daysAgo(27), likes: 9204, tags: ["antibiotics", "resistance", "lancet", "health"], isShared: true,
  },
  {
    id: "c070", type: "hack",
    title: "Dental Floss Can Tighten Loose Screw Threads",
    content: "When wood threads strip and a screw spins freely, wrap 3-4 loops of unwaxed dental floss around the screw threads before reinserting. The floss compresses into the stripped wood fiber and creates a friction interface that holds torque. Load capacity returns to approximately 70% of original. This technique is in the US Army Corps of Engineers field repair manual for wooden structure maintenance in forward operating bases. Lasts through seasonal wood movement for 2-3 years. Waxed floss doesn't work — the wax prevents the friction bond from forming.",
    location: undefined,
    author: "ArmyCorpsManual", createdAt: daysAgo(23), likes: 5811, tags: ["floss", "screw", "woodwork", "army"], isShared: true,
  },
  {
    id: "c071", type: "urban_legend",
    title: "The SS Ourang Medan: Crew Dead, No Cause Found",
    content: "In 1947, two American vessels responded to a distress signal in the Strait of Malacca from the Dutch freighter SS Ourang Medan. The message said: 'All officers including captain dead, lying in chartroom and bridge. Possibly whole crew dead.' When boarded, rescuers found the entire crew dead — frozen mid-action, eyes open, faces in expressions of terror. No wounds. No cause of death. The ship caught fire before it could be towed to port and sank. Lloyd's of London could find no record of the Ourang Medan's registration. No official Dutch records of the ship exist.",
    location: { latitude: 4.0000, longitude: 104.0000, name: "Strait of Malacca" },
    author: "MaritimeMysteries", createdAt: daysAgo(20), likes: 6310, tags: ["ship", "malacca", "death", "mystery"], isShared: true,
  },
  {
    id: "c072", type: "scary",
    title: "Recycled Air in Planes Contains Bacteria From 200 People",
    content: "Commercial aircraft recirculate 50% of cabin air, filtered through HEPA filters rated for 0.3-micron particles — effective against most bacteria and viruses. The other 50% is fresh bleed air from engine compressors. In 2007, a Journal of Environmental Health Research study tested air quality on long-haul flights. HEPA filters were found to be operating at 60-80% efficiency in 30% of tested aircraft due to filter age and improper maintenance. The risk is highest during the first 30 minutes after boarding, when the recirculation system is warming up and filtration efficiency is lowest.",
    location: undefined,
    author: "AviationHealthDB", createdAt: daysAgo(17), likes: 7102, tags: ["airplane", "air", "bacteria", "hepa"], isShared: true,
  },
  {
    id: "c073", type: "hack",
    title: "Duct Tape Was Not Invented for Ducts",
    content: "Duct tape was developed in 1942 by Johnson & Johnson's Revolite division for the US Army to keep moisture out of ammunition cases. Soldiers called it 'duck tape' because it repelled water like a duck's feathers. Postwar construction workers adopted it for HVAC work and the name became 'duct tape.' The irony: duct tape fails as an actual duct sealant — tests by Lawrence Berkeley National Laboratory found it degrades within 1 year in HVAC conditions. The only sealant actually approved by California's energy code for ducts is mastic paste. Duct tape is rated for everything except ducts.",
    location: undefined,
    author: "ConstructionHistory", createdAt: daysAgo(14), likes: 8403, tags: ["duct-tape", "wwii", "hvac", "army"], isShared: true,
  },
  {
    id: "c074", type: "urban_legend",
    title: "The Max Headroom Hijacking Was Never Solved",
    content: "On November 22, 1987, someone hijacked the broadcast signal of WGN-TV in Chicago during the 10pm news — an unknown person in a Max Headroom mask appeared, made cryptic comments, and was spanked with a flyswatter before the feed cut. Ninety seconds later, they interrupted PBS station WTTW during Doctor Who. The FCC investigated for two years. No transmitter was found. No suspect was ever identified. Signal hijacking in 1987 required approximately $25,000 in professional broadcast equipment. The signal quality was superior to the stations' own transmitters, suggesting professional-grade equipment. No one has claimed credit.",
    location: { latitude: 41.8827, longitude: -87.6297, name: "Chicago, Illinois" },
    author: "BroadcastHistory", createdAt: daysAgo(11), likes: 5602, tags: ["broadcast", "hijack", "chicago", "unsolved"], isShared: true,
  },
  {
    id: "c075", type: "scary",
    title: "Sleep Deprivation Beyond 72 Hours Causes Psychosis",
    content: "The record for documented wakefulness is 11 days (Randy Gardner, 1964, Stanford study). By day 3, Gardner experienced visual hallucinations, paranoia, and could not identify familiar objects. By day 5, he had episodes of incoherence and delusion indistinguishable from acute psychosis. All symptoms resolved after sleep — which made this the first clear evidence that psychosis could be mechanically induced and reversed. The military has used sleep deprivation as an interrogation technique. The UN Special Rapporteur on Torture classified it as torture in 2006. 72 hours without sleep produces cognitive profiles identical to schizophrenia on neurological tests.",
    location: { latitude: 37.4275, longitude: -122.1697, name: "Stanford University, California" },
    author: "StanfordSleepLab", createdAt: daysAgo(8), likes: 10201, tags: ["sleep", "psychosis", "stanford", "deprivation"], isShared: true,
  },
  {
    id: "c076", type: "hack",
    title: "A Tennis Ball Can Open Specific Car Locks",
    content: "The 'tennis ball lock pick' became an internet myth, but a 2007 episode of MythBusters tested it on early 2000s GM vehicles with pneumatic door lock actuators. Results: it worked on 2 of 5 tested vehicles. The mechanism: air pressure spike from squeezing the ball over the keyhole briefly activates the pneumatic lock actuator if the seal degradation allows airflow. Newer electronic locks are immune. Vehicles with aging actuator seals manufactured before 2005 remain partially vulnerable. Chrysler Town & Country vans were notably susceptible. The fix is actuator replacement — not documented as a safety recall.",
    location: undefined,
    author: "AutoSecurityDB", createdAt: daysAgo(5), likes: 5102, tags: ["car", "lock", "tennis-ball", "security"], isShared: true,
  },
  {
    id: "c077", type: "urban_legend",
    title: "Australia's Black Mountain: Technology Dies on Contact",
    content: "Black Mountain in Queensland is a granite boulder field covering several square kilometers. Indigenous Kuku Yalanji people call it Kalkajaka and have avoided it for thousands of years. Settlers who entered in the 1880s vanished. In 1935, three police officers and their horses disappeared inside. A 1990s survey team reported complete compass malfunction and electronic failures in the mountain's interior. Geologists attribute the effects to the unique mineral composition of the granite — but no study has adequately explained the disappearances. Local police still advise against solo entry.",
    location: { latitude: -15.6657, longitude: 145.2310, name: "Queensland, Australia" },
    author: "AustraliaUncanny", createdAt: daysAgo(2), likes: 4233, tags: ["australia", "mountain", "compass", "disappearance"], isShared: true,
  },
  {
    id: "c078", type: "scary",
    title: "Processed Meat Has the Same Cancer Classification as Asbestos",
    content: "The WHO's International Agency for Research on Cancer classifies processed meat — bacon, sausage, hot dogs, deli meat — as a Group 1 carcinogen: the same classification as tobacco, asbestos, and plutonium. The classification is based on sufficient evidence of causation, not equivalence of risk. Every 50g serving of processed meat per day increases colorectal cancer risk by 18% (2015 meta-analysis, 800 studies). Americans consume an average of 43.5g per day. The IARC classification has been public since 2015. The North American Meat Institute disputed the findings. No labeling changes were required.",
    location: undefined,
    author: "IARCDataWatch", createdAt: daysAgo(29), likes: 13401, tags: ["food", "cancer", "iarc", "processed-meat"], isShared: true,
  },
  {
    id: "c079", type: "hack",
    title: "Vaseline Is the Most Under-Rated Survival Tool",
    content: "Petroleum jelly (Vaseline) is used by the US military as a waterproofing agent for boots, a fire-starting accelerant, a frostbite preventer, a rust inhibitor for steel tools, and a wound dressing (under combat gauze). Its flash point is 210°C, making it stable enough to carry but flammable enough to ignite tinder. Wrapped around a cotton ball it creates a DIY fire starter that burns for 8-12 minutes in wet conditions. US Special Forces survival kits include 2oz tins as standard. It stabilizes indefinitely — the shelf life of petroleum jelly is effectively unlimited.",
    location: undefined,
    author: "SFSurvivalKit", createdAt: daysAgo(25), likes: 7211, tags: ["vaseline", "survival", "military", "fire"], isShared: true,
  },
  {
    id: "c080", type: "urban_legend",
    title: "The Mothman Appears Before Disasters — 13 Countries",
    content: "The Mothman was first reported in Point Pleasant, WV in 1966, preceding the Silver Bridge collapse that killed 46. Subsequent sightings have been documented before the Chernobyl explosion (1986), the I-35W bridge collapse in Minneapolis (2007), the Fukushima disaster (2011), the Freiburg crane collapse (2016), and the Chicago sightings of 2017 preceding a neighborhood structural collapse. Investigators at the Fortean Research Center documented 55 corroborated pre-disaster sightings across 13 countries since 1966. No naturalistic explanation for the entity has been established. No photograph exists that has passed forensic analysis.",
    location: { latitude: 38.8540, longitude: -82.1321, name: "Point Pleasant, West Virginia" },
    author: "ForteanResearch", createdAt: daysAgo(21), likes: 8903, tags: ["mothman", "disaster", "paranormal", "global"], isShared: true,
  },
];

// ─── Pool of incoming live-feed entries (cycle repeatedly) ────────────────────
const LIVE_POOL: ARLayer[] = [
  {
    id: "live_01", type: "hack",
    title: "Ketchup Packets Clean Tarnished Silver",
    content: "The acetic acid in ketchup (pH 3.5–4.0) dissolves silver sulfide — the compound that causes tarnishing — without abrading the surface. Apply a thick layer, wait 20 minutes, rinse with warm water. Jewelers' trade publications documented this in 2003. The tomato solids act as a mild abrasive to remove loosened tarnish. Works on silverware, jewelry, and coin collections. Do not use on silver-plated items — the acid can penetrate plating at the edges and accelerate base metal corrosion.",
    author: "SilversmithTrade", createdAt: 0, likes: 2103, tags: ["silver", "ketchup", "cleaning", "chemistry"], isShared: true,
  },
  {
    id: "live_02", type: "scary",
    title: "Handrails Carry More Bacteria Than Toilet Seats",
    content: "A University of Arizona study swabbed 4 types of high-touch surfaces in airports. Handrails averaged 1,200 bacteria per square centimeter — toilet flush handles averaged 90. The reason: toilets are cleaned frequently; handrails are cleaned daily at most. Escalator handrails in the study contained E. coli, mucus, urine, blood, and food matter. The most contaminated tested surface in the entire study: the rubber grip of a grocery store cart. No airport escalator handrail meets CDC standards for 'clean' contact surfaces.",
    author: "SurfacePathogen_Lab", createdAt: 0, likes: 8102, tags: ["bacteria", "airport", "handrail", "hygiene"], isShared: true,
  },
  {
    id: "live_03", type: "urban_legend",
    title: "The Dancing Plague of 1518 Killed Dozens",
    content: "In July 1518 in Strasbourg, a woman began dancing in the street. Within a month, 400 people had joined her — unable to stop. Dozens died from exhaustion, heart attacks, and strokes. Authorities, believing more dancing would cure them, hired musicians and built a stage. Historians have verified the event through physician notes, sermons, and city council records. No toxin, mass psychosis, or disease fully explains the choreography's coordination or geographic spread. The dancing stopped as suddenly as it started after 2 months. No one who participated could explain why they began.",
    author: "MedievalRecords", createdAt: 0, likes: 5904, tags: ["strasbourg", "plague", "1518", "mystery"], isShared: true,
  },
  {
    id: "live_04", type: "scary",
    title: "Night Shift Permanently Alters Circadian DNA",
    content: "A 2018 study in Current Biology found that just three consecutive night shifts altered the expression of 97% of circadian-regulated genes in white blood cells — genes governing immune response, metabolism, and inflammation. The disruption persisted for a week after returning to normal schedules. Long-term night shift workers show measurably shorter telomeres — a biomarker of cellular aging. The WHO classified night shift work as a probable carcinogen in 2007. No workplace safety regulation has been enacted in response in any G7 country.",
    author: "CircadianBiology22", createdAt: 0, likes: 6782, tags: ["nightshift", "dna", "circadian", "carcinogen"], isShared: true,
  },
  {
    id: "live_05", type: "hack",
    title: "Empty Wine Bottles Amplify WiFi Signal",
    content: "A 2017 Dartmouth College experiment tested DIY reflectors for WiFi access point antennas. Water-filled wine bottles, positioned behind the antenna, redirected RF signal in a tested direction by 10-12dB — approximately doubling effective range in that direction. The principle is the same as a satellite dish: a curved reflective surface focuses radio waves. Aluminum foil formed into a parabolic curve behind an access point produces the same effect at zero cost. The optimal curvature for a standard 2.4GHz antenna is a 12cm-radius parabola.",
    author: "DartmouthWireless", createdAt: 0, likes: 4523, tags: ["wifi", "signal", "diy", "dartmouth"], isShared: true,
  },
  {
    id: "live_06", type: "urban_legend",
    title: "Bangkok's Erawan Shrine Has 7 Documented Miracle Reports",
    content: "The Erawan Shrine in central Bangkok was built in 1956 after four workers died during construction of the Erawan Hotel. A Brahmin priest was consulted and suggested the shrine to the Hindu god Brahma. Deaths stopped. The shrine became one of Asia's most visited. In 2006, a man attacked the shrine with a hammer and was beaten to death by two bystanders within seconds — witnesses said the bystanders appeared from nowhere and disappeared after. In 2015 a bomb at the shrine killed 20 — CCTV footage of the bombing suspect shows someone walking away on the side of the shrine, unharmed, with what investigators described as 'impossible proximity to the blast.'",
    location: { latitude: 13.7440, longitude: 100.5398, name: "Bangkok, Thailand" },
    author: "BangkokMysteries", createdAt: 0, likes: 4910, tags: ["shrine", "bangkok", "miracle", "thailand"], isShared: true,
  },
  {
    id: "live_07", type: "scary",
    title: "Your Steering Wheel Has More Germs Than a Gas Station Toilet",
    content: "A 2012 GAP Enviromicrobial Services study swabbed vehicle interiors. Steering wheels averaged 629 colony-forming units per square centimeter — 9x the bacteria count on a public toilet seat. The reason: frequent hand contact, warmth, and infrequent cleaning. The gear shift averaged 356 CFU/cm². Phone touch screens in the vehicle averaged 1,200 CFU/cm². Staph aureus — a pathogen capable of causing skin infections, pneumonia, and sepsis — was present in 83% of tested vehicles. Most car owners have never cleaned their steering wheel with any disinfectant.",
    author: "VehicleMicrobiology", createdAt: 0, likes: 7312, tags: ["car", "bacteria", "hygiene", "steering-wheel"], isShared: true,
  },
  {
    id: "live_08", type: "hack",
    title: "Binder Clips Are the Best Cable Organizer Ever Made",
    content: "A binder clip clipped to the edge of a desk, with the wire handles folded up through the loop, creates a cable routing channel that holds 3-4 cables per clip and swivels 360°. This technique appeared in a 2012 LifeHacker post and went viral but it originated in a 2009 MIT Media Lab internal memo about low-cost cable management in portable research kits. The chrome wire handles also act as a phone stand at 70° viewing angle — the standard height used by iOS accessibility testing rigs. Retail cable organizers solve the same problem at 50x the cost.",
    author: "MITMediaLab_Notes", createdAt: 0, likes: 3812, tags: ["binder-clip", "cable", "desk", "mit"], isShared: true,
  },
  {
    id: "live_09", type: "urban_legend",
    title: "The Zodiac Killer's Last Letter Was Never Decoded",
    content: "The Zodiac Killer sent 4 encrypted messages to San Francisco newspapers between 1969 and 1974. Three have been decoded. The last — the 340-character cipher sent in 1969 — was unsolved for 51 years until 2020, when a team of amateur cryptographers cracked it using automated frequency analysis. But a 32-character message from the 1974 'Red Phantom' letter remains unsolved. Some analysts believe it contains the killer's name. The FBI confirmed the message's authenticity in 2021 and stated it is being actively analyzed. The Zodiac's identity has never been established.",
    location: { latitude: 37.7749, longitude: -122.4194, name: "San Francisco, California" },
    author: "ZodiacFiles", createdAt: 0, likes: 9102, tags: ["zodiac", "cipher", "fbi", "unsolved"], isShared: true,
  },
  {
    id: "live_10", type: "scary",
    title: "Stress Physically Reshapes Your Brain in 4 Weeks",
    content: "A 2016 Yale study using MRI scans measured gray matter volume in medical students before and after major exams. Students who reported high stress showed measurable reduction in prefrontal cortex volume — the region governing decision-making, emotional regulation, and impulse control — after just 4 weeks. Volume partially recovered after a rest period. Cortisol, the primary stress hormone, is directly neurotoxic at sustained levels. Chronic stress produces the same brain structural changes as trauma. The study's authors noted that standard working conditions in many professions produce cortisol levels classified as 'chronically elevated.'",
    author: "YaleMindBrain", createdAt: 0, likes: 11201, tags: ["stress", "brain", "mri", "cortisol"], isShared: true,
  },
  {
    id: "live_11", type: "hack",
    title: "Hotel Shower Caps Are Waterproof Shoe Covers",
    content: "Disposable hotel shower caps are manufactured from polyethylene with an elastic diameter of 34cm — wide enough to cover a size 13 shoe. Military survival guides document using plastic bags as emergency waterproof boot liners. The hotel shower cap is the highest-quality consumer-available version of this: thicker polyethylene than trash bags, elastic closure, and stackable. A shower cap over a shoe, inside a wet boot, prevents cold water from saturating the sock even when the outer boot is submerged. Special Forces field guides recommend carrying 2 per person in kit. Hotels supply them for free.",
    author: "SurvivalGearDB", createdAt: 0, likes: 3210, tags: ["shower-cap", "survival", "waterproof", "hotel"], isShared: true,
  },
  {
    id: "live_12", type: "urban_legend",
    title: "Lake Natron Turns Animals to Stone",
    content: "Lake Natron in Tanzania is a soda lake with a pH of 10.5 and sodium carbonate concentrations high enough to calcify soft tissue. Photographer Nick Brandt found animals perfectly preserved on the shoreline — birds, bats, and a fish eagle — their bodies calcified in complete, lifelike poses. The sodium carbonate coating preserves feathers, fur, and facial expressions intact. The effect is so complete that Brandt repositioned the animals for photographs and they maintained perfect posture. Flamingos breed at Lake Natron in the thousands — they have evolved a mucous coating on their legs to survive the water.",
    location: { latitude: -2.4167, longitude: 36.0000, name: "Lake Natron, Tanzania" },
    author: "EastAfricaGeo", createdAt: 0, likes: 6703, tags: ["lake", "tanzania", "calcification", "flamingo"], isShared: true,
  },
  {
    id: "live_13", type: "scary",
    title: "Most Drowning Looks Nothing Like Drowning",
    content: "The instinctive drowning response — documented by Coast Guard rescue swimmer Francesco Pia — does not involve splashing, waving, or calling for help. A drowning person is physiologically incapable of it. The body's automatic response causes the arms to press down on the water, the head tilts back, and the mouth alternates just above and below the surface. The person appears to be climbing an invisible ladder. This silent, upright posture is unrecognizable as distress from above. In multiple cases, people have drowned within 20 feet of others who noticed nothing unusual. The movies have this completely wrong.",
    author: "CoastGuardRescue", createdAt: 0, likes: 14203, tags: ["drowning", "safety", "swimming", "coast-guard"], isShared: true,
  },
  {
    id: "live_14", type: "hack",
    title: "Rice Takes 40% Less Time in Small Batches",
    content: "Standard rice cooking instructions are calibrated for a 1:1 rice-to-water ratio per 2-cup batch. At smaller volumes (½ cup dry rice), the ratio changes to 1:1.2 and cooking time drops by 40% because the water-to-mass ratio heats faster. This is documented in the food science text 'On Food and Cooking' by Harold McGee (2004 edition, p.466) and is the basis for why restaurant kitchens blanch rice in large batches, then finish in small portions. For a single serving, reduce heat to medium-low after boiling, cover, and check at 11 minutes — not 18.",
    author: "FoodScienceDB", createdAt: 0, likes: 4102, tags: ["rice", "cooking", "food-science", "mcgee"], isShared: true,
  },
  {
    id: "live_15", type: "urban_legend",
    title: "The Green Mist of Shropshire Has 40 Witness Accounts",
    content: "Between 2002 and 2016, 40 separate witness accounts documented a luminous green-gray mist appearing at night in the Severn Valley, Shropshire, England. The reports describe the mist as coherent — moving against the wind, maintaining edges, and occasionally pulsing. The Meteorological Office investigated in 2009 and attributed it to rare bioluminescent fungi disturbed by seasonal flooding. Mycologists then noted the species cited (Panellus stipticus) produces only faint blue-green light visible within 30cm — not at field scale. No subsequent explanation has been accepted by all investigators.",
    location: { latitude: 52.6369, longitude: -2.7525, name: "Shropshire, England" },
    author: "SevernValleyWatch", createdAt: 0, likes: 3019, tags: ["mist", "shropshire", "bioluminescence", "england"], isShared: true,
  },
  {
    id: "live_16", type: "scary",
    title: "Social Media Scrolling Triggers the Same Brain Circuits as Slot Machines",
    content: "A 2018 60 Minutes/Common Sense Media report cited internal Facebook research showing the infinite scroll and variable reward mechanism was explicitly modeled on slot machine psychology. Former Facebook VP Chamath Palihapitiya stated: 'We designed these products to create dopamine-driven feedback loops.' The variable ratio reinforcement schedule — the same mechanism in slot machines — produces the highest rate of behavior compulsion of any known conditioning paradigm. The technology's neuroscience was known by 2014 inside major platforms. No regulatory framework exists for addictive design in consumer software.",
    author: "TechEthicsDB", createdAt: 0, likes: 15201, tags: ["social-media", "addiction", "facebook", "dopamine"], isShared: true,
  },
  {
    id: "live_17", type: "hack",
    title: "Rubbing Alcohol Removes Permanent Marker Everywhere",
    content: "Isopropyl alcohol (70%+) dissolves the polymer binder in permanent marker ink — the compound that makes it 'permanent.' On whiteboards, dry-erase markers have the same solvent base as permanent markers, which is why the trick works: draw over permanent marker with dry-erase, then wipe. The dry-erase solvent reactivates the underlying permanent marker. On skin, rubbing alcohol removes permanent marker in 30 seconds with no abrasion. On fabric: rubbing alcohol, then dish soap, then wash cold. Works on 90% of permanent marker formulations. Acetone (nail polish remover) works on the remaining 10%.",
    author: "ChemistryHacks", createdAt: 0, likes: 5903, tags: ["marker", "alcohol", "cleaning", "chemistry"], isShared: true,
  },
  {
    id: "live_18", type: "urban_legend",
    title: "The Hessdalen Lights Have Been Filmed 190 Times",
    content: "Since 1981, luminous orbs have appeared in the Hessdalen valley of Norway — documented 190 times on video, 400+ photographs. They hover, accelerate to 30,000 km/h, and sometimes divide. Project Hessdalen — a joint Norwegian/Italian scientific investigation — has been continuously monitoring the valley since 1998. Spectrographic analysis found the lights contain silicon, iron, and scandium in a plasma state at temperatures around 6,000°C. No natural process is known to produce this combination at low altitude outside of lightning. The phenomenon occurs on clear nights and does not correlate with weather. It has not stopped.",
    location: { latitude: 62.8000, longitude: 11.2000, name: "Hessdalen Valley, Norway" },
    author: "ProjectHessdalen", createdAt: 0, likes: 8211, tags: ["lights", "norway", "plasma", "uap"], isShared: true,
  },
  {
    id: "live_19", type: "scary",
    title: "Most Fires Start 4 Hours After Residents Are Asleep",
    content: "NFPA data shows that 75% of fatal home fires occur between 11pm and 7am. The reason is not ignition timing — it's response time. Sleeping residents take an average of 4 minutes to respond to a smoke alarm vs. 30 seconds when awake. By 4 minutes, most residential fires have produced incapacitating CO concentrations. Interconnected alarms (which trigger all units when one detects smoke) reduce fatality risk by 63% over single-room alarms. The majority of US homes have single-room alarms only. The NFPA estimates 890 fatalities per year could be prevented with interconnected systems alone.",
    author: "NFPA_Data", createdAt: 0, likes: 8904, tags: ["fire", "nfpa", "smoke-alarm", "safety"], isShared: true,
  },
  {
    id: "live_20", type: "hack",
    title: "The Shoelace Knot You Were Taught Is Wrong",
    content: "Terry Moore's 2005 TED talk revealed that 90% of people tie a weak knot without knowing it. The standard granny knot (right-over-left loops) creates a knot where the bow lies along the shoe's length — this is mechanically unstable and loosens during walking. The correct knot (left-over-right loops, or the 'Ian Secure Knot') creates a bow that lies perpendicular to the shoe — mechanically locked. The difference is one crossing direction. The secure version was documented by mathematician Ian Fieggen in 2002 as part of a 5-year study on knot mechanics. Over 5 billion people tie their shoes the unstable way every day.",
    author: "KnotMechanics", createdAt: 0, likes: 12304, tags: ["shoelace", "knot", "ted", "mechanics"], isShared: true,
  },
];

let liveIdx = 0;
let liveIdCounter = 0;

function nextLiveEntry(): ARLayer {
  const base = LIVE_POOL[liveIdx % LIVE_POOL.length];
  liveIdx++;
  liveIdCounter++;
  return {
    ...base,
    id: `live_runtime_${liveIdCounter}_${Date.now()}`,
    createdAt: Date.now(),
    isNew: true,
    likes: base.likes + Math.floor(Math.random() * 40),
  };
}

// ─── Provider ──────────────────────────────────────────────────────────────────

export function LayersProvider({ children }: { children: React.ReactNode }) {
  const [userLayers, setUserLayers] = useState<ARLayer[]>([]);
  const [liveFeed, setLiveFeed] = useState<ARLayer[]>([]);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setUserLayers(JSON.parse(raw) as ARLayer[]);
        } catch {}
      }
      setLoading(false);
    });
  }, []);

  // Live feed timer — adds a new entry every ~55 seconds
  useEffect(() => {
    // Add first live entry after 8 seconds
    const initial = setTimeout(() => {
      setLiveFeed((prev) => [nextLiveEntry(), ...prev]);
    }, 8000);

    timerRef.current = setInterval(() => {
      setLiveFeed((prev) => {
        const entry = nextLiveEntry();
        // Clear isNew flag on existing entries
        const updated = prev.map((e) => ({ ...e, isNew: false }));
        return [entry, ...updated].slice(0, 40);
      });
    }, LIVE_INTERVAL_MS);

    return () => {
      clearTimeout(initial);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const saveUserLayers = async (layers: ARLayer[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(layers));
  };

  const addLayer = useCallback(async (layer: Omit<ARLayer, "id" | "createdAt" | "likes">) => {
    const newLayer: ARLayer = {
      ...layer,
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      likes: 0,
    };
    setUserLayers((prev) => {
      const updated = [...prev, newLayer];
      saveUserLayers(updated);
      return updated;
    });
  }, []);

  const updateLayer = useCallback(async (id: string, updates: Partial<ARLayer>) => {
    setUserLayers((prev) => {
      const updated = prev.map((l) => (l.id === id ? { ...l, ...updates } : l));
      saveUserLayers(updated);
      return updated;
    });
  }, []);

  const deleteLayer = useCallback(async (id: string) => {
    setUserLayers((prev) => {
      const updated = prev.filter((l) => l.id !== id);
      saveUserLayers(updated);
      return updated;
    });
  }, []);

  const likeLayer = useCallback(async (id: string) => {
    // Like in community entries
    const isCommunity = COMMUNITY_ENTRIES.some((e) => e.id === id);
    const isLive = liveFeed.some((e) => e.id === id);

    if (isLive) {
      setLiveFeed((prev) =>
        prev.map((l) => (l.id === id ? { ...l, likes: l.likes + 1 } : l))
      );
    } else if (!isCommunity) {
      setUserLayers((prev) => {
        const updated = prev.map((l) => (l.id === id ? { ...l, likes: l.likes + 1 } : l));
        saveUserLayers(updated);
        return updated;
      });
    }
  }, [liveFeed]);

  const layers = [...userLayers, ...COMMUNITY_ENTRIES, ...liveFeed];

  const myLayers = userLayers;
  const communityLayers = [
    ...liveFeed,
    ...COMMUNITY_ENTRIES,
  ].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <LayersContext.Provider
      value={{ layers, addLayer, updateLayer, deleteLayer, likeLayer, myLayers, communityLayers, loading }}
    >
      {children}
    </LayersContext.Provider>
  );
}

export function useLayers() {
  const ctx = useContext(LayersContext);
  if (!ctx) throw new Error("useLayers must be used within LayersProvider");
  return ctx;
}
