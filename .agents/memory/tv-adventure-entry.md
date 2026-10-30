---
name: TV welcome and daily family home
description: User's adventure-first reference and distinction between initial pairing and daily TV startup.
---

Separate TV startup into an initial welcome/phone-approval journey and a daily family home. Returning families must not repeat pairing. The daily home greets the family, shows their avatars and real today's progress, offers “Profil auswählen”, and links to Aufgaben, Belohnungen and Familienziele. Describe the real count as “{Anzahl} Aufgaben heute gemeinsam geschafft”, never hardcode the example count of seven.

**Why:** The user wants the family home rather than repeated connection instructions for everyday use, and explicitly renamed its primary action to “Profil auswählen” on 2026-10-30.

**How to apply:** Starting a round leads into the established profile/activity flow. Keep parent PIN protection and encrypted persistent pairing intact; the shared TV home is not a privileged parent session. Do not invent progress or present lifetime points as today's earnings.

Use the user's adventure background as actual scenery and their composited welcome image as a reference for live UI, not as a flattened clickable screenshot. Keep the characters visible, start with “TV verbinden” focused, and show only three short steps until the user requests a connection code.

**Why:** The user found large dark panels too obstructive and long explanations hard to read from the sofa.

**How to apply:** Confine the new presentation to TV entry views; retain large text, generous space and a bright remote focus. Preserve the established Web/iOS and ordinary task/skin dashboards.

The adventure scenery must also cover startup before the family session is known, including encrypted-login initialization and session loading, not only the final welcome/home. “Wer ist heute dran?” always keeps that same family-home image; the previous profile's skin must not appear during selection or parent PIN entry. Switch to the chosen profile's backdrop only after selection succeeds.

**Why:** The user reported seeing the old opening background even after the new home was installed; startup is a separate visible phase. They also explicitly want neutral family scenery throughout profile selection rather than the previous member's personal image.

**How to apply:** When changing entry artwork, check every loading gate and the initial HTML as well as the settled home. Keep login persistence and encryption unchanged.

Use the plural “Familienziele” for navigation. From the family home, all four activity cards first open “Wer ist heute dran?”; goals then reuse the selected profile for contributions. Inside a profile, goals belongs between rewards and “Zur Familie” in the menu.

**Why:** The user explicitly requested the same profile-first entry for goals as for tasks and rewards.

**How to apply:** Preserve parent PIN checks. Color shortcuts match the cards: red opens tasks, green rewards, yellow family goals, blue Character Skins. Home shortcuts require profile selection; within an open profile they navigate directly. Never let them dismiss or bypass a PIN or confirmation dialog.

The family start screen shows profiles in rows of four (eight profiles form 4+4), never one long row. Under each name, show one compact row with points icon + balance and star icon + found/48, without visible “Punkte”/“Sterne” labels; daily task count goes on the following row. Keep “Profil auswählen” compact and all four colored activity cards below.

**Why:** The user wants useful family information before choosing a profile and explicitly corrected the long single-row layout and redundant stat labels.

**How to apply:** Use real per-member balances and discoveries; loading/error states must not invent zeroes. Preserve a readable TV layout and show the family's profiles without hiding their stats under the action buttons.

TV family goals use the uploaded family-trip/fairytale-park artwork as a shared background for every profile, including goal contributions. Individual skins still apply to ordinary profile dashboards; profile selection keeps the original family adventure background.

**Why:** The user explicitly chose the family-trip image for Familienziele and said it should be the same for everyone there.

**How to apply:** Keep this scoped to TV goals, not Web/iOS or the global family home, and bundle the image locally in the TV installer.

Keep family-goal cards on the left and compact enough to avoid covering the trip illustration. Across TV loading states, use discreet text/status indicators rather than large skeleton panels, including secure startup, dashboards, goals, rewards and photo proofs.

**Why:** Photos from the real TV showed wide goal cards obscuring the car/family and two dark placeholder boxes flashing across the adventure scene at startup. The user also asked to address the same phenomenon elsewhere in the TV app.

**How to apply:** Preserve real data, retries and authentication checks; improve loading presentation without artificially delaying startup or bypassing session initialization.

An “Einzahlen” action on the TV family-goals overview opens the contribution confirmation directly over that same list. Do not introduce an intermediate personal dashboard or move the list's scroll position.

**Why:** The user identified the extra contribution page and its large profile/points header as an unnecessary step that pushed the selected goal down the screen.

**How to apply:** Keep the selected profile and parent PIN protection; fetch current eligibility in the confirmation, require explicit approval before spending, and return focus to the original goal when closing.
