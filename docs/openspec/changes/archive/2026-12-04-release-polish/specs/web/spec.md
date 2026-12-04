# web specification (delta: release-polish)

Fixes and polish from the UI/UX review before the first publication. Everything here changes or adds to the requirements of `portal-integration`, `map-ux` and `pin-graph`; where a requirement of those is touched it is named.

## ADDED Requirements

### Requirement: Menus stay on the screen
The account menu SHALL open inside the visible screen on every width (no part of it left of or right of the viewport), and the same holds for every popover and menu of the app.

#### Scenario: Phone
- WHEN the user opens the account menu on a 360 px wide screen
- THEN the whole menu, including its first letters, is inside the screen

### Requirement: Attribution is never covered
The map attribution (OpenStreetMap contributors, Protomaps, GeoNames) SHALL be visible as text on every screen size and SHALL NOT be covered by a button or any other element of the app. Its links SHALL be reachable by a target of at least 44 px height.

#### Scenario: Add pin button
- WHEN the project screen is shown on a 360 px wide screen
- THEN the "+ Add pin" button and the attribution do not overlap

### Requirement: Touch targets
Every control of the app that can be pressed, including the project menu button and the map zoom buttons, SHALL have a target of at least 44 by 44 px.

#### Scenario: Zoom buttons
- WHEN the map is shown
- THEN each zoom button is at least 44 px wide and high

### Requirement: Adding a pin from the cities near a tap
The Add pin form opened by a tap SHALL show "Use this point" first, then at most the three nearest cities, with a control that shows the rest. It SHALL NOT move the buttons while the cities load: the place of the list is reserved and a loading text is shown. When no city is near it SHALL say so. The form SHALL NOT put the keyboard over the list on a touch screen: the search field is not focused automatically when the form was opened by a tap on the map.

#### Scenario: A crowded place
- WHEN the user taps in Madrid on a 390 px wide screen
- THEN "Use this point" and three cities are on the screen without scrolling, and a control shows the others

#### Scenario: Loading
- WHEN the nearby cities are still loading
- THEN a loading text is shown and "Use this point" does not move when the list arrives

#### Scenario: Nothing near
- WHEN no city is within the radius
- THEN the form says that no city is near and offers "Use this point"

### Requirement: Search and loading feedback
The city search of the Add pin form SHALL show a loading text while it runs, and each result SHALL show the city, its region and the country name in the language of the app followed by the country code.

#### Scenario: Country name
- WHEN the user searches for "Bilb" in the English interface
- THEN Bilbao is listed as "Bilbao, Basque Country, Spain (ES)"

### Requirement: The camera follows a new pin
When a pin has been added and its place is outside the visible map, the camera SHALL ease to it (at once when the user prefers reduced motion).

#### Scenario: A far pin
- WHEN the user adds Bilbao while the map shows the Baltic
- THEN the map moves so that the Bilbao flag is visible

### Requirement: Danger actions look dangerous
"Delete project" and "Delete account", and every other irreversible action that is a button on a screen, SHALL be drawn in the danger colour.

#### Scenario: Settings
- WHEN the settings screen is shown
- THEN the "Delete account" button text is in the danger colour and the "Export my data" text is not

### Requirement: Confirmations are dialogs
Every confirmation SHALL be a modal dialog that makes the rest of the page inert, keeps focus inside, closes on Escape and returns focus to the control that opened it.

#### Scenario: Escape
- WHEN a confirmation is open and the user presses Escape
- THEN it closes and focus is back on the opener

### Requirement: The end of a session is explained
When a request is answered with 401 during a session, the app SHALL show the sign-in screen with the message "Your session has ended. Please sign in again."

#### Scenario: Session ends
- WHEN a signed-in user's session expires and the next request answers 401
- THEN the sign-in screen shows that the session has ended

### Requirement: Long names wrap
Long words in names of projects and pins SHALL wrap inside their card, menu or panel and SHALL NOT widen the page.

#### Scenario: A long word
- WHEN a project is named with 60 characters and no space
- THEN its card on a 360 px wide screen does not scroll the page sideways

### Requirement: The map loads when it is needed
The map code SHALL be loaded only for the screens that show a map. The sign-in, projects list and settings screens SHALL NOT download it.

#### Scenario: Settings
- WHEN the user opens the settings screen first
- THEN the map script and its worker are not requested

### Requirement: The connect handle stays reachable
The connection handle of the selected flag SHALL stay inside the visible map: near an edge it moves to the other side of the flag, and it avoids covering a neighbouring flag where there is room. A one-time hint SHALL explain the handle the first time a pin is selected, and long press (touch and hold) the first time a connection is selected on a touch screen.

#### Scenario: Right edge
- WHEN the selected flag is within 40 px of the right edge of the map
- THEN the handle is on its left side

#### Scenario: Hint
- WHEN the owner selects a pin for the first time
- THEN a hint explains how to connect it, and it does not appear again after it is dismissed

### Requirement: Connect without dragging
The context menu of a pin, and a press on an already selected pin, SHALL offer "Connect to…". After choosing it the pins that may be connected SHALL be highlighted exactly as during a drag; pressing one of them opens the transport choice; Escape, the Cancel button of the banner or a press on an empty place cancels. The drag from the handle stays.

#### Scenario: Connect by taps
- WHEN the user opens the menu of Gorliz, chooses "Connect to…", presses Cadaqués and chooses "Car"
- THEN a car connection between Gorliz and Cadaqués exists

#### Scenario: Cancel
- WHEN the user presses Escape after choosing "Connect to…"
- THEN nothing is created and the highlighting ends

### Requirement: Keys explain themselves
When the Delete key or Enter acts on a selected pin or connection and the action is not allowed, the app SHALL say why (the same text as the disabled menu item). Enter on a selected pin or connection SHALL open its menu.

#### Scenario: Connecting pin
- WHEN the user presses Delete with a pin of two connections selected
- THEN a message says its connections must be removed first and nothing is deleted

### Requirement: Empty and loading states
A project without pins SHALL show a hint ("Tap the map or press Add pin") and its "Fit to project" control SHALL be disabled. Screens SHALL show a loading indicator while the session is loading.

#### Scenario: Empty project
- WHEN the owner opens a project with no pins
- THEN the hint is shown and "Fit to project" is disabled

### Requirement: A tap on empty ground first clears
A press on an empty place of the map SHALL first clear the selection and open panels; only when nothing was selected SHALL it show the "Add pin here" chip.

#### Scenario: Deselect
- WHEN a pin is selected and the user presses an empty place
- THEN the selection ends and no chip is shown

### Requirement: Undo
Deleting a connection (with no confirmation) and deleting a pin SHALL show a message with an "Undo" action for several seconds. Undo SHALL restore what was deleted with the same ids (a pin with its connection, a connection between the same pins and mode).

#### Scenario: Undo a connection
- WHEN the owner deletes a connection and presses Undo
- THEN the connection is back with the same pins and mode

#### Scenario: Undo a pin
- WHEN the owner deletes Gorliz and presses Undo
- THEN Gorliz and its connection to Bilbao are back

### Requirement: Messages about edits
An error of an edit SHALL be shown in a message that can be dismissed and that goes away by itself after several seconds, and it SHALL NOT stay until the next action.

#### Scenario: Error message
- WHEN an edit fails
- THEN a message with a dismiss control is shown and it disappears by itself

### Requirement: Tab order
The top bar and the project actions SHALL come before the map and its controls in the tab order.

#### Scenario: First tab
- WHEN the user presses Tab on the project screen
- THEN focus goes to a control of the top bar before any map control

### Requirement: Safe areas
The project screen and the shared view SHALL leave the safe areas of the device (notches, home indicators) free and SHALL NOT overflow the screen by their size.

#### Scenario: Notch
- WHEN the screen has a safe-area inset
- THEN the project screen fits the remaining height

### Requirement: Map controls and labels follow the language
The zoom buttons and the attribution toggle SHALL be named in the language of the app, and the place names of the map SHALL follow that language where the tiles carry them (otherwise the local name). The language of the map labels is read when the map opens.

#### Scenario: Russian interface
- WHEN the interface is Russian
- THEN the zoom buttons have Russian names

### Requirement: Colours can be told apart
The eight project colours SHALL differ enough from each other and from the map's land and water to be told apart by people with normal and with red-green colour vision, and the project menu SHALL name the colour in words.

#### Scenario: Palette
- WHEN the palette is checked
- THEN every pair of colours differs by at least the agreed minimum colour distance

### Requirement: Source of the app
The settings screen SHALL link to the source code repository of the app and name its licence (AGPL-3.0-or-later).

#### Scenario: Source link
- WHEN the settings screen is shown
- THEN a link to the repository is visible next to the licence

### Requirement: Account data feedback
"Export my data" SHALL show that it is working and ignore a second press until it is done. The confirmation of deleting the account SHALL name the action ("Delete account") and suggest exporting the data first.

#### Scenario: Export
- WHEN the user presses "Export my data" twice quickly
- THEN one file is downloaded

### Requirement: Projects in the list
A shared project SHALL be marked in the list of projects. (Needs the share state in the project list from the server.)

#### Scenario: Shared badge
- WHEN a project has an active share link
- THEN its card shows "Shared"

### Requirement: Duplicate names fit
The name of a duplicate ("Copy of …") SHALL be cut to 120 characters, the limit of project names.

#### Scenario: Long name
- WHEN a project with a 120 character name is duplicated
- THEN the copy is created with a name of at most 120 characters

### Requirement: Shared error screen
The screens that show a closed or missing shared link SHALL show the name of the app.

#### Scenario: Closed link
- WHEN a visitor opens a revoked link
- THEN the screen shows "Pin-map" and the message


### Requirement: Shared badge
The projects list SHALL mark a shared project with a small "Shared" badge that carries a text label (not colour alone), and so SHALL the side navigation where it lists projects. The badge SHALL follow the `shared` field of the project, so after the owner creates or revokes the share link the list SHALL show the new state without a reload.

#### Scenario: Shared project in the list
- WHEN a project has an active share link
- THEN its card in the projects list shows the "Shared" badge with its text

#### Scenario: Private project
- WHEN a project has no active link
- THEN there is no badge

#### Scenario: Stop sharing
- WHEN the owner stops sharing in the share dialog
- THEN the badge disappears from the list at once

#### Scenario: Start sharing
- WHEN the owner creates the link in the share dialog
- THEN the badge appears in the list at once

#### Scenario: Language
- WHEN the interface language is Russian or Ukrainian
- THEN the badge text is translated

## MODIFIED Requirements

### Requirement: Connection card (map-ux "Viewing a connection")
The mode choice made when a connection is created and the card of an existing connection SHALL name the two pins ("Budapest – Gorliz").

#### Scenario: New connection
- WHEN the mode choice opens after a drag
- THEN it names the two pins

### Requirement: Delete pin confirmation (map-ux "Context menu")
The confirmation of deleting a pin SHALL say that its connection goes with it, when it has one, and that the deletion can be undone for a few seconds.

#### Scenario: Pin with one connection
- WHEN the user deletes Gorliz
- THEN the confirmation names the connection to Bilbao
