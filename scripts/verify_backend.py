"""Run with the matching backend environment and its src directory on PYTHONPATH."""
import json
from pathlib import Path

from fastapi.testclient import TestClient
from enterprise_ai.api.main import create_app
from enterprise_ai.application.models import AgentRunResult, SearchResult
from enterprise_ai.bootstrap import build_local_composition
from enterprise_ai.domain.errors import AccessDeniedError


class FixtureRunner:
    calls = 0

    async def run(self, request):
        self.calls += 1
        return AgentRunResult(answer="Fixture answer")


class FixtureSearch:
    async def search(self, query):
        return SearchResult(query=query.text, chunks=())


class FixtureIdentity:
    async def verify(self, token):
        identities = {"owner": ("first", "a"), "colleague": ("first", "b"), "visitor": ("second", "a")}
        if token not in identities:
            raise AccessDeniedError("fixture identity required")
        tenant, subject = identities[token]
        return {"sub": subject, "tenant_id": tenant, "roles": []}


def main():
    runner = FixtureRunner()
    composition = build_local_composition(runner=runner, search=FixtureSearch())
    app = create_app(container=composition.container, identity_verifier=FixtureIdentity())
    snapshot = Path(__file__).resolve().parents[1] / "contracts" / "fastapi.openapi.json"
    assert json.loads(snapshot.read_text(encoding="utf8")) == app.openapi(), "OpenAPI snapshot has drifted"
    owner = {"Authorization": "Bearer owner"}
    with TestClient(app) as api:
        assert api.post("/api/v1/chat", json={"message": "Hello"}).status_code == 401
        chat_headers = {**owner, "Idempotency-Key": "fixture-delivery"}
        first = api.post("/api/v1/chat", headers=chat_headers, json={"message": "Hello"})
        assert first.status_code == 200
        assert first.json()["answer"] == "Fixture answer"
        conversation_id = first.json()["conversation_id"]
        repeat = api.post("/api/v1/chat", headers=chat_headers, json={"message": "Hello"})
        assert repeat.json() == first.json() and runner.calls == 1
        url = "/api/v1/conversations/" + conversation_id
        assert len(api.get(url, headers=owner).json()["messages"]) == 2
        feedback = {"conversation_id": conversation_id, "rating": 1, "comment": "Clear"}
        assert api.post("/api/v1/feedback", headers=owner, json=feedback).status_code == 204
        assert api.get("/api/v1/search", headers=owner, params={"query": "sample"}).json()["results"] == []
        for subject in ("colleague", "visitor"):
            headers = {"Authorization": "Bearer " + subject}
            assert api.get(url, headers=headers).status_code in (403, 404)
            assert api.post("/api/v1/feedback", headers=headers, json=feedback).status_code in (403, 404)
    print("FastAPI contract, identity, chat, history, idempotent replay, search and feedback checks passed.")


if __name__ == "__main__":
    main()
