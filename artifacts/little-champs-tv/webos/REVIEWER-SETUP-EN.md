# Little Champs TV 1.0.75 — reviewer access and verification notes

Preparation copy, 20 November 2026. No new physical-TV testing was performed.
This file contains no login credentials, PINs, live pairing codes or family IDs.
Enter the dedicated reviewer credentials only in LG Seller Lounge's protected
reviewer-access fields. Check that those fields are complete before submission.

## Prepared test family — owner-confirmed 20 November 2026

The seller confirmed that the supplied account login works and created the
reviewer family. **Do not register again or create another family.**

- Two parents: **Dad** and **Mum**; two children: **Child 1** and **Child 2**.
- Both parent PINs are configured. Their values are supplied separately in
  LG's protected reviewer fields, not in this document.
- **Dad and Child 1 each have 1,000 starting household points.** These are
  initial balances, not a promise of automatic replenishment after testing.
- Tasks shown in companion-app screenshots: Shopping List (20 points, six
  entries), Hausaufgaben machen (40, auto-approved), Put Away Toys (20),
  Zimmer aufräumen (30, photo required for both children), Brush Teeth
  (10, twice daily), and Dentist (50, future appointment).
- Rewards: Ice Cream Trip (100), Movie night with snacks (200), New toy (300).
  The initial 1,000-point profiles can afford all three, costing 600 in total.
- These are owner-reported setup facts and companion-app screenshots, not a
  successful TV pairing/PIN test or proof of every reward/approval variant.

## Seller checks before giving access to LG

- Use the existing separate test-only family and its real parent account,
  preferably the previously prepared family-creator account.
- Login and configured PINs are owner-confirmed. Verify actual TV approval,
  PIN operation and any necessary subscription entitlement. Keep access valid throughout review; never require
  reviewers to buy a subscription or use a private household account.
- The profiles, tasks, starting points and rewards above are prepared.
  Pending approvals and a family goal are not confirmed as prepared;
  add suitable synthetic examples if these paths are included. Do not use personal photos.
- Prepare an unassigned daily task with several executions/contributors for
  the changed contributor/count/point-share display.
- If documenting the optional winner medal, configure the optional finale and
  establish suitable test state using supported phone/web actions. The TV
  displays the resulting winner; it does not create or configure a finale.
- Avoid live production database edits to manufacture reviewer evidence.
- Specify account/PIN values, recovery access and any reviewer assistance
  through LG's protected fields only. Do not prepackage a TV session token.

## First installation and phone approval

1. Install the final `net.littlechamps.app.tv` IPK version 1.0.75 on the target TV.
2. Launch **Little Champs TV** and choose **Connect TV**.
3. On a phone/browser open `https://herokids.app` and sign in with the dedicated
   parent credentials supplied securely by the seller.
4. Open **Settings → App & connections → Family TV**. Enter the eight-character
   code shown on the TV and the parent's four-digit PIN, then approve.
   A photo of an old pairing code is not a usable current code.
5. The TV should show the test family's home and profiles. Choose Tasks,
   Rewards, Goals or Skins, then the appropriate member. Parent access
   additionally requires the parent PIN. There is no TV password-login page.

## Main reviewer route

- **Tasks:** categories and dates → task card → one confirmation → visible
  submitted/approved state as applicable. Try a shopping-list task separately.
  Tasks requiring a new proof photo are submitted on the phone; parents can
  review available proof on the TV.
- **Skins:** choose a card, inspect the left-side details/fitting preview,
  discover/equip an allowed card. A star discovery has a success message;
  ordinary equip/reveal does not always show a modal.
- **Rewards:** spend earned household points in the shop → confirmation →
  acquired reward in the chest. A parent, not the child, confirms fulfillment.
  There are no real-money TV purchases, card forms or TV subscription checkout.
- **Goals:** inspect progress → choose an allowed deposit → confirm or return.
  Goal deposits are supported; creation/editing is not a TV function.
- **Profile/PIN:** wrong or empty parent PIN must deny access. Back must return
  safely; no parent-only action should become available in a child profile.
- **Remote:** arrows, OK and Back; RED tasks, GREEN rewards, YELLOW goals,
  BLUE skins on supported screens. Check focus after dialogs and data changes.
- **Logout:** confirm TV logout, relaunch and require fresh phone approval.

## New-candidate device checks that remain open

| Check | Evidence required |
| --- | --- |
| Winner medal | Correct member only; no clipped avatar/medal on profile/home views. |
| Daily contributors | Saved counts/point shares visible on unassigned daily tasks; no stale family-wide shares on assigned tasks; long/CJK names remain readable. |
| Input and dialogs | Visible focus; arrows/OK/Back; pointer and wheel on suitable hardware. |
| Reopen and connectivity | Final-IPK relaunch, cold reboot where applicable, offline/reconnect, interrupted actions, encrypted credential migration/persistence and logout. |
| Reviewer access | Login is owner-confirmed; actual TV approval → profile/PIN route and applicable access entitlements remain open. |
| Compatibility | Full model identifier, numeric webOS version and claimed additional platforms/countries. |

Earlier owner-confirmed tests/photos refer to **1.0.74 on 31 October 2026**.
They are useful historical evidence, not a pass for this new candidate.
The available physical remote had buttons only: pointer/wheel tests are not
established by those confirmations. Missing hardware does not mean N/A.

## Seller Lounge reminders

- Upload the **IPK**, not the download ZIP, as the application package.
- Use the required official Excel checklist and editable UX document in the
  format accepted by the current Seller Lounge form; the PDF is a review copy.
- Resolve applicable OPEN/DRAFT items before submitting actual test results.
- Confirm **Life**, desired worldwide country selection, seller registration,
  legal contact, age/content rating, privacy policy and support information.
- Assess the whole service's point/reward/compensation rules accurately.
  “Not real money on TV” is not a blanket policy exemption.
- Store graphics/screenshots must satisfy the current upload specifications.
  Historical oblique TV photographs are not guaranteed acceptable store art.
- Retain publication-rights evidence. Owner confirmation is not an independent
  license, trademark or legal review.

Sources checked on 20 November 2026:
- https://webostv.developer.lge.com/distribute/app-self-checklist
- https://webostv.developer.lge.com/distribute/app-approval-process
- https://webostv.developer.lge.com/assets/checklist/documents_for_app_qa.zip

The official download still provides Self Checklist 5.0 and UX Scenario 4.3.
LG lists pointer operation as mandatory; wheel behavior and text-size guidance
are recommendations. Its current entry-page Home requirement explicitly
mentions webOS23–25; check actual older-TV behavior separately.
