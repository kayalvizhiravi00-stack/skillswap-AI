"""
Skill Assessment Engine for SkillSwap AI.
Handles question retrieval, Gemini-powered question generation, and server-side scoring.
"""

import json
import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.models import Assessment, AssessmentQuestion, AssessmentResult, Skill

logger = logging.getLogger(__name__)

# ─────────────────────────── Static seed questions ───────────────────────────

STATIC_QUESTIONS: Dict[str, Dict[str, List[Dict]]] = {
    "python": {
        "beginner": [
            {
                "question_text": "What is the output of print(type(42))?",
                "options": ["<class 'int'>", "<class 'str'>", "<class 'float'>", "<class 'number'>"],
                "correct_index": 0,
                "topic": "Types",
                "explanation": "42 is an integer literal in Python."
            },
            {
                "question_text": "Which keyword is used to define a function in Python?",
                "options": ["func", "def", "function", "lambda"],
                "correct_index": 1,
                "topic": "Functions",
                "explanation": "'def' is the keyword for function definitions."
            },
            {
                "question_text": "What does len([1, 2, 3]) return?",
                "options": ["2", "3", "4", "1"],
                "correct_index": 1,
                "topic": "Lists",
                "explanation": "len() returns the number of elements in a list."
            },
            {
                "question_text": "How do you create an empty dictionary in Python?",
                "options": ["[]", "()", "{}", "dict[]"],
                "correct_index": 2,
                "topic": "Dictionaries",
                "explanation": "Curly braces {} create an empty dictionary."
            },
            {
                "question_text": "What is the correct way to start a comment in Python?",
                "options": ["//", "/*", "#", "--"],
                "correct_index": 2,
                "topic": "Syntax",
                "explanation": "Python uses # for single-line comments."
            },
            {
                "question_text": "What does the 'elif' keyword do?",
                "options": ["Ends an if block", "Else if condition", "Defines a loop", "Imports a module"],
                "correct_index": 1,
                "topic": "Control Flow",
                "explanation": "'elif' is shorthand for else-if in Python."
            },
            {
                "question_text": "Which of these is a valid variable name in Python?",
                "options": ["2name", "my-var", "_myvar", "my var"],
                "correct_index": 2,
                "topic": "Variables",
                "explanation": "Variable names can start with underscore or letter, not digit or special char."
            },
            {
                "question_text": "How do you convert a string '42' to an integer?",
                "options": ["str(42)", "int('42')", "float('42')", "num('42')"],
                "correct_index": 1,
                "topic": "Type Conversion",
                "explanation": "int() converts a string to an integer."
            },
            {
                "question_text": "What is the output of 10 // 3?",
                "options": ["3.33", "3", "4", "1"],
                "correct_index": 1,
                "topic": "Operators",
                "explanation": "// is integer (floor) division."
            },
            {
                "question_text": "Which loop is used to iterate over a list in Python?",
                "options": ["while", "do-while", "for", "loop"],
                "correct_index": 2,
                "topic": "Loops",
                "explanation": "'for' loop is commonly used to iterate over sequences."
            },
        ]
    },
    "javascript": {
        "beginner": [
            {
                "question_text": "What does 'console.log' do in JavaScript?",
                "options": ["Creates a log file", "Prints to the browser console", "Sends data to a server", "Opens a dialog"],
                "correct_index": 1,
                "topic": "Basics",
                "explanation": "console.log outputs messages to the browser's developer console."
            },
            {
                "question_text": "Which keyword declares a variable that cannot be reassigned?",
                "options": ["var", "let", "const", "static"],
                "correct_index": 2,
                "topic": "Variables",
                "explanation": "'const' declares a constant that cannot be reassigned."
            },
            {
                "question_text": "What is the result of typeof 'hello'?",
                "options": ["string", "text", "char", "object"],
                "correct_index": 0,
                "topic": "Types",
                "explanation": "typeof returns 'string' for string values."
            },
            {
                "question_text": "How do you write a single-line comment in JavaScript?",
                "options": ["#", "<!--", "//", "**"],
                "correct_index": 2,
                "topic": "Syntax",
                "explanation": "// is used for single-line comments in JavaScript."
            },
            {
                "question_text": "Which method adds an element to the end of an array?",
                "options": ["push()", "pop()", "shift()", "append()"],
                "correct_index": 0,
                "topic": "Arrays",
                "explanation": "Array.push() adds one or more elements to the end."
            },
            {
                "question_text": "What does === check?",
                "options": ["Value only", "Type only", "Value and type", "Reference"],
                "correct_index": 2,
                "topic": "Operators",
                "explanation": "=== is strict equality — checks both value AND type."
            },
            {
                "question_text": "Which HTML tag links a JavaScript file?",
                "options": ["<js>", "<javascript>", "<script>", "<link>"],
                "correct_index": 2,
                "topic": "DOM",
                "explanation": "The <script> tag is used to include JavaScript."
            },
            {
                "question_text": "How do you define a function in JavaScript?",
                "options": ["function myFunc() {}", "def myFunc():", "func myFunc {}", "void myFunc()"],
                "correct_index": 0,
                "topic": "Functions",
                "explanation": "JavaScript uses the 'function' keyword to define functions."
            },
            {
                "question_text": "What is NaN in JavaScript?",
                "options": ["Not a Number", "Null and Null", "Negative and Null", "No Assigned Name"],
                "correct_index": 0,
                "topic": "Types",
                "explanation": "NaN stands for 'Not a Number' — result of invalid numeric operations."
            },
            {
                "question_text": "Which operator concatenates strings in JavaScript?",
                "options": ["&", ".", "+", ".."],
                "correct_index": 2,
                "topic": "Strings",
                "explanation": "The + operator concatenates strings in JavaScript."
            },
        ]
    },
    "sql": {
        "beginner": [
            {
                "question_text": "What does SQL stand for?",
                "options": ["Structured Query Language", "Simple Query Language", "Sequential Query Logic", "Standard Queue Language"],
                "correct_index": 0,
                "topic": "Basics",
                "explanation": "SQL stands for Structured Query Language."
            },
            {
                "question_text": "Which SQL statement retrieves data from a database?",
                "options": ["GET", "FETCH", "SELECT", "RETRIEVE"],
                "correct_index": 2,
                "topic": "Queries",
                "explanation": "SELECT is the standard SQL statement for retrieving data."
            },
            {
                "question_text": "How do you select all columns from a table named 'users'?",
                "options": ["SELECT users", "GET * FROM users", "SELECT * FROM users", "FETCH ALL users"],
                "correct_index": 2,
                "topic": "Queries",
                "explanation": "SELECT * FROM table_name selects all columns."
            },
            {
                "question_text": "Which clause filters rows in a SELECT statement?",
                "options": ["HAVING", "WHERE", "FILTER", "ORDER BY"],
                "correct_index": 1,
                "topic": "Filtering",
                "explanation": "WHERE filters rows before grouping."
            },
            {
                "question_text": "What does PRIMARY KEY enforce?",
                "options": ["Referential integrity", "Uniqueness and not-null", "Default values", "Indexing only"],
                "correct_index": 1,
                "topic": "Schema",
                "explanation": "PRIMARY KEY enforces uniqueness and NOT NULL on a column."
            },
            {
                "question_text": "Which SQL command removes all rows from a table but keeps its structure?",
                "options": ["DROP", "DELETE", "TRUNCATE", "REMOVE"],
                "correct_index": 2,
                "topic": "DML",
                "explanation": "TRUNCATE removes all rows efficiently, keeping the table structure."
            },
            {
                "question_text": "What does COUNT(*) return?",
                "options": ["Sum of values", "Number of rows", "Average", "Null count"],
                "correct_index": 1,
                "topic": "Aggregates",
                "explanation": "COUNT(*) returns the total number of rows."
            },
            {
                "question_text": "Which JOIN returns only matching rows from both tables?",
                "options": ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL OUTER JOIN"],
                "correct_index": 2,
                "topic": "Joins",
                "explanation": "INNER JOIN returns only rows with matches in both tables."
            },
            {
                "question_text": "What is the purpose of GROUP BY?",
                "options": ["Sort results", "Group rows for aggregation", "Filter rows", "Join tables"],
                "correct_index": 1,
                "topic": "Aggregates",
                "explanation": "GROUP BY groups rows with the same values for aggregate functions."
            },
            {
                "question_text": "Which keyword sorts query results in descending order?",
                "options": ["SORT DESC", "ORDER DOWN", "ORDER BY ... DESC", "ARRANGE DESC"],
                "correct_index": 2,
                "topic": "Ordering",
                "explanation": "ORDER BY column DESC sorts results in descending order."
            },
        ]
    },
    "java": {
        "beginner": [
            {
                "question_text": "What is the entry point of a Java program?",
                "options": ["start()", "main()", "run()", "begin()"],
                "correct_index": 1,
                "topic": "Basics",
                "explanation": "public static void main(String[] args) is the entry point."
            },
            {
                "question_text": "Which primitive type stores a single character in Java?",
                "options": ["String", "char", "character", "letter"],
                "correct_index": 1,
                "topic": "Types",
                "explanation": "'char' is the primitive type for a single character."
            },
            {
                "question_text": "How do you print to console in Java?",
                "options": ["print()", "console.log()", "System.out.println()", "echo()"],
                "correct_index": 2,
                "topic": "Output",
                "explanation": "System.out.println() prints to standard output."
            },
            {
                "question_text": "What does OOP stand for?",
                "options": ["Object Oriented Programming", "Open Operational Protocol", "Ordered Object Pattern", "Optional Output Parameter"],
                "correct_index": 0,
                "topic": "Concepts",
                "explanation": "OOP stands for Object-Oriented Programming."
            },
            {
                "question_text": "Which keyword creates a new object in Java?",
                "options": ["create", "make", "new", "object"],
                "correct_index": 2,
                "topic": "Objects",
                "explanation": "'new' allocates memory and creates a new object."
            },
            {
                "question_text": "What is the default value of an int variable in Java?",
                "options": ["null", "undefined", "0", "-1"],
                "correct_index": 2,
                "topic": "Variables",
                "explanation": "Instance int variables default to 0 in Java."
            },
            {
                "question_text": "Which access modifier makes a member accessible only within the class?",
                "options": ["public", "protected", "private", "default"],
                "correct_index": 2,
                "topic": "Access Modifiers",
                "explanation": "'private' restricts access to within the declaring class only."
            },
            {
                "question_text": "What does the 'static' keyword mean?",
                "options": ["Cannot change", "Belongs to the class not instance", "Thread-safe", "Final"],
                "correct_index": 1,
                "topic": "Keywords",
                "explanation": "'static' means the member belongs to the class, not instances."
            },
            {
                "question_text": "Which collection maintains insertion order and allows duplicates?",
                "options": ["Set", "Map", "ArrayList", "HashSet"],
                "correct_index": 2,
                "topic": "Collections",
                "explanation": "ArrayList maintains insertion order and allows duplicate elements."
            },
            {
                "question_text": "What exception is thrown when dividing by zero in Java?",
                "options": ["NullPointerException", "ArithmeticException", "NumberFormatException", "RuntimeException"],
                "correct_index": 1,
                "topic": "Exceptions",
                "explanation": "ArithmeticException is thrown for integer division by zero."
            },
        ]
    },
    "photoshop": {
        "beginner": [
            {
                "question_text": "What does the 'Layers' panel in Photoshop allow you to do?",
                "options": ["Change canvas size", "Work on separate image elements independently", "Adjust color balance", "Export images"],
                "correct_index": 1,
                "topic": "Layers",
                "explanation": "Layers allow you to work on separate elements independently without affecting others."
            },
            {
                "question_text": "What file format preserves Photoshop layers?",
                "options": ["JPEG", "PNG", "GIF", "PSD"],
                "correct_index": 3,
                "topic": "File Formats",
                "explanation": "PSD (Photoshop Document) preserves all layer information."
            },
            {
                "question_text": "What tool is used to remove backgrounds in Photoshop?",
                "options": ["Brush Tool", "Magic Wand / Quick Selection Tool", "Crop Tool", "Pencil Tool"],
                "correct_index": 1,
                "topic": "Selection",
                "explanation": "Magic Wand and Quick Selection tools select areas for background removal."
            },
            {
                "question_text": "What does Ctrl+Z do in Photoshop?",
                "options": ["Redo last action", "Undo last action", "Save file", "Zoom in"],
                "correct_index": 1,
                "topic": "Shortcuts",
                "explanation": "Ctrl+Z undoes the last action."
            },
            {
                "question_text": "What is a 'Smart Object' in Photoshop?",
                "options": ["An AI-generated image", "A layer with preserved original data for non-destructive editing", "A linked file", "A group of layers"],
                "correct_index": 1,
                "topic": "Smart Objects",
                "explanation": "Smart Objects preserve the original content, enabling non-destructive transforms."
            },
            {
                "question_text": "What does DPI stand for?",
                "options": ["Dots Per Inch", "Digital Pixel Index", "Display Print Interface", "Data Processing Input"],
                "correct_index": 0,
                "topic": "Resolution",
                "explanation": "DPI (Dots Per Inch) measures image resolution for print."
            },
            {
                "question_text": "Which tool paints with foreground color?",
                "options": ["Eraser Tool", "Brush Tool", "Clone Stamp", "Healing Brush"],
                "correct_index": 1,
                "topic": "Tools",
                "explanation": "The Brush Tool paints with the currently selected foreground color."
            },
            {
                "question_text": "What does Ctrl+T activate?",
                "options": ["Text Tool", "Free Transform", "Trim Canvas", "Transparency"],
                "correct_index": 1,
                "topic": "Transform",
                "explanation": "Ctrl+T activates Free Transform for resizing/rotating selections."
            },
            {
                "question_text": "What is the purpose of adjustment layers?",
                "options": ["Add filters permanently", "Make non-destructive color/tone corrections", "Merge layers", "Create masks"],
                "correct_index": 1,
                "topic": "Adjustments",
                "explanation": "Adjustment layers apply color/tone changes non-destructively."
            },
            {
                "question_text": "Which color mode is best for web graphics?",
                "options": ["CMYK", "Lab", "RGB", "Grayscale"],
                "correct_index": 2,
                "topic": "Color Modes",
                "explanation": "RGB (Red, Green, Blue) is used for screen/web graphics."
            },
        ]
    },
}


def get_questions_for_skill(skill_id: int, level: str, db: Session) -> List[AssessmentQuestion]:
    """Retrieve assessment questions from the database for a skill and level."""
    questions = db.query(AssessmentQuestion).filter(
        AssessmentQuestion.skill_id == skill_id,
        AssessmentQuestion.level == level
    ).limit(10).all()
    return questions


def generate_questions_with_gemini(skill_name: str, level: str, api_key: str) -> List[Dict[str, Any]]:
    """
    Call Gemini API to generate assessment questions.
    Returns a list of question dicts. Falls back to static questions if API unavailable.
    """
    if not api_key:
        return _get_static_questions(skill_name, level)

    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")

        prompt = f"""Generate exactly 10 multiple-choice assessment questions for the skill: {skill_name}
Level: {level}

Requirements:
- Each question must have exactly 4 answer options
- One correct answer per question
- Include topic and explanation
- Return as JSON array with this structure:
[
  {{
    "question_text": "...",
    "options": ["option1", "option2", "option3", "option4"],
    "correct_index": 0,
    "topic": "...",
    "explanation": "..."
  }}
]

Return ONLY valid JSON, no extra text."""

        response = model.generate_content(prompt)
        text = response.text.strip()

        # Clean up JSON if wrapped in markdown
        if text.startswith("```"):
            lines = text.split("\n")
            text = "\n".join(lines[1:-1])

        questions = json.loads(text)
        if isinstance(questions, list) and len(questions) > 0:
            return questions[:10]
        return _get_static_questions(skill_name, level)

    except Exception as e:
        logger.warning(f"Gemini question generation failed for {skill_name}/{level}: {e}")
        return _get_static_questions(skill_name, level)


def _get_static_questions(skill_name: str, level: str) -> List[Dict[str, Any]]:
    """Return static built-in questions for common skills."""
    key = skill_name.lower().strip()
    for static_key, levels in STATIC_QUESTIONS.items():
        if static_key in key or key in static_key:
            return levels.get(level, levels.get("beginner", []))

    # Generic fallback questions
    return [
        {
            "question_text": f"What is the most important concept in {skill_name} at the {level} level?",
            "options": ["Fundamentals", "Advanced techniques", "Tools and software", "History"],
            "correct_index": 0,
            "topic": "Fundamentals",
            "explanation": f"Fundamentals are the foundation for learning {skill_name}."
        },
        {
            "question_text": f"How do you best practice {skill_name} as a {level}?",
            "options": ["Read books only", "Practice with real projects", "Watch videos only", "Memorize formulas"],
            "correct_index": 1,
            "topic": "Learning Methods",
            "explanation": "Hands-on practice with real projects is the most effective learning approach."
        },
    ]


def score_assessment(assessment_id: int, answers: List[Dict], db: Session) -> Dict[str, Any]:
    """
    Server-side scoring of an assessment.
    answers: list of {"question_id": int, "selected_index": int}
    Returns: dict with correct_answers, total, score_percent, estimated_level, recommendations
    """
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise ValueError(f"Assessment {assessment_id} not found")

    correct = 0
    total = len(answers)
    topic_results: Dict[str, List[bool]] = {}

    for answer in answers:
        question_id = answer.get("question_id")
        selected_index = answer.get("selected_index")

        question = db.query(AssessmentQuestion).filter(AssessmentQuestion.id == question_id).first()
        if not question:
            continue

        is_correct = question.correct_index == selected_index
        if is_correct:
            correct += 1

        # Track per-topic performance
        topic = question.topic or "General"
        if topic not in topic_results:
            topic_results[topic] = []
        topic_results[topic].append(is_correct)

        # Save result
        result = AssessmentResult(
            assessment_id=assessment_id,
            question_id=question_id,
            selected_index=selected_index,
            is_correct=is_correct,
        )
        db.add(result)

    score_percent = (correct / total * 100) if total > 0 else 0.0

    # Estimate level
    if score_percent >= 85:
        estimated_level = "advanced"
    elif score_percent >= 60:
        estimated_level = "intermediate"
    else:
        estimated_level = "beginner"

    # Build recommendations based on weak topics
    recommendations = []
    for topic, results in topic_results.items():
        accuracy = sum(results) / len(results) if results else 0
        if accuracy < 0.6:
            recommendations.append(f"Focus on improving your understanding of '{topic}'")

    if score_percent >= 85:
        recommendations.append("Excellent performance! Consider taking an advanced-level assessment.")
    elif score_percent >= 60:
        recommendations.append("Good progress! Keep practicing to reach the advanced level.")
    else:
        recommendations.append("Review the fundamentals and try practice exercises before retaking.")

    # Update assessment record
    assessment.total_questions = total
    assessment.correct_answers = correct
    assessment.score_percent = round(score_percent, 1)
    assessment.estimated_level = estimated_level
    assessment.recommendations = recommendations
    db.commit()
    db.refresh(assessment)

    return {
        "assessment_id": assessment_id,
        "correct_answers": correct,
        "total_questions": total,
        "score_percent": round(score_percent, 1),
        "estimated_level": estimated_level,
        "recommendations": recommendations,
        "topic_breakdown": {
            topic: round(sum(results) / len(results) * 100, 1)
            for topic, results in topic_results.items()
        },
    }
