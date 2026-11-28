"""
AI Roadmap Generator for SkillSwap AI.
Generates personalized weekly learning roadmaps using Gemini API or template-based generation.
"""

import json
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

# Template-based roadmaps for 10 common skills
ROADMAP_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "python": {
        "beginner_to_intermediate": [
            {"week": 1, "title": "Python Fundamentals", "description": "Variables, data types, operators, and control flow", "topics": ["Variables & Types", "if/elif/else", "Loops"], "activities": ["Install Python and VS Code", "Write 5 basic programs", "Complete Python Basics tutorial on python.org"]},
            {"week": 2, "title": "Functions & Modules", "description": "Writing reusable code with functions and organizing with modules", "topics": ["def & return", "Arguments & kwargs", "Importing modules"], "activities": ["Write 10 custom functions", "Build a simple calculator module", "Explore the standard library"]},
            {"week": 3, "title": "Data Structures", "description": "Lists, tuples, sets, dictionaries in depth", "topics": ["List comprehensions", "Dict operations", "Sets & frozensets"], "activities": ["Solve 10 list/dict problems on LeetCode", "Build a contact book CLI app"]},
            {"week": 4, "title": "File I/O & Error Handling", "description": "Reading/writing files and handling exceptions gracefully", "topics": ["open() & context managers", "try/except/finally", "JSON & CSV handling"], "activities": ["Build a CSV data processor", "Write a file-based todo app"]},
            {"week": 5, "title": "Object-Oriented Programming", "description": "Classes, inheritance, encapsulation", "topics": ["class & __init__", "Inheritance", "Dunder methods"], "activities": ["Model a bank account with OOP", "Build a shape hierarchy"]},
            {"week": 6, "title": "Intermediate Python", "description": "Decorators, generators, context managers, comprehensions", "topics": ["Decorators", "yield & generators", "Lambda & map/filter"], "activities": ["Implement 3 custom decorators", "Build a data pipeline with generators"]},
            {"week": 7, "title": "Third-Party Libraries", "description": "Requests, pandas, numpy basics", "topics": ["pip & virtual environments", "requests library", "pandas basics"], "activities": ["Fetch and parse a public API", "Analyze a CSV dataset with pandas"]},
            {"week": 8, "title": "Mini Project", "description": "Build a complete Python application", "topics": ["Project structure", "Requirements.txt", "README writing"], "activities": ["Build a weather CLI app using an API", "Write unit tests with pytest"]},
        ],
        "intermediate_to_advanced": [
            {"week": 1, "title": "Advanced OOP Patterns", "description": "Design patterns, metaclasses, ABCs", "topics": ["Abstract Base Classes", "Metaclasses", "SOLID principles"], "activities": ["Implement Factory and Observer patterns", "Build a plugin system with ABCs"]},
            {"week": 2, "title": "Concurrency", "description": "Threading, multiprocessing, asyncio", "topics": ["threading & GIL", "asyncio event loop", "aiohttp"], "activities": ["Build an async web scraper", "Compare threading vs asyncio performance"]},
            {"week": 3, "title": "Advanced Data Handling", "description": "pandas advanced, polars, database access", "topics": ["GroupBy & pivot tables", "SQLAlchemy ORM", "Data cleaning pipelines"], "activities": ["Analyze a large dataset", "Build an ORM-backed CRUD app"]},
            {"week": 4, "title": "Testing & Quality", "description": "pytest advanced, mocking, CI/CD", "topics": ["fixtures & parametrize", "unittest.mock", "Coverage reporting"], "activities": ["Achieve 90%+ test coverage on a project", "Set up GitHub Actions CI pipeline"]},
        ],
    },
    "javascript": {
        "beginner_to_intermediate": [
            {"week": 1, "title": "JS Fundamentals", "description": "Variables, types, operators, control flow", "topics": ["let/const/var", "Primitives vs objects", "Conditionals & loops"], "activities": ["Complete freeCodeCamp Basic JS", "Build a simple quiz"]},
            {"week": 2, "title": "Functions & Scope", "description": "Arrow functions, closures, hoisting", "topics": ["Arrow functions", "Closures", "IIFE"], "activities": ["Implement 5 HOFs", "Build a counter with closure"]},
            {"week": 3, "title": "DOM Manipulation", "description": "Selecting elements, events, dynamic content", "topics": ["querySelector", "addEventListener", "innerHTML vs textContent"], "activities": ["Build an interactive to-do list", "Create a color picker app"]},
            {"week": 4, "title": "Asynchronous JS", "description": "Callbacks, Promises, async/await, fetch", "topics": ["Promise chaining", "async/await", "fetch API"], "activities": ["Fetch and display data from a public API", "Build a weather dashboard"]},
            {"week": 5, "title": "ES6+ Features", "description": "Destructuring, spread, modules, classes", "topics": ["Destructuring", "Spread/rest", "ES modules"], "activities": ["Refactor old code to ES6+", "Build a module-based calculator"]},
            {"week": 6, "title": "Arrays & Objects In Depth", "description": "map, filter, reduce, Object methods", "topics": ["Array HOFs", "Object.keys/values/entries", "Immutability patterns"], "activities": ["Solve 15 array problems", "Build a data transformer"]},
            {"week": 7, "title": "Introduction to React", "description": "Components, props, state, hooks", "topics": ["JSX", "useState & useEffect", "Props drilling"], "activities": ["Build a React todo app", "Create a reusable Button component"]},
            {"week": 8, "title": "Project: Full Mini App", "description": "Build a complete front-end app", "topics": ["Project structure", "API integration", "Deployment"], "activities": ["Deploy a React app to Vercel", "Add localStorage persistence"]},
        ],
    },
    "photoshop": {
        "beginner_to_intermediate": [
            {"week": 1, "title": "Interface & Basics", "description": "Workspace, tools panel, basic navigation", "topics": ["Interface overview", "Canvas setup", "Basic selection tools"], "activities": ["Complete Adobe Photoshop tutorial", "Create your first composition"]},
            {"week": 2, "title": "Layers & Masks", "description": "Layer management and non-destructive editing", "topics": ["Layer types", "Layer masks", "Blending modes"], "activities": ["Practice 5 layer mask techniques", "Create a double exposure effect"]},
            {"week": 3, "title": "Color & Adjustments", "description": "Color correction and grading", "topics": ["Curves & Levels", "Hue/Saturation", "Color Balance"], "activities": ["Retouch 3 portrait photos", "Create a consistent color grade"]},
            {"week": 4, "title": "Retouching Tools", "description": "Healing, Clone Stamp, Content-Aware", "topics": ["Healing Brush", "Clone Stamp", "Content-Aware Fill"], "activities": ["Remove objects from 3 photos", "Retouch a landscape image"]},
            {"week": 5, "title": "Typography & Effects", "description": "Text tools, layer styles, smart objects", "topics": ["Text tool", "Layer styles", "Smart Objects"], "activities": ["Design a poster with custom typography", "Create 3D text effect"]},
            {"week": 6, "title": "Actions & Automation", "description": "Recording actions and batch processing", "topics": ["Actions panel", "Batch processing", "Droplets"], "activities": ["Create an action to watermark 50 images", "Build a batch resize workflow"]},
            {"week": 7, "title": "Compositing", "description": "Combining multiple images realistically", "topics": ["Blending modes", "Perspective matching", "Light and shadow"], "activities": ["Create a surreal photo composite", "Composite a product on a new background"]},
            {"week": 8, "title": "Portfolio Project", "description": "Create a professional design portfolio piece", "topics": ["Workflow", "Exporting", "File formats"], "activities": ["Complete a full photo manipulation project", "Export for web and print"]},
        ],
    },
}


def _template_roadmap(skill_name: str, current_level: str, target_level: str, duration_weeks: int, learning_goal: Optional[str]) -> List[Dict[str, Any]]:
    """Generate a roadmap from templates."""
    key = skill_name.lower().strip()
    path_key = f"{current_level}_to_{target_level}"

    # Look for a matching template
    template_milestones = None
    for template_key, paths in ROADMAP_TEMPLATES.items():
        if template_key in key or key in template_key:
            template_milestones = paths.get(path_key, paths.get("beginner_to_intermediate"))
            break

    if not template_milestones:
        # Generic template
        template_milestones = _generic_roadmap(skill_name, current_level, target_level, duration_weeks)

    # Pad or trim to duration_weeks
    milestones = []
    for i in range(duration_weeks):
        if i < len(template_milestones):
            m = template_milestones[i]
        else:
            # Generate generic continuation weeks
            m = {
                "week": i + 1,
                "title": f"Week {i+1}: Advanced Practice",
                "description": f"Continue deepening your {skill_name} knowledge",
                "topics": ["Continued practice", "Real-world projects", "Community engagement"],
                "activities": [f"Complete a {skill_name} project", "Review and refactor previous work"],
            }
        milestones.append({
            "week_number": i + 1,
            "title": m.get("title", f"Week {i+1}"),
            "description": m.get("description", ""),
            "topics": m.get("topics", []),
            "activities": m.get("activities", []),
        })

    return milestones


def _generic_roadmap(skill_name: str, current_level: str, target_level: str, duration_weeks: int) -> List[Dict]:
    """Generate a generic roadmap structure for any skill."""
    phases = []
    third = max(1, duration_weeks // 3)

    for w in range(1, duration_weeks + 1):
        if w <= third:
            phase = "Foundation"
            desc = f"Build foundational {skill_name} knowledge"
            topics = ["Core concepts", "Basic terminology", "Setup & tools"]
            activities = [f"Study {skill_name} basics", "Follow beginner tutorials", "Complete starter exercises"]
        elif w <= third * 2:
            phase = "Development"
            desc = f"Develop practical {skill_name} skills"
            topics = ["Intermediate techniques", "Best practices", "Common patterns"]
            activities = ["Work on guided projects", "Solve practice problems", "Build portfolio piece #1"]
        else:
            phase = "Mastery"
            desc = f"Advance and apply {skill_name} knowledge"
            topics = ["Advanced techniques", "Real-world scenarios", "Teaching others"]
            activities = ["Build a capstone project", "Contribute to open source or teach", "Prepare portfolio"]

        phases.append({
            "week": w,
            "title": f"Week {w}: {phase}",
            "description": desc,
            "topics": topics,
            "activities": activities,
        })

    return phases


def generate_roadmap(
    skill_name: str,
    current_level: str,
    target_level: str,
    duration_weeks: int,
    learning_goal: Optional[str],
    api_key: Optional[str],
) -> List[Dict[str, Any]]:
    """
    Generate a personalized learning roadmap.
    Tries Gemini API first; falls back to template-based generation.

    Returns list of milestone dicts with: week_number, title, description, topics, activities
    """
    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")

            goal_text = f" The learner's goal: {learning_goal}" if learning_goal else ""
            prompt = f"""Create a {duration_weeks}-week learning roadmap for someone learning {skill_name}.
Current level: {current_level}
Target level: {target_level}{goal_text}

For each week, provide:
- week_number (integer)
- title (short, e.g. "Week 1: Fundamentals")
- description (1-2 sentences)
- topics (list of 3-5 specific topics to cover)
- activities (list of 2-4 concrete hands-on activities)

Return ONLY a JSON array of {duration_weeks} milestone objects. No extra text."""

            response = model.generate_content(prompt)
            text = response.text.strip()

            if text.startswith("```"):
                lines = text.split("\n")
                text = "\n".join(lines[1:-1])

            milestones = json.loads(text)
            if isinstance(milestones, list) and len(milestones) > 0:
                # Normalize structure
                normalized = []
                for i, m in enumerate(milestones[:duration_weeks]):
                    normalized.append({
                        "week_number": m.get("week_number", i + 1),
                        "title": m.get("title", f"Week {i+1}"),
                        "description": m.get("description", ""),
                        "topics": m.get("topics", []),
                        "activities": m.get("activities", []),
                    })
                return normalized

        except Exception as e:
            logger.warning(f"Gemini roadmap generation failed for {skill_name}: {e}")

    # Fallback to template
    return _template_roadmap(skill_name, current_level, target_level, duration_weeks, learning_goal)
