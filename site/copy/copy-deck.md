# Copy deck

Rewrite the text under each `## [id]` heading, in your own voice.
Leave the ids alone. Inline markup is part of the text; keep it if you want it.
Blocks marked PLACEHOLDER still hold a dashed-underline note for you: replace the whole

Then run:  `python3 tools/copy-deck.py apply`

---

## [meta.description]
<!-- search-result summary, not shown on the page (keep under ~155 characters) | currently 23 words -->

Luke Tye: computer science at Oregon State, focused on security. This site is served from a Raspberry Pi in a case I designed.

## [hero.role]
<!-- one line under your name | currently 8 words -->

Cybersecurity Student at Oregon State

## [hero.bio.1]
<!-- opening paragraph: who you are and what this site is | currently 43 words -->

I learn systems and new concepts best by putting them into practice. The computer on the right is a full Raspberry Pi Homelab, complete with an SSD and a screen for a dashboard. It serves this webpage, backs up my Notion every night, serves as an ad blocker, and monitors prices for me three times a day.

## [hero.bio.2]
<!-- opening paragraph: who you are and what this site is | currently 12 words -->

Below is how the case is constructed as well as what services runs on it. 

## [case.heading]
<!-- heading for the case page | currently 2 words -->

The case

## [case.intro.1]
<!-- intro to the case, above the numbered parts | currently 40 words -->

Four printed parts and sixteen magnets around a Pi 5, an NVMe drive and the official 5 inch touchscreen. I modeled it in OpenSCAD, so every dimension is a parameter; making changing the glass clearance altering one number, not a full redraw.

## [case.intro.2]
<!-- intro to the case, above the numbered parts | currently 19 words -->

Hover a part to find it on the model, or click a number on the model to jump to the part.

## [case.part1.name]
<!-- part name, matches the number on the model | currently 1 words -->

Bezel

## [case.part1.spec]
<!-- short spec line under the part name | currently 4 words -->

front frame · black PETG filament

## [case.part1.text]
<!-- what this part is and anything you learned building it | currently 29 words | PLACEHOLDER -->

A 2 mm lip holds the display glass with 0.3 mm of clearance, so the glass sits snug without being clamped.

## [case.part2.name]
<!-- part name, matches the number on the model | currently 3 words -->

Touch Display 2

## [case.part2.spec]
<!-- short spec line under the part name | currently 8 words -->

5 in · 1280 × 720 · landscape

## [case.part2.text]
<!-- what this part is and anything you learned building it | currently 24 words -->

The official Raspberry Pi panel. It runs a small dashboard: the same time, uptime, load and temperature shown on the model's screen, with lots of room to add features.

## [case.part3.name]
<!-- part name, matches the number on the model | currently 2 words -->

Chassis plate 
## [case.part3.spec]
<!-- short spec line under the part name | currently 3 words -->

structural · white PETG filament

## [case.part3.text]
<!-- what this part is and anything you learned building it | currently 31 words -->

The backbone of the case. It clamps the display from behind and carries the Pi on standoffs, so the screen and the board are fixed to one part and the shells are only covers.

## [case.part4.name]
<!-- part name, matches the number on the model | currently 3 words -->

Raspberry Pi 5

## [case.part4.spec]
<!-- short spec line under the part name | currently 9 words -->

8 GB · BCM2712, 4× Cortex-A76 · Active Cooler

## [case.part4.text]
<!-- what this part is and anything you learned building it | currently 21 words -->

Runs Raspberry Pi OS (Debian 13) with Docker for the services and systemd for everything that has to survive a reboot.

## [case.part5.name]
<!-- part name, matches the number on the model | currently 5 words -->

X1001 HAT + NVMe SSD

## [case.part5.spec]
<!-- short spec line under the part name | currently 9 words -->

Geekworm X1001 · Patriot P320 256 GB · PCIe

## [case.part5.text]
<!-- what this part is and anything you learned building it | currently 27 words -->

The Pi boots from this drive instead of the microSD card. It mounts on top and leaves the 40-pin GPIO header free. Required due to volume of writes.

## [case.part6.name]
<!-- part name, matches the number on the model | currently 2 words -->

Rear cover

## [case.part6.spec]
<!-- short spec line under the part name | currently 3 words -->

magnetic · black PETG filament

## [case.part6.text]
<!-- what this part is and anything you learned building it | currently 25 words -->

Held on by magnets, so it comes off without tools. The ports open at the rim and the slots over the board are for airflow.

## [case.part7.name]
<!-- part name, matches the number on the model | currently 1 words -->

Stand

## [case.part7.spec]
<!-- short spec line under the part name | currently 5 words -->

removeable part · 18° lean  

## [case.part7.text]
<!-- what this part is and anything you learned building it | currently 33 words -->

Leans the screen back so it reads from a desk chair. 

## [build.printing.heading]
<!-- printing: printer, material, settings, what failed | currently 2 words -->

Printing it

## [build.printing.text]
<!-- printing: printer, material, settings, what failed | currently 29 words | PLACEHOLDER -->

Printed on an Elegoo Centauri Carbon 2, black with white accents.

## [build.ssd.heading]
<!-- why the SSD: the microSD story, in your words | currently 8 words -->

Why an SSD instead of the microSD card

## [build.ssd.text]
<!-- why the SSD: the microSD story, in your words | currently 56 words | PLACEHOLDER -->

A microSD card has no standard way to report wear, so it gives no warning before it fails, and a power cut in the middle of a write can corrupt it. An NVMe drive reports its own health and is rated for a known amount of writing. The SD card came included in with the Raspberry Pi, but without an official rating, running the entire Homelab off of the micro SD card creates much greater risk of corruption. 

## [build.ssd.figure1.caption]
<!-- caption under a live number | currently 8 words -->

written per day, averaged since the last boot

## [build.ssd.figure2.caption]
<!-- caption under a live number | currently 11 words -->

of the drive's rated life used, as the drive reports it

## [build.ssd.footnote]
<!-- small print under the table | currently 28 words -->

At 2.2 GB a day, 120 TB lasts well past the drive's 5-year warranty. Swap lives in compressed RAM (zram), so memory pressure doesn't turn into flash writes.

## [projects.heading]
<!-- heading for the projects page | currently 4 words -->

What runs on it

## [projects.intro]
<!-- line under the projects heading | currently 11 words -->

Everything here runs on the Pi above, unless it says otherwise.

## [projects.1.name]
<!-- part name, matches the number on the model | currently 1 words -->

pi-mcp

## [projects.1.sub]
<!-- project subtitle: stack and status | currently 6 words -->

Python · MCP server · live

## [projects.1.text]
<!-- project description | currently 41 words -->

Gives an AI agent three tools into my own hardware: a read-only health snapshot, a shell with a clamped timeout and capped output, and a Docker restart. Written in Python, two transports, behind a bearer token and a tailnet-only bind.

## [projects.1.tags]
<!-- project tool list | currently 7 words -->

Python · FastMCP · systemd · Tailscale

## [projects.2.name]
<!-- part name, matches the number on the model | currently 2 words -->

Price monitor

## [projects.2.sub]
<!-- project subtitle: stack and status | currently 7 words -->

n8n in Docker · live since June

## [projects.2.text]
<!-- project description | currently 49 words -->

Dozens of products across Amazon and other sites, scraped from the page and checked three times a day, with a Slack alert and a row in Notion when a price drops. I had a critical bug; it ran for weeks firing nothing, with the root cause being one trailing space outside a <code>{{ }}</code> that made n8n read the condition as text.

## [projects.2.tags]
<!-- project tool list | currently 5 words -->

n8n · Docker · JavaScript

## [projects.3.name]
<!-- part name, matches the number on the model | currently 2 words -->

Notion backup

## [projects.3.sub]
<!-- project subtitle: stack and status | currently 3 words -->

nightly · git

## [projects.3.text]
<!-- project description | currently 25 words | PLACEHOLDER -->

Exports my Notion workspace every night and commits it to git, so my notes never live in only one place.
## [projects.4.name]
<!-- part name, matches the number on the model | currently 1 words -->

savedsort

## [projects.4.sub]
<!-- project subtitle: stack and status | currently 2 words -->

in progress

## [projects.4.text]
<!-- project description | currently 28 words -->

Links I save on Instagram and TikTok get categorized by a classifier step and filed into Notion, so a saved video turns into something I can find again.
