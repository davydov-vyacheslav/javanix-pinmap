/**
 * The app's own shared kernel: its per-user limits and the create-under-a-race helper. The generic exceptions and the
 * problem+json advice come from com.javanix.portal:web. An open module, so any module may use everything here; it depends on
 * no other module.
 */
@ApplicationModule(displayName = "Common", type = ApplicationModule.Type.OPEN)
package com.javanix.pinmap.common;

import org.springframework.modulith.ApplicationModule;
