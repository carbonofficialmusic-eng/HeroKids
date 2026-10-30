---
name: Deployment image budget
description: Publishing size failures require deployment exclusions, not changes to otherwise successful builds.
---

Keep development archives, history and caches out of publishing explicitly; checkpoint ignore rules alone are not a deployment-size guarantee. Preserve the local copies unless deletion was separately authorized.

**Why:** Publishing exceeded the image-size limit after all three application builds had succeeded. Large local development material was still eligible for the deployment image despite not belonging to the running product.

**How to apply:** Inspect the failed build's final layer-upload messages before changing code. Use `.replitignore` for development-only exclusions. Preserve production build outputs, runtime dependencies, and the original skin/media assets needed by Web and iOS; do not remove those to make an image fit. Confirm the resulting image size on the next publishing attempt rather than claiming a local directory-size estimate proves success.
