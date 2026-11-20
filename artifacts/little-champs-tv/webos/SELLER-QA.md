# Little Champs TV — LG submission preparation

**Candidate 1.0.75, prepared without a TV. Not submission-approved.**
The production HTTPS origin must be freshly verified through deployment metadata
before packaging. The current preparation targets `https://herokids.app`.
Packaging neither publishes the website nor submits anything to LG.

## Version and evidence boundaries

- Official package ID: `net.littlechamps.app.tv`; 1920 × 1080; webOS 5 /
  Chromium 68 is the existing hardware baseline, not proof for all newer models.
- Historical owner-confirmed tests and 25 masked TV photographs concern
  **1.0.74 on 2026-10-31**: LG UN71006LB series, 55-inch, firmware 04.64.00.
  Full model-label identifier and numeric webOS version remain unconfirmed.
- Preserve the individual earlier confirmations and their limits in the
  official checklist. They are not automatically results for 1.0.75.
- Since 1.0.74, TV source changes add the optional winner medal to member
  avatars and saved contributor/count/point shares to unassigned daily tasks.
  Recheck these visuals, localization, focus and layout on physical hardware.
- The newer nine-language PDF handbook download belongs to the phone/web
  settings, not a new TV menu. Do not add a nonexistent TV handbook scenario.

## English reviewer UX scenario

Reviewer setup confirmed by the owner on 20 November 2026: working login;
two parents (Dad, Mum), two children (Child 1, Child 2), both parent PINs
configured, and 1,000 starting points each for Dad and Child 1. Multiple
task types and rewards costing 100/200/300 points are prepared. No new-family
setup is required. Values for login credentials and PINs remain private.
Actual TV pairing/PIN operation and entitlements are still unverified.

1. Launch the IPK. An unpaired TV shows Welcome / Connect TV, then an
   eight-character family pairing code. There is no TV password-entry form.
2. On a phone/browser at the same production service, sign in with the
   separately prepared **test-only parent account**. Open
   Settings → App & connections → Family TV; approve the displayed code
   using the parent's four-digit PIN. Supply credentials/PIN only in LG's
   protected reviewer fields, never in the package or public documents.
3. The paired family home shows profiles and daily progress. Choose a
   destination and member; a parent profile requires the parent PIN.
   Shortcuts: RED tasks, GREEN rewards, YELLOW goals, BLUE skins.
4. Child task cards show categories, due dates and personal/shared progress.
   Normal completion uses one confirmation. Shopping lists have a distinct
   dialog; photo-proof tasks must be submitted on the phone.
   For the updated contributor display, prepare a synthetic unassigned daily
   task with multiple executions; assigned tasks must not show stale shares.
5. Skins have a detail/fitting preview on the left. Ordinary equip/reveal
   actions are quiet; a found star triggers its success message.
   With an optional Legacy winner already established through phone/web,
   the winning member's avatar shows a decorative medal. No TV finale editor.
6. The reward shop spends earned household points, not money. Acquired
   rewards appear in the chest. Only parents confirm reward fulfillment;
   there is no additional child-chest fulfillment confirmation.
7. Parent profiles can review task/photo submissions and reward decisions.
   Family goals allow supported point deposits with a confirmation; they
   are **not read-only**. Creation/editing of tasks, rewards and goals stays
   on phone/web.
8. Arrows/OK operate focus. Back closes a dialog or returns from a page;
   the implemented entry-page action delegates to webOS Home.
   Confirm TV logout to revoke pairing; the next launch requires approval.

## Remaining hardware checks

Use the official Excel file for actual results. Do not mark an untested
applicable item N/A or Pass.

| Area | Remaining scope |
| --- | --- |
| Updated candidate | Install the final IPK; inspect medal and contributor changes, all relevant focus paths and restart behavior. No fresh device results exist for 1.0.75. |
| Remote | Earlier evidence covers buttons only. Magic Remote pointer remains untested; wheel behavior remains untested where applicable. Missing hardware is not N/A. |
| Restart / connection | Earlier relaunch and standby confirmations are retained. Full cold reboot, interrupted writes, precise offline feedback and remaining recovery cases stay open. |
| Languages | Historical switching/readability in all nine languages is confirmed, not exhaustive glyph/layout coverage for every screen or this candidate. Recheck changed strings and CJK layouts. |
| Credentials | AES-256-GCM encrypted records in IndexedDB; a separate per-installation non-exportable CryptoKey; no fixed bundled key or plaintext fallback. This is software, not hardware-backed, protection. Earlier persistence/logout evidence does not prove every migration/cold-reboot case. |
| Reviewer access | Login, family setup, configured PINs and starting balances are owner-confirmed. Verify actual TV pairing/PIN operation and entitlements. Setup facts and companion-app screenshots do not prove these flows. |
| Service / policy | Confirm full device/OS identifiers, worldwide country selection, Life category, age rating, privacy/support links, seller registration and point/reward policy classification. |

No TV ads, media playback or real-money TV checkout are implemented. Only
genuinely absent features may receive reasoned N/A results. Do not classify
all game-point/compensation policy items N/A merely because rewards use points.

## Deliverables and submission reminders

Generated preparation copies live under `generated-artifacts/lg-qa/1.0.75/`:
official-template Excel, English UX PowerPoint/PDF, reviewer instructions,
German next-step notes, technical checks and an archive with the final IPK.
The IPK-only ZIP remains available for the established installation workflow.
Keep only the newest standalone installation IPK/ZIP after verification;
preserve historical QA documents and photo evidence.

Re-open the generated Office documents and visually inspect PDF exports.
Verify package/manifest version, production origin, classic script loading,
local media, absence of private credentials, and download checksums.
Photographed TV screens are historical evidence, not automatically acceptable
current store screenshots. Use LG's current upload requirements for store art.

The official LG pages checked on 20 November 2026 still supply Self Checklist
5.0 and UX Scenario 4.3. Cursor operation is mandatory; wheel behavior and
20 px text are recommendations, not a reason to redesign approved skin text.
The current checklist page explicitly scopes its entry-page Home requirement
to webOS23–25; our older-TV Home behavior remains a separate device check.

- https://webostv.developer.lge.com/distribute/app-self-checklist
- https://webostv.developer.lge.com/distribute/app-approval-process
