/**
 * Module "geo": GeoNames cities (reference data, public). City search by name, cities near a point and the city
 * index export. The data is loaded by the ops Jobs of the chart, never by Java. Nothing is published to other
 * modules: a pin carries its own place. The one hand-written distance formula lives in {@code internal.nearby}.
 */
@ApplicationModule(displayName = "Geo", allowedDependencies = {"common", "api"})
package com.javanix.pinmap.geo;

import org.springframework.modulith.ApplicationModule;
