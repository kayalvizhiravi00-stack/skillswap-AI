-- SkillSwap AI Seed Data
-- Run after schema.sql

-- ============================================================
-- SKILL CATEGORIES
-- ============================================================
INSERT INTO skill_categories (name, description, icon) VALUES
('Programming', 'Software development and coding languages', 'Code'),
('Web Development', 'Frontend, backend and full-stack web development', 'Globe'),
('Artificial Intelligence', 'AI concepts, tools and applications', 'Brain'),
('Machine Learning', 'ML algorithms, models and frameworks', 'TrendingUp'),
('Graphic Design', 'Visual design, illustration and branding', 'Palette'),
('UI/UX Design', 'User interface and user experience design', 'Layout'),
('Photography', 'Photography techniques and photo editing', 'Camera'),
('Video Editing', 'Video production and post-processing', 'Film'),
('Digital Marketing', 'SEO, social media and online marketing', 'Megaphone'),
('Communication', 'Public speaking, writing and interpersonal skills', 'MessageCircle'),
('Languages', 'Foreign languages and linguistics', 'Globe2'),
('Business', 'Entrepreneurship, management and finance', 'Briefcase'),
('Music', 'Music theory, instruments and production', 'Music'),
('Other Skills', 'Skills not covered by other categories', 'Star')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- PREDEFINED SKILLS
-- ============================================================
INSERT INTO skills (name, description, category_id, is_predefined) VALUES
-- Programming (1)
('Python', 'General-purpose programming language known for simplicity and readability', 1, TRUE),
('Java', 'Object-oriented programming language widely used in enterprise and Android development', 1, TRUE),
('JavaScript', 'The language of the web, used for both frontend and backend development', 1, TRUE),
('C++', 'High-performance systems programming language', 1, TRUE),
('Rust', 'Systems programming language focused on safety and performance', 1, TRUE),
('Go', 'Statically typed, compiled language designed for simplicity and concurrency', 1, TRUE),
('Swift', 'Programming language for iOS and macOS development', 1, TRUE),
('Kotlin', 'Modern JVM language used for Android development', 1, TRUE),

-- Web Development (2)
('React.js', 'JavaScript library for building user interfaces', 2, TRUE),
('Vue.js', 'Progressive JavaScript framework for building UIs', 2, TRUE),
('Angular', 'TypeScript-based web application framework by Google', 2, TRUE),
('Node.js', 'JavaScript runtime for server-side development', 2, TRUE),
('FastAPI', 'Modern Python web framework for building APIs', 2, TRUE),
('Django', 'High-level Python web framework', 2, TRUE),
('PostgreSQL', 'Advanced open-source relational database', 2, TRUE),
('MongoDB', 'NoSQL document database', 2, TRUE),
('CSS/Tailwind', 'Styling and utility-first CSS framework', 2, TRUE),

-- AI (3)
('Deep Learning', 'Neural networks and deep learning architectures', 3, TRUE),
('Natural Language Processing', 'Text analysis and language understanding', 3, TRUE),
('Computer Vision', 'Image and video analysis using AI', 3, TRUE),
('Prompt Engineering', 'Crafting effective prompts for large language models', 3, TRUE),

-- ML (4)
('Scikit-learn', 'Machine learning library for Python', 4, TRUE),
('TensorFlow', 'Open-source ML framework by Google', 4, TRUE),
('PyTorch', 'Open-source ML framework by Meta', 4, TRUE),
('Data Analysis', 'Statistical analysis and data interpretation', 4, TRUE),

-- Graphic Design (5)
('Photoshop', 'Adobe Photoshop for photo editing and design', 5, TRUE),
('Illustrator', 'Adobe Illustrator for vector graphics', 5, TRUE),
('Canva', 'Online design tool for graphics and presentations', 5, TRUE),
('Logo Design', 'Creating brand logos and visual identities', 5, TRUE),

-- UI/UX Design (6)
('Figma', 'Collaborative UI/UX design and prototyping tool', 6, TRUE),
('UI Design', 'Visual design of user interfaces', 6, TRUE),
('UX Research', 'User research methods and usability testing', 6, TRUE),
('Wireframing', 'Creating wireframes and low-fidelity mockups', 6, TRUE),

-- Photography (7)
('Portrait Photography', 'People and portrait photography techniques', 7, TRUE),
('Lightroom', 'Adobe Lightroom for photo management and editing', 7, TRUE),
('Composition', 'Principles of photographic composition', 7, TRUE),

-- Video Editing (8)
('Premiere Pro', 'Adobe Premiere Pro video editing', 8, TRUE),
('After Effects', 'Motion graphics and visual effects', 8, TRUE),
('DaVinci Resolve', 'Professional video editing and color grading', 8, TRUE),

-- Digital Marketing (9)
('SEO', 'Search engine optimisation strategies', 9, TRUE),
('Social Media Marketing', 'Marketing across social media platforms', 9, TRUE),
('Content Marketing', 'Creating and distributing valuable content', 9, TRUE),
('Google Analytics', 'Web analytics and traffic analysis', 9, TRUE),

-- Communication (10)
('Public Speaking', 'Presentation and public speaking skills', 10, TRUE),
('Technical Writing', 'Writing technical documentation and guides', 10, TRUE),
('English Writing', 'Academic and professional writing in English', 10, TRUE),

-- Languages (11)
('Spanish', 'Spanish language for beginners to advanced', 11, TRUE),
('French', 'French language learning', 11, TRUE),
('Mandarin', 'Mandarin Chinese language', 11, TRUE),
('German', 'German language learning', 11, TRUE),
('Japanese', 'Japanese language learning', 11, TRUE),

-- Business (12)
('Excel/Spreadsheets', 'Microsoft Excel and Google Sheets proficiency', 12, TRUE),
('Project Management', 'Project planning and execution methodologies', 12, TRUE),
('Financial Modeling', 'Building financial models and analysis', 12, TRUE),
('Entrepreneurship', 'Starting and growing a business', 12, TRUE),

-- Music (13)
('Guitar', 'Acoustic and electric guitar playing', 13, TRUE),
('Piano', 'Piano and keyboard playing', 13, TRUE),
('Music Production', 'Digital audio workstation and music production', 13, TRUE),
('Singing', 'Vocal training and singing techniques', 13, TRUE)

ON CONFLICT DO NOTHING;

-- ============================================================
-- TEST USERS
-- Password for admin@skillswap.ai: Admin123!
-- Password for demo@skillswap.ai: Demo123!
-- These are bcrypt hashes
-- ============================================================
INSERT INTO users (email, hashed_password, full_name, bio, location, is_active, is_admin, onboarding_complete, time_credits) VALUES
(
    'admin@skillswap.ai',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewfBKtiyRgPMGQAi',
    'SkillSwap Admin',
    'Platform administrator for SkillSwap AI',
    'San Francisco, USA',
    TRUE,
    TRUE,
    TRUE,
    100
),
(
    'demo@skillswap.ai',
    '$2b$12$eFHBJmYrIXusnYm0EhFCsOzrFT7x6NGFKSBiL6XBT5ZZMy3rJhJjG',
    'Demo User',
    'I am a software developer looking to expand into UI/UX design. I love sharing knowledge about Python and React.',
    'London, UK',
    TRUE,
    FALSE,
    TRUE,
    5
)
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- SAMPLE ASSESSMENT QUESTIONS: Python Beginner
-- ============================================================
INSERT INTO assessment_questions (skill_id, level, question_text, options, correct_index, topic, explanation)
SELECT
    s.id,
    'beginner',
    q.question_text,
    q.options::jsonb,
    q.correct_index,
    q.topic,
    q.explanation
FROM skills s, (VALUES
    (
        'What is the correct way to create a variable in Python?',
        '["var x = 5", "x = 5", "int x = 5", "let x = 5"]',
        1,
        'Variables',
        'Python uses dynamic typing. You simply write variable_name = value with no type declaration.'
    ),
    (
        'Which of the following is a valid Python list?',
        '["(1, 2, 3)", "{1, 2, 3}", "[1, 2, 3]", "<1, 2, 3>"]',
        2,
        'Data Structures',
        'Lists in Python are created using square brackets [].'
    ),
    (
        'What does len() do in Python?',
        '["Returns the largest element", "Returns the length of an object", "Converts to list", "Returns the last element"]',
        1,
        'Built-in Functions',
        'len() returns the number of items in an object such as a list, string or tuple.'
    ),
    (
        'How do you write a comment in Python?',
        '["// This is a comment", "/* This is a comment */", "# This is a comment", "-- This is a comment"]',
        2,
        'Syntax',
        'Python uses # for single-line comments.'
    ),
    (
        'What is the output of print(2 ** 3)?',
        '["6", "8", "9", "5"]',
        1,
        'Operators',
        '** is the exponentiation operator in Python. 2 ** 3 = 2 × 2 × 2 = 8.'
    ),
    (
        'Which keyword is used to define a function in Python?',
        '["function", "def", "func", "define"]',
        1,
        'Functions',
        'Python uses the def keyword to define functions.'
    ),
    (
        'What is the correct way to check equality in Python?',
        '["x = y", "x === y", "x == y", "x.equals(y)"]',
        2,
        'Operators',
        '== is the equality comparison operator. = is assignment.'
    ),
    (
        'What data type is "Hello, World!" in Python?',
        '["int", "float", "str", "bool"]',
        2,
        'Data Types',
        'Text surrounded by quotes is a string (str) in Python.'
    ),
    (
        'How do you start a for loop in Python?',
        '["for i in range(10):", "for (i = 0; i < 10; i++):", "foreach i in range(10):", "loop i from 0 to 10:"]',
        0,
        'Control Flow',
        'Python for loops use the syntax: for variable in iterable:'
    ),
    (
        'What does the following code print?\nif True:\n    print("yes")\nelse:\n    print("no")',
        '["no", "yes", "True", "Error"]',
        1,
        'Control Flow',
        'The condition is True, so the if block executes and prints "yes".'
    )
) AS q(question_text, options, correct_index, topic, explanation)
WHERE s.name = 'Python'
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE ASSESSMENT QUESTIONS: JavaScript Beginner
-- ============================================================
INSERT INTO assessment_questions (skill_id, level, question_text, options, correct_index, topic, explanation)
SELECT
    s.id,
    'beginner',
    q.question_text,
    q.options::jsonb,
    q.correct_index,
    q.topic,
    q.explanation
FROM skills s, (VALUES
    (
        'Which of the following declares a variable in modern JavaScript?',
        '["var x = 5", "let x = 5", "const x = 5", "All of the above"]',
        3,
        'Variables',
        'JavaScript has three ways to declare variables: var (old), let (block-scoped), and const (constant).'
    ),
    (
        'What does === check in JavaScript?',
        '["Value only", "Type only", "Value and type", "Reference equality"]',
        2,
        'Operators',
        '=== is the strict equality operator. It checks both value AND type.'
    ),
    (
        'What is the output of typeof "hello"?',
        '["string", "String", "text", "char"]',
        0,
        'Data Types',
        'typeof returns a lowercase string of the data type. typeof "hello" returns "string".'
    ),
    (
        'How do you create a function in JavaScript?',
        '["function myFunc() {}", "def myFunc():", "func myFunc() {}", "void myFunc() {}"]',
        0,
        'Functions',
        'JavaScript functions are declared with the function keyword.'
    ),
    (
        'What does console.log() do?',
        '["Saves a log file", "Prints to the browser console", "Creates a dialog box", "Sends data to server"]',
        1,
        'Debugging',
        'console.log() prints output to the browser developer console for debugging.'
    ),
    (
        'Which method adds an element to the end of a JavaScript array?',
        '["array.append()", "array.add()", "array.push()", "array.insert()"]',
        2,
        'Arrays',
        'Array.push() adds one or more elements to the end of an array.'
    ),
    (
        'What is the correct way to write an if statement in JavaScript?',
        '["if x > 5 {}", "if (x > 5) {}", "if x > 5:", "if[x > 5] {}"]',
        1,
        'Control Flow',
        'JavaScript if statements require parentheses around the condition and curly braces for the block.'
    ),
    (
        'Which event fires when a webpage finishes loading?',
        '["onstart", "onready", "onload", "onfinish"]',
        2,
        'Events',
        'The onload or load event fires when the page and all its resources have finished loading.'
    ),
    (
        'What does DOM stand for?',
        '["Document Object Model", "Data Output Method", "Digital Open Module", "Dynamic Object Mapping"]',
        0,
        'DOM',
        'DOM stands for Document Object Model — the programming interface for HTML documents.'
    ),
    (
        'How do you select an element by its ID in JavaScript?',
        '["document.getElement('id')", "document.getElementById('id')", "document.query('#id')", "document.select('#id')"]',
        1,
        'DOM',
        'document.getElementById() retrieves an element by its unique ID attribute.'
    )
) AS q(question_text, options, correct_index, topic, explanation)
WHERE s.name = 'JavaScript'
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE ASSESSMENT QUESTIONS: Photoshop Beginner
-- ============================================================
INSERT INTO assessment_questions (skill_id, level, question_text, options, correct_index, topic, explanation)
SELECT
    s.id,
    'beginner',
    q.question_text,
    q.options::jsonb,
    q.correct_index,
    q.topic,
    q.explanation
FROM skills s, (VALUES
    (
        'What file format preserves Photoshop layers?',
        '["JPEG", "PNG", "PSD", "BMP"]',
        2,
        'File Formats',
        'PSD (Photoshop Document) is the native format that preserves all layers, masks, and adjustments.'
    ),
    (
        'What keyboard shortcut undoes the last action in Photoshop?',
        '["Ctrl+Z (Cmd+Z)", "Ctrl+U", "Ctrl+D", "Ctrl+X"]',
        0,
        'Keyboard Shortcuts',
        'Ctrl+Z (Windows) / Cmd+Z (Mac) undoes the last action.'
    ),
    (
        'What does the Magic Wand tool select?',
        '["A specific color range", "All layers", "The entire image", "Text only"]',
        0,
        'Selection Tools',
        'The Magic Wand tool selects areas based on color similarity.'
    ),
    (
        'What is a Photoshop layer?',
        '["A filter effect", "A transparent sheet you can draw on independently", "A color profile", "A file format"]',
        1,
        'Layers',
        'Layers are like transparent sheets stacked on top of each other, allowing independent editing.'
    ),
    (
        'What does JPEG stand for?',
        '["Joint Photographic Experts Group", "Joint Picture Encoding and Graphics", "Java Picture Encoding Format", "Just Photo Export Group"]',
        0,
        'File Formats',
        'JPEG stands for Joint Photographic Experts Group, the committee that created the standard.'
    )
) AS q(question_text, options, correct_index, topic, explanation)
WHERE s.name = 'Photoshop'
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE COMMUNITY POSTS
-- ============================================================
INSERT INTO community_posts (author_id, title, content, category, tags, likes_count)
SELECT
    u.id,
    'Welcome to SkillSwap AI Community!',
    'Welcome everyone to the SkillSwap AI community forum! This is a place to share your learning experiences, ask questions, and connect with fellow learners. Feel free to introduce yourself and share what skills you are looking to exchange!',
    'General',
    '["welcome", "introduction", "community"]'::jsonb,
    5
FROM users u WHERE u.is_admin = TRUE
ON CONFLICT DO NOTHING;

INSERT INTO community_posts (author_id, title, content, category, tags, likes_count)
SELECT
    u.id,
    'Tips for Effective Skill Exchange Sessions',
    'After several successful skill exchange sessions, here are my top tips:

1. Set clear goals before each session
2. Prepare materials and examples in advance
3. Use screen sharing for technical topics
4. Take notes during the session
5. Follow up with a summary of what you learned

What tips would you add?',
    'Tips & Tricks',
    '["tips", "learning", "sessions"]'::jsonb,
    12
FROM users u WHERE u.email = 'demo@skillswap.ai'
ON CONFLICT DO NOTHING;

-- ============================================================
-- SAMPLE NOTIFICATIONS
-- ============================================================
INSERT INTO notifications (user_id, type, title, message, is_read)
SELECT
    u.id,
    'welcome',
    'Welcome to SkillSwap AI!',
    'Your account has been created. Complete your profile to start matching with other learners.',
    FALSE
FROM users u WHERE u.email = 'demo@skillswap.ai'
ON CONFLICT DO NOTHING;
