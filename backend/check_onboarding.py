import sys
sys.path.insert(0, '.')

# Models
from app.models.onboarding import OnboardingJourney, OnboardingProgress, UserXP
print("Models OK")

# XP service
from app.services.xp import (
    BADGES, XP_QUIZ_COMPLETE, XP_SCORE_80_BONUS, XP_SCORE_100_BONUS,
    XP_STAGE_COMPLETE, _xp_to_level, _xp_to_level_label
)
print(f"XP service OK: {len(BADGES)} badges defined")

# Level progression
for xp, expected_level, expected_label in [
    (0, 1, "Snowflake"),
    (60, 2, "Frost"),
    (200, 3, "Blizzard"),
    (400, 4, "Glacier"),
    (600, 5, "Avalanche"),
    (800, 6, "Summit"),
]:
    lvl = _xp_to_level(xp)
    lbl = _xp_to_level_label(xp)
    assert lvl == expected_level, f"XP {xp}: expected level {expected_level} got {lvl}"
    assert lbl == expected_label, f"XP {xp}: expected label {expected_label!r} got {lbl!r}"
    print(f"  XP {xp:4d} -> Level {lvl} ({lbl})")

# Onboarding router
from app.api.v1.onboarding import router, _stages_for_role, _build_stage_list
from fastapi.routing import APIRoute
routes = [r for r in router.routes if isinstance(r, APIRoute)]
print(f"\nOnboarding router: {len(routes)} routes")
for r in routes:
    print(f"  {','.join(sorted(r.methods or []))} {r.path}")

# Stage builder
stages = _stages_for_role("general")
print(f"\nDefault stages: {len(stages)}")
built = _build_stage_list(stages, [])
assert built[0].status == "available"
assert built[0].is_current == True
assert all(s.status == "locked" for s in built[1:])
print("Stage builder OK: first stage available, rest locked")

built2 = _build_stage_list(stages, ["welcome", "organisation"])
done = [s for s in built2 if s.status == "completed"]
avail = [s for s in built2 if s.status == "available"]
locked = [s for s in built2 if s.status == "locked"]
assert len(done) == 2
assert len(avail) == 1
assert avail[0].id == "product"
print(f"Stage builder with 2 completed: {len(done)} done, {len(avail)} available, {len(locked)} locked")

# Full app import
from app.main import app
print("\nFull app import OK")

print("\nAll onboarding checks PASSED!")
