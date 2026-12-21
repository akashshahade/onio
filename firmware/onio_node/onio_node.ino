/*
  Onio Node S1 — ESP32 firmware (starter / plumbing)

  Hardware
    - 2 × SHT40 (both have I2C address 0x44, so each sits on its own I2C bus)
        Sensor 1: SDA 21, SCL 22   (Wire)
        Sensor 2: SDA 32, SCL 33   (Wire1)
    - MQ-136 H2S module: AO -> voltage divider (5 V -> 3.3 V) -> GPIO 34
    - 4-channel relay board (active LOW): Fan 26, Cooling 27, UV-C 25, Aux 13
    - Setup button: BOOT (GPIO 0). Hold 5 s to forget Wi-Fi and reopen setup.
    - Power: 5 V adapter (3 A recommended with 4 relays + MQ heater)

  Libraries (Arduino Library Manager)
    - Adafruit SHT4x
    - ArduinoJson (v7)
    Board: "ESP32 Dev Module" (esp32 core 3.x)

  Wi-Fi setup — two ways
    1. Hotspot: on first boot the node starts Wi-Fi "Onio-Setup-XXXX" (password onio1234).
       Join it from a phone; the setup page opens (or go to http://192.168.4.1).
       Pick your Wi-Fi, enter the password, server URL, device ID and key. Save.
    2. USB: the serial protocol below is available for a separate serial client.
       USB setup is not yet connected to the Onio app.

  Serial protocol (115200 baud, one JSON object per line)
    -> {"cmd":"info"}                       <- {"type":"info","id":...,"fw":...,"wifi":...,"ip":...}
    -> {"cmd":"scan"}                       <- {"type":"scan","networks":[{"ssid":..,"rssi":..,"secure":..}]}
    -> {"cmd":"wifi","ssid":..,"pass":..,"server":..,"id":..,"key":..}
                                            <- {"type":"wifi","ok":true,"ip":"192.168.1.42"} or {"ok":false,"error":..}
*/

#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Wire.h>
#include <Adafruit_SHT4x.h>
#include <ArduinoJson.h>

#define FW_VERSION "0.1.0"

// ---------- Pins ----------
const int PIN_SDA1 = 21, PIN_SCL1 = 22;
const int PIN_SDA2 = 32, PIN_SCL2 = 33;
const int PIN_MQ = 34;
const int PIN_BTN = 0;
const int RELAY_PINS[4] = {26, 27, 25, 13};  // fan, cooling, uvc, aux
const char* RELAY_NAMES[4] = {"fan", "cooling", "uvc", "aux"};
const bool RELAY_ACTIVE_LOW = true;

// ---------- MQ-136 calibration (adjust after burn-in) ----------
const float MQ_VC = 5.0;         // sensor supply
const float MQ_RL = 10.0;        // load resistor on module, kΩ
const float MQ_DIVIDER = 1.5;    // AO voltage / ADC voltage (e.g. 10k/20k divider)
float mqR0 = 20.0;               // Rs in clean air, kΩ — calibrate and store
const float MQ_A = 36.737, MQ_B = -3.536;  // H2S curve from datasheet fit

// ---------- State ----------
Preferences prefs;
WebServer web(80);
DNSServer dns;
Adafruit_SHT4x sht1, sht2;
bool sht1ok = false, sht2ok = false;
bool apMode = false;

String cfgSsid, cfgPass, cfgServer, cfgId, cfgKey;
uint32_t intervalMs = 30000;
uint32_t lastPost = 0, lastRead = 0, btnDownAt = 0;

float t1 = NAN, rh1 = NAN, t2 = NAN, rh2 = NAN, h2s = NAN;
int h2sRaw = 0;
bool relayOn[4] = {false, false, false, false};
bool relayAuto[4] = {true, true, true, true};

// Local rules so equipment keeps working without internet. Updated from the app.
struct Rules {
  float fanRhOn = 72, fanRhOff = 68, fanH2sOn = 0.8;
  float coolTempOn = 31, coolTempOff = 29, coolRhMax = 65;
  float uvcH2sOn = 1.0; int uvcCycleMin = 20;
} rules;
uint32_t uvcUntil = 0, uvcRestUntil = 0;

// ---------- Helpers ----------
void setRelay(int i, bool on) {
  relayOn[i] = on;
  digitalWrite(RELAY_PINS[i], (on ^ RELAY_ACTIVE_LOW) ? HIGH : LOW);
}

String chipSuffix() {
  uint64_t mac = ESP.getEfuseMac();
  char buf[5];
  snprintf(buf, sizeof(buf), "%04X", (uint16_t)(mac >> 32));
  return String(buf);
}

void loadConfig() {
  prefs.begin("onio", true);
  cfgSsid = prefs.getString("ssid", "");
  cfgPass = prefs.getString("pass", "");
  cfgServer = prefs.getString("server", "");
  cfgId = prefs.getString("id", "");
  cfgKey = prefs.getString("key", "");
  mqR0 = prefs.getFloat("r0", mqR0);
  prefs.end();
}

void saveConfig(const String& ssid, const String& pass, const String& server, const String& id, const String& key) {
  prefs.begin("onio", false);
  prefs.putString("ssid", ssid);
  prefs.putString("pass", pass);
  if (server.length()) prefs.putString("server", server);
  if (id.length()) prefs.putString("id", id);
  if (key.length()) prefs.putString("key", key);
  prefs.end();
  loadConfig();
}

void forgetWifi() {
  prefs.begin("onio", false);
  prefs.remove("ssid");
  prefs.remove("pass");
  prefs.end();
}

bool connectWifi(uint32_t timeoutMs) {
  if (!cfgSsid.length()) return false;
  WiFi.mode(apMode ? WIFI_AP_STA : WIFI_STA);
  WiFi.begin(cfgSsid.c_str(), cfgPass.c_str());
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < timeoutMs) delay(250);
  return WiFi.status() == WL_CONNECTED;
}

String scanJson() {
  int n = WiFi.scanNetworks(false, false);
  JsonDocument doc;
  doc["type"] = "scan";
  JsonArray arr = doc["networks"].to<JsonArray>();
  for (int i = 0; i < n && i < 20; i++) {
    if (WiFi.SSID(i).isEmpty()) continue;
    JsonObject o = arr.add<JsonObject>();
    o["ssid"] = WiFi.SSID(i);
    o["rssi"] = WiFi.RSSI(i);
    o["secure"] = WiFi.encryptionType(i) != WIFI_AUTH_OPEN;
  }
  WiFi.scanDelete();
  String out;
  serializeJson(doc, out);
  return out;
}

// ---------- Setup page (served in hotspot mode) ----------
const char SETUP_HTML[] PROGMEM = R"HTML(<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Onio setup</title>
<style>
*{box-sizing:border-box}body{margin:0;font:15px -apple-system,Segoe UI,Roboto,sans-serif;color:#171717;background:#fafafa}
main{max-width:420px;margin:0 auto;padding:28px 20px}
.logo{display:flex;align-items:center;gap:10px;font-weight:600;font-size:18px;letter-spacing:-.02em}
.mark{width:28px;height:28px;border-radius:8px;background:#1c1c1c;position:relative}
.mark:after{content:"";position:absolute;inset:9px 9px 5px;border-radius:50%;background:#3ecf8e}
h1{font-size:22px;letter-spacing:-.02em;margin:24px 0 4px}p{color:#707070;margin:0 0 18px;line-height:1.5}
.card{background:#fff;border:1px solid #ededed;border-radius:14px;padding:6px}
.net{display:flex;justify-content:space-between;padding:12px;border-radius:10px;cursor:pointer}
.net:hover,.net.sel{background:#ecfaf3}.muted{color:#a3a3a3;font-size:13px}
label{display:block;font-size:13px;font-weight:500;margin:16px 0 6px}
input{width:100%;height:42px;border:1px solid #dfdfdf;border-radius:10px;padding:0 12px;font:inherit}
input:focus{outline:none;border-color:#3ecf8e;box-shadow:0 0 0 3px #3ecf8e33}
button{width:100%;height:44px;margin-top:20px;border:0;border-radius:10px;background:#3ecf8e;color:#171717;font:600 15px inherit;cursor:pointer}
details{margin-top:16px}summary{cursor:pointer;color:#707070;font-size:13px}
</style></head><body><main>
<div class="logo"><span class="mark"></span>onio</div>
<h1>Connect this module</h1><p>Choose the warehouse Wi-Fi. The module joins it and starts sending readings.</p>
<div class="card" id="list"><div class="net muted">Scanning…</div></div>
<form method="post" action="/save">
<label for="ssid">Network</label><input id="ssid" name="ssid" required>
<label for="pass">Password</label><input id="pass" name="pass" type="password">
<details><summary>Server and device</summary>
<label for="server">Server URL</label><input id="server" name="server" placeholder="https://your-app.vercel.app/api/ingest" value="%SERVER%">
<label for="id">Device ID</label><input id="id" name="id" placeholder="KSH-1044" value="%ID%">
<label for="key">Device key</label><input id="key" name="key" type="password" placeholder="Leave blank to keep">
</details>
<button type="submit">Save and connect</button></form>
</main><script>
fetch('/scan').then(r=>r.json()).then(d=>{const l=document.getElementById('list');l.innerHTML='';
d.networks.sort((a,b)=>b.rssi-a.rssi).forEach(n=>{const e=document.createElement('div');e.className='net';
e.innerHTML='<span></span><span class="muted">'+(n.secure?'Secured · ':'')+n.rssi+' dBm</span>';e.firstChild.textContent=n.ssid;
e.onclick=()=>{document.querySelectorAll('.net').forEach(x=>x.classList.remove('sel'));e.classList.add('sel');
document.getElementById('ssid').value=n.ssid;document.getElementById('pass').focus()};l.appendChild(e)});
if(!d.networks.length)l.innerHTML='<div class="net muted">No networks found. Type the name below.</div>'});
</script></body></html>)HTML";

void startPortal() {
  apMode = true;
  String apName = "Onio-Setup-" + chipSuffix();
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP(apName.c_str(), "onio1234");
  dns.start(53, "*", WiFi.softAPIP());

  web.on("/", HTTP_GET, []() {
    String html = FPSTR(SETUP_HTML);
    html.replace("%SERVER%", cfgServer);
    html.replace("%ID%", cfgId);
    web.send(200, "text/html", html);
  });
  web.on("/scan", HTTP_GET, []() { web.send(200, "application/json", scanJson()); });
  web.on("/save", HTTP_POST, []() {
    String ssid = web.arg("ssid");
    if (!ssid.length() || ssid.length() > 32 || web.arg("pass").length() > 64) {
      web.send(400, "text/plain", "Invalid network name or password");
      return;
    }
    saveConfig(ssid, web.arg("pass"), web.arg("server"), web.arg("id"), web.arg("key"));
    web.send(200, "text/html", "<meta name=viewport content='width=device-width'><p style='font-family:sans-serif;padding:24px'>Saved. The module is restarting and will join <b>" + ssid + "</b>. You can close this page.</p>");
    delay(1500);
    ESP.restart();
  });
  // Captive portal: send every unknown URL to the setup page.
  web.onNotFound([]() {
    web.sendHeader("Location", "http://192.168.4.1/", true);
    web.send(302, "text/plain", "");
  });
  web.begin();
  Serial.printf("{\"type\":\"portal\",\"ap\":\"%s\",\"ip\":\"192.168.4.1\"}\n", apName.c_str());
}

// ---------- Serial provisioning (used by the app over USB) ----------
void handleSerial() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  JsonDocument in;
  if (deserializeJson(in, line)) return;
  String cmd = in["cmd"] | "";

  if (cmd == "info") {
    JsonDocument out;
    out["type"] = "info";
    out["id"] = cfgId;
    out["fw"] = FW_VERSION;
    out["wifi"] = cfgSsid;
    out["connected"] = WiFi.status() == WL_CONNECTED;
    out["ip"] = WiFi.localIP().toString();
    serializeJson(out, Serial);
    Serial.println();
  } else if (cmd == "scan") {
    Serial.println(scanJson());
  } else if (cmd == "wifi") {
    String ssid = in["ssid"] | "";
    String pass = in["pass"] | "";
    if (!ssid.length() || ssid.length() > 32 || pass.length() > 64) {
      Serial.println("{\"type\":\"wifi\",\"ok\":false,\"error\":\"Invalid network name or password\"}");
      return;
    }
    saveConfig(ssid, pass, in["server"] | "", in["id"] | "", in["key"] | "");
    bool ok = connectWifi(15000);
    JsonDocument out;
    out["type"] = "wifi";
    out["ok"] = ok;
    if (ok) out["ip"] = WiFi.localIP().toString();
    else out["error"] = "Could not join. Check the password and signal.";
    serializeJson(out, Serial);
    Serial.println();
  }
}

// ---------- Sensors ----------
void readSensors() {
  sensors_event_t hum, temp;
  if (sht1ok && sht1.getEvent(&hum, &temp)) { t1 = temp.temperature; rh1 = hum.relative_humidity; }
  if (sht2ok && sht2.getEvent(&hum, &temp)) { t2 = temp.temperature; rh2 = hum.relative_humidity; }

  h2sRaw = analogRead(PIN_MQ);
  float vOut = (h2sRaw / 4095.0f) * 3.3f * MQ_DIVIDER;
  if (vOut > 0.05f) {
    float rs = MQ_RL * (MQ_VC - vOut) / vOut;
    h2s = MQ_A * powf(rs / mqR0, MQ_B);
  }
}

// ---------- Local automation ----------
void runRules() {
  float rh = max(isnan(rh1) ? 0 : rh1, isnan(rh2) ? 0 : rh2);
  float top = isnan(t2) ? t1 : t2;
  float gas = isnan(h2s) ? 0 : h2s;
  uint32_t now = millis();

  if (relayAuto[0]) {
    if (gas >= rules.fanH2sOn || rh >= rules.fanRhOn) setRelay(0, true);
    else if (gas < rules.fanH2sOn * 0.75f && rh < rules.fanRhOff) setRelay(0, false);
  }
  if (relayAuto[1] && !isnan(top)) {
    if (top >= rules.coolTempOn && rh < rules.coolRhMax) setRelay(1, true);
    else if (top < rules.coolTempOff || rh >= rules.coolRhMax + 3) setRelay(1, false);
  }
  if (relayAuto[2]) {
    if (relayOn[2] && now >= uvcUntil) { setRelay(2, false); uvcRestUntil = now + 40UL * 60 * 1000; }
    else if (!relayOn[2] && gas >= rules.uvcH2sOn && now >= uvcRestUntil) {
      setRelay(2, true);
      uvcUntil = now + (uint32_t)rules.uvcCycleMin * 60 * 1000;
    }
  }
}

// ---------- Cloud check-in ----------
void applyCommand(JsonObject cmd) {
  if (cmd.isNull()) return;
  JsonObject r = cmd["relays"];
  for (int i = 0; i < 4; i++) {
    JsonVariant v = r[RELAY_NAMES[i]];
    if (v.isNull()) continue;
    if (v.is<const char*>() && String(v.as<const char*>()) == "auto") relayAuto[i] = true;
    else if (v.is<bool>()) { relayAuto[i] = false; setRelay(i, v.as<bool>()); }
  }
  if (cmd["intervalSec"].is<int>()) intervalMs = constrain(cmd["intervalSec"].as<int>(), 5, 3600) * 1000UL;
  JsonObject ru = cmd["rules"];
  if (!ru.isNull()) {
    rules.fanRhOn = ru["fanRhOn"] | rules.fanRhOn;
    rules.fanRhOff = ru["fanRhOff"] | rules.fanRhOff;
    rules.fanH2sOn = ru["fanH2sOn"] | rules.fanH2sOn;
    rules.coolTempOn = ru["coolTempOn"] | rules.coolTempOn;
    rules.coolTempOff = ru["coolTempOff"] | rules.coolTempOff;
    rules.coolRhMax = ru["coolRhMax"] | rules.coolRhMax;
    rules.uvcH2sOn = ru["uvcH2sOn"] | rules.uvcH2sOn;
    rules.uvcCycleMin = ru["uvcCycleMin"] | rules.uvcCycleMin;
  }
}

void addReading(JsonDocument& doc, const char* key, float v) {
  if (isnan(v)) doc[key] = nullptr;
  else doc[key] = roundf(v * 100) / 100;
}

void postTelemetry() {
  if (WiFi.status() != WL_CONNECTED || !cfgServer.length() || !cfgId.length()) return;

  JsonDocument doc;
  doc["id"] = cfgId;
  doc["fw"] = FW_VERSION;
  doc["uptime"] = millis() / 1000;
  doc["rssi"] = WiFi.RSSI();
  doc["ip"] = WiFi.localIP().toString();
  addReading(doc, "t1", t1);
  addReading(doc, "rh1", rh1);
  addReading(doc, "t2", t2);
  addReading(doc, "rh2", rh2);
  addReading(doc, "h2s", h2s);
  doc["h2s_raw"] = h2sRaw;
  for (int i = 0; i < 4; i++) {
    doc["relays"][RELAY_NAMES[i]] = relayOn[i];
    doc["auto"][RELAY_NAMES[i]] = relayAuto[i];
  }
  String body;
  serializeJson(doc, body);

  HTTPClient http;
  WiFiClientSecure secure;
  WiFiClient plain;
  if (cfgServer.startsWith("https")) {
    // TODO before production: secure.setCACert(ROOT_CA) instead of skipping certificate checks.
    secure.setInsecure();
    http.begin(secure, cfgServer);
  } else {
    http.begin(plain, cfgServer);  // local testing on your LAN only
  }
  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " + cfgKey);
  int code = http.POST(body);
  if (code == 200) {
    JsonDocument res;
    if (!deserializeJson(res, http.getString())) applyCommand(res["command"]);
  }
  Serial.printf("{\"type\":\"post\",\"status\":%d}\n", code);
  http.end();
}

// ---------- Arduino ----------
void setup() {
  Serial.begin(115200);
  Serial.setTimeout(50);
  pinMode(PIN_BTN, INPUT_PULLUP);
  for (int i = 0; i < 4; i++) { pinMode(RELAY_PINS[i], OUTPUT); setRelay(i, false); }
  analogReadResolution(12);

  Wire.begin(PIN_SDA1, PIN_SCL1);
  Wire1.begin(PIN_SDA2, PIN_SCL2);
  sht1ok = sht1.begin(&Wire);
  sht2ok = sht2.begin(&Wire1);
  if (sht1ok) sht1.setPrecision(SHT4X_HIGH_PRECISION);
  if (sht2ok) sht2.setPrecision(SHT4X_HIGH_PRECISION);

  loadConfig();
  if (!connectWifi(20000)) startPortal();
}

void loop() {
  if (apMode) { dns.processNextRequest(); web.handleClient(); }
  handleSerial();

  // Hold BOOT for 5 s: forget Wi-Fi and restart into setup.
  if (digitalRead(PIN_BTN) == LOW) {
    if (!btnDownAt) btnDownAt = millis();
    else if (millis() - btnDownAt > 5000) { forgetWifi(); ESP.restart(); }
  } else btnDownAt = 0;

  uint32_t now = millis();
  if (now - lastRead >= 2000) { lastRead = now; readSensors(); runRules(); }
  if (now - lastPost >= intervalMs) { lastPost = now; postTelemetry(); }

  // Wi-Fi dropped: keep relays running locally, retry quietly.
  if (!apMode && WiFi.status() != WL_CONNECTED && now % 30000 < 20) WiFi.reconnect();
}
