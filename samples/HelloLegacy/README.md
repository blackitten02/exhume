# HelloLegacy

A hand-written Java 1.4-era console application used for manual demo testing.

## What it does

Stores a list of greeting messages in a raw `java.util.Vector` (no generics), then
prints each message to stdout with a personalised prefix. Tracks a static greeting
counter across calls.

## Java 1.4 features demonstrated

| Feature | Where |
|---|---|
| Raw type (`Vector`) | field declaration and `addMessage` |
| Old-style `for` loop | `greetAll` method |
| `if / else` block | inside the `for` loop |
| Constructor | `HelloLegacy(String name)` |
| Static field and method | `greetingCount`, `getGreetingCount()` |
| Cast from raw collection | `(String) messages.elementAt(i)` |

## Compilation

Compiles cleanly on JDK 21+. No Java 5+ keywords (`enum`, `assert`) are used as
identifiers, so the compilation probe returns `COMPILED` or `COMPILED_WITH_WARNINGS`
(the raw `Vector` usage may produce an unchecked warning on modern compilers).

## Expected probe result

`COMPILED` or `COMPILED_WITH_WARNINGS` — suitable for differential testing in later
pipeline stages.
