const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, "public");
const retailers = ["albert_heijn", "lidl", "dirk"];
const folderSlugs = ["albert-heijn", "lidl", "dirk", "kruidvat"];

async function getJson(url) {
  const r = await fetch(url, {headers: {"User-Agent": "BoodschappenBespaarder/1.0 (personal shopping comparison app)", "Accept":"application/json"}});
  if (!r.ok) throw new Error(`Bron gaf HTTP ${r.status}: ${url}`);
  return r.json();
}
function extractArray(data) {
  if (Array.isArray(data)) return data;
  for (const k of ["products","items","results","data","offers","promotions"]) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
}
async function loadOffers() {
  const all = [];
  const errors = [];
  for (const retailer of retailers) {
    try {
      // Gratis PrijsProfeet endpoint: uitsluitend aanbiedingen; geen volledig schapassortiment.
      const url = `https://www.prijsprofeet.nl/api/v1/products/promotional/all?retailer=${retailer}&page=1&page_size=100`;
      const data = await getJson(url);
      const rows = extractArray(data);
      all.push(...rows.map(x => ({...x, _retailer: retailer})));
    } catch (e) { errors.push(`${retailer}: ${e.message}`); }
  }
  return {offers: all, errors, fetchedAt: new Date().toISOString()};
}
async function loadFolders() {
  const out = [], errors = [];
  for (const slug of folderSlugs) {
    try {
      const data = await getJson(`https://eerste.nl/api/v1/folders/${slug}.json`);
      out.push({slug, data});
    } catch (e) { errors.push(`${slug}: ${e.message}`); }
  }
  return {folders: out, errors, fetchedAt: new Date().toISOString()};
}
const cache = {offers:null, offersAt:0, folders:null, foldersAt:0};
async function cached(key, ttl, fn) {
  const now=Date.now();
  if (cache[key] && now-cache[key+"At"]<ttl) return cache[key];
  const val=await fn(); cache[key]=val; cache[key+"At"]=now; return val;
}
function send(res, status, obj) {
  res.writeHead(status, {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":"*"});
  res.end(JSON.stringify(obj));
}
http.createServer(async (req,res)=>{
  const u=new URL(req.url, `http://${req.headers.host}`);
  if (u.pathname==="/api/offers") {
    try { return send(res,200,await cached("offers", 30*60*1000, loadOffers)); }
    catch(e){ return send(res,502,{error:e.message}); }
  }
  if (u.pathname==="/api/search") {
    const q=(u.searchParams.get("q")||"").trim();
    if (!q) return send(res,400,{error:"Vul een zoekterm in."});
    try {
      const data=await getJson(`https://www.prijsprofeet.nl/api/v1/search?q=${encodeURIComponent(q)}&page_size=50`);
      const rows=extractArray(data);
      const offers=rows.map(x=>({...x,_retailer:x.retailer||x.chain||x.store}));
      return send(res,200,{offers,errors:[],fetchedAt:new Date().toISOString()});
    } catch(e) { return send(res,502,{error:e.message,offers:[]}); }
  }
  if (u.pathname==="/api/folders") {
    try { return send(res,200,await cached("folders", 12*60*60*1000, loadFolders)); }
    catch(e){ return send(res,502,{error:e.message}); }
  }
  if (u.pathname==="/api/status") return send(res,200,{status:"ok",freeSources:["PrijsProfeet gratis aanbiedingen","Eerste.nl folderindex"],stores:{prices:["Albert Heijn","Lidl","Dirk"],folders:["Albert Heijn","Lidl","Dirk","Kruidvat"],unsupported:["Etos"]}});
  const file = u.pathname==="/" ? "index.html" : path.normalize(decodeURIComponent(u.pathname)).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]/,"");
  const full = path.join(ROOT,file);
  if (!full.startsWith(ROOT)) {res.writeHead(403);return res.end("Forbidden");}
  fs.readFile(full,(err,buf)=>{
    if (err && file === "index.html") {
      return fs.readFile(path.join(ROOT,"index.html.gz.b64"),(assetErr,encoded)=>{
        if(assetErr){res.writeHead(404);return res.end("Not found");}
        zlib.gunzip(Buffer.from(encoded.toString("utf8"),"base64"),(decodeErr,html)=>{
          if(decodeErr){res.writeHead(500);return res.end("Could not decode web interface");}
          res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);
        });
      });
    }
    if(err){res.writeHead(404);return res.end("Not found");}
    const ext=path.extname(full);
    const type={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"}[ext]||"application/octet-stream";
    res.writeHead(200,{"Content-Type":type});res.end(buf);
  });
}).listen(PORT,"0.0.0.0",()=>console.log(`BoodschappenBespaarder draait op http://localhost:${PORT}`));
