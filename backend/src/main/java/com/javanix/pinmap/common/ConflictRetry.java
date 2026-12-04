package com.javanix.pinmap.common;

import java.util.function.Supplier;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Makes a create idempotent under a race. Two requests that create the same id at the same moment both pass the
 * "does it exist" check; the second then loses on the primary key, and that transaction is rolled back. Running the call
 * once more, in a new transaction, finds the row and answers like any other repeat. Call it from outside the
 * transaction (the controller), never from inside the service.
 */
public final class ConflictRetry {

    private ConflictRetry() {
    }

    public static <T> T once(Supplier<T> call) {
        try {
            return call.get();
        } catch (DataIntegrityViolationException lostTheRace) {
            return call.get();
        }
    }
}
