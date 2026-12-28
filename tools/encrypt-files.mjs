// Encrypts restricted documents (PDFs) for the Documents and Policy tool.
//
//   node tools/encrypt-files.mjs <password> <list.json> <out-dir>          rebuild everything
//   node tools/encrypt-files.mjs --add <password> <list.json> <out-dir>    add or replace files
//
// list.json (keep it OUTSIDE the repo, next to the plain PDFs):
//   [{"id":"spring-2027-oplan","group":"plans","term":"spring-2027","kind":"oplan",
//     "title":"Spring 2027 OPLAN","src":"C:/.../OPLAN.pdf"}, ...]
//   group is "plans" or "opords". term is the semester id from data/documents.js "terms"
//   (leave it out for a file that is always current, like the Cadre Additional Duties
//   Roster, which is just replaced). kind (plans only): "oplan", "policy", "objectives", "duties" or "wear",
//   for the card picture. Start ids with the term (spring-2027-opord-week-01) so a new
//   semester never overwrites an old one. src paths are relative to list.json.
//
// --add (a new semester, one more OPORD, a new duties roster): checks the password
// against the existing vault.json, seals only the listed files with the same key and
// merges them into the file list (same id = replaced). Every other file, and every
// past semester, stays as it is, so the old plain PDFs are not needed.
//
// Writes <out-dir>/<id>.bin (12-byte IV + AES-256-GCM ciphertext) for each file
// and <out-dir>/vault.json (salt, a password check, and the public file list).
// One key, derived once from the password with PBKDF2-SHA256 (310k), unlocks
// every file, so the page only pays the PBKDF2 cost once. Every run makes a new
// salt, so rebuild ALL files together (a password change or one new OPORD
// means rerunning the whole list). Never commit the plain PDFs or list.json.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2), ADD = args[0] === "--add";
if(ADD) args.shift();
const [password, listFile, outDir] = args;
if(!password || !listFile || !outDir){
  console.error("usage: node tools/encrypt-files.mjs [--add] <password> <list.json> <out-dir>");
  process.exit(1);
}
const ITER = 310000;
const enc = new TextEncoder();
const list = JSON.parse(fs.readFileSync(listFile, "utf8"));
const base = path.dirname(path.resolve(listFile));
const b64 = u => Buffer.from(u).toString("base64");
const vaultPath = path.join(outDir, "vault.json");
const OLD = ADD ? JSON.parse(fs.readFileSync(vaultPath, "utf8")) : null;
const salt = OLD ? Uint8Array.from(Buffer.from(OLD.salt, "base64")) : crypto.getRandomValues(new Uint8Array(16));
const iter = OLD ? OLD.iter : ITER;
const pbk = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:iter, hash:"SHA-256"}, pbk, {name:"AES-GCM", length:256}, false, ["encrypt", "decrypt"]);
if(OLD){
  const c = Uint8Array.from(Buffer.from(OLD.check, "base64"));
  try { await crypto.subtle.decrypt({name:"AES-GCM", iv:c.subarray(0, 12)}, key, c.subarray(12)); }
  catch(_){ console.error("That password does not open the existing vault.json."); process.exit(1); }
}

async function seal(bytes){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, bytes));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return out;
}

fs.mkdirSync(outDir, {recursive:true});
if(!ADD) for(const f of fs.readdirSync(outDir)) if(f.endsWith(".bin")) fs.rmSync(path.join(outDir, f));

const files = OLD ? OLD.files.slice() : [];
for(const item of list){
  if(!/^[a-z0-9-]+$/.test(item.id)) throw new Error("bad id: " + item.id);
  const plain = fs.readFileSync(path.resolve(base, item.src));
  if(plain.subarray(0, 5).toString() !== "%PDF-") throw new Error("not a PDF: " + item.src);
  const sealed = await seal(plain);
  fs.writeFileSync(path.join(outDir, item.id + ".bin"), sealed);
  const entry = {id:item.id, group:item.group};
  if(item.term) entry.term = item.term;
  if(item.kind) entry.kind = item.kind;
  Object.assign(entry, {title:item.title, size:plain.length});
  const at = files.findIndex(f => f.id === item.id);
  if(at >= 0) files[at] = entry; else files.push(entry);
  console.log("sealed", item.id, (plain.length/1024|0) + " KB");
}
const check = OLD ? OLD.check : b64(await seal(enc.encode("storm-hq-vault-ok")));
fs.writeFileSync(vaultPath,
  JSON.stringify({v:1, iter, salt:b64(salt), check, files}, null, 1) + "\n");
console.log("wrote", vaultPath, files.length, "files");
