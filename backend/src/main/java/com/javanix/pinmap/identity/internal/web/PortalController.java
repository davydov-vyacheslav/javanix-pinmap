package com.javanix.pinmap.identity.internal.web;

import com.javanix.pinmap.api.PortalApi;
import com.javanix.pinmap.api.model.Portal;
import com.javanix.pinmap.identity.security.PortalProperties;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PortalController implements PortalApi {

    private final PortalProperties portal;

    PortalController(PortalProperties portal) {
        this.portal = portal;
    }

    @Override
    public ResponseEntity<Portal> getPortal() {
        return ResponseEntity.ok(new Portal(portal.appsUrl()));
    }
}
