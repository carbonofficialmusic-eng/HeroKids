---
name: Native Apple sign-in verification
description: Error 1000 is not a proven diagnosis; native login changes require device verification.
---

Treat Apple's authorization error 1000 as an unspecified native failure, not proof of a specific window or controller bug. Do not automatically repeat an authorization request after an unknown failure or cancellation.

**Why:** The user reports frequent failure on the first Apple login followed by success on the second. No device-side trace establishes the root cause; repeating authorization automatically may show an unexpected second consent sheet.

**How to apply:** Keep readiness checks bounded before opening the system sheet. Distinguish preventive lifecycle hardening from a confirmed device fix. Browser screenshots, frontend tests, and web builds cannot verify AuthenticationServices behavior; native changes need an Xcode build and an iPhone cold-start login check.
