package com.javanix.pinmap.identity;

import com.javanix.pinmap.identity.internal.exception.NotAuthenticatedException;
import com.javanix.pinmap.identity.internal.persistence.UserEntity;
import com.javanix.pinmap.identity.internal.persistence.UserRepository;
import com.javanix.pinmap.identity.security.UserPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/** The only way for other modules to learn who is calling, resolved from the security context on every call. */
@Component
public class CurrentUserProvider {

    private static final String REQUEST_ATTRIBUTE = CurrentUserProvider.class.getName() + ".current";

    private final UserRepository users;

    CurrentUserProvider(UserRepository users) {
        this.users = users;
    }

    /** @throws NotAuthenticatedException when the request carries no authenticated, existing, enabled user */
    public CurrentUser current() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw new NotAuthenticatedException();
        }
        // Once per request: a controller may ask several times, and every lookup takes a connection from a pool of four.
        var request = RequestContextHolder.getRequestAttributes();
        if (request != null && request.getAttribute(REQUEST_ATTRIBUTE, RequestAttributes.SCOPE_REQUEST) instanceof CurrentUser known
                && known.id().equals(principal.id())) {
            return known;
        }
        // One PK lookup per request: a missing row means the user was deleted while the session lived on, and disabling
        // an account must end its live sessions, not only block new logins.
        if (users.findById(principal.id()).map(UserEntity::isDisabled).orElse(true)) {
            throw new NotAuthenticatedException();
        }
        var user = new CurrentUser(principal.id());
        if (request != null) {
            request.setAttribute(REQUEST_ATTRIBUTE, user, RequestAttributes.SCOPE_REQUEST);
        }
        return user;
    }
}
