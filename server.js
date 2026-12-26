"use strict";
const express = require("express");
const crypto = require("crypto");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const ACCESS_KEY = process.env.ACCESS_KEY;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
if (!ACCESS_KEY) console.warn("[RA WIN] Set ACCESS_KEY in Render Environment Variables.");
app.disable("x-powered-by");
app.use(express.json({limit:"20kb"}));
app.get("/health", (_req,res) => res.json({ok:true, app:"RA WIN", mode:"visual-preview-only"}));
app.get("/stream.js", (_req,res) => res.sendFile(path.join(__dirname,"public","stream.js")));
app.use(express.static(path.join(__dirname,"public"), {index:"index.html", fallthrough:true}));
function sign(payload) {
  const body=Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig=crypto.createHmac("sha256",SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verifyToken(token) {
  if (!token || typeof token!=="string") return false;
  const parts=token.split("."); if(parts.length!==2) return false;
  const expected=crypto.createHmac("sha256",SESSION_SECRET).update(parts[0]).digest();
  let actual; try { actual=Buffer.from(parts[1],"base64url"); } catch { return false; }
  if(actual.length!==expected.length || !crypto.timingSafeEqual(actual,expected)) return false;
  try { return JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8")).exp>Date.now(); } catch { return false; }
}
function getToken(req) {
  return (req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("ra_win_session="))?.slice("ra_win_session=".length);
}
const attempts=new Map();
app.post("/api/verify-key",(req,res)=>{
  const ip=req.ip||req.socket.remoteAddress||"unknown", now=Date.now();
  const recent=(attempts.get(ip)||[]).filter(t=>now-t<10*60*1000);
  if(recent.length>=8) return res.status(429).json({ok:false,error:"Too many attempts. Try again later."});
  const supplied=String(req.body?.key||"");
  if(!ACCESS_KEY || supplied.length>160) return res.status(503).json({ok:false,error:"Access verification is not configured on the server."});
  const a=Buffer.from(supplied), b=Buffer.from(ACCESS_KEY);
  if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) { recent.push(now); attempts.set(ip,recent); return res.status(403).json({ok:false,error:"Incorrect access key."}); }
  attempts.delete(ip);
  const token=sign({exp:now+SESSION_TTL_MS});
  res.setHeader("Set-Cookie",`ra_win_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS/1000)}`);
  res.json({ok:true});
});
app.get("/api/session",(req,res)=>res.json({authorized:verifyToken(getToken(req))}));
app.post("/api/logout",(_req,res)=>{res.setHeader("Set-Cookie","ra_win_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");res.json({ok:true});});
app.get("*",(_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`[RA WIN] listening on ${PORT}`));
