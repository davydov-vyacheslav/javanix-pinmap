package com.javanix.pinmap.geo.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A GeoNames city. Read-only for the application: the ops Job loads the table. */
@Entity
@Immutable
@Table(name = "cities")
public class CityEntity {

    @Id
    @Column(name = "geonames_id")
    private long geonamesId;

    @Column(nullable = false)
    private String name;

    @Column(name = "ascii_name", nullable = false)
    private String asciiName;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode;

    private String region;

    @Column(nullable = false)
    private double lat;

    @Column(nullable = false)
    private double lon;

    private Long population;

    // ',name,ascii name,alternate names,' in lower case, built by the Job
    @Column(name = "search_names", nullable = false)
    private String searchNames;

    protected CityEntity() {
    }

    public CityEntity(long geonamesId, String name, String asciiName, String countryCode, String region, double lat,
            double lon, Long population, String searchNames) {
        this.geonamesId = geonamesId;
        this.name = name;
        this.asciiName = asciiName;
        this.countryCode = countryCode;
        this.region = region;
        this.lat = lat;
        this.lon = lon;
        this.population = population;
        this.searchNames = searchNames;
    }

    public long getGeonamesId() {
        return geonamesId;
    }

    public String getName() {
        return name;
    }

    public String getAsciiName() {
        return asciiName;
    }

    public String getCountryCode() {
        return countryCode;
    }

    public String getRegion() {
        return region;
    }

    public double getLat() {
        return lat;
    }

    public double getLon() {
        return lon;
    }

    public Long getPopulation() {
        return population;
    }

    public String getSearchNames() {
        return searchNames;
    }
}
