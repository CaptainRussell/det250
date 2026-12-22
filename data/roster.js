/* Storm HQ (Det 250): the detachment roster. ONE list used by the Org Chart,
   the instructor tools' preset groups, Peer Feedback code slips and (later) the admin page.
   The block between the braces is plain JSON so the admin page can rewrite it.

   people   : photo key -> [last name, first name, class, extras]. Class is AS100, AS200, AS250,
              AS300, AS400, AS500, Graybeard or Cadre. Optional extras: {"mi": middle initial,
              "as": AS700 or AS800 for a Graybeard}. Photos: org-chart/photos/<key>.jpg (240 px)
              and whos-that-cadet/photos/<key>.jpg (larger); initials show if missing.
   seats    : one row per position on the POC chart.
              id, des (designator), title, poc: [person key, rank], parent (seat id it reports to)
              flip: person key during Flip Week (leave out to hide the seat in Flip Week)
              flipDes / flipTitle: only if the seat is labeled differently during Flip Week
              dir: A-staff directorate (A1...A9); cadre: true for cadre seats
   flights  : flight members in training (GMC, plus a POC cadet training with a BCL flight, e.g.
              C/Tu in Foxtrot, Captain Russell, 22 Dec 2026), keyed by the flight's FLT/CC seat id (Fall 2026: afl..dfl;
              Spring 2027: bc-a, bc-b (BC squadron), bcl-e, bcl-f (BCL squadron))
   flightsPoc: POC flight members, same keys (the FLT/CC and FTO come from their seats).
              Spring 2027: Echo and Foxtrot from the BCL flight roster (10 Dec 2026); Alpha and
              Bravo split evenly by class (11 Dec 2026); BCL SQ/CC listed in Echo for attendance.
   flightNames: seat id -> flight name (Alpha, Bravo, Echo, Foxtrot). Without it the name is
              taken from the key (afl = Alpha ...).
   mentors  : seat id -> the flight's cadre Flight Mentor (Captain Russell, 10 Dec 2026). Mentors
              show on the org chart and have no attendance requirement.
   pending  : what is not confirmed yet, shown with a Pending tag on the org chart and in
              Attendance: mentors true = every Flight Mentor; flights = flights whose member
              lists are not final (Captain Russell, 11 Dec 2026: BCL staff and flights confirmed).
   former   : cadets who left the program (dropped, or commissioned), moved here from people
              (Captain Russell, 17 Dec 2026). Same entry as people plus "left" (the date) in the
              extras, and "reason" when it isn't a drop (Commissioned). Nothing that grants
              access reads this list: sign-in, Know Your Wing, the
              flights, Attendance, Storm Spaces and the class games read only people. The Cadre
              Dashboard reads it so their past peer feedback stays in front of the commander, and
              the frozen org charts keep their own copy in data/org-archive/. Keep their photos. */
window.D250_ROSTER = {
"term": "Spring 2027",
"people": {
  "CerfogliCeliaA": ["Cerfogli","Celia","AS400",{"mi":"A."}],
  "LuhringBlayneD": ["Luhring","Blayne","AS400",{"mi":"D."}],
  "AltTyceW": ["Alt","Tyce","AS400",{"mi":"W."}],
  "HymanNathanT": ["Hyman","Nathan","AS400",{"mi":"T."}],
  "KingeryAlexL": ["Kingery","Alex","Graybeard",{"mi":"L.","as":"AS800"}],
  "HelleNicolasD": ["Helle","Nicolas","AS300",{"mi":"D."}],
  "BourekAkrynJ": ["Bourek","Akryn","AS300",{"mi":"J."}],
  "BarszczCadenN": ["Barszcz","Caden","AS300",{"mi":"N."}],
  "MarschangAllissaA": ["Marschang","Allissa","AS300",{"mi":"A."}],
  "GrossDylanG": ["Gross","Dylan","AS400",{"mi":"G."}],
  "JalodiaAnika": ["Jalodia","Anika","AS300"],
  "DavilaJoaquinD": ["Davila","Joaquin","AS300",{"mi":"D."}],
  "AshbackerMiloK": ["Ashbacker","Milo","AS300",{"mi":"K."}],
  "BienfangMitchell": ["Bienfang","Mitchell","AS400"],
  "AlbertJosephI": ["Albert","Joseph","AS400",{"mi":"I."}],
  "BradleeColinR": ["Bradlee","Colin","AS300",{"mi":"R."}],
  "SalasAlfredoE": ["Salas","Alfredo","AS400",{"mi":"E."}],
  "HumistonVictoriaR": ["Humiston","Victoria","AS300",{"mi":"R."}],
  "CurtisRobertT": ["Curtis","Robert","AS300",{"mi":"T."}],
  "TuMicahJ": ["Tu","Micah","AS300",{"mi":"J."}],
  "GaulStephenJ": ["Gaul","Stephen","AS300",{"mi":"J."}],
  "CoulthardNikalo": ["Coulthard","Nikalo","AS300"],
  "CooperTylerL": ["Cooper","Tyler","AS300",{"mi":"L."}],
  "HaderAshtenM": ["Hader","Ashten","AS300",{"mi":"M."}],
  "CollierJonathanG": ["Collier","Jonathan","AS300",{"mi":"G."}],
  "ChienJohnJ": ["Chien","John","AS400",{"mi":"J."}],
  "EdwardsonClaytonM": ["Edwardson","Clayton","AS400",{"mi":"M."}],
  "DavisMartiG": ["Davis","Marti","AS300",{"mi":"G."}],
  "VanDevanderDonC": ["Van Devander","Don","AS300",{"mi":"C."}],
  "BradyLoraleiD": ["Brady","Loralei","AS500",{"mi":"D."}],
  "EstesIsellaM": ["Estes","Isella","AS500",{"mi":"M."}],
  "MartinezToddM": ["Martinez","Todd","AS500",{"mi":"M."}],
  "CondonMatzkeIsabella": ["Condon-Matzke","Isabella","AS500"],
  "ReidElijahB": ["Reid","Elijah","AS250",{"mi":"B."}],
  "HemauerJulia": ["Hemauer","Julia","AS200"],
  "SandersonWyattE": ["Sanderson","Wyatt","AS200",{"mi":"E."}],
  "FennelHarperR": ["Fennel","Harper","AS200",{"mi":"R."}],
  "MuellerCyR": ["Mueller","Cy","AS200",{"mi":"R."}],
  "BuddeCashJ": ["Budde","Cash","AS200",{"mi":"J."}],
  "JordanCooperS": ["Jordan","Cooper","AS200",{"mi":"S."}],
  "StatesEricD": ["States","Eric","AS200",{"mi":"D."}],
  "WheelerAndrewT": ["Wheeler","Andrew","AS100",{"mi":"T."}],
  "GeorgeWilliamD": ["George","William","AS100",{"mi":"D."}],
  "RuehleMayIsaiahH": ["Ruehle-May","Isaiah","AS100",{"mi":"H."}],
  "GardnerLaceyI": ["Gardner","Lacey","AS100",{"mi":"I."}],
  "PeterJulia": ["Peter","Julia","AS250"],
  "CallTysonD": ["Call","Tyson","AS250",{"mi":"D."}],
  "JonsErickL": ["Jons","Erick","AS200",{"mi":"L."}],
  "WentholdAddisonE": ["Wenthold","Addison","AS200",{"mi":"E."}],
  "TjadenAndrewJ": ["Tjaden","Andrew","AS200",{"mi":"J."}],
  "McJannetMiloG": ["McJannet","Milo","AS100",{"mi":"G."}],
  "BennettLiamB": ["Bennett","Liam","AS200",{"mi":"B."}],
  "SheldonElijahD": ["Sheldon","Elijah","AS100",{"mi":"D."}],
  "SchnuteIanW": ["Schnute","Ian","AS200",{"mi":"W."}],
  "NelsenOliverU": ["Nelsen","Oliver","AS100",{"mi":"U."}],
  "UtterbackChristopherD": ["Utterback","Christopher","AS250",{"mi":"D."}],
  "MorenoRyanA": ["Moreno","Ryan","AS200",{"mi":"A."}],
  "KasparekCamdenL": ["Kasparek","Camden","AS200",{"mi":"L."}],
  "RamseyKyleT": ["Ramsey","Kyle","AS200",{"mi":"T."}],
  "PetersonMadelineM": ["Peterson","Madeline","AS100",{"mi":"M."}],
  "BendingerMatthewS": ["Bendinger","Matthew","AS200",{"mi":"S."}],
  "McNamaraZacharyA": ["McNamara","Zachary","AS200",{"mi":"A."}],
  "UrbanowiczCharlesL": ["Urbanowicz","Charles","AS200",{"mi":"L."}],
  "ChandlerAmeliaM": ["Chandler","Amelia","AS100",{"mi":"M."}],
  "OTooleFinnP": ["O'Toole","Finn","AS100",{"mi":"P."}],
  "AldanaCastroGeorgioF": ["Aldana Castro","Georgio","AS100",{"mi":"F."}],
  "McCarthyCalumJ": ["McCarthy","Calum","AS100",{"mi":"J."}],
  "AndersenSamuelE": ["Andersen","Samuel","AS100",{"mi":"E."}],
  "KluesnerAidenC": ["Kluesner","Aiden","AS100",{"mi":"C."}],
  "MafnasMaxC": ["Mafnas","Max","AS100",{"mi":"C."}],
  "MalinLanceA": ["Malin","Lance","AS100",{"mi":"A."}],
  "TidgewellCharlesA": ["Tidgewell","Charles","AS100",{"mi":"A."}],
  "BurdickNathanielB": ["Burdick","Nathaniel","AS100",{"mi":"B."}],
  "DobbsPaxtonJ": ["Dobbs","Paxton","AS100",{"mi":"J."}],
  "GoodinEleanorK": ["Goodin","Eleanor","AS100",{"mi":"K."}],
  "PhanTaraT": ["Phan","Tara","AS100",{"mi":"T."}],
  "TheisJakeA": ["Theis","Jake","AS100",{"mi":"A."}],
  "JohnsonZariahA": ["Johnson","Zariah","AS100",{"mi":"A."}],
  "MillerMasonD": ["Miller","Mason","AS100",{"mi":"D."}],
  "SinclairHaydenH": ["Sinclair","Hayden","AS100",{"mi":"H."}],
  "CacicJohn": ["Cacic","John","Cadre",{"mi":"D."}],
  "RussellScott": ["Russell","Scott","Cadre",{"mi":"D."}],
  "OrrTy": ["Orr","Ty","Cadre",{"mi":"A."}],
  "MatthewsJordan": ["Matthews","Jordan","Cadre",{"mi":"D."}],
  "TinaMs": ["Tina","","Cadre"],
  "CabralMatthew": ["Cabral","Matthew","Cadre",{"mi":"J."}],
  "MooreGabrielle": ["Moore","Gabrielle","Cadre",{"mi":"L."}]
},
"seats": [
  {"id":"wgcc","des":"WG/CC","title":"Wing Commander","poc":["KingeryAlexL","C/Col"],"parent":"russell"},
  {"id":"wgcd","des":"WG/CD","title":"Deputy Wing Commander","poc":["HelleNicolasD","C/Col"],"parent":"wgcc"},
  {"id":"wgcos","des":"WG/COS","title":"Chief of Staff","poc":["SalasAlfredoE","C/Lt Col"],"parent":"wgcc"},
  {"id":"wgig","des":"WG/IG","title":"Inspector General","poc":["HymanNathanT","C/Lt Col"],"parent":"wgcc"},
  {"id":"gmca","des":"WG/GMCA","title":"GMC Advisor","poc":["HemauerJulia","C/3C"],"parent":"wgcc"},
  {"id":"bcl","des":"BCL SQ/CC","title":"BCL Squadron Commander","poc":["CerfogliCeliaA","C/Maj"],"parent":"wgcd"},
  {"id":"bc","des":"BC SQ/CC","title":"BC Squadron Commander","poc":["AltTyceW","C/Maj"],"parent":"wgcd"},
  {"id":"a1","des":"A1/DT","title":"Personnel Director","poc":["LuhringBlayneD","C/Maj"],"parent":"wgcos","dir":"A1"},
  {"id":"a2","des":"A2/DT","title":"Intelligence Director","poc":["CooperTylerL","C/Maj"],"parent":"wgcos","dir":"A2"},
  {"id":"a3","des":"A3/DT","title":"Operations Director","poc":["ChienJohnJ","C/Maj"],"parent":"wgcos","dir":"A3"},
  {"id":"a4","des":"A4/DT","title":"Logistics Director","poc":["BradleeColinR","C/Maj"],"parent":"wgcos","dir":"A4"},
  {"id":"a5","des":"A5/DT","title":"Planning Director","poc":["GrossDylanG","C/Maj"],"parent":"wgcos","dir":"A5"},
  {"id":"a6","des":"A6/DT","title":"Communications Director","poc":["MarschangAllissaA","C/Maj"],"parent":"wgcos","dir":"A6"},
  {"id":"a9","des":"A9/DT","title":"Director of Efficiency","poc":["AshbackerMiloK","C/Maj"],"parent":"wgcos","dir":"A9"},
  {"id":"ro","des":"RO","title":"Recruiting Officer","poc":["BarszczCadenN","C/Capt"],"parent":"a1"},
  {"id":"pa","des":"PA","title":"Public Affairs","poc":["AlbertJosephI","C/Capt"],"parent":"a1"},
  {"id":"wello","des":"WELLO","title":"Wellness Officer","poc":["TuMicahJ","C/2d Lt"],"parent":"a1"},
  {"id":"devo","des":"DEVO","title":"Development Officer","poc":["CollierJonathanG","C/Capt"],"parent":"a1"},
  {"id":"fso","des":"FSO","title":"Flight Simulator Officer","poc":["",""],"pocVacant":true,"parent":"a2"},
  {"id":"spo","des":"SPO","title":"Special Projects Officer","poc":["DavisMartiG","C/Capt"],"parent":"a3"},
  {"id":"dc","des":"D&C/CC","title":"Drill and Ceremonies Commander","poc":["JalodiaAnika","C/Capt"],"parent":"a3"},
  {"id":"jro","des":"JRO","title":"Joint Relations Officer","poc":["CoulthardNikalo","C/Capt"],"parent":"a3"},
  {"id":"cto","des":"COTO","title":"Chief of Training Officer","poc":["BienfangMitchell","C/Capt"],"parent":"a5"},
  {"id":"pfo","des":"PFO","title":"Physical Fitness Officer","poc":["EdwardsonClaytonM","C/Capt"],"parent":"a5"},
  {"id":"cono","des":"CONO","title":"CONOPS Officer","poc":["BourekAkrynJ","C/Capt"],"parent":"a5"},
  {"id":"bc-a","des":"BC FLT/CC","title":"BC Flight Commander","poc":["HumistonVictoriaR","C/Capt"],"parent":"bc"},
  {"id":"bc-b","des":"BC FLT/CC","title":"BC Flight Commander","poc":["VanDevanderDonC","C/Capt"],"parent":"bc"},
  {"id":"bcl-e","des":"BCL FLT/CC","title":"BCL Flight Commander","poc":["GaulStephenJ","C/Capt"],"parent":"bcl"},
  {"id":"bcl-ed","des":"BCL FLT/FTO","title":"BCL Flight Training Officer","poc":["CurtisRobertT","C/1st Lt"],"parent":"bcl-e"},
  {"id":"bcl-f","des":"BCL FLT/CC","title":"BCL Flight Commander","poc":["HaderAshtenM","C/Capt"],"parent":"bcl"},
  {"id":"bcl-fd","des":"BCL FLT/FTO","title":"BCL Flight Training Officer","poc":["DavilaJoaquinD","C/1st Lt"],"parent":"bcl-f"},
  {"id":"cacic","cadre":true,"des":"DET 250/CC","title":"Detachment Commander","poc":["CacicJohn","Lt Col"],"parent":null},
  {"id":"matthews","cadre":true,"des":"DET 250/EO","title":"Education Officer","poc":["MatthewsJordan","Maj"],"parent":"cacic"},
  {"id":"russell","cadre":true,"des":"DET 250/OFC","title":"Operations Flight Commander","poc":["RussellScott","Capt"],"parent":"cacic"},
  {"id":"orr","cadre":true,"des":"DET 250/RO","title":"Recruiting Officer","poc":["OrrTy","Capt"],"parent":"cacic"},
  {"id":"tina","cadre":true,"des":"","title":"Detachment Secretary","fullName":"Tina Schmalzried","poc":["TinaMs","Ms."],"parent":"cacic"},
  {"id":"cabral","cadre":true,"des":"DET 250/OAI","title":"Officer Accessions Instructor","poc":["CabralMatthew","TSgt"],"parent":"orr"},
  {"id":"moore","cadre":true,"des":"DET 250/HRA","title":"NCOIC, Administration","poc":["MooreGabrielle","SSgt"],"parent":"cabral"}
],
"flights": {
  "bc-a": ["AldanaCastroGeorgioF","BurdickNathanielB","DobbsPaxtonJ","GeorgeWilliamD","JohnsonZariahA","MafnasMaxC","McCarthyCalumJ","MillerMasonD","OTooleFinnP","PhanTaraT","SheldonElijahD","TheisJakeA","WheelerAndrewT"],
  "bc-b": ["AndersenSamuelE","ChandlerAmeliaM","GardnerLaceyI","GoodinEleanorK","KluesnerAidenC","MalinLanceA","McJannetMiloG","NelsenOliverU","PetersonMadelineM","RuehleMayIsaiahH","SinclairHaydenH","TidgewellCharlesA"],
  "bcl-e": ["FennelHarperR","PeterJulia","McNamaraZacharyA","ReidElijahB","BendingerMatthewS","MartinezToddM","CondonMatzkeIsabella","CallTysonD","MorenoRyanA","JonsErickL","HemauerJulia","SandersonWyattE","SchnuteIanW"],
  "bcl-f": ["TuMicahJ","StatesEricD","MuellerCyR","RamseyKyleT","EstesIsellaM","UtterbackChristopherD","WentholdAddisonE","BuddeCashJ","TjadenAndrewJ","KasparekCamdenL","JordanCooperS","UrbanowiczCharlesL","BradyLoraleiD","BennettLiamB"]
},
"flightsPoc": {
  "bc-a": ["AlbertJosephI","BienfangMitchell","EdwardsonClaytonM","SalasAlfredoE","KingeryAlexL","AshbackerMiloK","BourekAkrynJ","CollierJonathanG","CoulthardNikalo","BarszczCadenN","MarschangAllissaA"],
  "bc-b": ["AltTyceW","ChienJohnJ","GrossDylanG","HymanNathanT","LuhringBlayneD","HelleNicolasD","BradleeColinR","CooperTylerL","DavisMartiG","JalodiaAnika"],
  "bcl-e": ["CerfogliCeliaA"],
  "bcl-f": []
},
"flightNames": {"bc-a": "Alpha", "bc-b": "Bravo", "bcl-e": "Echo", "bcl-f": "Foxtrot"},
"mentors": {"bc-a": "CabralMatthew", "bc-b": "MatthewsJordan", "bcl-e": "OrrTy", "bcl-f": "RussellScott"},
"former": {
  "HoangLinhY": ["Hoang","Linh","AS200",{"mi":"Y.","left":"2026-12-10"}],
  "HutchinsonScottC": ["Hutchinson","Scott","AS200",{"mi":"C.","left":"2026-12-10"}],
  "ReedMaxC": ["Reed","Max","AS250",{"mi":"C.","left":"2026-12-10"}],
  "JohnsonZionJ": ["Johnson","Zion","AS100",{"mi":"J.","left":"2026-12-17"}],
  "KilkerSamuelJ": ["Kilker","Samuel","AS100",{"mi":"J.","left":"2026-12-17"}],
  "MetzBakerA": ["Metz","Baker","Graybeard",{"mi":"A.","as":"AS700","left":"2026-12-17","reason":"Commissioned"}],
  "PlassmanSimonE": ["Plassman","Simon","Graybeard",{"mi":"E.","as":"AS800","left":"2026-12-17","reason":"Commissioned"}],
  "DonahoeWilliamJ": ["Donahoe","William","Graybeard",{"mi":"J.","as":"AS800","left":"2026-12-17","reason":"Commissioned"}],
  "WarnerNicole": ["Warner","Nicole","Graybeard",{"as":"AS800","left":"2026-12-17","reason":"Commissioned"}]
},
"pending": {"mentors": false, "flights": ["bc-a", "bc-b", "bcl-e", "bcl-f"]}
};
