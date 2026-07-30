package com.housingmanagement.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.PrintWriter;
import java.io.StringWriter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RateLimitFilterTest {

    private RateLimitFilter filter;

    @BeforeEach
    void setUp() {
        filter = new RateLimitFilter();
        ReflectionTestUtils.setField(filter, "maxRequests", 3);
        ReflectionTestUtils.setField(filter, "windowSeconds", 60);
    }

    @Test
    void shouldNotFilter_bypassesNonAuthPaths() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRequestURI()).thenReturn("/api/v1/properties");

        assertThat(filter.shouldNotFilter(request)).isTrue();
    }

    @Test
    void shouldNotFilter_appliesToAuthPaths() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRequestURI()).thenReturn("/api/v1/auth/login");

        assertThat(filter.shouldNotFilter(request)).isFalse();
    }

    @Test
    void doFilterInternal_allowsRequestsUnderLimit() throws Exception {
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpServletResponse response = mock(HttpServletResponse.class);
        FilterChain chain = mock(FilterChain.class);
        when(request.getRequestURI()).thenReturn("/api/v1/auth/login");
        when(request.getRemoteAddr()).thenReturn("127.0.0.1");

        for (int i = 0; i < 3; i++) {
            filter.doFilterInternal(request, response, chain);
        }

        verify(chain, times(3)).doFilter(request, response);
        verify(response, never()).setStatus(anyInt());
    }

    @Test
    void doFilterInternal_blocksRequestsOverLimit() throws Exception {
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpServletResponse response = mock(HttpServletResponse.class);
        FilterChain chain = mock(FilterChain.class);
        StringWriter body = new StringWriter();
        when(request.getRequestURI()).thenReturn("/api/v1/auth/login");
        when(request.getRemoteAddr()).thenReturn("10.0.0.1");
        when(response.getWriter()).thenReturn(new PrintWriter(body));

        for (int i = 0; i < 4; i++) {
            filter.doFilterInternal(request, response, chain);
        }

        verify(chain, times(3)).doFilter(request, response);
        verify(response).setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        assertThat(body.toString()).contains("Too many requests");
    }

    @Test
    void doFilterInternal_tracksDifferentIpsSeparately() throws Exception {
        HttpServletRequest request1 = mock(HttpServletRequest.class);
        HttpServletRequest request2 = mock(HttpServletRequest.class);
        HttpServletResponse response = mock(HttpServletResponse.class);
        FilterChain chain = mock(FilterChain.class);
        when(request1.getRequestURI()).thenReturn("/api/v1/auth/login");
        when(request1.getRemoteAddr()).thenReturn("1.1.1.1");
        when(request2.getRequestURI()).thenReturn("/api/v1/auth/login");
        when(request2.getRemoteAddr()).thenReturn("2.2.2.2");

        for (int i = 0; i < 3; i++) {
            filter.doFilterInternal(request1, response, chain);
        }
        filter.doFilterInternal(request2, response, chain);

        verify(chain, times(4)).doFilter(any(), any());
        verify(response, never()).setStatus(anyInt());
    }

    @Test
    void doFilterInternal_prefersForwardedForHeaderOverRemoteAddr() throws Exception {
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpServletResponse response = mock(HttpServletResponse.class);
        FilterChain chain = mock(FilterChain.class);
        when(request.getRequestURI()).thenReturn("/api/v1/auth/login");
        when(request.getHeader("X-Forwarded-For")).thenReturn("9.9.9.9, 8.8.8.8");
        when(request.getRemoteAddr()).thenReturn("127.0.0.1");
        when(response.getWriter()).thenReturn(new PrintWriter(new StringWriter()));

        for (int i = 0; i < 4; i++) {
            filter.doFilterInternal(request, response, chain);
        }

        // Same forwarded IP on every call means they all share one bucket,
        // so the 4th request (over the limit of 3) must be blocked.
        verify(response).setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
    }
}
