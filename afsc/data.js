/* Officer Classification Directory (Storm HQ, Det 250): the cards, written by hand from the
   Department of the Air Force Officer Classification Directory (AFOCD),
   31 Oct 2026. The AFOCD wins over any other source (Captain Russell, Dec 2026).

   One entry per card:
     id      key used in links (#pilot) and the wish list
     code    shown on the card (11X, 17S ...)
     name    card title          area   one of AREAS below
     force   "USAF", "USSF" or "Both"
     rotc    "yes" = a job AFROTC cadets compete for at classification
             "nurse" = through the AFROTC nursing program (BSN)
             "later" = earned later in a career, not at commissioning
             "no" = from AFROTC only through a special board or track (educational delay for law, medical or graduate school)
     badge   file in documents/storm-standard/art/ (badge-<name>.webp), or
     icon    a drawn icon (ICONS in index.html) when there is no badge
     blurb   one line on the card (44 characters or fewer)
     plain   two or three plain sentences for the pop-out
     facts   key facts shown as chips: degree (filled from deg when left out),
             clearance, medical, training (all from the AFOCD entry)
     tracks  [code, name] pairs shown inside the card (aircraft, shredouts)
     afocd   AFOCD codes whose full text the pop-out can show (afsc/afocd.js)
     deg     Appendix A degree matrix: {tiers:[{t, rate, req, cip:[...], ex:[...], any}], note}
             cip entries are CIP code prefixes ("14.02" = every 14.02xx program,
             "11" = every 11.xxxx program); ex are prefixes left out; any:true = any degree.
             "none" = the AFOCD sets no degree requirement.
     trackDeg  for a card whose shredouts have their own matrix: {track code: deg}
*/
window.AFSC_AREAS = [
  /* order on the page and in the filter (Captain Russell, 6 Dec 2026) */
  {id:"rated",   name:"Rated",                    tone:"#1d4ed8"},
  {id:"ops",     name:"Operations",               tone:"#0e7490"},
  {id:"sw",      name:"Special Warfare",          tone:"#6b5b2e"},
  {id:"support", name:"Support",                  tone:"#2f7d32"},
  {id:"acq",     name:"Acquisition and Finance",  tone:"#5d3f8c"},
  {id:"log",     name:"Logistics",                tone:"#b45309"},
  {id:"med",     name:"Medical",                  tone:"#be123c"},
  {id:"pro",     name:"Law and Chaplain",         tone:"#475569"},
  {id:"space",   name:"Space Force",              tone:"#334155"},
  {id:"osi",     name:"Special Investigations",   tone:"#7f1d1d"}
];

(function(){
var ANY = {t:3, any:true};
var NONE = "none";
var JOBS = [
/* ---------------- Rated ---------------- */
{id:"pilot", code:"11X", name:"Pilot", area:"rated", force:"USAF", rotc:"yes", badge:"pilot",
 blurb:"Fly Air Force aircraft and lead aircrews.",
 plain:"Pilots fly and command Air Force aircraft on combat, mobility, rescue, training and other missions. You earn your wings at Specialized Undergraduate Pilot Training, then train in the aircraft you are assigned.",
 facts:{clearance:"Top Secret (T5)", medical:"Flying Class I physical", training:"Specialized Undergraduate Pilot Training"},
 tracks:[["11F","Fighter"],["11B","Bomber"],["11M","Mobility (airlift, tanker)"],["11R","Recon, surveillance and EW"],["11S","Special operations"],["11H","Rescue"],["11K","Trainer (instructor)"],["11U","RPA (rated pilots)"],["11E","Experimental test"]],
 afocd:["11T","11F","11B","11M","11R","11S","11H","11K","11U","11E"], deg:NONE,
 degNote:"No degree requirement. A degree in physical sciences, math, administration or management is desirable."},
{id:"cso", code:"12X", name:"Combat Systems Officer", area:"rated", force:"USAF", rotc:"yes", badge:"combat-systems-officer",
 blurb:"Run navigation, weapons and EW in flight.",
 plain:"Combat Systems Officers handle navigation, weapons, sensors and electronic warfare aboard Air Force aircraft, and can command crews. They are rated officers with their own wings.",
 facts:{clearance:"Top Secret (T5)", medical:"Flying Class IA physical", training:"Undergraduate CSO Training"},
 tracks:[["12F","Fighter"],["12B","Bomber"],["12M","Mobility"],["12R","Recon, surveillance and EW"],["12S","Special operations"],["12H","Rescue"],["12K","Trainer (instructor)"],["12U","RPA"],["12G","Generalist"],["12E","Experimental test"]],
 afocd:["12F","12B","12M","12R","12S","12H","12K","12U","12G","12E"], deg:NONE,
 degNote:"No degree requirement. A degree in physical sciences, math, administration or management is desirable."},
{id:"abm", code:"13B", name:"Air Battle Manager", area:"rated", force:"USAF", rotc:"yes", badge:"air-battle-manager",
 blurb:"Direct the air battle from the air or ground.",
 plain:"Air Battle Managers run command and control of air operations: surveillance, weapons control and battle management, aboard aircraft like the E-3 AWACS and E-7 or at ground control centers. It is a rated job.",
 facts:{clearance:"Top Secret (T5)", medical:"Flying Class III physical", training:"Undergraduate ABM Training"},
 tracks:[["B","AWACS"],["S","E-7"],["K","JSTARS"],["C","Fixed battle management C2"],["D","Mobile air control"],["U","Air Liaison Officer"]],
 afocd:["13B"], deg:NONE,
 degNote:"No degree requirement. A degree in physical sciences, math, administration or management is desirable."},
{id:"rpa", code:"18X", name:"RPA Pilot", area:"rated", force:"USAF", rotc:"yes", badge:"remotely-piloted-aircraft",
 blurb:"Fly remotely piloted aircraft like the MQ-9.",
 plain:"RPA Pilots fly remotely piloted aircraft for attack, reconnaissance and special operations missions and command the crews. You train at Undergraduate RPA Training.",
 facts:{clearance:"Top Secret (T5)", medical:"RPA operator medical standards", training:"Undergraduate RPA Training"},
 tracks:[["18A","Attack (MQ-9)"],["18R","Reconnaissance"],["18S","Special operations"],["18G","Generalist"],["18E","Experimental test"]],
 afocd:["18A","18R","18S","18G","18E"], deg:NONE,
 degNote:"No degree requirement. A degree in physical sciences, math, administration or management is desirable."},

/* ---------------- Operations ---------------- */
{id:"13h", code:"13H", name:"Aerospace Physiologist", area:"ops", force:"USAF", rotc:"yes", badge:"badges/operations-support.webp",
 blurb:"Keep aircrew safe in the flight environment.",
 plain:"Aerospace Physiologists train aircrew on the effects of altitude, acceleration and spatial disorientation, run altitude chambers and fly as non-rated aircrew. A GPA of 3.0 or higher is required.",
 facts:{clearance:"Top Secret (T5)", medical:"Flying Class III physical", training:"Aerospace Physiology Officer 101"},
 afocd:["13H"],
 deg:{tiers:[
   {t:1, rate:"over 70%", req:"Mandatory", cip:["30.27","31.05","26","51.00"], label:"Human biology, exercise science or kinesiology, biological sciences, health services"},
   {t:2, rate:"over 30%", req:"Permitted", cip:["26.09","29.04","42.28","30.17","14.2701","30.24","30.25"], label:"Aviation safety, physiology, human factors psychology, behavioral science, systems engineering, cognitive science"}]}},
{id:"13m", code:"13M", name:"Airfield Operations", area:"ops", force:"USAF", rotc:"yes", badge:"badges/airfield-operations.webp",
 blurb:"Run air traffic control and the airfield.",
 plain:"Airfield Operations officers lead air traffic control, airfield management and radar approach control, keeping the runway and airspace safe and running.",
 facts:{medical:"Air traffic control medical standards", training:"Airfield Operations Officer Initial Skills Training"},
 afocd:["13M"],
 deg:{tiers:[
   {t:1, rate:"over 50%", req:"Desirable", cip:["29.0402","49.01"], label:"Air and space operations technology, air transportation"},
   {t:2, rate:"over 30%", req:"Desirable", cip:["52.01","52.02","52.06","52.07","52.11","52.12","52.13","52.14","52.18","52.19","52.20"], label:"Business, management, MIS, marketing, construction management"},
   {t:3, rate:"under 20%", req:"Permitted", any:true}]}},
{id:"13n", code:"13N", name:"Nuclear and Missile Operations", area:"ops", force:"USAF", rotc:"yes", badge:"missile-operations",
 blurb:"Stand alert on America's ICBM force.",
 plain:"Nuclear and Missile Operations officers crew the Minuteman III ICBM launch control centers and lead nuclear operations. You must pass Personnel Reliability Program screening.",
 facts:{clearance:"Top Secret (T5)", medical:"Missile Operator Duty standards", training:"Nuclear and missile combat crew Initial Skills Training"},
 afocd:["13N"],
 deg:{tiers:[{t:1, rate:"100%", req:"Any degree", any:true}]}},
{id:"14f", code:"14F", name:"Information Operations", area:"ops", force:"USAF", rotc:"yes", badge:"badges/information-operations.webp",
 blurb:"Shape what adversaries think and decide.",
 plain:"Information Operations officers plan and integrate operations that influence how adversaries see things and decide, including military deception, OPSEC and influence activities.",
 facts:{clearance:"Top Secret (T5)", training:"Information Operations Professionals Course"},
 afocd:["14F"],
 deg:{tiers:[
   {t:1, rate:"over 70%", req:"Mandatory", cip:["30.17","42.01","42.27","45.11"], label:"Behavioral science, psychology, sociology"},
   {t:2, rate:"under 15%", req:"Desired", cip:["52.14","30.23","30.26","09.0902","09.0903","09.0907"], label:"Marketing, cultural studies, public relations and advertising"},
   {t:3, rate:"under 15%", req:"Permitted", cip:["45.09","45.02","30.25","09.01","28.05","28.06","45.06"], label:"International relations, anthropology, cognitive science, communication, military science, economics"}],
  note:"The 14F career field manager can waive the degree rule with 24 months of information operations experience."}},
{id:"14n", code:"14N", name:"Intelligence", area:"ops", force:"USAF", rotc:"yes", badge:"intelligence",
 blurb:"Analyze threats and target the enemy.",
 plain:"Intelligence officers lead analysis, collection, targeting and the sensing grid, turning information into decisions for commanders and aircrew.",
 facts:{clearance:"Top Secret (T5)", training:"Intelligence Officer Initial Skills Course"},
 afocd:["14N"],
 deg:{tiers:[
   {t:1, rate:"30%", req:"Mandatory", cip:["11","14","27","30.7001","40"], label:"Computer science, engineering, math and statistics, data science, physical sciences"},
   {t:2, rate:"45%", req:"Mandatory", cip:["05","16","22","24","28","29","30.1701","45","54"], label:"Area studies, foreign languages, legal studies, liberal arts, social sciences, history"},
   {t:3, rate:"20%", req:"Desired", cip:["09","13","23","30","35","38","42","43","49.0101","52"], label:"Communication, education, English, psychology, criminal justice, aviation, business"},
   {t:4, rate:"under 5%", req:"Permitted", any:true}]}},
{id:"15a", code:"15A", name:"Operations Analysis and Data Science", area:"ops", force:"USAF", rotc:"yes", badge:"badges/operations-analysis.webp",
 blurb:"Use math and data to answer hard questions.",
 plain:"Operations Analysis officers use operations research, statistics and data science to help commanders make decisions about forces, weapons, tactics and budgets.",
 facts:{training:"Operations Analysis Officer Initial Skills Training"},
 afocd:["15A"],
 deg:{tiers:[
   {t:1, rate:"over 65%", req:"Mandatory", cip:["14.37","30.70","27","30.08","14.35","30.30","11.0102","45.0603","30.39","30.49"], label:"Operations research, data science, math and statistics, industrial engineering, AI, quantitative economics"},
   {t:2, rate:"under 25%", req:"Desirable", cip:["11.07","11.0804","14.27"], label:"Computer science, modeling and simulation, systems engineering"},
   {t:3, rate:"under 10%", req:"Permitted", cip:["14","40.08","26.11","30.71","52.13","45.06"], ex:["14.0102"], label:"Other engineering, physics, biomathematics, data analytics, management science, economics"}]}},
{id:"15w", code:"15W", name:"Weather", area:"ops", force:"USAF", rotc:"yes", badge:"badges/weather.webp",
 blurb:"Forecast weather for air, space and land.",
 plain:"Weather and Environmental Sciences officers forecast weather and space weather for Air Force, Space Force and Army operations and advise commanders on how it affects the mission.",
 facts:{clearance:"Top Secret (T5)", training:"Weather and Environmental Sciences Officer Course"},
 afocd:["15W"],
 deg:{tiers:[
   {t:1, rate:"70% or more", req:"Mandatory", cip:["40.04"], label:"Atmospheric sciences and meteorology"},
   {t:2, rate:"10% or less", req:"Desired", cip:["40.0601","40.0607","40.0605","30.50","30.3501","30.3801","27.0301","27.0303","27.0304","03.0104","45.0601"], label:"Earth science, hydrology, climate science, applied math, environmental science, economics"},
   {t:3, rate:"10% or less", req:"Desired", cip:["52.1304","30.06","11.0102"], label:"Actuarial science, systems science, AI"},
   {t:4, rate:"10% or less", req:"Permitted (waiver)", any:true}],
  note:"Tier 2 and 3 entrants must finish the Basic Meteorology Program within a year. Tier 4 needs an entry waiver before accession."}},
{id:"17d", code:"17D", name:"Warfighter Communications", area:"ops", force:"USAF", rotc:"yes", badge:"cyberspace-operator",
 blurb:"Build and run the networks the fight needs.",
 plain:"Warfighter Communications officers operate, secure and extend the Department of Defense networks and communications that commanders depend on, including PACE plans when systems are degraded.",
 facts:{clearance:"Top Secret (T5)", training:"Undergraduate Cyberspace Warfare Training"},
 tracks:[["W","Warfighter Communications"]],
 afocd:["17D"],
 deg:{tiers:[
   {t:1, rate:"70%", req:"Mandatory", cip:["11","14","15.0303","15.1202","29.0207","30.08","30.16","30.3001","52.12","30.7001","27.0103","27.0303","27.0304"], ex:["11.03","11.06","14.0102"], label:"Computer and information sciences, engineering, cyber, MIS, data science, applied math"},
   {t:2, rate:"20%", req:"Desired", cip:["15.03","15.04","15.08","15.12","15.14","27","40.08","14.37","40.05"], label:"Engineering technologies, math and statistics, physics, chemistry"},
   {t:3, rate:"10%", req:"Permitted", any:true}]}},
{id:"17s", code:"17S", name:"Cyber Effects Operations", area:"ops", force:"USAF", rotc:"yes", badge:"cyberspace-operator",
 blurb:"Attack and defend in cyberspace.",
 plain:"Cyber Effects Operations officers run cyberspace weapon systems and command crews in offensive and defensive cyber operations. Award can require a cyber aptitude assessment and a polygraph.",
 facts:{clearance:"Top Secret (T5)", training:"Undergraduate Cyberspace Warfare Training"},
 tracks:[["A","Offensive Cyberspace Operator"],["B","Defensive Cyberspace Operator"]],
 afocd:["17S"],
 deg:{tiers:[
   {t:1, rate:"85%", req:"Mandatory", cip:["11","14","15.0303","15.1202","29.0207","30.08","30.16","30.3001","52.12","30.7001","27.0103","27.0303","27.0304"], ex:["11.03","11.06","14.0102"], label:"Computer, cyber and information sciences, engineering, MIS, data science, applied math"},
   {t:2, rate:"", req:"Desired", cip:["15.03","15.04","15.08","15.12","15.14","27","40.08","14.37","40.05"], label:"Engineering technologies, math and statistics, physics, chemistry"},
   {t:3, rate:"5%", req:"Permitted", any:true}]}},
/* ---------------- Special Warfare (19Z, one card per shred) ---------------- */
{id:"19za", code:"19ZXA", name:"Special Tactics Officer", area:"sw", force:"USAF", rotc:"yes", badge:"badges/special-warfare.webp",
 blurb:"Lead Special Tactics teams: global access, strike and rescue.",
 plain:"Special Tactics Officers lead small ground teams that open austere airfields and drop zones, control airstrikes and recover personnel, often alongside special operations forces. Selection runs through AFSOC.",
 facts:{clearance:"Top Secret (T5)", medical:"Special Warfare Airman physical", training:"Special Warfare Assessment and Selection, then the Special Tactics Officer Course"},
 afocd:["19Z"], deg:NONE,
 degNote:"No degree requirement. Selection uses aptitude, physical and leadership assessments."},
{id:"19zb", code:"19ZXB", name:"Tactical Air Control Party Officer", area:"sw", force:"USAF", rotc:"yes", badge:"badges/special-warfare.webp",
 blurb:"Bring airpower to the ground fight as a TACP leader.",
 plain:"TACP Officers lead the Airmen who live with Army and joint ground units and call in close air support, integrating joint fires and command and control. Selection runs through ACC.",
 facts:{clearance:"Top Secret (T5)", medical:"Special Warfare Airman physical", training:"Special Warfare Assessment and Selection, then the TACP Officer Apprentice Course"},
 afocd:["19Z"], deg:NONE,
 degNote:"No degree requirement. Selection uses aptitude, physical and leadership assessments."},
{id:"19zc", code:"19ZXC", name:"Combat Rescue Officer", area:"sw", force:"USAF", rotc:"yes", badge:"badges/special-warfare.webp",
 blurb:"Lead Guardian Angel teams that recover isolated personnel.",
 plain:"Combat Rescue Officers lead Guardian Angel teams that locate, recover and bring home isolated personnel, and run combat search and rescue command and control. Training includes combat dive and military freefall. Selection runs through ACC.",
 facts:{clearance:"Top Secret (T5)", medical:"Special Warfare Airman physical", training:"Special Warfare Assessment and Selection, then the Combat Rescue Officer Course"},
 afocd:["19Z"], deg:NONE,
 degNote:"No degree requirement. Selection uses aptitude, physical and leadership assessments."},

/* ---------------- Space Force ---------------- */
{id:"19g", code:"19G", name:"Space Warfare Officer", area:"space", force:"USSF", rotc:"yes", badge:"space-operations",
 blurb:"Lead Guardians in the space domain.",
 plain:"Every new Space Force officer starts as a Space Warfare Officer at the Officer Training Course, then specializes: space operations, intelligence, cyber, engineering or acquisition. Each specialty uses the degree list of its Air Force counterpart.",
 facts:{clearance:"Top Secret (T5)", training:"Officer Training Course (OTC)"},
 tracks:[["S","Space operations"],["I","Military intelligence"],["C","Cyber operations"],["E","Engineering"],["A","Program manager (acquisition)"]],
 afocd:["19G","13S"], deg:"tracks"},

/* ---------------- Logistics ---------------- */
{id:"21a", code:"21A", name:"Aircraft Maintenance", area:"log", force:"USAF", rotc:"yes", badge:"badges/maintenance.webp",
 blurb:"Lead the Airmen who keep aircraft flying.",
 plain:"Aircraft Maintenance officers lead large teams that launch, recover, inspect and repair aircraft and manage fleet health so the flying schedule happens.",
 facts:{training:"AETC Aircraft Maintenance Officer Course"},
 afocd:["21A"],
 deg:{tiers:[
   {t:1, rate:"over 10%", req:"Desirable", cip:["14"], label:"Engineering"},
   {t:2, rate:"over 65%", req:"Desirable", cip:["40","15.1501","52.02","52.0409","52.06","11.01","11.02","11.03","11.04","11.07","11.10","52.12","49.0104","49.0101"], label:"Physical sciences, industrial management, business, computer science, MIS, aviation"},
   {t:3, rate:"over 25%", req:"Permitted", any:true}]}},
{id:"21m", code:"21M", name:"Munitions and Missile Maintenance", area:"log", force:"USAF", rotc:"yes", badge:"missile-maintenance",
 blurb:"Lead nuclear, missile and munitions teams.",
 plain:"Munitions and Missile Maintenance officers lead technicians who build, test and maintain conventional munitions, nuclear weapons and ICBMs, often at the Top Secret level.",
 facts:{clearance:"Top Secret (T5)", medical:"Personnel Reliability Program screening", training:"Munitions and Missile Maintenance Officer Fundamentals"},
 tracks:[["A","Conventional munitions"],["I","ICBM maintenance"],["N","Nuclear weapons"]],
 afocd:["21M"],
 deg:{tiers:[
   {t:1, rate:"over 10%", req:"Desirable", cip:["14"], label:"Engineering (aerospace, nuclear, systems, industrial, electromechanical)"},
   {t:2, rate:"over 20%", req:"Desirable", cip:["11.07","11.01","11.10","27","29.0407","29.0408","40","15.1501","52.02","52.0409","52.06","52.13"], label:"Computer science, math, physical sciences, industrial management, business"},
   {t:3, rate:"over 70%", req:"Permitted", any:true}]}},
{id:"21r", code:"21R", name:"Logistics Readiness", area:"log", force:"USAF", rotc:"yes", badge:"badges/logistics.webp",
 blurb:"Move and supply the force anywhere.",
 plain:"Logistics Readiness officers run supply, transportation, fuels, deployments and logistics planning, getting people and equipment where they need to be.",
 afocd:["21R"],
 deg:{tiers:[
   {t:1, rate:"over 10%", req:"Desirable", cip:["14.25","14.07"], label:"Petroleum or chemical engineering"},
   {t:2, rate:"over 70%", req:"Desirable", cip:["11.01","11.02","11.03","11.04","11.07","11.10","15.1501","45.06","49.0101","52.02","52.03","52.0409","52.06","52.08","52.12"], label:"Computer science, economics, aviation, business, accounting, finance, supply chain, MIS"},
   {t:3, rate:"over 20%", req:"Permitted", any:true}]}},

/* ---------------- Support ---------------- */
{id:"31p", code:"31P", name:"Security Forces", area:"support", force:"USAF", rotc:"yes", badge:"security-police",
 blurb:"Defend bases, people and nuclear assets.",
 plain:"Security Forces officers lead the Airmen who defend installations, protect nuclear weapons and run law enforcement and integrated base defense.",
 facts:{medical:"Color vision and 20/40 corrected vision", training:"Security Forces Basic Officer Course"},
 afocd:["31P"],
 deg:{tiers:[{t:1, rate:"100%", req:"Any degree", any:true}]}},
{id:"32e", code:"32E", name:"Civil Engineer", area:"support", force:"USAF", rotc:"yes", badge:"civil-engineer",
 blurb:"Build, run and defend Air Force bases.",
 plain:"Civil Engineer officers plan, build and maintain base facilities and infrastructure and lead fire protection, EOD and emergency management. Each engineering discipline is its own track with its own degree list.",
 facts:{training:"AFIT Civil Engineer Basic Course"},
 tracks:[["A","Architect"],["C","Civil engineer"],["E","Electrical engineer"],["F","Mechanical engineer"],["G","General engineer"],["I","Industrial engineer"],["J","Environmental engineer"]],
 afocd:["32E"], deg:"tracks"},
{id:"35p", code:"35P", name:"Public Affairs", area:"support", force:"USAF", rotc:"yes", badge:"public-affairs",
 blurb:"Tell the Air Force story.",
 plain:"Public Affairs officers advise commanders on communication, work with the media and community, and lead the Air Force's public messaging. A valid driver's license is required.",
 facts:{clearance:"Secret (T3)", training:"DINFOS Public Affairs Qualification Course"},
 afocd:["35P"],
 deg:{tiers:[
   {t:1, rate:"70% or more", req:"Mandatory", cip:["09"], label:"Communication and journalism"},
   {t:2, rate:"20% or more", req:"Desired", cip:["23.13","42","45.09","45.10","52.14"], label:"Writing, psychology, international relations, political science, marketing"},
   {t:3, rate:"10% or less", req:"Permitted", any:true}]}},
{id:"38f", code:"38F", name:"Force Support", area:"support", force:"USAF", rotc:"yes", badge:"force-support",
 blurb:"Lead personnel, manpower and services.",
 plain:"Force Support officers run personnel, manpower, education, fitness, food, lodging and family programs that take care of Airmen and their families.",
 facts:{training:"Initial Force Support Officer Course"},
 afocd:["38F"],
 deg:{tiers:[
   {t:1, rate:"20%", req:"Desirable", cip:["45.06","14.3701","30.17","30.71","52.0213"], label:"Economics, operations research, data analytics, behavioral science, organizational leadership"},
   {t:2, rate:"over 65%", req:"Desirable", cip:["13","27","42","30.1701","45.0901","52.0304","52.0901","44.04","52.02","52.10","52.14"], label:"Education, math, psychology, business, HR, hospitality, public administration, marketing"},
   {t:3, rate:"under 15%", req:"Permitted", any:true}]}},

/* ---------------- Acquisition and Finance ---------------- */
{id:"62e", code:"62E", name:"Developmental Engineer", area:"acq", force:"USAF", rotc:"yes", badge:"acquisition-and-financial-management",
 blurb:"Design, test and field new weapon systems.",
 plain:"Developmental Engineers plan, design, test and field aircraft, space and weapon systems. Each discipline is its own track with its own degree list.",
 facts:{clearance:"Secret (T3)", training:"Fundamentals of Acquisition Management"},
 tracks:[["A","Aeronautical"],["B","Astronautical"],["C","Computer systems"],["D","Physicist / nuclear"],["E","Electrical / electronic"],["F","Flight test"],["G","Project / general"],["H","Mechanical"],["I","Systems / human factors"],["J","Chemist"],["N","Nuclear"]],
 afocd:["62E"], deg:"tracks"},
{id:"63a", code:"63A", name:"Acquisition Manager", area:"acq", force:"USAF", rotc:"yes", badge:"acquisition-and-financial-management",
 blurb:"Run the programs that buy new systems.",
 plain:"Acquisition Managers lead programs that develop, buy and sustain systems, balancing cost, schedule and performance across engineers, contracting and finance.",
 facts:{training:"Fundamentals of Acquisition Management"},
 afocd:["63A"],
 deg:{tiers:[
   {t:1, rate:"over 20%", req:"Mandatory", cip:["14","40"], label:"Engineering, physical sciences"},
   {t:2, rate:"70% or more", req:"Desired", cip:["11","27","45.06","52"], ex:["52.04"], label:"Computer science, math and statistics, economics, business"},
   {t:3, rate:"10% or more", req:"Permitted", any:true, label:"Any degree with 24 semester hours of business coursework"}]}},
{id:"64p", code:"64P", name:"Contracting", area:"acq", force:"USAF", rotc:"yes", badge:"acquisition-and-financial-management",
 blurb:"Buy what the mission needs, by the rules.",
 plain:"Contracting officers negotiate, award and manage contracts for everything from base services to weapon systems, and can sign for the government.",
 facts:{training:"Mission Ready Contracting Officer course"},
 afocd:["64P"],
 deg:{tiers:[
   {t:1, rate:"over 25%", req:"Desired", cip:["52"], label:"Business, management and marketing"},
   {t:2, rate:"20% or more", req:"Desired", cip:["14","15","26","27","29","40","41"], label:"Engineering, biological and physical sciences, math"},
   {t:3, rate:"", req:"Desired", cip:["28","44","45","54","16","23","05","22","42"], label:"Military science, public administration, social sciences, history, languages, English, legal studies, psychology"},
   {t:4, rate:"30% or less", req:"Permitted", any:true}]}},
{id:"65f", code:"65F", name:"Financial Management", area:"acq", force:"USAF", rotc:"yes", badge:"acquisition-and-financial-management",
 blurb:"Manage budgets, pay and cost analysis.",
 plain:"Financial Management officers build and execute budgets, run financial services and pay, and do cost analysis so commanders know what things really cost. Cost Analysis (65W) uses the same degree list.",
 facts:{training:"Basic Financial Management Officer course"},
 afocd:["65F","65W"],
 deg:{tiers:[
   {t:1, rate:"over 40%", req:"Desired", cip:["45.06","52.03","52.06","52.13","52.08"], label:"Economics, accounting, finance, management science"},
   {t:2, rate:"over 30%", req:"Desired", cip:["27","52","14"], label:"Math and statistics, business, engineering"},
   {t:3, rate:"under 30%", req:"Permitted", any:true}]}},

/* ---------------- Special Investigations ---------------- */
{id:"71s", code:"71S", name:"Special Investigations (OSI)", area:"osi", force:"USAF", rotc:"yes", badge:"badges/osi.webp",
 blurb:"Investigate crime, fraud and espionage.",
 plain:"OSI special agents investigate felony crimes, fraud and cyber crime and run counterintelligence against foreign threats. Entry needs a favorable interview with an AFOSI detachment commander.",
 facts:{clearance:"Top Secret (T5)", training:"Special Investigations Academy"},
 afocd:["71S"],
 deg:{tiers:[
   {t:1, rate:"over 20%", req:"Desirable", cip:["43.01","45.0401"], label:"Criminal justice, criminology"},
   {t:2, rate:"over 40%", req:"Desirable", cip:["30.1701","42.2707","42.2812","45.10","29.0207","14.09","15.1202","11.0701","05","16","54"], label:"Behavioral science, forensic psychology, political science, cyber, computer science, area studies, languages, history"},
   {t:3, rate:"", req:"Desirable", cip:["44.0401","52.0201","52.03","22.0101","22.00"], label:"Public administration, business, accounting, law"},
   {t:4, rate:"over 25%", req:"Desirable", any:true}]}},

/* ---------------- Later in a career ---------------- */
{id:"astronaut", code:"13A", name:"Astronaut", area:"ops", force:"USAF", rotc:"later", badge:"astronaut",
 blurb:"Selected by NASA later in a career.",
 plain:"Astronauts are Air Force officers selected for NASA astronaut candidate training. It is not a commissioning job: officers apply later, usually as pilots, engineers or scientists.",
 facts:{training:"NASA Astronaut Candidate Training"},
 afocd:["13A"], deg:NONE,
 degNote:"A degree in engineering, physical science, life science or math is mandatory."},

/* ---------------- Medical (mostly special boards or tracks) ---------------- */
{id:"nurse", code:"46X", name:"Nurse", area:"med", force:"USAF", rotc:"nurse", badge:"badges/nurse.webp",
 blurb:"Care for patients in clinics and in flight.",
 plain:"Nurse Corps officers provide nursing care in Air Force medical facilities and in flight. AFROTC nursing cadets earn a BSN and commission as clinical nurses (46N).",
 facts:{training:"Nurse Transition Program"},
 tracks:[["46N","Clinical nurse"],["46F","Flight nurse"],["46P","Mental health nurse"],["46S","Operating room nurse"],["46Y","Advanced practice (APRN)"],["46A","Nursing administrator"]],
 afocd:["46N","46F","46P","46S","46Y","46A"], deg:"bsn"},
{id:"43e", code:"43E", name:"Bioenvironmental Engineer", area:"med", force:"USAF", rotc:"yes", badge:"badges/biomedical-sciences.webp",
 blurb:"Protect Airmen from health hazards.",
 plain:"Bioenvironmental Engineers find and control occupational and environmental health hazards: radiation, chemicals, noise, air and water quality. They are part of the Biomedical Sciences Corps.",
 facts:{training:"Bioenvironmental Engineering Officer Course"},
 afocd:["43E"],
 deg:{tiers:[
   {t:1, rate:"over 50%", req:"Desired", cip:["14.05","14.07","14.08","14.12","14.1401","14.23","14.4301","14.4401","14.4501","40.0509","51.2205"], label:"Biomedical, chemical, civil, environmental, nuclear or biological engineering, engineering physics"},
   {t:2, rate:"25%", req:"Desired", cip:["03.0104","15.0701","26.1006","51.2202","51.2206","51.2208"], label:"Environmental science, occupational safety, toxicology, environmental health"},
   {t:3, rate:"15%", req:"Desired", cip:["26.01","40.05","40.08"], label:"Biology, chemistry, physics"},
   {t:4, rate:"10%", req:"Permitted", cip:["14"], label:"Any engineering degree"}]}},
{id:"physician", code:"44X", name:"Physician", area:"med", force:"USAF", rotc:"no", badge:"badges/physician.webp",
 blurb:"Doctors in every specialty, after med school.",
 plain:"Air Force physicians practice in every specialty after medical school, usually through the Health Professions Scholarship Program or USUHS. Cadets headed to medical school can ask cadre about a medical school delay.",
 tracks:[["44F","Family medicine"],["44E","Emergency medicine"],["44M","Internal medicine"],["44K","Pediatrics"],["45S","Surgery"],["45B","Orthopaedic surgery"],["45A","Anesthesiology"],["44P","Psychiatry"],["44R","Radiology"],["45G","OB/GYN"]],
 afocd:["44F","44E","44M","44K","45S","45B","45A","44P","44R","45G"], deg:"pro", degNote:"Doctor of Medicine (MD) or Osteopathic Medicine (DO)."},
{id:"flightdoc", code:"48X", name:"Flight Surgeon", area:"med", force:"USAF", rotc:"no", badge:"flight-surgeon",
 blurb:"Physicians who care for aircrew.",
 plain:"Flight Surgeons are physicians who care for aircrew and their families, fly with units and run aerospace medicine programs.",
 tracks:[["48G","General Medical Officer, flight surgeon"],["48R","Residency trained flight surgeon"],["48A","Aerospace medicine specialist"],["48V","Pilot-physician"]],
 afocd:["48G","48R","48A","48V"], deg:"pro", degNote:"Doctor of Medicine (MD) or Osteopathic Medicine (DO)."},
{id:"dentist", code:"47X", name:"Dentist", area:"med", force:"USAF", rotc:"no", badge:"badges/dental.webp",
 blurb:"Dental care for Airmen and Guardians.",
 plain:"Air Force dentists provide general and specialty dental care. Most come through the Health Professions Scholarship Program or direct commission after dental school.",
 tracks:[["47G","Dentist"],["47S","Oral and maxillofacial surgeon"],["47B","Orthodontist"],["47E","Endodontist"],["47P","Prosthodontist"]],
 afocd:["47G","47S","47B","47E","47P"], deg:"pro", degNote:"Doctor of Dental Surgery (DDS) or Dental Medicine (DMD)."},
{id:"biomed", code:"42X", name:"Biomedical Clinician", area:"med", force:"USAF", rotc:"no", badge:"badges/biomedical-sciences.webp",
 blurb:"PAs, therapists, psychologists and more.",
 plain:"Biomedical Clinicians are licensed providers: physician assistants, physical and occupational therapists, optometrists, psychologists, social workers, audiologists and podiatrists.",
 tracks:[["42G","Physician assistant"],["42B","Physical therapist"],["42T","Occupational therapist"],["42E","Optometrist"],["42P","Clinical psychologist"],["42S","Clinical social worker"],["42N","Audiologist"],["42F","Podiatric surgeon"]],
 afocd:["42G","42B","42T","42E","42P","42S","42N","42F"], deg:"pro", degNote:"A graduate or doctoral degree and license in the specialty."},
{id:"biosci", code:"43X", name:"Biomedical Specialist", area:"med", force:"USAF", rotc:"no", badge:"badges/biomedical-sciences.webp",
 blurb:"Pharmacists, dietitians, lab and public health.",
 plain:"Biomedical Specialists include pharmacists, dietitians, public health officers, laboratory officers and biomedical scientists.",
 tracks:[["43P","Pharmacist"],["43D","Dietitian"],["43H","Public health officer"],["43T","Biomedical laboratory"],["43B","Biomedical scientist"]],
 afocd:["43P","43D","43H","43T","43B"], deg:"pro", degNote:"A degree and license or certification in the specialty."},
{id:"41a", code:"41A", name:"Healthcare Administrator", area:"med", force:"USAF", rotc:"no", badge:"badges/medical-service.webp",
 blurb:"Run the business side of military medicine.",
 plain:"Healthcare Administrators run medical logistics, readiness, resources and patient administration in Air Force medical units. Entry needs a graduate degree in one of the listed fields.",
 afocd:["41A"], deg:"pro", degNote:"A graduate degree in a listed field (for example business, health administration, public health, data science)."},

/* ---------------- Law and Chaplain ---------------- */
{id:"51j", code:"51J", name:"Judge Advocate", area:"pro", force:"USAF", rotc:"no", badge:"judge-advocate",
 blurb:"Air Force lawyers, after law school.",
 plain:"Judge Advocates are Air Force lawyers: prosecutors, defense counsel and legal advisors to commanders. Cadets can ask cadre about an educational delay for law school or the Funded Legal Education Program later.",
 afocd:["51J"], deg:"pro", degNote:"A law degree (JD) and admission to a state bar."},
{id:"52r", code:"52R", name:"Chaplain", area:"pro", force:"USAF", rotc:"no", badge:"badges/chaplain.webp",
 blurb:"Care for the spiritual needs of Airmen.",
 plain:"Chaplains provide religious support and spiritual care, advise commanders on religious matters and protect the free exercise of religion for every Airman and Guardian.",
 afocd:["52R"], deg:"pro", degNote:"A graduate theological degree and endorsement from a religious organization."}
];

/* degree matrices for cards whose tracks each have their own (32E, 62E, 19G) */
var TRACK_DEG = {
  "32e": {
    A:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["04.02","14.0401"], label:"Architecture or architectural engineering"}]},
    C:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.08"], label:"Civil engineering"}]},
    E:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.10","14.4701"], label:"Electrical or electrical and computer engineering"}]},
    F:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.1901"], label:"Mechanical engineering"}]},
    G:{tiers:[
      {t:1, rate:"80% or more", req:"Mandatory", cip:["14.0401","14.08","14.10","14.4701","14.1401","14.1901","14.3301","14.3501"], label:"Architectural, civil, electrical, environmental, mechanical, construction or industrial engineering"},
      {t:2, rate:"20% or less", req:"Desired", cip:["14.05","14.0701","14.25","14.02","52.20","15.1001"], label:"Biomedical, chemical, petroleum or aerospace engineering, construction management or science"}]},
    I:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.3501"], label:"Industrial engineering"}]},
    J:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.1401"], label:"Environmental engineering"}]}
  },
  "62e": {
    A:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.02"], label:"Aerospace engineering, aeronautical concentration"}]},
    B:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.02"], label:"Aerospace engineering, astronautical concentration"}]},
    C:{tiers:[{t:1, rate:"over 80%", req:"Mandatory", cip:["14.09","11.01"], label:"Computer engineering, computer and information systems"},
              {t:2, rate:"20% or less", req:"Desired", cip:["11.0701"], label:"Computer science"}]},
    D:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.12","14.23","40.02","40.08"], label:"Engineering physics, nuclear engineering, astronomy, physics"}]},
    E:{tiers:[{t:1, rate:"80%", req:"Mandatory", cip:["14.10","14.47","14.09"], label:"Electrical, electrical and computer, or computer engineering"},
              {t:2, rate:"10%", req:"Desired", cip:["14.0201","14.0202","14.4101","14.1901","14.1201","40.0810","27.0301","14.0101","14.0103"], label:"Aerospace, electromechanical, mechanical, engineering physics, applied math, general engineering"},
              {t:3, rate:"10%", req:"Permitted", cip:["40.0404","40.0801","27.0101","27.0503","14.1301","14.2701","40.1101","27.0304","14.1101"], label:"Meteorology, physics, math, engineering science, systems engineering"}]},
    F:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14","27","40"], ex:["14.0102"], label:"Engineering, math and statistics, physical science"}]},
    G:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14","40"], ex:["14.0102","14.37"], label:"Engineering, physical science"}]},
    H:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.19"], label:"Mechanical engineering"}]},
    I:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.27","14.35"], label:"Systems or industrial engineering, human factors emphasis"}]},
    J:{tiers:[{t:1, rate:"over 60%", req:"Mandatory", cip:["14.07","26.0202","26.0205","40.05"], label:"Chemical engineering, biochemistry, chemistry"},
              {t:2, rate:"30% or more", req:"Desired", cip:["14.0601","14.1801","14.3201","14.4301","14.4401","26.0210","26.0299","40.10"], label:"Materials, polymer, biochemical engineering, materials science"},
              {t:3, rate:"10% or less", req:"Permitted", cip:["14.0501","14.2001","14.2501","14.4501"], label:"Biomedical, metallurgical, petroleum or biological engineering"}]},
    N:{tiers:[{t:1, rate:"100%", req:"Mandatory", cip:["14.23","40.0202","40.0802","40.0804","40.0805","40.0806","40.0506","40.0508","40.0599"], label:"Nuclear engineering, nuclear and particle physics, physical and nuclear chemistry"}]}
  }
};
/* 19G specialties use the Air Force matrices named in the AFOCD 19G entry */
function degOf(id){ return JOBS.filter(function(j){return j.id===id;})[0].deg; }
TRACK_DEG["19g"] = {
  S:{tiers:[
    {t:1, rate:"25% or more", req:"Mandatory", cip:["14.02","14.10","14.19","14.27","27","29.0305","40.02"], label:"Aerospace, electrical, mechanical or systems engineering, math, space systems, astronomy"},
    {t:2, rate:"25% or more", req:"Desired", cip:["11.01","11.02","11.04","11.05","11.07","11.08","11.09","11.10","14.0101","14.04","14.06","14.07","14.08","14.09","14.11","14.12","14.13","14.14","14.18","14.20","14.23","14.32","14.35","14.36","14.37","14.38","14.39","14.41","14.42","14.44","29.0203","29.0204","29.0205","29.0207","29.0301","29.0302","29.0304","30.06","30.08","30.30","40.08"], label:"Computer science, other engineering, cyber and military technologies, physics"},
    {t:3, rate:"50% or less", req:"Permitted", any:true}], note:"From the 13S Space Operations matrix. Color vision testing with the Cone Contrast Test is required."},
  I:degOf("14n"), C:degOf("17s"), A:degOf("63a"),
  E:{tiers:[{t:1, rate:"", req:"Mandatory", cip:["14"], ex:["14.0102"], label:"An engineering degree (see the 62E matrix)"}]}
};
JOBS.forEach(function(j){ if (TRACK_DEG[j.id]) j.trackDeg = TRACK_DEG[j.id]; });

/* majors for the "My major" picker: [name, CIP code (2020 CIP), [other CIP codes it also counts as]].
   Matching is by prefix against the matrices above; a major takes its best tier over all its codes.
   Schools report different CIP codes for the same major, so when unsure a major lists more codes
   (Captain Russell, 9 Dec 2026: lean toward letting more degrees match). Engineering technology
   majors also count as Engineering, General (14.0101), after a cadet's feedback that Industrial
   Technology is a general engineering degree for 62E Project/General. The pick is stored by name. */
window.AFSC_MAJORS = [
  ["Accounting","52.0301"],["Advertising","09.0903"],["Aerospace Engineering","14.0201"],
  ["Agricultural Business","01.0102",["52.0201"]],["Agricultural Engineering","14.0301"],["Animal Science","01.0901"],
  ["Anthropology","45.0201"],["Applied Mathematics","27.0301"],["Architecture","04.0201"],
  ["Astronomy and Astrophysics","40.0201"],["Aviation","49.0101",["49.0104"]],["Biochemistry","26.0202"],
  ["Biology","26.0101"],["Biomedical Engineering","14.0501"],["Biological Systems Engineering","14.4501"],
  ["Business Administration","52.0201"],["Chemical Engineering","14.0701"],["Chemistry","40.0501"],
  ["Civil Engineering","14.0801"],["Communication Studies","09.0101"],["Computer Engineering","14.0901"],
  ["Computer Science","11.0701"],["Construction Engineering","14.3301"],
  ["Construction Management","52.2001",["15.1001"]],["Criminal Justice","43.0104",["43.0103"]],
  ["Criminology","45.0401"],["Cyber Security Engineering","14.0901",["11.1003"]],
  ["Cybersecurity","11.1003",["43.0403"]],["Data Analytics","30.7101"],["Data Science","30.7001"],
  ["Dietetics","51.3101"],["Economics","45.0601",["52.0601"]],["Education","13.0101"],
  ["Electrical Engineering","14.1001"],["Electrical Engineering Technology","15.0303",["14.0101"]],
  ["Engineering Physics","14.1201"],["English","23.0101"],["Environmental Engineering","14.1401"],
  ["Environmental Science","03.0104"],["Exercise Science / Kinesiology","31.0505"],["Finance","52.0801"],
  ["Foreign Language","16.0101"],["Genetics","26.0801"],["Geology / Earth Science","40.0601"],
  ["Graphic Design","50.0409"],["History","54.0101"],["Hospitality Management","52.0901"],
  ["Human Resources","52.1001"],["Industrial Engineering","14.3501"],
  ["Industrial Technology","15.0612",["15.1501","14.0101"]],["Information Systems (MIS)","52.1201"],
  ["Information Technology","11.0103"],["International Studies / Relations","45.0901"],["Journalism","09.0401"],
  ["Liberal Studies","24.0101"],["Management","52.0201"],["Manufacturing Engineering","14.3601"],
  ["Marketing","52.1401"],["Materials Engineering","14.1801"],["Mathematics","27.0101"],
  ["Mechanical Engineering","14.1901"],["Mechanical Engineering Technology","15.0805",["14.0101"]],
  ["Meteorology","40.0404"],["Microbiology","26.0502"],["Music","50.0901"],["Nuclear Engineering","14.2301"],
  ["Nursing (BSN)","51.3801"],["Philosophy","38.0101"],["Physics","40.0801"],["Political Science","45.1001"],
  ["Psychology","42.0101"],["Public Health","51.2201"],["Public Relations","09.0902"],["Religious Studies","38.0201"],
  ["Sociology","45.1101"],["Software Engineering","14.0903"],["Statistics","27.0501"],
  ["Supply Chain Management","52.0203"],["Systems Engineering","14.2701"]
];
window.AFSC_JOBS = JOBS;
})();

/* Where each career's first training happens (Captain Russell, 6 Dec 2026: show the base on the pop-out).
   From AETC, AFIT, Space Force and base public sites, Dec 2026. Bases can move: check with cadre. */
window.AFSC_BASES = {
  "pilot":"Initial Flight Training at Pueblo, CO, then pilot training at Columbus AFB, MS; Laughlin AFB, TX; Vance AFB, OK; or Sheppard AFB, TX (ENJJPT)",
  "cso":"Initial Flight Training at Pueblo, CO, then NAS Pensacola, FL",
  "abm":"Tyndall AFB, FL",
  "rpa":"Initial Flight Training at Pueblo, CO, then JBSA-Randolph, TX",
  "13h":"Wright-Patterson AFB, OH (USAF School of Aerospace Medicine)",
  "13m":"Keesler AFB, MS",
  "13n":"Vandenberg SFB, CA",
  "14f":"Hurlburt Field, FL",
  "14n":"Goodfellow AFB, TX",
  "15w":"Keesler AFB, MS (about 10 weeks)",
  "17d":"Keesler AFB, MS",
  "17s":"Keesler AFB, MS",
  "19za":"Selection at JBSA-Lackland, TX, then the Special Tactics pipeline (Special Tactics Officer Course at Hurlburt Field, FL)",
  "19zb":"Selection and the TACP Officer Apprentice Course at JBSA-Lackland, TX",
  "19zc":"Selection at JBSA-Lackland, TX, then the Combat Rescue Officer Course at Kirtland AFB, NM",
  "19g":"Peterson SFB, CO",
  "21a":"Sheppard AFB, TX",
  "21m":"Sheppard AFB, TX",
  "21r":"Sheppard AFB, TX",
  "31p":"JBSA-Lackland, TX",
  "32e":"Wright-Patterson AFB, OH (AFIT)",
  "35p":"Fort Meade, MD (Defense Information School)",
  "38f":"Keesler AFB, MS",
  "62e":"Wright-Patterson AFB, OH (AFIT)",
  "63a":"Wright-Patterson AFB, OH (AFIT)",
  "64p":"Wright-Patterson AFB, OH (AFIT)",
  "65f":"Keesler AFB, MS",
  "71s":"Federal Law Enforcement Training Centers, Glynco, GA",
  "astronaut":"NASA Johnson Space Center, Houston, TX",
  "nurse":"Commissioned Officer Training at Maxwell AFB, AL, then the Nurse Transition Program at an Air Force hospital",
  "43e":"Wright-Patterson AFB, OH (USAF School of Aerospace Medicine)",
  "physician":"Commissioned Officer Training at Maxwell AFB, AL, then residency",
  "flightdoc":"Wright-Patterson AFB, OH (USAF School of Aerospace Medicine)",
  "dentist":"Commissioned Officer Training at Maxwell AFB, AL, then your first dental clinic",
  "biomed":"Commissioned Officer Training at Maxwell AFB, AL",
  "biosci":"Commissioned Officer Training at Maxwell AFB, AL",
  "41a":"Commissioned Officer Training at Maxwell AFB, AL",
  "51j":"Commissioned Officer Training, then the JAG School, both at Maxwell AFB, AL",
  "52r":"Commissioned Officer Training, then the Chaplain Corps College, both at Maxwell AFB, AL"
};

/* Career field size: USAF active duty officers holding the AFSC (all its codes for a family card),
   30 Sep 2025, from the Air & Space Forces Magazine 2026 USAF & USSF Almanac (AFPC data).
   19G counts every USSF officer (4,649), since every Guardian officer enters as 19G.
   [count, note]; the three 19Z shreds share one count, so their size is set by hand. */
window.AFSC_SIZE = {
  pilot:[10525,"all 11X pilot codes"], cso:[2604,"all 12X CSO codes"], abm:[1200], rpa:[2278,"all 18X RPA codes"],
  "13h":[96], "13m":[280], "13n":[1309], "14f":[152], "14n":[3068], "15a":[505], "15w":[407],
  "17d":[1873,"17D and 17W"], "17s":[737,"17S and 17Y"],
  "19za":[520,"across all three 19Z shreds","small"], "19zb":[520,"across all three 19Z shreds","small"], "19zc":[520,"across all three 19Z shreds","small"],
  "19g":[4649,"every Space Force officer"],
  "21a":[1177], "21m":[302], "21r":[1241], "31p":[603], "32e":[797], "35p":[320], "38f":[1273],
  "62e":[1540], "63a":[1895], "64p":[772], "65f":[553,"65F and 65W"], "71s":[380], astronaut:[4],
  nurse:[3095,"all 46X nurse codes"], "43e":[237], physician:[3246,"all 44X and 45X physician codes"], flightdoc:[437,"all 48X codes"],
  dentist:[828,"all 47X dental codes"], biomed:[1368,"all 42X codes"], biosci:[651,"43B, 43D, 43H, 43P and 43T"], "41a":[979],
  "51j":[1256], "52r":[601]
};
window.AFSC_SIZE_TOTAL = 59681; /* USAF active duty officers in the same table */

/* Active duty service commitment, DAFMAN 36-2139 (1 Jul 2025), Table A2.1 and A2.2.
   AFROTC commissioning is 4 years (rule 2). Rated commitments start when you earn your wings or rating
   (para 3.3.2.9): pilot 10 years (rule 10), CSO 6 (rule 11), ABM 6 (rule 12), RPA 6 (rule 13).
   Special warfare initial training 6 years (rule 24, CRO, ALO/TACP, STO). Law school and medical routes
   add time (rule 35 educational delay, rule 34 FLEP, Table A2.2 HPSP). [bucket, text] */
window.AFSC_ADSC = {
  pilot:["10","10 years after you earn your wings"], cso:["6","6 years after you earn your wings"],
  abm:["6","6 years after you finish ABM training"], rpa:["6","6 years after you finish RPA training"],
  "19za":["6","6 years after initial training"], "19zb":["6","6 years after initial training"], "19zc":["6","6 years after initial training"],
  "51j":["var","Set by your route: an educational delay for law school adds 2 months for each month of delay"],
  physician:["var","Set by your route: medical school (HPSP or an educational delay) adds years"],
  flightdoc:["var","Set by your route: medical school (HPSP or an educational delay) adds years"],
  dentist:["var","Set by your route: dental school (HPSP or an educational delay) adds years"],
  biomed:["var","Set by your route: graduate school (HPSP or an educational delay) adds years"],
  biosci:["var","Set by your route: graduate school (HPSP or an educational delay) can add years"],
  "52r":["var","Set by your route: seminary on an educational delay adds time"],
  astronaut:["var","Set by your first career field"]
};

/* AFROTC slots a year: a rough estimate of new AFROTC officers a year in each career field, rounded
   (under 20 to the nearest 5, under 200 to the nearest 10, else the nearest 50). [number, note];
   0 = a separate board or track (medical, law, chaplain, Space Force, astronaut).
   Cards that share one line share its number (17D/17S, the three 19Z shreds). */
window.AFSC_SLOTS = {
  pilot:[500], cso:[120], abm:[60], rpa:[70],
  "13h":[5], "13m":[10], "13n":[100], "14f":[5], "14n":[120], "15a":[30], "15w":[15],
  "17d":[120,"across 17D and 17S"], "17s":[120,"across 17D and 17S"],
  "19za":[30,"across all three 19Z shreds"], "19zb":[30,"across all three 19Z shreds"], "19zc":[30,"across all three 19Z shreds"],
  "21a":[50], "21m":[10], "21r":[40], "31p":[20], "32e":[40], "35p":[10], "38f":[30],
  "62e":[80], "63a":[100], "64p":[20], "65f":[15], "71s":[15],
  "19g":[0], astronaut:[0], nurse:[0], "43e":[0], physician:[0], flightdoc:[0],
  dentist:[0], biomed:[0], biosci:[0], "41a":[0], "51j":[0], "52r":[0]
};
