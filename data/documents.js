/* Storm HQ (Det 250): the Documents and Policy list. Plain JSON between the
   braces so the admin page can rewrite it. Read by documents/library.js, which
   every page that cites documents loads after this file.

   terms:    semesters, newest first. The first is the current semester. To start a new
             one, add it at the top (e.g. {"id":"fall-2027","name":"Fall 2027"}).
   sections: categories in page order. locked:true sections are filled from the
             encrypted documents/restricted/vault.json, not from docs.
             page: the section has its own page (the weekly OPORDs: documents/opords/);
             the main page shows it as one row under the section before it.
             term (restricted files, in restricted/vault.json): the semester a plan or
             OPORD belongs to. Files of the current semester (the first in "terms")
             show on the main page and the OPORDs page; older semesters move to the
             archive page (documents/archive/) by themselves. A file with no term
             (the Cadre Additional Duties Roster, the GMCA wear policy) is always current and is simply
             replaced when it changes.
             stack: the section's card sits under the section before it, in the same
             column (AFROTC Templates under AFROTC publications), so the page keeps
             four columns on one desktop screen.
   docs:     one card each.
     sec    section id        id     short key; other tools cite documents by it, keep it stable
     num    number line (e.g. "DAFI 36-2903")   title   card title   what   one-line description
     icon   card icon key (D250_DOC_ICONS in documents/library.js)
     src    hosted PDF, relative to documents/ (opens in the viewer)
     dl     optional: file the download button gives instead of src
     href   instead of src: a Storm HQ tool or an outside https link (outside links go in "external")
     download  true: the row downloads href instead of opening it (Word templates, the HAMR audio)
     tool   true for a link to a Storm HQ tool; art: its card picture */
window.D250_DOCS_DATA = {
"terms": [
  {"id":"spring-2027","name":"Spring 2027"},
  {"id":"fall-2026","name":"Fall 2026"}
],
"sections": [
  {"id":"plans","title":"Detachment policy","tone":"#c8102e","locked":true,"sub":"This semester's OPLAN and cadet Policy Packet, the cadre duties roster, and past semesters in the archive. These include locations, dates and names, so they open with the detachment password."},
  {"id":"opords","title":"Weekly OPORDs","tone":"#4a5a36","locked":true,"page":"opords/","sub":"Signed LLAB operations orders, one per week, for the current semester. Past semesters are in the archive. Same password."},
  {"id":"afrotc","title":"AFROTC publications","tone":"#1f4e9c","sub":"HQ AFROTC publications that govern cadet life. Where they are more specific than the Air Force publication, they win for cadets."},
  {"id":"templates","title":"AFROTC Templates","tone":"#047857","stack":true,"sub":"Word templates: open to preview, then download to fill in. The bracketed text in each one tells you what goes there."},
  {"id":"fitness","title":"Fitness","tone":"#c2410c","sub":"Everything for the PFRA: the calculator, the forms, the scoring charts and the governing manual."},
  {"id":"external","title":"Air Force e-Publishing","tone":"#0369a1","sub":"Official Department of the Air Force publications and forms. These open the e-Publishing site in a new tab, so you always get the current version."}
],
"docs": [
  {"sec":"afrotc","id":"afrotci-36-2011v1","icon":"people","num":"AFROTCI 36-2011, Vol 1","title":"Cadet's Guide to the LLAB Curriculum","what":"Leadership Laboratory training objectives and evaluation tools. The OPLAN builds every lab around it. 26 Oct 2026.","src":"references/afrotci-36-2011v1.pdf","art":"art/afrotci-36-2011v1.webp"},
  {"sec":"afrotc","id":"afrotci-36-2011v2","icon":"teach","num":"AFROTCI 36-2011, Vol 2","title":"Cadre Training and Certification","what":"How AFROTC cadre are trained and certified. The Org Chart cites it for cadre duties. 11 Sep 2024.","src":"references/afrotci-36-2011v2.pdf","art":"art/afrotci-36-2011v2.webp"},
  {"sec":"afrotc","id":"afrotci-36-2011v3","icon":"shield","num":"AFROTCI 36-2011, Vol 3","title":"Cadet Operations","what":"The cadet life cycle from first contact to commissioning: fitness, accountability, discipline and detachment awards (Table 15.1). 24 Jun 2026, with AFROTC GM 2026-01 (23 Nov 2026) in front: Field Training is now Field Evaluation, and fitness follows the 2905 Sup GM.","src":"../pfra/references/afrotci-36-2011v3.pdf","art":"art/afrotci-36-2011v3.webp"},
  {"sec":"afrotc","id":"dafi36-2903-afrotcsup","icon":"uniform","num":"DAFI 36-2903 AFROTC Sup","title":"Dress and Personal Appearance (AFROTC)","what":"Cadet uniform wear, insignia and the AFROTC Ribbon Chart (Figure 10.4) with order of precedence. 18 Nov 2021.","src":"../ribbon-rack/references/dafi36-2903-afrotcsup.pdf","art":"art/dafi36-2903-afrotcsup.webp"},
  {"sec":"afrotc","id":"dafman36-2905-afrotcsup","icon":"dumbbell","num":"DAFMAN 36-2905 AFROTC Sup","title":"Physical Fitness Program (AFROTC)","what":"How AFROTC runs cadet fitness assessments. 28 Apr 2023, with AFROTC Guidance Memorandum 2026-01 (30 Oct 2026) at the front, which updates it for the 2026 DAFMAN and wins where they differ.","src":"../pfra/references/dafman-36-2905-afrotcsup.pdf","art":"art/dafman36-2905-afrotcsup.webp"},
  {"sec":"templates","id":"tpl-opord","icon":"pen","num":"SPMT OPORD","title":"Det 250 operations order, Word","what":"Det 250 Standard Practical Military Training OPORD template, filled in with Fall 2026 Week 15 as the example. Change everything highlighted in yellow. Two pages per event (the event, then its risk management), then the weekly 6 hour check, A5/DT and OFC approval and the risk matrix (AFROTCI 36-2011V3, para 10.2.14).","src":"templates/det250-opord-template.pdf","dl":"templates/det250-opord-template.docx","art":"art/tpl-opord.webp"},
  {"sec":"templates","id":"tpl-ach-award","icon":"medal","num":"Achievement Award","title":"Det 250 certificate, Word","what":"AFROTC Achievement Award certificate for Det 250. Fill in the bracketed text: grade, name, dates, duty title and a citation of 1,350 characters or less. Up to 15% of the corps each term (AFROTCI 36-2011V3, Table 15.1).","src":"templates/det250-achievement-award.pdf","dl":"templates/det250-achievement-award.docx","art":"art/tpl-ach-award.webp"},
  {"sec":"templates","id":"tpl-com-award","icon":"medal","num":"Commendation Award","title":"Det 250 certificate, Word","what":"AFROTC Commendation Award certificate for Det 250. Fill in the bracketed text: grade, name, dates, duty title and a citation of 1,350 characters or less. Up to 10% of the corps each term (AFROTCI 36-2011V3, Table 15.1).","src":"templates/det250-commendation-award.pdf","dl":"templates/det250-commendation-award.docx","art":"art/tpl-com-award.webp"},
  {"sec":"templates","id":"tpl-msa-award","icon":"medal","num":"Meritorious Service Award","title":"Det 250 certificate, Word","what":"AFROTC Meritorious Service Award certificate for Det 250. Fill in the bracketed text: grade, name, dates, duty title and a citation of 1,350 characters or less. Up to 5% of the corps each term (AFROTCI 36-2011V3, Table 15.1).","src":"templates/det250-meritorious-service-award.pdf","dl":"templates/det250-meritorious-service-award.docx","art":"art/tpl-msa-award.webp"},
  {"sec":"fitness","id":"pfra-calculator","icon":"calculator","num":"PFRA Calculator","title":"Score your PFRA","what":"Score a PFRA against DAFMAN 36-2905 and the 2026 USAF scoring charts, with goal pace and track marks.","href":"../pfra/","tool":true,"art":"../shared/card-art/pfra.webp"},
  {"sec":"fitness","id":"af-form-4446","icon":"scorecard","num":"AF Form 4446","title":"PFRA Scorecard","what":"The scorecard filled out at every PFRA. Download gives the fillable form.","src":"../pfra/references/af-form-4446-flat.pdf","dl":"../pfra/references/af-form-4446.pdf","art":"art/af-form-4446.webp"},
  {"sec":"fitness","id":"af-form-4446a","icon":"heart","num":"AF Form 4446A","title":"Fitness Screening Questionnaire","what":"The screening questionnaire you complete before a PFRA. Download gives the fillable form.","src":"../pfra/references/af-form-4446a-fsq-flat.pdf","dl":"../pfra/references/af-form-4446a-fsq.pdf","art":"art/af-form-4446a.webp"},
  {"sec":"fitness","id":"pfra-scoring-charts","icon":"chart","num":"PFRA Scoring Charts","title":"Final USAF PFRA Scoring, effective 1 Mar 2026","what":"Points for every component by age group and sex, plus waist-to-height ratio standards.","src":"../pfra/references/pfra-scoring-charts.pdf","art":"art/pfra-scoring-charts.webp"},
  {"sec":"fitness","id":"hamr-shuttle-tally","icon":"shuttle","num":"HAMR Tally Sheet","title":"20 m High Aerobic Multi-Shuttle Run","what":"One-page tally sheet for counting HAMR shuttles.","src":"../pfra/references/hamr-shuttle-tally.pdf","art":"art/hamr-shuttle-tally.webp"},
  {"sec":"fitness","id":"hamr-audio","icon":"audio","num":"HAMR Audio","title":"20 m HAMR pacing track","what":"The official beep track the shuttle run is paced to. 9 MB, so download it before test day rather than streaming it on the field.","href":"../pfra/references/hamr-audio.m4a","download":true,"art":"art/hamr-audio.webp"},
  {"sec":"fitness","id":"pfra-verbiage-video","icon":"video","num":"PFRA Verbal Instructions","title":"DAFMAN 36-2905 Attachment 2, read aloud","what":"Video from the 90th Missile Wing (AFGSC) of the instructions read to members before each component. The Listen buttons in the PFRA Calculator play its audio.","href":"https://www.afgsc.af.mil/News/Videos/videoid/1013334/","art":"art/pfra-verbiage-video.webp"},
  {"sec":"fitness","id":"dafman36-2905","icon":"dumbbell","num":"DAFMAN 36-2905","title":"Physical Fitness Readiness Program","what":"The PFRA: components, scoring and administration. Replaces AFI 36-2905. 24 Mar 2026. Large file (40 MB).","src":"../pfra/references/dafman-36-2905.pdf","art":"art/dafman36-2905.webp"},
  {"sec":"external","id":"ext-afh33-337","icon":"pen","num":"AFH 33-337","title":"The Tongue and Quill","what":"Air Force writing and briefing guide. The Policy Packet uses it for email signature blocks.","href":"https://static.e-publishing.af.mil/production/1/saf_aa/publication/afh33-337/afh33-337.pdf","art":"art/ext-afh33-337.webp"},
  {"sec":"external","id":"ext-dafi36-2903","icon":"uniform","num":"DAFI 36-2903","title":"Dress and Personal Appearance","what":"Uniform wear, grooming and appearance standards for everyone in uniform.","href":"https://static.e-publishing.af.mil/production/1/af_a1/publication/dafi36-2903/dafi36-2903.pdf","art":"art/ext-dafi36-2903.webp"},
  {"sec":"external","id":"ext-dafman36-2905","icon":"dumbbell","num":"DAFMAN 36-2905","title":"Physical Fitness Readiness Program","what":"The current version of the fitness manual on e-Publishing.","href":"https://static.e-publishing.af.mil/production/1/af_a1/publication/afman36-2905/dafman36-2905.pdf","art":"art/ext-dafman36-2905.webp"},
  {"sec":"external","id":"ext-afh1","icon":"wings","num":"AFH 1","title":"Airman","what":"The Airman handbook: heritage, customs and courtesies, and standards. Much of the Storm Standard draws on it.","href":"https://static.e-publishing.af.mil/production/1/af_a1/publication/afh1/afh1.pdf","art":"art/ext-afh1.webp"},
  {"sec":"external","id":"ext-afi1-1","icon":"star","num":"AFI 1-1","title":"Air Force Standards","what":"Air Force vision, mission, core values and standards of conduct. Aug 2023.","href":"https://static.e-publishing.af.mil/production/1/af_cc/publication/afi1-1/afi1-1.pdf","art":"art/ext-afi1-1.webp"},
  {"sec":"external","id":"ext-dafi90-1201","icon":"flag","num":"DAFI 90-1201","title":"Protocol","what":"Customs, courtesies, reporting in and out, flag courtesies and ceremonies. Current protocol instruction (the Policy Packet cites the older AFI 34-1201). Oct 2024.","href":"https://static.e-publishing.af.mil/production/1/saf_ds/publication/dafi90-1201/dafi90-1201.pdf","art":"art/ext-dafi90-1201.webp"},
  {"sec":"external","id":"ext-dafi90-6001","icon":"sapr","num":"DAFI 90-6001","title":"Sexual Assault Prevention and Response","what":"SAPR policy, reporting options and support. Backs the Policy Packet's zero tolerance rule.","href":"https://static.e-publishing.af.mil/production/1/af_a1/publication/dafi90-6001/afi90-6001.pdf","art":"art/ext-dafi90-6001.webp"},
  {"sec":"external","id":"ext-dafi51-508","icon":"ballot","num":"DAFI 51-508","title":"Political Activities, Free Speech, and Freedom of Assembly","what":"What you can and cannot do politically, online and in person, while affiliated with the Air Force.","href":"https://static.e-publishing.af.mil/production/1/af_ja/publication/dafi51-508/dafi51-508.pdf","art":"art/ext-dafi51-508.webp"},
  {"sec":"external","id":"ext-dafi36-2614","icon":"grad","num":"DAFI 36-2614","title":"Commissioning Education Program","what":"Commissioning education and training at USAFA, AFROTC and OTS.","href":"https://static.e-publishing.af.mil/production/1/af_a1/publication/dafi36-2614/dafi36-2614.pdf","art":"art/ext-dafi36-2614.webp"},
  {"sec":"external","id":"ext-daf1206","icon":"medal","num":"DAF Form 1206","title":"Nomination for Award","what":"Used to nominate cadets for detachment, region and HQ awards.","href":"https://static.e-publishing.af.mil/production/1/af_a1/form/daf1206/daf1206.pdf","art":"art/ext-daf1206.webp"},
  {"sec":"external","id":"ext-af724","icon":"feedback","num":"AF Form 724","title":"Airman Comprehensive Assessment Worksheet","what":"Feedback worksheet the OPLAN lists among the LLAB evaluation tools.","href":"https://static.e-publishing.af.mil/production/1/af_a1/form/af724/af724.pdf","art":"art/ext-af724.webp"},
  {"sec":"external","id":"ext-daf174","icon":"counsel","num":"DAF Form 174","title":"Record of Individual Counseling","what":"Counseling record kept with LOCs and LORs in cadet files.","href":"https://static.e-publishing.af.mil/production/1/af_a1/form/daf174/daf174.pdf","art":"art/ext-daf174.webp"}
]
};
