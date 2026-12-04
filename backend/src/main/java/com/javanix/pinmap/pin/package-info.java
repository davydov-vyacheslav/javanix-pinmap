/**
 * Module "pin": The pins of a project and the connections between them (a graph, no direction, cycles allowed), the delete rule and clone.
 */
@ApplicationModule(displayName = "Pin", allowedDependencies = {"project", "identity", "common", "api"})
package com.javanix.pinmap.pin;

import org.springframework.modulith.ApplicationModule;
