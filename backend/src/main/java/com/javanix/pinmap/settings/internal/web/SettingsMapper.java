package com.javanix.pinmap.settings.internal.web;

import com.javanix.pinmap.api.model.UserSettings;
import com.javanix.pinmap.common.ApiMapping;
import com.javanix.pinmap.settings.internal.UserSettingsView;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring", uses = ApiMapping.class)
interface SettingsMapper {

    UserSettings toSettings(UserSettingsView settings);
}
