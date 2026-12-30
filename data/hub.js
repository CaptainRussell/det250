/* Storm HQ (Det 250): the hub cards on the home page, in order. Plain JSON
   between the braces so the admin page can rewrite it.

   href     tool folder ("pfra/") or an outside https link
   name     card title          blurb   one or two sentences under the title
   section  "daily" (Day to day), "wing" (The wing), "career" (Tools and Activities),
            or "admin" (Cadre only); see SECTIONS in index.html
   tone     card color (hex)    icon    fallback icon key (ICONS in index.html)
   locked   optional pill text, for example "Cadre password" (true shows "Password")
   ext      true for an outside link (opens in a new tab); art names its card picture
   role     "cadre" shows the card only to someone signed in with the cadre password
   hidden   true hides the card without deleting it (use this for a tool nobody owns) */
window.D250_HUB = {
"tools": [
  {"href":"attendance/","name":"Attendance","tone":"#15803d","icon":"chart","section":"daily","blurb":"PT and LLAB attendance, and excusals."},
  {"href":"storm-spaces/","name":"Storm Spaces","tone":"#0f766e","icon":"book","section":"daily","blurb":"Book rooms; see uniform and sim room hours."},
  {"href":"documents/","name":"Documents and Policy","tone":"#0369a1","icon":"book","section":"daily","blurb":"The Storm Standard, regs, forms and OPORDs."},
  {"href":"https://iowastate.sharepoint.com/:u:/r/sites/ISUAFROTC/SitePages/HomePage.aspx?d=web46a0478697483ba07db070fdb6b592&csf=1&web=2&share=IQBHoEbrl4Y7SKB9sHD9trWSAWYRIl7_IfMf5TGoI0MbHjk&e=qoKj8p","ext":true,"art":"sharepoint","name":"Cadet SharePoint","tone":"#036c70","icon":"book","section":"daily","blurb":"Wing Feedback, points, supply and files."},
  {"href":"org-chart/","name":"250th Cadet Wing","tone":"#2f7d32","icon":"tree","section":"wing","blurb":"Org charts by semester, and every face."},
  {"href":"evaluation/","name":"Evaluation Tools","tone":"#5d3f8c","icon":"chart","section":"wing","blurb":"Peer Feedback, Flight Staff Eval, results."},
  {"href":"odt/","name":"ODT Tool","tone":"#155e75","icon":"faces","section":"wing","blurb":"Your room, your van and the itinerary."},
  {"href":"https://www.youtube.com/@afrotcdet250","ext":true,"art":"youtube","name":"Det 250 YouTube","tone":"#cc0000","icon":"book","section":"wing","blurb":"Det 250 videos: ceremonies, events and more."},
  {"href":"whos-that-cadet/","hidden":true,"name":"Know Your Wing","tone":"#1f4e9c","icon":"faces","section":"wing","blurb":"Learn every face in the wing. Opened from the Org Chart page, not the hub."},
  {"href":"pfra/","name":"PFRA Calculator","tone":"#c8102e","icon":"calculator","section":"career","blurb":"Score a PFRA against the 2026 USAF charts."},
  {"href":"ribbon-rack/","name":"Ribbon Rack Builder","tone":"#4338ca","icon":"ribbons","section":"career","blurb":"Build your ribbon rack in order."},
  {"href":"afsc/","name":"Officer Classification Directory","tone":"#1d4ed8","icon":"chart","section":"career","blurb":"Officer jobs, and which fit your major."},
  {"href":"activities/","name":"Activities","tone":"#0e7490","icon":"dice","section":"career","blurb":"Storm Front and Practicum Adventure."},
  {"href":"storm-front/","hidden":true,"name":"Storm Front","tone":"#1e3a8a","icon":"dice","section":"career","blurb":"Digital Wargame. Opened from Activities, not the hub."},
  {"href":"practicum-adventure/","hidden":true,"name":"Practicum Adventure","tone":"#6d28d9","icon":"dice","section":"career","blurb":"Leadership RPG played on cadets' phones. Opened from Activities, not the hub."},
  {"href":"spin-the-wheel/","hidden":true,"name":"Spin the Wheel","tone":"#b45309","icon":"wheel","section":"admin","role":"cadre","blurb":"Seating chart and a name wheel for class. Opened from Lessons, not the hub."},
  {"href":"lessons/","name":"Lessons","tone":"#b45309","icon":"book","section":"admin","role":"cadre","blurb":"Classroom briefings and Spin the Wheel."},
  {"href":"cadet-toolkit/","name":"AFROTC Cadet Toolkit","tone":"#1d4ed8","icon":"shield","section":"admin","role":"cadre","blurb":"Three tools for every AFROTC detachment."},
  {"href":"admin-hub/","name":"Admin","tone":"#475569","icon":"shield","section":"admin","role":"cadre","blurb":"How to change Storm HQ, step by step."}
]
};
