package com.javanix.pinmap.geo.internal.web;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Picks the search names that go into the city index export, which every client downloads, so it is kept small:
 * only names in Latin or Cyrillic script, at least three characters, no duplicates that differ only by accents,
 * and at most {@value #MAX_PER_SCRIPT} per script, those closest in length to the primary name first (codes,
 * abbreviations and long descriptive variants are further away than the spellings people use).
 * Online search in the database still uses every name.
 * Clients match accent-insensitively: they strip combining marks from the query and from all names.
 */
final class IndexSearchNames {

    static final int MAX_PER_SCRIPT = 4;
    static final int MIN_LENGTH = 3;

    private IndexSearchNames() {
    }

    /** @param searchNames the stored column: ',name,ascii name,alternate names,' in lower case */
    static List<String> select(String primaryName, String searchNames) {
        String primary = primaryName.toLowerCase(Locale.ROOT);
        String foldedPrimary = fold(primary);

        Map<String, String> latin = new LinkedHashMap<>(); // folded form -> name, so accent variants collapse
        List<String> cyrillic = new ArrayList<>();
        int primaryLength = primary.codePointCount(0, primary.length());
        Comparator<String> closestInLength = Comparator
                .comparingInt((String name) -> Math.abs(name.codePointCount(0, name.length()) - primaryLength))
                .thenComparing(Comparator.naturalOrder());
        List<String> candidates = java.util.Arrays.stream(searchNames.split(",")).distinct().sorted(closestInLength).toList();
        for (String name : candidates) {
            if (name.codePointCount(0, name.length()) < MIN_LENGTH || name.equals(primary)) {
                continue;
            }
            switch (script(name)) {
                case LATIN -> {
                    String folded = fold(name);
                    if (!folded.equals(foldedPrimary)) {
                        latin.putIfAbsent(folded, name);
                    }
                }
                case CYRILLIC -> cyrillic.add(name);
                case OTHER -> {
                }
            }
        }
        List<String> selected = new ArrayList<>(latin.values().stream().limit(MAX_PER_SCRIPT).toList());
        selected.addAll(cyrillic.stream().limit(MAX_PER_SCRIPT).toList());
        return selected;
    }

    private enum Script { LATIN, CYRILLIC, OTHER }

    /** The script of the letters of a name; digits, spaces and punctuation do not count, mixed scripts are OTHER. */
    private static Script script(String name) {
        boolean latin = false;
        boolean cyrillic = false;
        for (int i = 0; i < name.length(); ) {
            int cp = name.codePointAt(i);
            i += Character.charCount(cp);
            if (!Character.isLetter(cp)) {
                continue;
            }
            switch (Character.UnicodeScript.of(cp)) {
                case LATIN -> latin = true;
                case CYRILLIC -> cyrillic = true;
                default -> {
                    return Script.OTHER;
                }
            }
        }
        if (latin == cyrillic) {
            return Script.OTHER; // no letters, or both scripts
        }
        return latin ? Script.LATIN : Script.CYRILLIC;
    }

    private static String fold(String name) {
        return Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    }
}
