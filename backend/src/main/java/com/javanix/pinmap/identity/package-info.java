/**
 * Module "identity": users, credentials, the authenticated-user contract. Published API is
 * this package ({@link com.javanix.pinmap.identity.CurrentUser}, {@link com.javanix.pinmap.identity.CurrentUserProvider},
 * the {@link com.javanix.pinmap.identity.UserCreatedEvent} and the {@link com.javanix.pinmap.identity.AccountExportContributor}
 * that other modules listen to or implement); an unauthenticated call to the provider throws
 * {@code com.javanix.portal.identity.NotAuthenticatedException}, which the shared security maps to a 401 problem;
 * entities, repositories and the account service (the app's {@code PortalAccounts}) live in sub-packages and are internal.
 * The OIDC login, the session and the security headers come from com.javanix.portal:identity.
 */
@ApplicationModule(displayName = "Identity", allowedDependencies = {"common", "api"})
package com.javanix.pinmap.identity;

import org.springframework.modulith.ApplicationModule;
