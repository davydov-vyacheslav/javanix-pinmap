# Web UI

## Purpose

Mobile-friendly offline-capable PWA for managing and viewing projects. Screens are described in `docs/design/ui.md`.

## Requirements

### Requirement: Installable PWA
The app SHALL provide a web manifest and a service worker so it can be installed on phones.

#### Scenario: Install prompt
- WHEN a user opens the app on a supported mobile browser
- THEN it can be added to the home screen

### Requirement: Offline use
The app SHALL allow viewing and editing the user's projects without a network connection.

#### Scenario: Edit offline
- WHEN the user changes the transport mode of a pin while offline
- THEN it is saved in IndexedDB and shown on the map immediately

### Requirement: Sync on reconnect
The app SHALL keep a queue of writes and replay them in order when connectivity returns, and show sync status.

#### Scenario: Reconnect
- WHEN the network comes back with 3 queued writes
- THEN they are sent in order and the indicator shows "synced"

### Requirement: City search offline
The app SHALL download the city index after the first sign-in, keep it fresh with its `ETag`, and use it for city search when there is no connection.

#### Scenario: Offline search
- WHEN the user is offline and searches for "Bilb"
- THEN results come from the cached city index and include Bilbao

#### Scenario: Index refresh
- WHEN the app is online and the index changed
- THEN a conditional request downloads the new version

### Requirement: Connections
The app SHALL let the user place pins on the map without connecting them, connect one pin to another and choose the transport mode, change the mode or the origin of a connection, and remove a connection without deleting pins. These actions SHALL work offline.

#### Scenario: Place first, connect later
- WHEN the user places Bilbao and Gorliz and then drags from Bilbao to Gorliz and picks "Train"
- THEN a train connection from Bilbao to Gorliz is shown

#### Scenario: Disconnect
- WHEN the user taps a connection and chooses "Disconnect"
- THEN both pins stay, the connection disappears, and the later stops stay attached to their pin

### Requirement: Static map assets
The MapLibre style, fonts and sprites SHALL ship as static files of the app and carry the data attribution (OpenStreetMap contributors, GeoNames).

#### Scenario: Attribution
- WHEN the map is shown
- THEN the attribution text is visible

### Requirement: Map tiles offline
The app SHALL cache map tiles for regions the user has viewed.

#### Scenario: Revisit offline
- WHEN the user opens a project offline whose region was viewed before
- THEN the map renders from cache

### Requirement: Mobile layout
Core flows SHALL be usable on a 360px wide screen with touch input.

#### Scenario: Project map on phone
- WHEN the project map opens on a phone
- THEN the pin list is a bottom sheet and controls are at least 44px

### Requirement: Read-only shared view
The app SHALL hide edit controls on projects the user cannot edit.

#### Scenario: Shared project
- WHEN a visitor opens a shared link
- THEN there are no add, edit or delete controls

### Requirement: Pins carry their place
When the user picks a city, the app SHALL send the place (name, country code, coordinates) in the pin request.

#### Scenario: Add a pin offline
- WHEN the user picks Budapest from the cached city index while offline
- THEN the queued request contains the place of Budapest
