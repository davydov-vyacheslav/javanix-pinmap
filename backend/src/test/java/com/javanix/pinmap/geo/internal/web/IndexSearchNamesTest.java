package com.javanix.pinmap.geo.internal.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class IndexSearchNamesTest {

    @Test
    void dropsThePrimaryNameAndItsAccentFreeForm() {
        assertThat(IndexSearchNames.select("München", ",münchen,munchen,munich,")).containsExactly("munich");
    }

    @Test
    void collapsesNamesThatDifferOnlyByAccents() {
        assertThat(IndexSearchNames.select("Elexalde", ",elexalde,elexalde,gorliz,górliz,")).containsExactly("gorliz");
    }

    @Test
    void keepsOnlyLatinAndCyrillicNames() {
        assertThat(IndexSearchNames.select("Bilbao", ",bilbao,bilbao,bilbo,بلباو,毕尔巴鄂,бильбао,ビルバオ,")).containsExactly("bilbo", "бильбао");
    }

    @Test
    void dropsNamesMixingScriptsAndNamesWithoutLetters() {
        assertThat(IndexSearchNames.select("Kyiv", ",kyiv,kyiv,kievь,12345,--,")).isEmpty();
    }

    @Test
    void dropsVeryShortNames() {
        assertThat(IndexSearchNames.select("Nairobi", ",nairobi,nairobi,nb,nbo,")).containsExactly("nbo");
    }

    @Test
    void keepsAtMostFourPerScriptClosestInLengthToThePrimaryName() {
        String names = ",moscow,moscow,mow,moskva,moscou,mosca,moskau,moskwa,московия,москва,мск,москов,москоу,моск,";

        assertThat(IndexSearchNames.select("Moscow", names))
                .containsExactly("moscou", "moskau", "moskva", "moskwa", "москва", "москов", "москоу", "моск");
    }

    @Test
    void codesAndLongDescriptiveVariantsLoseToSpellingsOfSimilarLength() {
        String names = ",prague,prague,prg,praha,prag,prague city,hlavni mesto praha,прага,пражский град,";

        assertThat(IndexSearchNames.select("Prague", names)).containsExactly("praha", "prag", "prg", "prague city", "прага", "пражский град");
    }

    @Test
    void anEmptyColumnGivesNoNames() {
        assertThat(IndexSearchNames.select("Bilbao", ",bilbao,bilbao,")).isEmpty();
    }
}
