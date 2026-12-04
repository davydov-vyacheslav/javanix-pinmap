package com.javanix.pinmap.common;

/** A request body is larger than {@link Limits#maxBodyBytes()}; maps to 413 {@code payload_too_large}. */
public class PayloadTooLargeException extends RuntimeException {

    public PayloadTooLargeException() {
        super("payload_too_large");
    }
}
