# Onio Node S1 — hardware reference

This is the build sheet for the current module. Relay thresholds come from the first prototype. Wi-Fi is **not** written into the firmware.

## Relay thresholds

| Condition | Action |
|---|---|
| Temperature > 30 °C | Fan ON and cooling pad ON |
| Humidity > 70% | UV-C ON |
| Gas raw reading > rolling baseline + 30% | UV-C ON, OLED shows ALARM |
| All readings within limits | Relays OFF |
| Spare / aux relay | Unused |

- Temperature uses the warmer of the core and top probes.
- Humidity uses the higher of the core and top probes.
- Gas baseline is the average of the last 20 raw MQ readings.
- The prototype comment table said RH > 75%. The prototype code itself used **70%**, so this module uses 70%.

## Power

Use a **5 V 2 A** adapter for the ESP32, sensors, OLED, and relay board.

The fan, UV-C lamp, and cooling pad must run from their own supply. Do not power those loads from the ESP32 5 V pin.

## BOM

| Qty | Part | Notes |
|---|---|---|
| 1 | ESP32 DevKit | Board: ESP32 Dev Module |
| 2 | SHT40 wired probe | 3.3 V only |
| 1 | MQ-136 module | 5 V heater; prototype H2S sensor |
| 1 | 0.96" SSD1306 OLED | I2C, address 0x3C |
| 1 | 5 V 4-channel relay | Active-low mechanical board |
| 1 | 5 V 2 A adapter | Electronics only |
| 4 | 4.7 kΩ resistors | I2C pull-ups, if the modules do not already have them |
| 1 | 10 kΩ resistor | MQ AO divider, top |
| 1 | 20 kΩ resistor | MQ AO divider, bottom |
| 1 | Enclosure | Must fit a 90 × 80 mm PCB. Measure the inside. A 158 × 90 mm box is too small if the short side is 90 mm outside. |
| 1 | Zero PCB | 80 × 120 mm, 2.54 mm holes, for the first wired prototype |
| 1 | Female headers and jumper wires | ESP32 socket, sensor headers, relay leads |
| 1 | 2-pin screw terminal | 5 V adapter input, marked + and − |
| 1 | Fan | Own supply |
| 1 | Cooling pad | Own supply |
| 1 | UV-C lamp | Own supply, with a lid cutoff |

Do not use a 12 V AC solid-state relay for this 5 V control board.

## Why 4.7 kΩ pull-up resistors?

I2C lines (SDA and SCL) are open-drain. A device can pull the line low, but it cannot drive the line high. A resistor from each line to 3.3 V pulls the line back up so the next bit can be sent.

4.7 kΩ is the usual value for a short 3.3 V I2C bus.

- Many OLED boards already include pull-ups.
- Some SHT40 breakout boards also include them.
- Bare wired probes and long cables often do not.

If a bus already has pull-ups, extra 4.7 kΩ resistors are usually still fine on a short cable. If the bus already has strong pull-ups on every module, skip extras. Never pull I2C up to 5 V.

Each SHT40 needs its own bus because both probes use address 0x44:

- Bus 1: core SHT40 + OLED
- Bus 2: top SHT40

## Pin map

| Function | ESP32 pin | Power |
|---|---|---|
| Core SHT40 SDA / SCL | GPIO 21 / 22 | 3.3 V |
| Top SHT40 SDA / SCL | GPIO 32 / 33 | 3.3 V |
| OLED SDA / SCL | GPIO 21 / 22 | 3.3 V |
| MQ-136 AO through divider | GPIO 34 | Sensor at 5 V |
| Relay fan | GPIO 26 | Relay board at 5 V |
| Relay cooling pad | GPIO 27 | Relay board at 5 V |
| Relay UV-C | GPIO 25 | Relay board at 5 V |
| Relay aux | GPIO 13 | Relay board at 5 V |
| Setup button | BOOT / GPIO 0 | On the DevKit |

Typical SHT40 wire colours: Red 3.3 V, Black GND, Yellow SDA, Green SCL. Confirm on the probe you receive.

MQ-136 divider:

```
MQ AO ---- 10 kΩ ---- GPIO 34
                 |
               20 kΩ
                 |
                GND
```

Never connect MQ AO straight to the ESP32. AO can reach 5 V.

## Wiring diagram

See `wiring.png` and `wiring.html` in this folder.

```mermaid
flowchart LR
  PSU["5V 2A adapter"] --> ESP["ESP32 DevKit"]
  PSU --> MQ["MQ-136"]
  PSU --> REL["5V 4-ch relay"]
  ESP -->|"3.3V"| SHT1["SHT40 core<br/>SDA 21 SCL 22"]
  ESP -->|"3.3V"| SHT2["SHT40 top<br/>SDA 32 SCL 33"]
  ESP -->|"3.3V"| OLED["OLED 0x3C<br/>SDA 21 SCL 22"]
  MQ -->|"AO"| DIV["10k / 20k divider"]
  DIV --> ADC["GPIO 34"]
  ESP --> REL
  REL --> LOADS["Fan / pad / UV-C<br/>own supply"]
```

Relay contacts switch the load supply. ESP32 GPIO only drives the relay inputs.

## Flash the firmware

1. Install Arduino IDE and the ESP32 board package.
2. Install Adafruit SHT4x, Adafruit SSD1306, Adafruit GFX Library, and ArduinoJson 7.
3. Open `firmware/onio_node/onio_node.ino`.
4. Select **ESP32 Dev Module** and the COM port.
5. Upload.

A new MQ-136 needs 24–48 hours of burn-in. The firmware ignores the ppm reading for the first 60 seconds after boot. After burn-in, send `{"cmd":"calibrate"}` over serial in clean air if you want a new R0.

## Connect Wi-Fi

Wi-Fi details are not stored in the code. Each site can use its own network.

1. Power the module. On first boot, or after holding BOOT for 5 seconds, it starts a hotspot.
2. On a phone, join **Onio-Setup-XXXX**.
3. Password: **onio1234**
4. Open **http://192.168.4.1**. If the phone does not open it, type that address.
5. Pick the warehouse 2.4 GHz Wi-Fi and enter the password.
6. Open **Server and device** and enter:
   - Server URL: `http://YOUR-PC-IP:3000/api/ingest` for local testing, or `https://your-app/api/ingest` when deployed
   - Device ID: for example `KSH-1044`
   - Device key: `dev-key` for local testing while `ONIO_DEVICE_KEYS` is empty
7. Tap **Save and connect**.
8. Rejoin your normal Wi-Fi.

The setup page preview is `ap-setup.html` in this folder. On the real module the network list comes from a live scan.

To change Wi-Fi later, hold BOOT for 5 seconds. The module forgets the saved network and opens the setup hotspot again.

## Connect the module to the app

1. Start the Onio app.
2. Sign in.
3. Open **Add device** and enter the same device ID used on the setup page.
4. After the module posts, Connectivity should show a live module.

Local ingest accepts `dev-key` when `.env.local` has an empty `ONIO_DEVICE_KEYS`. For a real install, set `ONIO_DEVICE_KEYS="KSH-1044:your-secret"` and enter that same secret on the setup page.

## OLED

On startup the screen shows the Onio mark, the name **onio**, and **Smarter Crop Care**. After that it shows:

- Device ID and Wi-Fi state
- Core temperature and humidity in large type
- Top temperature and humidity
- H2S, or `warming` for the first minute
- Fan / pad / UV-C as `F P U`, or `ALARM` on a gas spike

A visual preview is in `oled-preview.html`.

## PCB

The breakout is a 2-layer board, 90 × 80 mm, in `pcb/`. Upload `pcb/onio-carrier-gerber.zip` to the manufacturer. The ESP32, OLED and sensors plug into sockets. The relay module wires to J2: 5V, GND, IN1, IN2, IN3, IN4. Read `pcb/README.md` before ordering.

## What to do next

1. Order the BOM.
2. Wire the box using the pin map, or use the carrier PCB in `pcb/`. Keep sensor probes on 3.3 V.
3. Flash the firmware.
4. Burn in the MQ-136.
5. Run the phone setup and confirm the module appears in the app.
