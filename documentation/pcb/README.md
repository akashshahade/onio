# Onio Node S1 breakout PCB

This is a 2-layer ESP32 breakout, 90 × 80 mm. The ESP32, sensors, OLED and relay module stay as plug-in parts. The board carries the sockets, the 5 V input terminal, the MQ divider, and the I2C pull-ups.

The relay module is not mounted on this PCB. Wire a 5 V 4-channel relay board to **J2** with jumper wires or a screw terminal: 5V, GND, IN1, IN2, IN3, IN4.

## Fabrication files

Upload `onio-carrier-gerber.zip` to the PCB manufacturer.

| File | Layer |
|---|---|
| `onio-F_Cu.GTL` | Top copper |
| `onio-B_Cu.GBL` | Bottom copper and GND pour |
| `onio-F_Mask.GTS` | Top solder mask |
| `onio-B_Mask.GBS` | Bottom solder mask |
| `onio-F_Silk.GTO` | Top silkscreen |
| `onio-B_Silk.GBO` | Bottom silkscreen |
| `onio-Edge_Cuts.GKO` | Board outline, 90 × 80 mm |
| `onio.DRL` | Drill file |

Order a 2-layer board, 1.6 mm, with HASL or ENIG. Ask the fab to use the supplied drill file and outline.

## Open in EasyEDA

**EasyEDA Standard** ([https://easyeda.com/editor](https://easyeda.com/editor)):

1. **File → Open → EasyEDA...**
2. Choose **Import File**
3. Open `onio-carrier-pcb.json`
4. Open `onio-carrier-schematic.json` the same way

**EasyEDA Pro**:

1. **File → Import → EasyEDA Standard Edition**
2. Import `onio-carrier-easyeda.zip`

After it opens, rebuild the bottom GND copper area, then run DRC. This layout was checked in EasyEDA Standard: 13 of 13 nets routed, 0 DRC errors.

## What plugs in

| Socket | Connection |
|---|---|
| U1 | ESP32 DevKit V1, 30-pin. USB toward the bottom edge. **TL** marks the left-top corner. |
| J1 | 5 V 2 A adapter. **+** and **−** are marked. |
| J2 | Relay board: 5V, GND, IN1 fan, IN2 pad, IN3 UV-C, IN4 aux |
| J3 | Core SHT40: 3V3, GND, SDA, SCL |
| J4 | Top SHT40: 3V3, GND, SDA, SCL |
| J5 | OLED: 3V3, GND, SDA, SCL |
| J6 | MQ-136: 5V, GND, AO, DO |

Match the silk labels. Module pin order is not the same on every board.

The back of the board is marked **ONIO**, **by Akash Shahade**, and **Copyright 2027**.

## Firmware pins

| Function | ESP32 pin |
|---|---|
| Core / OLED SDA SCL | GPIO 21 / 22 |
| Top SDA SCL | GPIO 32 / 33 |
| MQ ADC after divider | GPIO 34 |
| Fan / cooling / UV-C / aux | GPIO 26 / 27 / 25 / 13 |

## Zero PCB first

Build the first prototype on a zero PCB while this board is being made. Use an **80 × 120 mm** perfboard with 2.54 mm holes. That size fits the 30-pin ESP32, the resistor divider, the pull-ups, and the sensor and relay headers.

## Before you order

- Confirm your ESP32 is the 30-pin DevKit V1 with 25.4 mm row spacing.
- Use a 5 V active-low relay module. Do not use a 12 V solid-state relay on this board.
- Keep SHT40 and OLED on 3.3 V.
- Power the fan, cooling pad and UV-C from their own supply.
- Measure the enclosure inside. A 90 mm board does not fit a box that is only 90 mm on the outside.
- Confirm the adapter polarity on J1 before powering the ESP32.
