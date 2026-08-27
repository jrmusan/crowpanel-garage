# CrowPanel Garage Knob

ESPHome firmware for an [Elecrow CrowPanel 1.28"](https://www.elecrow.com/) ESP32-S3 rotary HMI. One knob shows house lock state and controls two Home Assistant garage covers.

## What it does

- **Standby** — lock if both doors are closed (`SECURE`), unlocked if either is open or moving (`OPEN`). Rotary is ignored.
- **1× press** — Main door. Clockwise closes, counterclockwise opens. Press while moving to stop; press while still to return to standby.
- **2× press** — same for the Workshop door. Double-press on a control screen switches doors.
- **30s idle** on a control screen returns to standby.

Home Assistant door motion updates the lock and LEDs. It does not jump you into a control screen.

## Hardware

- CrowPanel 1.28" round IPS (GC9A01, 240×240) with rotary encoder and CST816 touch
- Power from the port labeled **USB** (5V; spec is 5V/1A)

## Requirements

- [ESPHome](https://esphome.io/) 2025.10.0 or newer
- Home Assistant with two `cover.*` garage doors (ratgdo, etc.)
- After adoption: enable **Allow the device to perform Home Assistant actions**

## Flash

```bash
cp secrets.yaml.example secrets.yaml
# edit secrets.yaml: Wi-Fi, keys, and your two cover entity IDs

python3 -m venv .venv
.venv/bin/pip install esphome
```

First flash with the board on USB:

```bash
.venv/bin/esphome run crowpanel-garage.yaml
```

Optional bring-up (test card, encoder/touch logs, LED rainbow):

```bash
.venv/bin/esphome run crowpanel-bringup.yaml
```

USB can leave the ESP32-S3 in download mode. After Wi-Fi is up, prefer OTA:

```bash
.venv/bin/esphome run crowpanel-garage.yaml --device HOSTNAME.local --no-logs
```

Then adopt **Garage Knob** in Home Assistant (ESPHome integration) and allow HA actions.

## Configure

Edit substitutions in `crowpanel-garage.yaml` for name, backlight, and idle timeout. Door entities live in `secrets.yaml` so a public clone does not include your home’s IDs.

Duplicate the YAML (change `device_name`) for a second identical panel.

## Lovelace (optional)

`extras/lovelace/garage-door-status-card.js` is a small custom card for a garage `cover` entity. Copy it into Home Assistant `www/` and add a resource if you want it. It is not required for the knob.

## Layout

```
crowpanel-garage.yaml   # product firmware
crowpanel-bringup.yaml  # first-boot hardware check
packages/hardware.yaml  # CrowPanel pins and drivers
packages/ui.yaml        # LVGL screens and knob logic
images/                 # lock + door glyphs
```
