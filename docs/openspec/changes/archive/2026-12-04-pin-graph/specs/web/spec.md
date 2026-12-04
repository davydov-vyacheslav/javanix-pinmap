# web specification (delta: pin-graph)

The connect and delete rules of the map (no parent, any pin, loops, connecting pins) are in the deltas of `map-ux` (`Connect by dragging`, `Context menu`), which already follow this model.

## ADDED Requirements

### Requirement: A spot without a city
When the user adds a pin at a tapped point where no populated place is near, the Add pin form SHALL still offer the point itself and SHALL require a label typed by the user (1 to 120 characters) before the pin can be saved. The pin SHALL be created with that label as its name and no country code. The form SHALL NOT invent a label or a country.

#### Scenario: Open sea
- WHEN the user taps the sea, chooses "Add pin here" and "Use this point", types "Anchorage" and saves
- THEN a flag named "Anchorage" appears at that point and no country is stored

#### Scenario: No label
- WHEN the label is empty
- THEN the save button is disabled and a hint asks for a label

#### Scenario: Near a city
- WHEN a city is near the tapped point
- THEN the city is offered first, and "Use this point" still needs its own label

## MODIFIED Requirements

### Requirement: Pins carry their place
When the user picks a city, the app SHALL send the place (name, country code, coordinates) in the pin request; for a spot without a city it SHALL send the typed label and the coordinates with no country code.
