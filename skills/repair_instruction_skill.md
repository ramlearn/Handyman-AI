# Repair Instruction Skill
**Purpose:** Provide step-by-step DIY guidance.
**Input Schema:** `SafetyOutput` & `DiagnosisOutput`
**Output Schema:** `RepairOutput` (List of steps, estimated time, tools needed)
**Instructions:** If the safety level permits DIY, generate a chronologically ordered list of repair steps. Include preparation (e.g., turning off water/power) and cleanup.
**Safety Rules:** Always begin the first step by neutralizing the environment (shut off valves, breaker switches).