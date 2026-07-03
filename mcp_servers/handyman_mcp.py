from mcp.server.fastmcp import FastMCP
from typing import List

# Create an MCP server instance
mcp = FastMCP("HandyMan MCP Server")

@mcp.tool()
def get_required_tools(problem: str) -> List[str]:
    """
    MCP Tool: Recommends required tools based on a household problem.
    """
    if "leak" in problem.lower():
        return ["Adjustable wrench", "Plumber tape", "Bucket", "Screwdriver"]
    elif "electrical" in problem.lower() or "light" in problem.lower():
        return ["Voltage tester", "Wire strippers", "Electrical tape", "Screwdriver"]
    elif "wall" in problem.lower() or "crack" in problem.lower():
        return ["Putty knife", "Sandpaper", "Spackle"]
    return ["Screwdriver", "Hammer", "Measuring tape"]

@mcp.tool()
def find_replacement_part(device: str) -> str:
    """
    MCP Tool: Finds compatible replacement parts for a given device or fixture.
    """
    if "moen" in device.lower():
        return "Moen 1222 Replacement Cartridge"
    elif "ge" in device.lower() or "fridge" in device.lower():
        return "GE Water Filter XWFE"
    return "Generic Universal Replacement Part"

@mcp.tool()
def check_safety(issue: str) -> str:
    """
    MCP Tool: Evaluates the safety risk of a home repair issue.
    """
    risk = "LOW"
    issue_lower = issue.lower()
    
    if any(word in issue_lower for word in ["gas", "electrical panel", "foundation", "structural"]):
        risk = "HIGH - Professional Help Required"
    elif any(word in issue_lower for word in ["water heater", "roof", "ladder"]):
        risk = "MEDIUM - Proceed with Caution"
        
    return risk

@mcp.tool()
def generate_home_schedule() -> List[str]:
    """
    MCP Tool: Generates a monthly maintenance schedule.
    """
    return [
        "Test smoke and carbon monoxide detectors.",
        "Check and replace HVAC air filters.",
        "Inspect sink and tub drains for debris.",
        "Check fire extinguishers.",
        "Clean garbage disposal."
    ]

@mcp.tool()
def get_home_depot_search_link(item: str) -> str:
    """
    MCP Tool: Returns a Home Depot search link for buying materials/tools.
    """
    import urllib.parse
    query = urllib.parse.quote(item)
    return f"https://www.homedepot.com/s/{query}"

@mcp.tool()
def get_amazon_search_link(item: str) -> str:
    """
    MCP Tool: Returns an Amazon search link for buying materials/tools.
    """
    import urllib.parse
    query = urllib.parse.quote(item)
    return f"https://www.amazon.com/s?k={query}"

if __name__ == "__main__":
    # Run the MCP server over stdio
    mcp.run()
