/*
  Onio Node S1 — ESP32 firmware

  Hardware
    - 2 × SHT40 probes at 3.3 V only. Both use I2C address 0x44, so each sits on its own bus.
        Sensor 1 core: SDA 21, SCL 22   (Wire)   Red 3V3, Black GND, Yellow SDA, Green SCL
        Sensor 2 top:  SDA 32, SCL 33   (Wire1)  same colours
        Add 4.7 kΩ pull-ups from each SDA and SCL line to 3.3 V if the module does not already have them.
    - 0.96" SSD1306 OLED, I2C 0x3C, shares Wire with sensor 1: SDA 21, SCL 22, VCC 3.3 V
    - MQ-136 H2S module at 5 V. AO -> 10 kΩ / 20 kΩ divider -> GPIO 34. Do not feed AO straight into the ESP32.
    - 5 V 4-channel relay board, active LOW: Fan 26, Cooling 27, UV-C 25, Aux 13
    - Setup button: BOOT (GPIO 0). Hold 5 s to forget Wi-Fi and reopen setup.
    - Power: 5 V 2 A adapter for the ESP32, sensors, OLED and relay board. Power the fan, UV-C and cooling pad from their own supply.

  Relay thresholds (from the first prototype)
    Temp > 30 °C                 Fan + cooling pad ON
    RH > 70 %                    UV-C ON
    Gas raw > baseline + 30 %    UV-C ON, alarm on OLED
    All within limits            Relays OFF
    Spare / aux                  unused

  Libraries (Arduino Library Manager)
    - Adafruit SHT4x
    - Adafruit SSD1306
    - Adafruit GFX Library
    - ArduinoJson (v7)
    Board: "ESP32 Dev Module" (esp32 core 3.x)

  Wi-Fi setup
    On first boot the node starts Wi-Fi "Onio-Setup-XXXX" (password onio1234).
    Join it from a phone; the setup page opens (or go to http://192.168.4.1).
    Pick your Wi-Fi, enter the password, server URL, device ID and key. Save.
    USB serial setup is available for a separate serial client. It is not yet connected to the Onio app.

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
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>

#define FW_VERSION "0.3.0"

// ---------- Pins ----------
const int PIN_SDA1 = 21, PIN_SCL1 = 22;
const int PIN_SDA2 = 32, PIN_SCL2 = 33;
const int PIN_MQ = 34;
const int PIN_BTN = 0;
const int RELAY_PINS[4] = {26, 27, 25, 13};  // fan, cooling, uvc, aux
const char* RELAY_NAMES[4] = {"fan", "cooling", "uvc", "aux"};
const bool RELAY_ACTIVE_LOW = true;

// ---------- Thresholds from the first prototype ----------
const float TEMP_THRESHOLD_C = 30.0;
const float HUMIDITY_THRESHOLD = 70.0;
const float GAS_SPIKE_PERCENT = 30.0;
const int BASELINE_SAMPLES = 20;

// ---------- MQ-136 calibration (adjust after burn-in) ----------
const float MQ_VC = 5.0;
const float MQ_RL = 10.0;
const float MQ_DIVIDER = 1.5;
float mqR0 = 20.0;
const float MQ_A = 36.737, MQ_B = -3.536;

// ---------- State ----------
Preferences prefs;
WebServer web(80);
DNSServer dns;
Adafruit_SHT4x sht1, sht2;
Adafruit_SSD1306 display(128, 64, &Wire, -1);
bool sht1ok = false, sht2ok = false, oledOk = false;
bool apMode = false;
uint32_t bootedAt = 0;

String cfgSsid, cfgPass, cfgServer, cfgId, cfgKey;
uint32_t intervalMs = 15000;
uint32_t lastPost = 0, lastRead = 0, btnDownAt = 0;

float t1 = NAN, rh1 = NAN, t2 = NAN, rh2 = NAN, h2s = NAN;
int h2sRaw = 0;
bool relayOn[4] = {false, false, false, false};
bool relayAuto[4] = {true, true, true, true};
bool alarmActive = false;

float gasBaselineBuffer[BASELINE_SAMPLES];
int gasBufferIndex = 0;
bool gasBufferFilled = false;
float gasBaseline = 0;

struct Rules {
  float tempOn = TEMP_THRESHOLD_C;
  float rhOn = HUMIDITY_THRESHOLD;
  float gasSpikePercent = GAS_SPIKE_PERCENT;
} rules;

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

float maxValid(float a, float b) {
  if (isnan(a)) return b;
  if (isnan(b)) return a;
  return a > b ? a : b;
}

void updateGasBaseline() {
  if (!gasBufferFilled) return;
  float sum = 0;
  for (int i = 0; i < BASELINE_SAMPLES; i++) sum += gasBaselineBuffer[i];
  gasBaseline = sum / BASELINE_SAMPLES;
}

// ---------- Setup page (served in hotspot mode) ----------
const char SETUP_HTML[] PROGMEM = R"HTML(<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Onio setup</title>
<style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{font:16px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;color:#171717;background:#f6f7f6}
main{max-width:420px;margin:0 auto;padding:max(20px,env(safe-area-inset-top)) 16px max(20px,env(safe-area-inset-bottom))}
.logo{display:flex;align-items:center;gap:10px;font-weight:650;font-size:20px;letter-spacing:-.03em}
.mark{width:32px;height:32px;border-radius:9px;background:#1c1c1c;position:relative;flex:0 0 auto}
.mark:after{content:"";position:absolute;inset:10px 10px 6px;border-radius:50%;background:#3ecf8e}
.tag{margin:2px 0 0 42px;color:#707070;font-size:12px}
h1{font-size:24px;letter-spacing:-.03em;margin:22px 0 6px}p{color:#5f5f5f;margin:0 0 16px}
.card{background:#fff;border:1px solid #e6e6e6;border-radius:16px;padding:6px;max-height:220px;overflow:auto}
.net{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:48px;padding:10px 12px;border-radius:12px;cursor:pointer}
.net:hover,.net.sel{background:#ecfaf3}.muted{color:#8a8a8a;font-size:13px}
label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}
input{width:100%;height:48px;border:1px solid #d8d8d8;border-radius:12px;padding:0 12px;font:16px inherit;background:#fff}
input:focus{outline:none;border-color:#3ecf8e;box-shadow:0 0 0 3px #3ecf8e33}
button{width:100%;height:50px;margin-top:18px;border:0;border-radius:12px;background:#3ecf8e;color:#171717;font:650 16px inherit}
details{margin-top:14px;background:#fff;border:1px solid #e6e6e6;border-radius:14px;padding:10px 12px}
summary{cursor:pointer;color:#404040;font-size:14px;font-weight:600;min-height:28px}
footer{margin-top:22px;text-align:center;color:#8a8a8a;font-size:12px}
</style></head><body><main>
<div class="logo"><span class="mark"></span>onio</div>
<p class="tag">Smarter Crop Care</p>
<h1>Connect this module</h1><p>Choose the warehouse Wi-Fi. The module joins it and starts sending readings.</p>
<div class="card" id="list"><div class="net muted">Scanning…</div></div>
<form method="post" action="/save">
<label for="ssid">Network</label><input id="ssid" name="ssid" required autocomplete="off">
<label for="pass">Password</label><input id="pass" name="pass" type="password" autocomplete="current-password">
<details><summary>Server and device</summary>
<label for="server">Server URL</label><input id="server" name="server" placeholder="https://your-app.vercel.app/api/ingest" value="%SERVER%">
<label for="id">Device ID</label><input id="id" name="id" placeholder="KSH-1044" value="%ID%">
<label for="key">Device key</label><input id="key" name="key" type="password" placeholder="Leave blank to keep">
</details>
<button type="submit">Save and connect</button></form>
<footer>© 2027 Akash Shahade</footer>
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
    web.send(200, "text/html", "<meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0;font:16px sans-serif;background:#f6f7f6;color:#171717'><main style='max-width:420px;margin:0 auto;padding:28px 16px'><p style='font-weight:650'>onio</p><p>Saved. The module is restarting and will join <b>" + ssid + "</b>. You can close this page.</p><p style='color:#8a8a8a;font-size:12px'>© 2027 Akash Shahade</p></main>");
    delay(1500);
    ESP.restart();
  });
  web.onNotFound([]() {
    web.sendHeader("Location", "http://192.168.4.1/", true);
    web.send(302, "text/plain", "");
  });
  web.begin();
  Serial.printf("{\"type\":\"portal\",\"ap\":\"%s\",\"ip\":\"192.168.4.1\"}\n", apName.c_str());
}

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
  } else if (cmd == "calibrate") {
    float sum = 0;
    int n = 0;
    for (int i = 0; i < 15; i++) {
      readSensors();
      float vOut = (h2sRaw / 4095.0f) * 3.3f * MQ_DIVIDER;
      if (vOut > 0.05f) {
        sum += MQ_RL * (MQ_VC - vOut) / vOut;
        n++;
      }
      delay(200);
    }
    if (n) {
      mqR0 = sum / n;
      prefs.begin("onio", false);
      prefs.putFloat("r0", mqR0);
      prefs.end();
    }
    Serial.printf("{\"type\":\"calibrate\",\"ok\":%s,\"r0\":%.2f}\n", n ? "true" : "false", mqR0);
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

void readSensors() {
  sensors_event_t hum, temp;
  if (sht1ok && sht1.getEvent(&hum, &temp)) { t1 = temp.temperature; rh1 = hum.relative_humidity; }
  if (sht2ok && sht2.getEvent(&hum, &temp)) { t2 = temp.temperature; rh2 = hum.relative_humidity; }

  h2sRaw = analogRead(PIN_MQ);
  gasBaselineBuffer[gasBufferIndex] = h2sRaw;
  gasBufferIndex = (gasBufferIndex + 1) % BASELINE_SAMPLES;
  if (gasBufferIndex == 0) gasBufferFilled = true;
  updateGasBaseline();

  if (millis() - bootedAt < 60000) {
    h2s = NAN;
    return;
  }
  float vOut = (h2sRaw / 4095.0f) * 3.3f * MQ_DIVIDER;
  if (vOut > 0.05f) {
    float rs = MQ_RL * (MQ_VC - vOut) / vOut;
    h2s = MQ_A * powf(rs / mqR0, MQ_B);
  }
}

void drawMark(int x, int y) {
  display.drawCircle(x, y + 2, 8, SSD1306_WHITE);
  display.drawLine(x, y - 8, x, y - 5, SSD1306_WHITE);
  display.drawLine(x - 3, y + 1, x + 3, y + 4, SSD1306_WHITE);
}

void showSplash() {
  if (!oledOk) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  drawMark(64, 18);
  display.setTextSize(2);
  display.setCursor(40, 32);
  display.print("onio");
  display.setTextSize(1);
  display.setCursor(22, 52);
  display.print("Smarter Crop Care");
  display.display();
}

void printMaybe(float v, uint8_t decimals) {
  if (isnan(v)) display.print("--");
  else display.print(v, decimals);
}

void showReadings() {
  if (!oledOk) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print(cfgId.length() ? cfgId : "Onio node");
  display.setCursor(86, 0);
  display.print(WiFi.status() == WL_CONNECTED ? "WiFi" : (apMode ? "Setup" : "----"));
  display.drawFastHLine(0, 10, 128, SSD1306_WHITE);

  display.setTextSize(2);
  display.setCursor(0, 14);
  printMaybe(t1, 1);
  display.setCursor(70, 14);
  printMaybe(rh1, 0);
  display.setTextSize(1);
  display.setCursor(0, 31);
  display.print("CORE C");
  display.setCursor(70, 31);
  display.print("RH %");

  display.setCursor(0, 42);
  display.print("Top ");
  printMaybe(t2, 1);
  display.print("C  ");
  printMaybe(rh2, 0);
  display.print("%");

  display.setCursor(0, 54);
  if (millis() - bootedAt < 60000) display.print("H2S warming");
  else {
    display.print("H2S ");
    printMaybe(h2s, 2);
  }
  display.setCursor(78, 54);
  if (alarmActive) display.print("ALARM");
  else {
    display.print(relayOn[0] ? "F" : "-");
    display.print(relayOn[1] ? "P" : "-");
    display.print(relayOn[2] ? "U" : "-");
  }
  display.display();
}

void runRules() {
  float temp = maxValid(t1, t2);
  float rh = maxValid(rh1, rh2);
  bool tempTrigger = !isnan(temp) && temp > rules.tempOn;
  bool humidityTrigger = !isnan(rh) && rh > rules.rhOn;
  float gasRise = gasBaseline * (1.0f + (rules.gasSpikePercent / 100.0f));
  bool gasTrigger = gasBufferFilled && gasBaseline > 0 && h2sRaw > gasRise;
  alarmActive = gasTrigger;

  if (relayAuto[0]) setRelay(0, tempTrigger);
  if (relayAuto[1]) setRelay(1, tempTrigger);
  if (relayAuto[2]) setRelay(2, humidityTrigger || gasTrigger);
  if (relayAuto[3]) setRelay(3, false);
}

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
    rules.tempOn = ru["tempOn"] | rules.tempOn;
    rules.rhOn = ru["rhOn"] | rules.rhOn;
    rules.gasSpikePercent = ru["gasSpikePercent"] | rules.gasSpikePercent;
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
  doc["gas_baseline"] = roundf(gasBaseline);
  doc["alarm"] = alarmActive;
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
    secure.setInsecure();
    http.begin(secure, cfgServer);
  } else {
    http.begin(plain, cfgServer);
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

void setup() {
  Serial.begin(115200);
  Serial.setTimeout(50);
  bootedAt = millis();
  pinMode(PIN_BTN, INPUT_PULLUP);
  for (int i = 0; i < 4; i++) { pinMode(RELAY_PINS[i], OUTPUT); setRelay(i, false); }
  analogReadResolution(12);

  Wire.begin(PIN_SDA1, PIN_SCL1);
  Wire1.begin(PIN_SDA2, PIN_SCL2);
  sht1ok = sht1.begin(&Wire);
  sht2ok = sht2.begin(&Wire1);
  if (sht1ok) sht1.setPrecision(SHT4X_HIGH_PRECISION);
  if (sht2ok) sht2.setPrecision(SHT4X_HIGH_PRECISION);
  oledOk = display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  showSplash();
  delay(1800);

  for (int i = 0; i < BASELINE_SAMPLES; i++) {
    gasBaselineBuffer[i] = analogRead(PIN_MQ);
    delay(50);
  }
  gasBufferFilled = true;
  updateGasBaseline();
  showReadings();

  loadConfig();
  if (!connectWifi(20000)) startPortal();
}

void loop() {
  if (apMode) { dns.processNextRequest(); web.handleClient(); }
  handleSerial();

  if (digitalRead(PIN_BTN) == LOW) {
    if (!btnDownAt) btnDownAt = millis();
    else if (millis() - btnDownAt > 5000) { forgetWifi(); ESP.restart(); }
  } else btnDownAt = 0;

  uint32_t now = millis();
  if (now - lastRead >= 2000) { lastRead = now; readSensors(); runRules(); showReadings(); }
  if (now - lastPost >= intervalMs) { lastPost = now; postTelemetry(); }

  if (!apMode && WiFi.status() != WL_CONNECTED && now % 30000 < 20) WiFi.reconnect();
}
