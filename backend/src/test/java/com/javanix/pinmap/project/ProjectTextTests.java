package com.javanix.pinmap.project;

import static com.javanix.pinmap.testkit.Trips.getProject;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Lengths are counted in characters (code points), the way the database counts them; an emoji is one, not two. */
@IntegrationTest
class ProjectTextTests {

    private static final String EMOJI = "🌍"; // one character, two UTF-16 units

    @Autowired Api api;
    @Autowired TestUsers users;

    @Test
    void aDescriptionOfAThousandEmojiIsAcceptedAndReturnedUnchanged() {
        var user = api.as(users.create());
        var id = UUID.randomUUID();
        var description = EMOJI.repeat(1000);

        user.put("/api/v1/projects/" + id, "{\"name\":\"Globe\",\"description\":\"" + description + "\"}").expect(201);

        assertThat(getProject(user, id).<String>json("$.project.description")).isEqualTo(description);
    }

    @Test
    void aDescriptionOfMoreThan2000CharactersIsRejectedWhateverItIsMadeOf() {
        var user = api.as(users.create());

        user.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"a\",\"description\":\"" + "x".repeat(2001) + "\"}")
                .expectProblem(400, "validation");
        user.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"a\",\"description\":\"" + EMOJI.repeat(1001) + "\"}")
                .expectProblem(400, "validation");
    }

    @Test
    void aNameOf120CharactersIsAcceptedAndOf121IsNot() {
        var user = api.as(users.create());

        user.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"" + EMOJI.repeat(60) + "\"}").expect(201);
        user.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"" + "n".repeat(120) + "\"}").expect(201);
        user.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"" + "n".repeat(121) + "\"}").expectProblem(400, "validation");
    }
}
