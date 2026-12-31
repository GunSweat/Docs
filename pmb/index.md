---
layout: project
project: pmb
title: PMB
description: The protocol between PC and phone behind MobileScreen and MobileMic.
lead: "PMB (PcMobileBridge) is the connection between a PC and an Android phone. MobileScreen and MobileMic both run on it. It is a library for developers, so there is no app to install: the PC side is written in Rust, the phone side in Kotlin."
talk:
  left: "Phone"
  right: "PC"
  steps:
    - {dir: right, text: "UDP: PMB?mic"}
    - {dir: left, text: "UDP: PMB!my-pc"}
    - {dir: right, text: "Connect and say hello"}
    - {dir: note-right, text: "You press Accept"}
    - {dir: left, text: "0 (accepted)"}
    - {dir: right, text: "Data, Control"}
    - {dir: left, text: "Ack, Control"}
    - {dir: right, text: "Bye"}
---

## The short version

1. The phone asks the network: "Who runs this app?"
2. The PC answers with its name.
3. The phone connects and says who it is and what it wants.
4. You press **Accept** on the PC.
5. Both sides send messages until one of them says goodbye.

{% include talk.html %}

## Ways to connect

| Way | How | Accept needed |
|---|---|---|
| Wi-Fi | TCP | Yes, every time |
| USB | TCP through `adb reverse` | Yes, every time |
| Bluetooth | RFCOMM, found by the app's own ID | No, only paired devices get in |

| App | Name on the wire | Port |
|---|---|---|
| MobileScreen | `screen` | 47600 |
| MobileMic | `mic` | 47601 |

## Finding the PC

The phone sends `PMB?` plus the app name to everyone on the network and listens for 1.5 seconds. Every PC running that app answers `PMB!` plus its computer name. PCs running another app stay silent.

## Hello

All numbers are big-endian. The phone sends:

| Field | Bytes |
|---|---|
| `PMB` | 3 |
| Protocol version, currently 1 | 1 |
| Length of the app name, then the name | 1 + n |
| Mode, its meaning depends on the app | 1 |
| Length of the phone name, then the name | 2 + n |

The PC answers with one byte:

| Byte | Meaning |
|---|---|
| 0 | Accepted |
| 1 | Denied, or the wrong app |
| 2 | Busy, another phone is waiting for an answer |
| 3 | Accepted, but the app could not start |

You have 60 seconds to press Accept. After that it counts as denied. Only one phone is connected at a time: if you accept a new one, it replaces the old one.

## Messages

After that, every message looks the same: **kind** (1 byte), **length** (4 bytes), **content**.

| Kind | Name | Content |
|---|---|---|
| 1 | Data | Sound or one picture, at most 16 MiB |
| 2 | Ack | Empty. "I handled one Data message" |
| 3 | Control | Text like `mute 1`, at most 4 KiB |
| 4 | Bye | Empty. "I am closing on purpose" |

Control messages an app does not know are ignored.

### Try it

Type a control message and see the bytes that travel over the wire.

<div class="bytes">
<label for="message">Control message</label>
<input id="message" value="mute 1" maxlength="60" autocomplete="off" spellcheck="false">
<dl>
<div><dt>Kind (Control)</dt><dd>03</dd></div>
<div><dt>Length</dt><dd data-length>00 00 00 06</dd></div>
<div><dt>Content</dt><dd data-text>6D 75 74 65 20 31</dd></div>
</dl>
</div>

## Staying fast and alive

- **Pictures:** at most two are on the way without an Ack, and only the newest one waits. A slow connection skips pictures instead of falling behind.
- **Dead connections:** on the network, the PC ends a session when nothing arrives for 10 seconds.

## Safety

- The traffic is **not encrypted**. Only use it on networks you trust.
- Text from the network is cleaned and limited in length before it is shown.
- Messages above the size limit end the connection.

## Using it in your own app

Add it as a submodule. The [project page](https://github.com/GunSweat/PMB-PcMobileBridge#use-it) shows the setup and a short example for both sides.

The [exact specification](https://github.com/GunSweat/PMB-PcMobileBridge/blob/main/docs/protocol.md) is part of the project.
