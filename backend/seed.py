import secrets


STUDENTS = [
    ("Jayden Reyes", "jayden", "BSIT", "3rd Year", "Code, coffee, repeat.", 1,
     [("Python", "Programming", "Advanced"), ("Web Dev", "Programming", "Advanced"), ("Data Analysis", "Programming", "Intermediate")],
     [("Graphic Design", "Design", "Beginner"), ("Excel", "Business", "Beginner")]),
    ("Mika Santos", "mika", "BSBA", "2nd Year", "Spreadsheets are my love language.", 1,
     [("Excel", "Business", "Advanced"), ("Data Analysis", "Programming", "Advanced")],
     [("Python", "Programming", "Beginner"), ("Graphic Design", "Design", "Beginner")]),
    ("Renz Dela Cruz", "renz", "BSA", "4th Year", "Designer by night.", 1,
     [("Graphic Design", "Design", "Intermediate"), ("Canva", "Design", "Advanced")],
     [("Python", "Programming", "Beginner"), ("Excel", "Business", "Beginner"), ("Video Editing", "Multimedia", "Beginner")]),
    ("Marco Tan", "marco", "BSIT", "1st Year", "Guitar and gadgets.", 0,
     [("Guitar", "Others", "Advanced"), ("Video Editing", "Multimedia", "Intermediate")],
     [("Python", "Programming", "Beginner"), ("Photography", "Multimedia", "Beginner")]),
    ("Bea Ramos", "bea", "BSED", "2nd Year", "Future teacher, current storyteller.", 0,
     [("Public Speaking", "Business", "Advanced"), ("Photography", "Multimedia", "Intermediate")],
     [("Canva", "Design", "Beginner"), ("Graphic Design", "Design", "Beginner")]),
    ("Ana Villanueva", "ana", "BSED", "3rd Year", "", 0,
     [("Spanish", "Languages", "Advanced"), ("Math Tutoring", "Academic", "Advanced")],
     [("Excel", "Business", "Beginner"), ("Cooking", "Life Skills", "Beginner"), ("Public Speaking", "Business", "Beginner")]),
]


def seed(db):

    for name, username, course, year, bio, online, teach, learn in STUDENTS:
        s = db.add_student(name, username, f"{username}@lnu.edu.ph", secrets.token_hex(16),
                           course, year, bio, "", online)
        for skill, cat, level in teach:
            db.add_skill_entry(s.id, skill, cat, level, "teach")
        for skill, cat, level in learn:
            db.add_skill_entry(s.id, skill, cat, level, "learn")
    db.ensure_creator_admin()
