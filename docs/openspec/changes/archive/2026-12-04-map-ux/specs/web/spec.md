# web specification (delta: map-ux)

The project screen is the map. Replaces the pin list, the pin details and the connection dialogs of the first version.

## ADDED Requirements

### Requirement: Thread and flags
All connections of a project SHALL be drawn as straight, solid lines of one colour, the colour of the project. Every pin SHALL be drawn as a flag in that colour with the place name beside it (the name MAY be hidden where it would overlap another label). Pins SHALL NOT be numbered. The transport mode of a connection SHALL be shown by a small icon (plane, train, car, bus) in the middle of its line; the icon is not the only way to see it (the connection popover names it).

#### Scenario: One colour per project
- WHEN a project of colour `teal` has a plane connection and a car connection
- THEN both lines are solid and teal, and differ only by their icons

#### Scenario: Another project
- WHEN the user opens a project of colour `red`
- THEN its lines and flags are red

#### Scenario: A pin not yet connected
- WHEN a pin has no connections
- THEN it is a flag with no line

### Requirement: Connect by dragging
When a pin is selected it SHALL show a connection handle. Dragging from the handle SHALL draw a line that follows the pointer (mouse and touch); the pins that can accept the connection SHALL be highlighted and the others not. Releasing on a valid pin SHALL open a small popover with the four transport modes; choosing one SHALL create the connection between the two pins. Connections have no direction. Any other pin of the project is a valid target unless it is already connected to the dragged-from pin; connecting is not limited to a "root" or "last" pin, a pin may have any number of connections, and closing a loop is allowed. Escape, or releasing elsewhere, SHALL cancel and change nothing. Panning the map SHALL NOT be affected by the handle.

#### Scenario: Connect
- WHEN the user selects Bilbao, drags from its handle to Gorliz and chooses "Train"
- THEN a train connection between Bilbao and Gorliz exists and is shown

#### Scenario: Any pin
- WHEN the user drags from Gorliz, which already has a connection, to Cadaqués, which has one too
- THEN both are valid and the connection is created

#### Scenario: Closing a loop
- WHEN the user connects Cadaqués to Budapest, which closes a loop
- THEN the connection is created

#### Scenario: Invalid target
- WHEN the user drags from Budapest and hovers a pin that is already connected to Budapest, or Budapest itself
- THEN that pin is not highlighted and a release on it changes nothing

#### Scenario: Cancel
- WHEN the user presses Escape during the drag, or after the drop before choosing a mode
- THEN no connection is created

#### Scenario: Panning
- WHEN the user drags the map away from a handle
- THEN the map pans

### Requirement: Context menu
A secondary click on a connection SHALL open a menu with "Transport" (the four modes, the current one marked, saved at once) and "Delete", which removes the connection and keeps both pins, with no confirmation. A secondary click on a pin SHALL open a menu with "Delete". A pin with at most one connection can be deleted, with a confirmation, and its connection goes with it; a pin with two or more connections is a connecting pin: "Delete" is disabled and says that its connections must be removed until at most one is left. On touch screens a long press SHALL open the same menu, and on a keyboard the Delete key does what the menu does for the selected connection or pin.

#### Scenario: Delete a connection
- WHEN the user right-clicks a connection and chooses Delete
- THEN the connection is removed and both pins stay

#### Scenario: Pin with one connection
- WHEN the user right-clicks Gorliz, which has one connection, chooses Delete and confirms
- THEN Gorliz and its connection are deleted

#### Scenario: Pin without connections
- WHEN the user deletes a pin that has no connections
- THEN only that pin is deleted

#### Scenario: Connecting pin
- WHEN the user right-clicks Budapest, which has two connections
- THEN Delete is disabled and a hint says to remove its connections until at most one is left

#### Scenario: Long press
- WHEN the user long-presses a connection on a touch screen
- THEN the same menu opens

### Requirement: Viewing a connection
Selecting a connection SHALL open a small card that names the two pins it joins ("Budapest - Helsinki") and shows its current transport mode. The card SHALL offer one item, "Transport", which lists the four modes with the current one marked; choosing another mode SHALL save it at once and close the card. The card SHALL NOT offer deleting or disconnecting: that is only in the context menu. Escape or a tap elsewhere closes the card with no change.

#### Scenario: Names of the ends
- WHEN the user selects the connection between Budapest and Helsinki
- THEN the card reads "Budapest - Helsinki" and shows the current mode

#### Scenario: Change the mode
- WHEN the user opens "Transport" on the card and chooses "Bus"
- THEN the mode is saved at once, the icon on the line changes and the card closes

#### Scenario: No delete on the card
- WHEN the card of a connection is open
- THEN it has no Delete or Disconnect item

### Requirement: No side panel on the project screen
The project screen SHALL have no pin list and no pin details panel. Adding a pin, connecting and deleting SHALL be done on the map. The top bar SHALL carry the project name and a project menu: Rename, Colour, Duplicate, Share and Delete project. The pin list as a keyboard and screen-reader alternative to the map is a known gap.

#### Scenario: Project menu
- WHEN the user opens the project menu
- THEN it offers Rename, Colour, Duplicate, Share and Delete project

### Requirement: Selected pin shows its name
Selecting a pin SHALL show its name (the city or the label the user typed) next to the flag even when map labels are hidden by collision, and SHALL keep the selected flag in front.

#### Scenario: Select a pin
- WHEN the user selects the pin Gorliz while other labels overlap it
- THEN "Gorliz" is shown next to its flag

### Requirement: Dialogs close on save
A dialog that saves something (new project, rename, add pin, share) SHALL disable its save action while the request runs and SHALL close when the request succeeds, so that pressing save twice cannot create two items. On an error it SHALL stay open and show the error.

#### Scenario: New project
- WHEN the user saves a new project
- THEN the dialog closes at once on success, and a second click on save cannot create a second project

#### Scenario: Slow request
- WHEN the save request is still running
- THEN the save action is disabled

### Requirement: The colour belongs to the open project
The thread, the flags and the colour dot SHALL use the colour of the project that is open, and SHALL change when the user opens another project or changes the colour, never keeping the colour of the previously opened project.

#### Scenario: Two projects
- WHEN the user opens a project of colour `amber` after a project of colour `orange`
- THEN its flags and lines are amber

#### Scenario: Change the colour
- WHEN the user chooses another colour in the project menu
- THEN the flags and lines change at once

### Requirement: City search in the Add pin form
Typing at least two characters in the search field of the Add pin form SHALL show the matching cities (name, region, country) from the city search, and choosing one SHALL create the pin with that city's place. An empty result and an error SHALL each show a message.

#### Scenario: Search
- WHEN the user types "Bilb" in the Add pin form
- THEN Bilbao is listed with its region and country

### Requirement: Projects in the side navigation
From the width where the shell shows its side navigation, the projects of the user SHALL be listed there, each with a dot in its colour, the open project highlighted, and "New project" after the list. Below that width the projects screen `/` lists them.

#### Scenario: Switch project
- WHEN the user picks another project in the side navigation
- THEN its map opens and the first one is no longer highlighted

### Requirement: Settings: export and delete account
The settings screen SHALL offer "Export my data", which downloads the JSON of `GET /api/v1/me/export`, and "Delete account", which after a confirmation that names the consequence calls `DELETE /api/v1/me`, ends the session and returns to the sign-in screen.

#### Scenario: Export
- WHEN the user chooses "Export my data"
- THEN a JSON file with their projects and pins is downloaded

#### Scenario: Delete account
- WHEN the user confirms the deletion of the account
- THEN the account is deleted and the sign-in screen is shown

## MODIFIED Requirements

### Requirement: Connections
Replaced by "Connect by dragging", "Context menu" and "Editing a connection". The "Connect from..." button and the tap on a line of the first version are removed.

#### Scenario: Place first, connect later
- WHEN the user places Bilbao and Gorliz and then drags from the handle of Bilbao to Gorliz and picks "Train"
- THEN a train connection from Bilbao to Gorliz is shown

## REMOVED Requirements

### Requirement: Numbered pins
Reason: pins are flags with names, not numbers.

### Requirement: Transport lines in colours and styles
Reason: one colour per project, solid; the mode is an icon.
