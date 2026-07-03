from pydantic import BaseModel, Field
from typing import List, Optional
from google.adk.workflow import Workflow, node
from google.adk.agents import LlmAgent
from google.adk.events.event import Event
from google.adk.events.request_input import RequestInput
from google.adk.agents.context import Context
from google.adk.apps import App
from google.genai import types
import os

# Redirect Vertex AI calls to global where gemini-3.1-flash-lite is available
os.environ["GOOGLE_CLOUD_LOCATION"] = "global"

# ---------------------------------------------------------
# MCP Server Mock Functions (These would normally be external)
# ---------------------------------------------------------

def get_required_tools(problem: str) -> List[str]:
    """MCP: Tool Recommendation"""
    if "leak" in problem.lower():
        return ["Adjustable wrench", "Plumber tape", "Bucket"]
    return ["Screwdriver", "Hammer"]

def find_replacement_part(device: str) -> str:
    """MCP: Parts Recommendation"""
    return "Generic Replacement Cartridge Model A"

def check_safety(issue: str) -> str:
    """MCP: Safety Check"""
    risk = "LOW"
    if "gas" in issue.lower() or "electrical" in issue.lower():
        risk = "HIGH"
    return risk

def generate_home_schedule() -> List[str]:
    """MCP: Maintenance"""
    return ["Check smoke detectors", "Replace HVAC filters"]

import urllib.parse

def get_home_depot_link(item: str) -> str:
    """Returns a Home Depot search link for the given item/tool."""
    return f"https://www.homedepot.com/s/{urllib.parse.quote(item)}"

def get_amazon_link(item: str) -> str:
    """Returns an Amazon search link for the given item/tool."""
    return f"https://www.amazon.com/s?k={urllib.parse.quote(item)}"

# ---------------------------------------------------------
# Schemas
# ---------------------------------------------------------

class UserInput(BaseModel):
    description: str
    image_data: Optional[str] = None # base64 or URL
    reference_material: Optional[str] = Field(default=None, description="The provided reference material or documentation.")

class FullAnalysis(BaseModel):
    detected_object: str
    possible_issue: str
    observations: str
    root_cause: str
    confidence: int
    difficulty: str
    safety_level: str
    recommendation: str
    requires_professional: bool
    steps: List[str]
    estimated_time: str
    tools_needed: List[str]

class VisionOutput(BaseModel):
    detected_object: str
    possible_issue: str
    observations: str

class DiagnosisOutput(BaseModel):
    root_cause: str
    confidence: int
    difficulty: str

class SafetyOutput(BaseModel):
    safety_level: str
    recommendation: str
    requires_professional: bool

class RepairOutput(BaseModel):
    steps: List[str]
    estimated_time: str
    tools_needed: List[str]

class FinalReport(BaseModel):
    problem: str
    confidence: int
    difficulty: str
    safety_level: str
    tools: List[str]
    repair_steps: List[str]
    professional_help_recommended: bool
    purchase_links: Optional[dict[str, dict[str, str]]] = None # Maps tool -> {"amazon": url, "home_depot": url}

# ---------------------------------------------------------
# Agents & Extraction Nodes
# ---------------------------------------------------------

# Single LLM agent that does the heavy lifting
analyst_agent = LlmAgent(
    name="analyst_agent",
    model="gemini-3.1-flash-lite",
    instruction="Analyze the user request, description, image data, and the RAG reference material. Perform the visual assessment, identify the root cause, determine safety risks, and formulate the exact step-by-step repair instructions.",
    output_schema=FullAnalysis
)

@node
async def router(ctx: Context, node_input: types.Content):
    import json
    text = node_input.parts[0].text or ""
    
    try:
        # Attempt to parse JSON envelope (sent by the API endpoint)
        data = json.loads(text)
        user_input = UserInput(**data)
        prompt = f"Problem: {user_input.description}\n\nReference Documentation:\n{user_input.reference_material or 'None'}"
    except (json.JSONDecodeError, TypeError, ValueError):
        # Fallback to plain text (sent by CLI, Playground, or raw prompts)
        prompt = f"Problem: {text}\n\nReference Documentation:\nNone"
    
    parts = [types.Part.from_text(text=prompt)]
    if len(node_input.parts) > 1:
        # Forward any binary image parts
        parts.extend(node_input.parts[1:])
        
    return Event(output=types.Content(role="user", parts=parts))

@node
async def vision_extractor(ctx: Context, node_input: dict) -> VisionOutput:
    # Save full analysis in state for downstream nodes
    ctx.state["full_analysis"] = node_input
    return VisionOutput(
        detected_object=node_input["detected_object"],
        possible_issue=node_input["possible_issue"],
        observations=node_input["observations"]
    )

@node
async def diagnosis_extractor(ctx: Context, node_input: VisionOutput) -> DiagnosisOutput:
    analysis = ctx.state["full_analysis"]
    return DiagnosisOutput(
        root_cause=analysis["root_cause"],
        confidence=analysis["confidence"],
        difficulty=analysis["difficulty"]
    )

@node
async def safety_extractor(ctx: Context, node_input: DiagnosisOutput) -> SafetyOutput:
    analysis = ctx.state["full_analysis"]
    return SafetyOutput(
        safety_level=analysis["safety_level"],
        recommendation=analysis["recommendation"],
        requires_professional=analysis["requires_professional"]
    )

@node
async def repair_extractor(ctx: Context, node_input: SafetyOutput) -> RepairOutput:
    analysis = ctx.state["full_analysis"]
    return RepairOutput(
        steps=analysis["steps"],
        estimated_time=analysis["estimated_time"],
        tools_needed=analysis["tools_needed"]
    )

@node
async def compiler(ctx: Context, node_input: RepairOutput) -> FinalReport:
    analysis = ctx.state["full_analysis"]
    tools = analysis["tools_needed"] or []
    
    # Generate purchase links dynamically
    purchase_links = {}
    for tool in tools:
        purchase_links[tool] = {
            "amazon": get_amazon_link(tool),
            "home_depot": get_home_depot_link(tool)
        }
        
    return FinalReport(
        problem=analysis["possible_issue"] or "Home Repair Task",
        confidence=analysis["confidence"],
        difficulty=analysis["difficulty"],
        safety_level=analysis["safety_level"],
        tools=tools,
        repair_steps=analysis["steps"],
        professional_help_recommended=analysis["requires_professional"],
        purchase_links=purchase_links
    )

# ---------------------------------------------------------
# Workflow Definition
# ---------------------------------------------------------
root_agent = Workflow(
    name="handyman_orchestrator",
    edges=[
        ('START', router),
        (router, analyst_agent),
        (analyst_agent, vision_extractor),
        (vision_extractor, diagnosis_extractor),
        (diagnosis_extractor, safety_extractor),
        (safety_extractor, repair_extractor),
        (repair_extractor, compiler)
    ]
)

app = App(
    root_agent=root_agent,
    name="app",
)
