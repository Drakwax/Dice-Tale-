"""Backend API tests for the Story Generator."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://tale-forge-app.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# --- Health ---
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


# --- Validation ---
def test_generate_validation_dice_too_high(session):
    r = session.post(f"{API}/stories/generate", json={"dice": 7, "size": "short"}, timeout=15)
    assert r.status_code == 422


def test_generate_validation_dice_too_low(session):
    r = session.post(f"{API}/stories/generate", json={"dice": 0, "size": "short"}, timeout=15)
    assert r.status_code == 422


# --- Generation (slow, uses real AI) ---
@pytest.fixture(scope="module")
def generated_story(session):
    r = session.post(f"{API}/stories/generate", json={"dice": 3, "size": "short"}, timeout=90)
    assert r.status_code == 200, f"Generation failed: {r.status_code} {r.text[:300]}"
    data = r.json()
    return data


def test_generate_short_returns_required_fields(generated_story):
    d = generated_story
    for key in ("title", "topic", "genre", "size", "dice", "chapters", "word_count"):
        assert key in d, f"missing {key}"
    assert d["size"] == "short"
    assert d["dice"] == 3
    assert isinstance(d["chapters"], list)
    assert len(d["chapters"]) >= 1
    for ch in d["chapters"]:
        assert "title" in ch and "content" in ch
        assert ch["content"].strip()
    assert isinstance(d["word_count"], int) and d["word_count"] > 0


# --- Save / List / Get / Delete ---
@pytest.fixture(scope="module")
def saved_story(session, generated_story):
    payload = {
        "title": "TEST_" + generated_story["title"],
        "topic": generated_story["topic"],
        "genre": generated_story["genre"],
        "size": generated_story["size"],
        "dice": generated_story["dice"],
        "chapters": generated_story["chapters"],
        "word_count": generated_story["word_count"],
    }
    r = session.post(f"{API}/stories", json=payload, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "id" in data and "created_at" in data
    assert data["title"] == payload["title"]
    yield data
    # cleanup
    session.delete(f"{API}/stories/{data['id']}")


def test_list_stories_contains_saved(session, saved_story):
    r = session.get(f"{API}/stories", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    # no _id leakage
    for d in data:
        assert "_id" not in d
    ids = [d["id"] for d in data]
    assert saved_story["id"] in ids


def test_get_single_story(session, saved_story):
    r = session.get(f"{API}/stories/{saved_story['id']}", timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert d["id"] == saved_story["id"]
    assert d["title"] == saved_story["title"]
    assert "_id" not in d


def test_get_missing_story_returns_404(session):
    r = session.get(f"{API}/stories/nonexistent-id-xyz", timeout=15)
    assert r.status_code == 404


def test_delete_story_and_verify(session):
    # Create a small saved story for delete verification (independent of module fixture)
    payload = {
        "title": "TEST_delete_me",
        "topic": "t", "genre": "g", "size": "short", "dice": 1,
        "chapters": [{"title": "c", "content": "x"}],
        "word_count": 1,
    }
    r = session.post(f"{API}/stories", json=payload, timeout=15)
    assert r.status_code == 200
    sid = r.json()["id"]

    r = session.delete(f"{API}/stories/{sid}", timeout=15)
    assert r.status_code == 200
    assert r.json().get("deleted") is True

    r = session.get(f"{API}/stories/{sid}", timeout=15)
    assert r.status_code == 404


def test_delete_missing_returns_404(session):
    r = session.delete(f"{API}/stories/does-not-exist", timeout=15)
    assert r.status_code == 404
