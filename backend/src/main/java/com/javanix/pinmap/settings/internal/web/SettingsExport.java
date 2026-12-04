package com.javanix.pinmap.settings.internal.web;

import com.javanix.pinmap.api.model.UserSettings;
import com.javanix.pinmap.identity.AccountExportContributor;
import com.javanix.pinmap.settings.internal.UserSettingsService;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** The settings block of {@code GET /me/export}. */
@Component
class SettingsExport implements AccountExportContributor {

    private final UserSettingsService settings;
    private final SettingsMapper mapper;

    SettingsExport(UserSettingsService settings, SettingsMapper mapper) {
        this.settings = settings;
        this.mapper = mapper;
    }

    @Override
    public Optional<UserSettings> settings(UUID userId) {
        return Optional.of(mapper.toSettings(settings.get(userId)));
    }
}
