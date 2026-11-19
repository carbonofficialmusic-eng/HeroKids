"""Actual TV photos for the LG UX document; masks use 1024x768 coordinates.

Never embed the source HEIC files. Decode in memory, apply opaque masks and
re-encode without metadata. Keep originals untouched and outside shared bundles.
"""
import io
import json
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]

# Photo number, workflow, English caption, opaque privacy masks.
PHOTOS = [
    (3256, "start", "Welcome / Connect TV", []),
    (3257, "login_code", "Pairing code and phone approval instructions", [(77, 519, 472, 577)]),
    (3258, "family_home", "Paired family home: profiles, daily progress and entry actions",
     [(87, 153, 414, 186), (100, 274, 510, 295), (96, 377, 511, 398)]),
    (3259, "parent", "Profile selection: child and PIN-protected parent profiles",
     [(373, 308, 438, 324)] + [(x, y, x+117, y+18) for x in (332, 608) for y in (386, 467, 548, 629)]),
    (3260, "pin", "Parent PIN entry with LG on-screen keyboard; input is empty",
     [(435, 258, 518, 280)]),
    (3262, "tasks", "Child task board, categories, recurrence and task states",
     [(253, 236, 521, 304), (255, 563, 452, 582)]),
    (3263, "task_dialog", "Normal task: explicit completion confirmation",
     [(256, 210, 518, 276), (262, 526, 520, 548)]),
    (3264, "task_result", "Task board after completion: green Done state",
     [(255, 163, 525, 246), (255, 488, 453, 509)]),
    (3265, "shopping", "Shopping-list dialog with four unchecked items",
     [(301, 255, 369, 277), (236, 334, 386, 359), (540, 494, 789, 545)]),
    (3267, "phone_photo", "Photo-required task: submit using the phone app",
     [(545, 131, 800, 200), (546, 447, 727, 482)]),
    (3268, "appointment", "Appointment card with due-today status and Done action",
     [(555, 146, 814, 213), (260, 372, 362, 391)]),
    (3269, "skins", "Skin gallery with the detail / fitting preview on the left", []),
    (3271, "star", "Actual star-discovery success message", []),
    (3272, "shop", "Reward shop with point prices and available balance", [(264, 136, 390, 175)]),
    (3273, "shop_confirm", "Shop redemption confirmation: 400 points and destination chest", []),
    (3274, "chest", "Child chest: waiting for fulfillment, fulfilled and shared rewards",
     [(319, 175, 379, 196), (590, 426, 686, 444), (309, 558, 466, 580)]),
    (3275, "fulfilled_dialog", "Parent-only confirmation: mark a reward as fulfilled",
     [(282, 234, 491, 255), (557, 237, 765, 257), (278, 365, 423, 405),
      (610, 366, 773, 388), (277, 486, 440, 525)]),
    (3276, "fulfilled_result", "Parent reward overview after fulfillment",
     [(296, 277, 492, 299), (577, 277, 791, 299), (298, 383, 506, 421),
      (577, 384, 800, 405), (298, 509, 510, 548)]),
    (3277, "approvals", "Parent approval overview with pending task submissions",
     [(301, 315, 376, 337), (245, 515, 362, 534), (529, 514, 653, 534)]),
    (3278, "proof", "Parent task review with loaded photo evidence",
     [(259, 278, 374, 296), (267, 324, 309, 342), (277, 505, 396, 526),
      (540, 275, 662, 295), (290, 346, 485, 490)]),
    (3279, "approve_dialog", "Parent task approval confirmation",
     [(231, 292, 340, 311), (238, 340, 286, 359), (253, 525, 388, 546),
      (387, 349, 410, 368), (265, 364, 471, 511)]),
    (3280, "reject_dialog", "Parent task rejection confirmation",
     [(193, 252, 307, 272), (200, 304, 249, 323), (215, 499, 352, 519),
      (492, 313, 512, 334), (230, 328, 445, 485)]),
    (3281, "reward_decision", "Parent reward decisions: waiting, fulfilled and shared",
     [(295, 221, 498, 242), (602, 216, 815, 239), (299, 365, 514, 389),
      (604, 358, 820, 396), (301, 498, 521, 522), (606, 490, 823, 533)]),
    (3282, "goals", "Family goals: progress, point totals and deposit buttons", []),
    (3284, "deposit", "Deposit confirmation directly over the family-goal overview",
     [(438, 378, 477, 397)]),
]


def prepare_photos(out):
    device = json.loads((ROOT / "scripts/lg-qa-device-evidence.json").read_text())
    folder = out / "photos"
    folder.mkdir(parents=True, exist_ok=True)
    manifest = []
    for number, key, caption, masks in PHOTOS:
        candidates = sorted(p for p in (ROOT / "attached_assets").glob(f"IMG_{number}*")
                            if p.suffix.lower() == ".heic")
        if len(candidates) != 1:
            raise ValueError(f"Expected exactly one HEIC for photo {number}")
        decoded = subprocess.run(
            ["magick", str(candidates[0]), "-auto-orient", "-resize", "1024x768!",
             "-strip", "png:-"], check=True, capture_output=True,
        ).stdout
        image = Image.open(io.BytesIO(decoded)).convert("RGB")
        draw = ImageDraw.Draw(image)
        for box in masks:
            draw.rectangle(box, fill="#17283e")
        target = folder / f"{number}-{key}.jpg"
        image.save(target, quality=93, exif=b"")
        manifest.append({
            "photo": number, "key": key, "caption": caption,
            "file": f"photos/{target.name}", "privacy_masks": len(masks),
            "source_type": "Physical LG TV photograph supplied by the owner",
            "received": "2026-10-31",
            "installed_version": device["installed_app_version"],
            "installed_version_source": f"Owner confirmation dated {device['confirmation_date']}; version not visible in photos. Historical evidence, not a new-candidate device test.",
            "note": "Opaque privacy masks only; EXIF removed. Private proof-photo content masked where shown.",
        })
    (out / "photo-evidence.json").write_text(json.dumps(manifest, indent=2))
    return manifest
