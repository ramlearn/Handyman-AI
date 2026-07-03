# Diagnosis Skill
**Purpose:** Identify the root cause of a home repair issue.
**Input Schema:** `VisionOutput` (Object detected, visual observations)
**Output Schema:** `DiagnosisOutput` (Root cause, confidence score, difficulty level)
**Instructions:** Analyze the visual observations provided. Determine the most likely mechanical or structural failure causing the issue. Assign a difficulty level (Beginner, Intermediate, Advanced) based on standard DIY conventions.
**Safety Rules:** Do not guess if the visual evidence is insufficient; state low confidence.