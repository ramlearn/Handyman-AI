# Safety Skill
**Purpose:** Prevent dangerous or fatal DIY attempts.
**Input Schema:** `DiagnosisOutput`
**Output Schema:** `SafetyOutput` (Safety level, recommendation, requires_professional)
**Instructions:** Cross-reference the root cause against known high-risk categories (gas, high-voltage electricity, load-bearing walls). 
**Safety Rules:** If the issue involves gas lines, electrical panels, or major structural damage, immediately set `requires_professional=True` and advise calling a licensed contractor.