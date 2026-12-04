package com.javanix.pinmap.identity.security;

import com.javanix.pinmap.api.AuthApi;
import com.javanix.pinmap.api.model.LogoutResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.actuate.autoconfigure.web.server.ConditionalOnManagementPort;
import org.springframework.boot.actuate.autoconfigure.web.server.ManagementPortType;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.security.autoconfigure.actuate.web.servlet.EndpointRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.web.logout.OidcClientInitiatedLogoutSuccessHandler;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.DefaultRedirectStrategy;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.savedrequest.NullRequestCache;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties({IdpProperties.class, PortalProperties.class})
class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    // The only third-party host is the avatar CDN (the IdP's picture claim is a GitHub avatar); a new host is added here.
    private static final String AVATAR_HOST = "https://avatars.githubusercontent.com";

    /**
     * Everything comes from the app's own origin (the SPA, the API, the tiles, the fonts and the sprites are all behind the
     * same host). What MapLibre needs beyond that: blob: workers and images, and inline styles (also set by React).
     * The apps.json host of the portal is the one other origin: the switcher fetches the file (connect-src) and shows the
     * icons that are served next to it (img-src).
     */
    static String contentSecurityPolicy(PortalProperties portal) {
        var apps = portal.appsUrl();
        var portalOrigin = apps == null ? "" : " " + apps.getScheme() + "://" + apps.getAuthority();
        return "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'"
                + "; img-src 'self' data: blob: " + AVATAR_HOST + portalOrigin
                + "; font-src 'self' data:; connect-src 'self'" + portalOrigin
                + "; worker-src 'self' blob:; child-src 'self' blob:"
                + "; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
    }

    /** Standard OAuth 2.0 and OpenID Connect error codes; any other value is not logged (it comes from the request). */
    private static final java.util.Set<String> KNOWN_ERROR_CODES = java.util.Set.of("invalid_request",
            "unauthorized_client", "access_denied", "unsupported_response_type", "invalid_scope", "server_error",
            "temporarily_unavailable", "invalid_client", "invalid_grant", "unsupported_grant_type", "invalid_token",
            "login_required", "consent_required", "interaction_required", "account_selection_required",
            "invalid_id_token", "invalid_nonce", "invalid_state_parameter", "authorization_request_not_found",
            "invalid_redirect_uri_parameter", "invalid_user_info_response", "invalid_token_response");

    static String loggedErrorCode(String code) {
        return code != null && KNOWN_ERROR_CODES.contains(code) ? code : "other";
    }

    // Explicit rather than server.servlet.session.cookie.*: Boot applies those only through an embedded web
    // server, so the SESSION cookie in the MockMvc tests lost HttpOnly (tried, the security tests failed).
    // Secure is derived from the request scheme, so it is set behind a proxy (X-Forwarded-Proto) and off on
    // plain http://localhost. The cookie is written once, when the session is created, so its Max-Age is the session
    // timeout: 30 days from sign-in. (A cookie that rolled with the server-side window would have to be rewritten on
    // every response; after the 30 days the user signs in again, which the IdP session usually makes silent.)
    @Bean
    CookieSerializer cookieSerializer(@org.springframework.beans.factory.annotation.Value("${spring.session.timeout:30d}") Duration sessionTimeout) {
        var serializer = new DefaultCookieSerializer();
        serializer.setCookieName("SESSION");
        serializer.setUseHttpOnlyCookie(true);
        serializer.setSameSite("Lax");
        serializer.setCookiePath("/");
        serializer.setCookieMaxAge((int) sessionTimeout.toSeconds());
        return serializer;
    }

    @Bean
    ClientRegistrationRepository clientRegistrations(IdpProperties idp) {
        return new InMemoryClientRegistrationRepository(idp.registration());
    }

    // The platform handler builds the end-session URL (hint, post-logout return) and falls back to "/" without an OIDC
    // login; only the response differs, since a 302 would be followed cross-origin by the SPA's fetch.
    @Bean
    LogoutSuccessHandler logoutSuccessHandler(ClientRegistrationRepository registrations, JsonMapper json) {
        var handler = new OidcClientInitiatedLogoutSuccessHandler(registrations) {
            @Override
            public void onLogoutSuccess(HttpServletRequest request, HttpServletResponse response,
                    Authentication authentication) throws IOException {
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
                json.writeValue(response.getOutputStream(),
                        new LogoutResult(determineTargetUrl(request, response, authentication)));
            }
        };
        handler.setPostLogoutRedirectUri("{baseUrl}/");
        return handler;
    }

    // On a separate management port the actuator is open there (the port is never routed to the internet) and
    // EndpointRequest matches nothing on the app port, where /actuator/** is then plain not-found.
    @Bean
    @Order(1)
    @ConditionalOnManagementPort(ManagementPortType.DIFFERENT)
    SecurityFilterChain managementSecurityFilterChain(HttpSecurity http) throws Exception {
        return http.securityMatcher(EndpointRequest.toAnyEndpoint())
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .csrf(AbstractHttpConfigurer::disable)
                .build();
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, ProblemSecurityHandlers problems,
            OAuth2UserService<OidcUserRequest, OidcUser> userService, AuthenticationSuccessHandler loginSuccess,
            LogoutSuccessHandler logoutSuccess, PortalProperties portal) throws Exception {
        // The SPA sends the raw cookie value, so no BREACH masking; a null attribute name makes the
        // token eager, otherwise the XSRF-TOKEN cookie would not be issued on a plain GET.
        var csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null);

        var csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookieCustomizer(c -> c.sameSite("Lax"));

        http
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfRepository)
                        .csrfTokenRequestHandler(csrfHandler)
                        // Logout must be callable to reach a clean state; with no session there is nothing a
                        // forged request could end, so CSRF applies only once a session exists.
                        .ignoringRequestMatchers(request -> "POST".equals(request.getMethod())
                                && "/api/v1/auth/logout".equals(request.getRequestURI())
                                && hasNoClientSession(request)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/oauth2/authorization/**", "/api/v1/auth/oidc/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/logout").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/info").permitAll()
                        // public reads: the map needs the city data, a shared project is read by its token; neither makes a session
                        .requestMatchers(HttpMethod.GET, "/api/v1/geo/**", "/api/v1/shared/*").permitAll()
                        // the actuator matchers match only on the app port when no separate management port is set
                        .requestMatchers(EndpointRequest.to("health")).permitAll()
                        .requestMatchers(EndpointRequest.toAnyEndpoint()).authenticated()
                        .requestMatchers("/api/**").authenticated()
                        // SPA shell and assets (the SPA decides what to render when /me is 401)
                        .requestMatchers(HttpMethod.GET, "/**").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint(problems)
                        .accessDeniedHandler(problems))
                .oauth2Login(login -> login
                        // a custom login page also stops Spring from serving its own page at /login (the SPA's route)
                        .loginPage("/login")
                        .authorizationEndpoint(ae -> ae
                                .authorizationRequestRepository(new ShortLivedAuthorizationRequestRepository()))
                        .redirectionEndpoint(re -> re.baseUri(AuthApi.PATH_OIDC_LOGIN_CALLBACK))
                        .userInfoEndpoint(ui -> ui.oidcUserService(userService))
                        // the access token is discarded after login: nothing may land in the session store
                        .authorizedClientRepository(new DiscardingAuthorizedClientRepository())
                        .successHandler(loginSuccess)
                        .failureHandler(loginFailure()))
                .headers(h -> h
                        .contentSecurityPolicy(csp -> csp.policyDirectives(contentSecurityPolicy(portal)))
                        .referrerPolicy(r -> r.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)))
                .requestCache(rc -> rc.requestCache(new NullRequestCache()))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(l -> l
                        .logoutUrl("/api/v1/auth/logout")
                        .invalidateHttpSession(true)
                        .deleteCookies("SESSION")
                        .logoutSuccessHandler(logoutSuccess))
                .cors(Customizer.withDefaults());
        return http.build();
    }

    // One generic failure, no reasons. Spring's SimpleUrlAuthenticationFailureHandler is not used: it stores the
    // exception in an existing session, and the JDBC session store cannot serialize it (tried, the pre-auth session
    // write failed). Never touches the session otherwise: a forged callback (a top-level GET) must not end a
    // signed-in user's session, and a pre-auth session simply expires after its 10 minutes.
    private static AuthenticationFailureHandler loginFailure() {
        var redirect = new DefaultRedirectStrategy();
        return (request, response, ex) -> {
            // exception class and a known OAuth error code only: messages, provider bodies and anything the request
            // carried stay out of the log
            var code = ex instanceof OAuth2AuthenticationException oauth ? loggedErrorCode(oauth.getError().getErrorCode()) : "-";
            log.warn("Login failed: {} (error code {})", ex.getClass().getSimpleName(), code);
            response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
            redirect.sendRedirect(request, response, "/login?error");
        };
    }

    private static final class DiscardingAuthorizedClientRepository implements OAuth2AuthorizedClientRepository {

        @Override
        @SuppressWarnings("unchecked")
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(String registrationId,
                Authentication principal, HttpServletRequest request) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient client, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
        }

        @Override
        public void removeAuthorizedClient(String registrationId, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
        }
    }

    // A session created earlier in this same request (by some filter) is not one the client holds.
    private static boolean hasNoClientSession(HttpServletRequest request) {
        var session = request.getSession(false);
        return session == null || session.isNew();
    }
}
