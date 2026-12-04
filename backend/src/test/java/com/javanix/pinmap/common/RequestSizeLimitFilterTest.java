package com.javanix.pinmap.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

/** The body limit without a server: the announced length, and the counting of a body whose length is not announced. */
class RequestSizeLimitFilterTest {

    private final List<Exception> resolved = new ArrayList<>();
    private final RequestSizeLimitFilter filter =
            new RequestSizeLimitFilter(new Limits(1, 1, 1, 1000), (request, response, handler, ex) -> {
                resolved.add(ex);
                return null;
            });

    private static MockHttpServletRequest request(String method, int bodyBytes, boolean announced) {
        var request = new MockHttpServletRequest(method, "/api/v1/projects/x") {
            @Override
            public long getContentLengthLong() {
                return announced ? super.getContentLengthLong() : -1;
            }
        };
        request.setContent(new byte[bodyBytes]);
        return request;
    }

    @Test
    void aBodyAboveTheLimitIsRejectedByItsAnnouncedLengthBeforeTheChainRuns() throws Exception {
        var reached = new boolean[1];

        filter.doFilter(request("PUT", 1001, true), new MockHttpServletResponse(), (req, res) -> reached[0] = true);

        assertThat(reached[0]).isFalse();
        assertThat(resolved).singleElement().isInstanceOf(PayloadTooLargeException.class);
    }

    @Test
    void aBodyAtTheLimitPasses() throws Exception {
        var read = new int[1];

        filter.doFilter(request("POST", 1000, true), new MockHttpServletResponse(),
                (req, res) -> read[0] = ((HttpServletRequest) req).getInputStream().readAllBytes().length);

        assertThat(read[0]).isEqualTo(1000);
        assertThat(resolved).isEmpty();
    }

    @Test
    void aBodyOfUnknownLengthIsCountedAsItIsRead() {
        assertThatThrownBy(() -> filter.doFilter(request("PATCH", 1001, false), new MockHttpServletResponse(),
                (req, res) -> ((HttpServletRequest) req).getInputStream().readAllBytes()))
                .isInstanceOf(PayloadTooLargeException.class);
    }

    @Test
    void aShortBodyOfUnknownLengthPasses() throws Exception {
        var read = new int[1];

        filter.doFilter(request("PUT", 999, false), new MockHttpServletResponse(),
                (req, res) -> read[0] = ((HttpServletRequest) req).getInputStream().readAllBytes().length);

        assertThat(read[0]).isEqualTo(999);
    }

    @Test
    void requestsWithoutABodyAreNotLimited() throws Exception {
        var reached = new boolean[1];

        filter.doFilter(request("GET", 5000, true), new MockHttpServletResponse(), (req, res) -> reached[0] = true);

        assertThat(reached[0]).isTrue();
    }
}
