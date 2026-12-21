# Onio - product status

Last reviewed: 18 December 2026

## What is Onio?

Onio is a crop-storage monitoring dashboard. It is intended to show sensor
readings from ESP32 modules, warn about problems and help control equipment
such as fans and cooling. Tagline: **Smarter Crop Care.**

## Current status: prototype

The interface is mostly a demo. Its readings, alerts, equipment status and
most connectivity settings are simulated. Do not rely on it to protect crops
or operate real equipment.

### Built so far

- Dashboard pages for overview, warehouse, devices, alerts, automation,
  connectivity, settings and support.
- Admin and operator demo profiles named Akash Shahade. These are not real
  authenticated accounts.
- Mobile-friendly layouts, tested in a browser at several phone sizes.
- Amanora Park Town, Hadapsar, Pune as the default location, plus an optional
  phone-location display. This is the phone's location, not the ESP32's.
- Starter ESP32 firmware: Wi-Fi setup hotspot and web page, sensor and relay
  code, local rules, HTTP telemetry and a device-command receiver.
- Starter server APIs for telemetry, recent readings and queued commands.
- A draft Supabase database schema, not connected to the app.
- A private local admin API token stored in `.env.local`.

### Important limitations

- The dashboard is not connected to real ESP32 readings or controls.
- Server readings and commands are stored only in memory. They disappear on
  restart and are not shared across server instances.
- The ESP32 firmware has not been compiled or tested on the actual hardware
  as part of this review. It is **not production-ready**.
- Firmware currently uses HTTP, not MQTT. MQTT, webhook, API-key, firmware
  update and notification screens include demo functionality.
- The setup hotspot has a shared default password, and firmware HTTPS currently
  skips certificate verification. Neither is acceptable for production.
- The local admin token protects admin APIs; the dashboard does not use it.
  Keep `.env.local` private and never put its token in browser code or firmware.
  The ESP32 uses a separate device key.

## What remains before launch

### 1. Decide and set up infrastructure

- [ ] Choose hosting, such as Vercel, and create the project.
- [ ] Create Supabase for users, warehouses, devices, readings, alerts and
      commands. Review and apply the draft schema and database security rules.
- [ ] Replace temporary in-memory storage with persistent database operations.
- [ ] Set up a domain, HTTPS, private environment variables, backups and
      monitoring. Local `.env.local` settings do not automatically deploy.

### 2. Connect the real app

- [ ] Replace simulated readings and status with real device data and history.
- [ ] Connect device registration, controls, automation rules and settings to
      the backend. Confirm commands are delivered and report their outcome.
- [ ] Add real sign-in, admin/operator permissions and warehouse access rules.
      Replace the temporary shared admin token with proper server-side sessions.
- [ ] Implement and test actual alerts and the desired notification channels.
- [ ] Implement webhooks, an external API and firmware updates if needed;
      clearly label or remove any demo-only controls until then.
- [ ] Choose HTTP or MQTT for device communication. MQTT is optional, not
      required for the existing HTTP design.

### 3. Finish the ESP32 and hardware

- [ ] Confirm the exact ESP32 board, sensors, power supply, wiring and relay
      hardware; compile the firmware with the required Arduino libraries.
- [ ] Bench-test Wi-Fi setup, reconnection, real sensor readings, telemetry,
      command handling and restart/power-loss behaviour with an actual device.
- [ ] Calibrate and validate sensors, especially the MQ-136; confirm that the
      sensor is suitable and accurate for the intended use.
- [ ] Add trustworthy TLS certificate verification, unique device credentials
      and secure provisioning; replace the shared setup-hotspot password.
- [ ] Design safe relay defaults, independent hardware interlocks and
      fail-safe behaviour for faulty sensors, lost connectivity and power
      failures. Have the complete electrical and UV-C system professionally
      reviewed before use. Do not connect real equipment until verified.
- [ ] Implement and test offline buffering and secure firmware updates if
      required; the current UI does not make these features real.

### 4. Verify and release

- [ ] Fix the existing TypeScript error in `src/lib/server/db.ts` and pass a
      production build, lint and automated tests.
- [ ] Test end-to-end with real devices and physical phones, including poor
      Wi-Fi, denied location permission, reboots and long-running operation.
- [ ] Review security, privacy, access controls, reliability and applicable
      electrical/product regulations.
- [ ] Prepare setup instructions, support, maintenance, recovery and a
      controlled pilot before a public launch.

## Admin token: how to use it

The token is generated once and saved locally in `.env.local`. An API client
must send its value in the `x-onio-admin` header. You do not need to paste it
into the source code. The current demo dashboard does not send this header.

If you later deploy the current API, set `ONIO_ADMIN_TOKEN` separately in the
hosting provider's server-side environment settings. Do not expose it through
a public environment variable or commit it. For local testing, the device key
is separate; with no device keys configured, the server accepts `dev-key` only
in development. Replace temporary credentials and authentication before
launch.
