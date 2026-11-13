workspace "Pin-map" "Travel graph on a map" {

    model {
        traveler = person "Traveler" "Records trips as a tree of pins; clones and shares projects."
        viewer = person "Viewer" "Opens a read-only shared project."

        github = softwareSystem "GitHub OAuth" "Identity provider" "External"
        google = softwareSystem "Google OAuth" "Identity provider" "External"

        pinmap = softwareSystem "Pin-map" "Offline-capable travel graph on a map" {
            web = container "Web App" "Offline-capable PWA, mobile friendly" "React, Vite, MapLibre GL" "Browser"

            proxy = container "Reverse proxy" "Entry point: /api and SPA to the app, /tiles straight from storage. Later access control and logging." "nginx or Caddy"
            app = container "Pin-map App" "Monolith exposing all APIs" "Java 25, Spring Boot" {
                authModule = component "auth" "OAuth login, users, sessions" "library"
                geoModule = component "geo" "City search and city index" "library"
                pinsModule = component "pins" "Projects, pin tree, clone, share. Spring Modulith modules project, pin, sharing" "library"
            }

            database = container "Database" "Users, projects, pins, cities (schema per module)" "PostgreSQL" "Database"
            objectStore = container "Object Storage" "PMTiles, loaded by import scripts (ops tooling)" "SeaweedFS (S3) or volume" "Database"
        }

        traveler -> web "Uses" "HTTPS"
        viewer -> web "Views shared project" "HTTPS"
        web -> proxy "Requests" "HTTPS"
        proxy -> app "/api and SPA" "HTTP"
        proxy -> objectStore "/tiles (anonymous read)" "S3 or filesystem"
        app -> database "Reads/writes" "JDBC"
        app -> github "Authenticates users" "OAuth2"
        app -> google "Authenticates users" "OAuth2"
        pinsModule -> database "Reads/writes (schema pins)" "JDBC"
        authModule -> database "Reads/writes (schema auth)" "JDBC"
        geoModule -> database "Reads/writes (schema geo)" "JDBC"
        authModule -> github "OAuth2"
        authModule -> google "OAuth2"
    }

    views {
        systemContext pinmap "C1-Context" {
            include *
            autoLayout
        }

        container pinmap "C2-Containers" {
            include *
            autoLayout
        }

        component app "C3-App-Components" {
            include *
            autoLayout
        }

        styles {
            element "Person" {
                shape Person
            }
            element "External" {
                background #999999
                color #ffffff
            }
            element "Database" {
                shape Cylinder
            }
            element "Browser" {
                shape WebBrowser
            }
        }
    }
}
