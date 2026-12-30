import pytest

from app.rag.catalog import Catalog, Record
from app.rag.intelligence import direct, interpret
from app.rag.schema import ChatRequest


def skill(name, category, stage):
    return Record(
        source_table="skills",
        source_id=f"test/{name.lower()}",
        section="skills",
        title=name,
        fields={
            "Technology": (f"Technology: {name}",),
            "Category": (f"Category: {category}",),
            "Learning stage": (f"Learning stage: {stage}",),
        },
    )


@pytest.fixture
def catalog():
    return Catalog(
        approved={},
        current={},
        verified=(
            skill("Angular", "Frontend Development", "used"),
            skill("TypeScript", "Frontend Development", "used"),
            skill("Node.js", "Backend Development", "used"),
            skill("Python", "AI & Machine Learning", "used"),
            skill("Gemini", "AI & Machine Learning", "planned"),
            skill("AWS", "Cloud & Engineering Tools", "learning"),
            skill("Photography", "Photography & Video Editing", "used"),
        ),
    )


def ask(question, catalog):
    request = ChatRequest(
        question=question,
        previous_questions=[],
    )
    return direct(interpret(request), catalog)


@pytest.mark.parametrize(
    "question",
    [
        "What technologies does Dhanush use for software development?",
        "What technologies does Dhanush use?",
        "Which technologies does he use?",
    ],
)
def test_general_technology_questions(question, catalog):
    response = ask(question, catalog)

    assert response is not None
    assert response.status == "answered"
    assert "Angular" in response.answer
    assert "Node.js" in response.answer
    assert "Python" in response.answer
    assert "Gemini" not in response.answer
    assert "AWS" not in response.answer
    assert "Photography" not in response.answer
    assert response.sources


def test_broad_skills_preserve_learning_stages(catalog):
    response = ask("What are Dhanush's technical skills?", catalog)

    assert response is not None
    assert response.status == "answered"
    assert "Portfolio learning stage: used" in response.answer
    assert "Portfolio learning stage: learning" in response.answer
    assert "Portfolio learning stage: planned" in response.answer


def test_skill_names_are_not_duplicated(catalog):
    response = ask("What are Dhanush's technical skills?", catalog)

    assert response is not None
    assert "Angular\nAngular" not in response.answer
    assert "Python\nPython" not in response.answer


def test_specific_technology_lookup(catalog):
    response = ask("Does Dhanush know TypeScript?", catalog)

    assert response is not None
    assert response.status == "answered"
    assert "TypeScript" in response.answer


@pytest.mark.parametrize(
    "question",
    [
        "What is Dhanush's favourite food?",
        "Does Dhanush know COBOL?",
        "What technologies does Dhanush use for cooking?",
    ],
)
def test_unknown_topics_do_not_get_broad_answers(question, catalog):
    assert ask(question, catalog) is None


def test_broad_skills_cover_multiple_categories():
    records = tuple(
        skill(f"Frontend{i}", "Frontend Development", "used") for i in range(15)
    ) + (
        skill("Node.js", "Backend Development", "used"),
        skill("Python", "AI & Machine Learning", "used"),
    )

    catalog = Catalog(
        approved={},
        current={},
        verified=records,
    )

    response = ask("What are Dhanush's technical skills?", catalog)

    assert response is not None
    assert "Node.js" in response.answer
    assert "Python" in response.answer
    assert len(response.sources) <= 48
