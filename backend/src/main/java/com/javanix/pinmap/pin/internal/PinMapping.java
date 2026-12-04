package com.javanix.pinmap.pin.internal;

import com.javanix.pinmap.api.model.Connection;
import com.javanix.pinmap.api.model.Pin;
import com.javanix.pinmap.api.model.Place;
import com.javanix.pinmap.api.model.TransportMode;
import com.javanix.pinmap.common.ApiMapping;

public final class PinMapping {

    private PinMapping() {
    }

    public static Pin toApi(PinEntity e) {
        return new Pin(e.getId(), e.getProjectId(), new Place(e.getPlaceName(), e.getLat(), e.getLon()).countryCode(e.getCountryCode()),
                ApiMapping.utc(e.getCreatedAt()));
    }

    public static Connection toApi(ConnectionEntity e) {
        return new Connection(e.getId(), e.getProjectId(), e.getPinAId(), e.getPinBId(), TransportMode.fromValue(e.getTransport()),
                ApiMapping.utc(e.getCreatedAt()));
    }
}
